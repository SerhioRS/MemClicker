import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGameState } from '../src/core/state.js';
import { claimJourneyStage, getJourneyStage, restoreJourneyStep } from '../src/core/journey.js';
import { getAdOffer, AD_COOLDOWN_MS } from '../src/core/ad-offers.js';

test('starter goals progress in order and can be claimed once', () => {
  const state = createGameState();
  assert.equal(claimJourneyStage(state), null);
  state.totalClicks = 10;
  assert.equal(getJourneyStage(state).complete, true);
  assert.equal(claimJourneyStage(state).coins, 25);
  assert.equal(state.coins, 25);
  assert.equal(claimJourneyStage(state), null);
  state.upgrades.click1 = 1;
  claimJourneyStage(state);
  assert.equal(state.journeyStep, 2);
  assert.equal(state.coins, 80);
  assert.equal(getJourneyStage(state).complete, false);
});

test('legacy saves skip earned starter steps; explicit saved step is preserved', () => {
  const state = createGameState();
  state.totalClicks = 100;
  state.upgrades.click1 = 3;
  state.upgrades.bot1 = 1;
  assert.equal(restoreJourneyStep(undefined, state), 3);
  assert.equal(restoreJourneyStep(0, state), 0);
});

test('offers unlock after progress and wait three minutes after a reward', () => {
  const state = createGameState();
  assert.equal(getAdOffer(state, 10).unlocked, false);
  state.cps = 1;
  assert.equal(getAdOffer(state, 10).unlocked, true);
  state.lastBonusAdAt = 10;
  assert.equal(getAdOffer(state, 11).waitMs, AD_COOLDOWN_MS - 1);
  assert.equal(getAdOffer(state, AD_COOLDOWN_MS + 10).waitMs, 0);
  state.boostUntil = AD_COOLDOWN_MS + 11;
  state.boostMultiplier = 2;
  assert.equal(getAdOffer(state, AD_COOLDOWN_MS + 10).canBoost, false);
});
