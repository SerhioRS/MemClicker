import { UPGRADES, UNLOCKABLE_MEMES } from '../data/shop.js';

const PRESTIGE_BASE = 1_000_000;
const PRESTIGE_GROWTH = 1.5;
const PRESTIGE_STEP = 0.15;
const COMBO_WINDOW_MS = 1000;
const CRIT_CHANCE = 0.05;
const CRIT_MULTIPLIER = 10;

export function creditCoins(state, amount) {
  state.coins += amount;
  state.totalCoins += amount;
}

export function getUpgradeCost(state, upgrade) {
  return Math.floor(upgrade.baseCost * upgrade.costMult ** (state.upgrades[upgrade.id] || 0));
}

export function getPrestigeRequirement(state) {
  return Math.floor(PRESTIGE_BASE * PRESTIGE_GROWTH ** state.prestigeLevel);
}

export function getPrestigeMultiplier(level) {
  return 1 + level * PRESTIGE_STEP;
}

export function recalculateIncome(state) {
  let clickPower = 1;
  let cps = 0;
  for (const upgrade of UPGRADES) {
    const bonus = upgrade.value * (state.upgrades[upgrade.id] || 0);
    if (upgrade.type === 'click') clickPower += bonus;
    else cps += bonus;
  }
  for (const meme of UNLOCKABLE_MEMES) {
    if (!meme.bonus || !state.ownedMemes.includes(meme.id)) continue;
    if (meme.bonus.type === 'click') clickPower += meme.bonus.value;
    else if (meme.bonus.type === 'cps') cps += meme.bonus.value;
  }
  const multiplier = getPrestigeMultiplier(state.prestigeLevel);
  state.clickPower = clickPower * multiplier;
  state.cps = cps * multiplier;
}

export function resetForPrestige(state) {
  if (state.totalCoins < getPrestigeRequirement(state)) return false;
  state.prestigeLevel++;
  state.coins = 0;
  state.totalCoins = 0;
  state.totalClicks = 0;
  for (const upgrade of UPGRADES) state.upgrades[upgrade.id] = 0;
  state.rubies += 5;
  recalculateIncome(state);
  return true;
}

export function setBoost(state, type, multiplier, durationMs, now = Date.now()) {
  state.boostType = type;
  state.boostMultiplier = multiplier;
  state.boostUntil = now + durationMs;
}

export function expireBoost(state, now = Date.now()) {
  if (state.boostUntil && state.boostUntil <= now) {
    state.boostUntil = 0;
    state.boostType = null;
    state.boostMultiplier = 1;
  }
}

function boostFor(state, type, now) {
  if (state.boostUntil > now && (state.boostType === type || state.boostType === 'all')) {
    return state.boostMultiplier;
  }
  return 1;
}

export function getPassiveIncome(state, seconds, now = Date.now()) {
  return state.cps * seconds * boostFor(state, 'cps', now);
}

export function isComboExpired(state, now = Date.now()) {
  return now - state.comboLastClick > COMBO_WINDOW_MS;
}

export function getComboMultiplier(state, now = Date.now()) {
  if (isComboExpired(state, now)) return 1;
  if (state.comboCount >= 8) return 3;
  if (state.comboCount >= 5) return 2;
  if (state.comboCount >= 3) return 1.5;
  return 1;
}

export function recordClick(state, now = Date.now(), roll = Math.random()) {
  state.comboCount = isComboExpired(state, now) ? 1 : state.comboCount + 1;
  state.comboLastClick = now;
  const comboMult = getComboMultiplier(state, now);
  const isCrit = roll < CRIT_CHANCE * (state.critBoostUntil > now ? 5 : 1);
  const gain = Math.max(1, Math.round(state.clickPower * comboMult * (isCrit ? CRIT_MULTIPLIER : 1) * boostFor(state, 'click', now)));
  creditCoins(state, gain);
  state.totalClicks++;
  if (isCrit) state.totalCrits++;
  return { gain, comboMult, isCrit };
}

export function calculateOfflineEarnings(state, now = Date.now()) {
  const elapsed = now - state.lastSeenAt;
  if (!state.lastSeenAt || elapsed < 60_000 || state.cps <= 0) return null;
  const durationMs = Math.min(elapsed, 2 * 60 * 60 * 1000);
  const coins = Math.floor(durationMs / 1000 * (state.cps * 0.25));
  return coins >= 10 ? { coins, durationMs } : null;
}
