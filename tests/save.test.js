import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGameState } from '../src/core/state.js';
import { chooseSave, createSaveStore, deserializeSave, SAVE_KEY, serializeSave } from '../src/services/save.js';

const NOW = 1_000_000_000;

test('existing v5 data restores progress, equipment and derived income', () => {
  const data = {
    coins: 2000.5, totalCoins: 3000, totalClicks: 20, soundOn: false,
    upgrades: { click1: 2, bot1: 3 }, ownedMemes: ['default', 'trollface'], equippedMeme: 'trollface',
    ownedSounds: ['default', 'ding'], equippedSound: 'ding', currentMusic: 'old-track',
    lastSeenAt: NOW - 1000, prestigeLevel: 1, rubies: 8, lastWheelAt: 123,
    achievements: { clicks_1: { claimed: true } },
    quests: { date: '2026-12-18', list: [{ id: 'q1', type: 'clicks', target: 50, progress: 30, reward: { coins: 300, rubies: 1 } }] },
  };
  const state = deserializeSave(data, NOW);
  assert.equal(state.coins, 2000.5);
  assert.equal(state.clickPower, 5 * 1.15);
  assert.equal(state.cps, 3 * 1.15);
  assert.equal(state.soundOn, false);
  assert.equal(state.equippedMeme, 'trollface');
  assert.equal(state.equippedSound, 'ding');
  assert.equal(state.currentMusic, null);
  assert.equal(state.quests.list[0].progress, 30);
  assert.equal(state.achievements.clicks_1.claimed, true);
  assert.equal(state.lastWheelAt, 123);
  const snapshot = serializeSave(state, NOW);
  assert.equal(snapshot.lastSeenAt, NOW);
  assert.deepEqual(deserializeSave(JSON.parse(JSON.stringify(snapshot)), NOW), { ...state, lastSeenAt: NOW });
  assert.equal('clickPower' in snapshot, false);
  assert.equal('boostUntil' in snapshot, false);
  state.upgrades.click1++;
  assert.equal(snapshot.upgrades.click1, 2);
});

test('partial and malformed saves are normalized safely', () => {
  const state = deserializeSave({
    coins: 'Infinity', rubies: -5, bgProgress: 12, upgrades: { click1: '3.9', bot1: -5 },
    ownedMemes: ['trollface', 'invalid', 'trollface'], equippedMeme: 'invalid',
    lastDailyClaim: NOW - 3 * 86_400_000, dailyStreak: 5, quests: { date: 'bad', list: {} },
  }, NOW);
  assert.deepEqual(state.ownedMemes, ['default', 'trollface']);
  assert.equal(state.equippedMeme, 'default');
  assert.deepEqual([state.coins, state.rubies, state.bgProgress, state.dailyStreak], [0, 0, 1, 0]);
  assert.equal(state.upgrades.click1, 3);
  assert.equal(state.upgrades.bot1, 0);
  assert.deepEqual(state.quests, { date: '', list: [] });
  assert.deepEqual(deserializeSave([]), createGameState());
});

test('save choice keeps v5 local/cloud priority', () => {
  const local = { totalCoins: 200 };
  const cloud = { totalCoins: 100 };
  assert.equal(chooseSave(local, cloud), local);
  assert.equal(chooseSave(local, { totalCoins: 300 }).totalCoins, 300);
  assert.equal(chooseSave({ totalCoins: 100 }, cloud), cloud);
  assert.equal(chooseSave(local, null), local);
  assert.equal(chooseSave(undefined, undefined), null);
});

test('store loads, coalesces scheduled writes, and flushes the latest snapshot', async () => {
  const state = createGameState();
  const data = new Map([[SAVE_KEY, JSON.stringify({ coins: 45, totalCoins: 100 })]]);
  const cloudWrites = [];
  let writes = 0;
  const store = createSaveStore({
    state,
    storage: () => ({
      getItem: key => data.get(key),
      setItem: (key, value) => { writes++; data.set(key, value); },
    }),
    getPlayer: () => ({
      getData: async () => ({ save: { coins: 20, totalCoins: 80 } }),
      setData: async (value, flush) => cloudWrites.push({ value, flush }),
    }),
  });
  await store.load();
  assert.equal(state.coins, 45);
  store.schedule();
  store.schedule();
  state.coins = 50;
  store.flush();
  assert.equal(writes, 1);
  assert.equal(JSON.parse(data.get(SAVE_KEY)).coins, 50);
  assert.equal(cloudWrites.length, 1);
  assert.equal(cloudWrites[0].value.save.coins, 50);
  assert.equal(cloudWrites[0].flush, false);
});

test('corrupt local JSON does not prevent restoring a cloud save', async () => {
  const state = createGameState();
  const store = createSaveStore({
    state,
    storage: () => ({ getItem: () => '{' }),
    getPlayer: () => ({ getData: async () => ({ save: { coins: 15 } }) }),
  });
  await store.load();
  assert.equal(state.coins, 15);
});
