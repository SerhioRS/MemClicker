import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGameState } from '../src/core/state.js';
import { getDateKey, updateStreak } from '../src/core/calendar.js';
import {
  calculateOfflineEarnings, expireBoost, getPassiveIncome, getPrestigeRequirement,
  getUpgradeCost, recalculateIncome, recordClick, resetForPrestige, setBoost,
} from '../src/core/economy.js';
import { UPGRADES } from '../src/data/shop.js';

const NOW = 1_000_000_000;

test('combo levels and rounded click earnings follow the existing thresholds', () => {
  const state = createGameState();
  const clicks = Array.from({ length: 8 }, (_, i) => recordClick(state, NOW + i * 100, 0.5));
  assert.deepEqual(clicks.map(click => click.comboMult), [1, 1, 1.5, 1.5, 2, 2, 2, 3]);
  assert.deepEqual(clicks.map(click => click.gain), [1, 1, 2, 2, 2, 2, 2, 3]);
  assert.equal(state.totalClicks, 8);
  assert.equal(state.coins, 15);
  assert.equal(state.totalCoins, state.coins);
  assert.equal(recordClick(state, NOW + 1800, 0.5).comboMult, 1);
});

test('critical hits and timed boosts affect only eligible earnings', () => {
  const state = createGameState();
  state.cps = 20;
  setBoost(state, 'click', 3, 1000, NOW);
  assert.deepEqual(recordClick(state, NOW, 0.01), { gain: 30, comboMult: 1, isCrit: true });
  assert.equal(getPassiveIncome(state, 0.1, NOW), 2);
  state.critBoostUntil = NOW + 1000;
  assert.equal(recordClick(state, NOW + 100, 0.2).isCrit, true);
  assert.equal(state.totalCrits, 2);
  expireBoost(state, NOW + 1000);
  assert.equal(state.boostType, null);
  assert.equal(state.boostMultiplier, 1);
  assert.equal(recordClick(state, NOW + 1001, 0.2).isCrit, false);
  setBoost(state, 'all', 2, 1000, NOW + 1100);
  assert.equal(getPassiveIncome(state, 0.1, NOW + 1200), 4);
  assert.equal(getPassiveIncome(state, 0.1, NOW + 2100), 2);
});

test('income uses upgrade levels, owned meme bonuses and prestige', () => {
  const state = createGameState();
  state.upgrades.click1 = 2;
  state.upgrades.bot1 = 3;
  state.ownedMemes.push('doge', 'trollface');
  state.prestigeLevel = 2;
  recalculateIncome(state);
  assert.equal(getUpgradeCost(state, UPGRADES[0]), 13);
  assert.equal(state.clickPower, 6.5);
  assert.equal(state.cps, 5.2);
});

test('prestige resets temporary progression and retains collections', () => {
  const state = createGameState();
  assert.equal(resetForPrestige(state), false);
  state.totalCoins = getPrestigeRequirement(state);
  state.coins = 100;
  state.totalClicks = 10;
  state.rubies = 2;
  state.upgrades.click1 = 7;
  state.ownedMemes.push('trollface');
  assert.equal(resetForPrestige(state), true);
  assert.equal(state.prestigeLevel, 1);
  assert.deepEqual([state.coins, state.totalCoins, state.totalClicks, state.upgrades.click1], [0, 0, 0, 0]);
  assert.equal(state.rubies, 7);
  assert.equal(state.clickPower, 3 * 1.15);
  assert.equal(getPrestigeRequirement(state), 1_500_000);
});

test('offline earnings are 25% of passive income with a two-hour cap', () => {
  const state = createGameState();
  state.lastSeenAt = NOW;
  state.cps = 4;
  assert.equal(calculateOfflineEarnings(state, NOW + 59_999), null);
  assert.deepEqual(calculateOfflineEarnings(state, NOW + 60_000), { coins: 60, durationMs: 60_000 });
  assert.deepEqual(calculateOfflineEarnings(state, NOW + 10_800_000), { coins: 7200, durationMs: 7_200_000 });
  assert.equal(state.coins, 0);
});

test('streak uses local calendar days and only counts a day once', () => {
  const state = createGameState();
  const dec31 = new Date(2025, 11, 31, 12);
  const jan1 = new Date(2026, 0, 1, 12);
  updateStreak(state, dec31);
  updateStreak(state, jan1);
  updateStreak(state, jan1);
  assert.equal(state.streakDays, 2);
  assert.equal(state.lastStreakDay, getDateKey(jan1));
  updateStreak(state, new Date(2026, 0, 3, 12));
  assert.equal(state.streakDays, 1);
});
