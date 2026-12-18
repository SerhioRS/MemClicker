import { createGameState } from '../core/state.js';
import { restoreJourneyStep } from '../core/journey.js';
import { withTimeout } from './timeout.js';
import { DAY_MS } from '../core/calendar.js';
import { recalculateIncome } from '../core/economy.js';
import { UPGRADES, UNLOCKABLE_MEMES, CLICK_SOUNDS } from '../data/shop.js';
import { MUSIC_TRACKS } from '../data/music.js';
import { ACHIEVEMENTS } from '../data/progress.js';
import { QUEST_TEMPLATES } from '../data/quests.js';

export const SAVE_KEY = 'memeklicker_v5';
const NUMBER_FIELDS = ['coins', 'totalCoins', 'lastSeenAt', 'lastDailyClaim', 'lastWheelAt', 'bossNextAt', 'eventNextAt', 'lastBonusAdAt'];
const COUNTER_FIELDS = ['totalClicks', 'dailyStreak', 'prestigeLevel', 'totalCrits', 'rubies', 'streakDays', 'chestsOpened', 'bossesKilled', 'totalQuestsDone'];
const SAVE_FIELDS = [
  ...NUMBER_FIELDS, ...COUNTER_FIELDS,
  'soundOn', 'upgrades', 'ownedMemes', 'equippedMeme', 'ownedSounds', 'equippedSound',
  'ownedMusic', 'currentMusic', 'achievements', 'bgProgress', 'quests', 'lastStreakDay',
  'journeyStep', 'boostUntil', 'boostType', 'boostMultiplier',
];

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function nonNegative(value) {
  const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : 0;
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function getOwnedIds(value, catalog, defaults = []) {
  const ids = Array.isArray(value) ? value.filter(id => catalog.some(item => item.id === id)) : [];
  return [...new Set([...defaults, ...ids])];
}

function restoreQuests(value) {
  if (typeof value?.date !== 'string' || !Array.isArray(value.list)) return null;
  const quests = [];
  for (const entry of value.list) {
    if (typeof entry?.id !== 'string' || quests.some(q => q.id === entry.id)) continue;
    const template = QUEST_TEMPLATES.find(q => q.type === entry.type && q.target === entry.target);
    if (!template) continue;
    quests.push({
      ...template, id: entry.id,
      progress: Math.min(template.target, nonNegative(entry.progress)),
      claimed: entry.claimed === true,
    });
    if (quests.length === 3) break;
  }
  return quests.length ? { date: value.date, list: quests } : null;
}

export function serializeSave(state, now = Date.now()) {
  const data = Object.fromEntries(SAVE_FIELDS.map(key => [key, state[key]]));
  data.lastSeenAt = now;
  data.version = 6;
  // The cloud client must not observe later mutations to a pending snapshot.
  return structuredClone(data);
}

export function deserializeSave(data, now = Date.now()) {
  const state = createGameState();
  if (!isRecord(data)) return state;

  for (const key of NUMBER_FIELDS) state[key] = nonNegative(data[key]);
  for (const key of COUNTER_FIELDS) state[key] = Math.floor(nonNegative(data[key]));
  state.soundOn = data.soundOn !== false;
  for (const { id } of UPGRADES) state.upgrades[id] = Math.floor(nonNegative(data.upgrades?.[id]));
  state.ownedMemes = getOwnedIds(data.ownedMemes, UNLOCKABLE_MEMES, ['default']);
  state.ownedSounds = getOwnedIds(data.ownedSounds, CLICK_SOUNDS, ['default']);
  state.ownedMusic = getOwnedIds(data.ownedMusic, MUSIC_TRACKS);
  if (state.ownedMemes.includes(data.equippedMeme)) state.equippedMeme = data.equippedMeme;
  if (state.ownedSounds.includes(data.equippedSound)) state.equippedSound = data.equippedSound;
  // Music is not autoplayed after a reload.
  if (state.lastDailyClaim > 0 && now - state.lastDailyClaim > 2 * DAY_MS) state.dailyStreak = 0;
  for (const { id } of ACHIEVEMENTS) {
    if (data.achievements?.[id]?.claimed) state.achievements[id] = { claimed: true };
  }
  state.bgProgress = Math.min(1, nonNegative(data.bgProgress));
  state.quests = restoreQuests(data.quests) ?? state.quests;
  state.lastStreakDay = typeof data.lastStreakDay === 'string' ? data.lastStreakDay : '';
  state.journeyStep = restoreJourneyStep(data.journeyStep, state);
  if (nonNegative(data.boostUntil) > now && ['click', 'cps', 'all'].includes(data.boostType)) {
    state.boostUntil = nonNegative(data.boostUntil);
    state.boostType = data.boostType;
    state.boostMultiplier = Math.max(1, Math.min(7, nonNegative(data.boostMultiplier)));
  }
  recalculateIncome(state);
  return state;
}

// Prestiges reset totalCoins. Compare them before using timestamps or legacy scores.
export function chooseSave(local, cloud) {
  if (!isRecord(cloud)) return isRecord(local) ? local : null;
  if (!isRecord(local)) return cloud;
  const prestige = nonNegative(local.prestigeLevel) - nonNegative(cloud.prestigeLevel);
  if (prestige) return prestige > 0 ? local : cloud;
  if (local.version === 6 && cloud.version === 6) {
    const freshness = nonNegative(local.lastSeenAt) - nonNegative(cloud.lastSeenAt);
    if (freshness) return freshness > 0 ? local : cloud;
  }
  return nonNegative(local.totalCoins) > nonNegative(cloud.totalCoins) ? local : cloud;
}

export function createSaveStore({ state, getPlayer, storage = () => globalThis.localStorage }) {
  let localTimer;
  let cloudTimer;
  let cloudSafeToWrite = false;
  let cloudWriting = false;
  let cloudQueued = false;

  function saveLocal() {
    clearTimeout(localTimer);
    localTimer = undefined;
    try {
      storage().setItem(SAVE_KEY, JSON.stringify(serializeSave(state)));
    } catch {
      // Storage may be disabled or full; the game can continue in memory.
    }
  }

  async function saveCloud() {
    clearTimeout(cloudTimer);
    cloudTimer = undefined;
    const player = getPlayer();
    if (!player || !cloudSafeToWrite) return;
    if (cloudWriting) { cloudQueued = true; return; }
    cloudWriting = true;
    try {
      await player.setData({ save: serializeSave(state) }, false);
    } catch (error) {
      console.warn('Cloud save failed:', error);
    } finally {
      cloudWriting = false;
      if (cloudQueued) {
        cloudQueued = false;
        cloudTimer ??= setTimeout(saveCloud, 8000);
      }
    }
  }

  function schedule() {
    localTimer ??= setTimeout(saveLocal, 800);
    if (cloudSafeToWrite) cloudTimer ??= setTimeout(saveCloud, 8000);
  }

  function flush() {
    saveLocal();
    void saveCloud();
  }

  async function load() {
    let local;
    let cloud;
    try {
      local = JSON.parse(storage().getItem(SAVE_KEY));
    } catch {
      // Ignore unavailable storage and invalid JSON.
    }
    try {
      const player = getPlayer();
      if (player) {
        cloud = (await withTimeout(player.getData(['save']), 3000, 'Cloud load'))?.save;
        cloudSafeToWrite = true;
      }
    } catch (error) {
      console.warn('Cloud load failed:', error);
    }
    Object.assign(state, deserializeSave(chooseSave(local, cloud)));
  }

  return { schedule, flush, load };
}
