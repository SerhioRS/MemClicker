import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createYandexPlatform } from '../src/services/yandex.js';

const noop = () => {};

test('without the SDK the platform has no player or ads', async () => {
  const platform = createYandexPlatform();
  await platform.connect({ onPause: noop, onResume: noop });
  platform.start();
  assert.equal(platform.getPlayer(), undefined);
  assert.equal(platform.hasAds(), false);
  assert.equal(platform.showRewardedAd({ onRewarded: noop, onError: noop }), false);
});

test('SDK adapter exposes the player, lifecycle and rewarded-ad callbacks', async (t) => {
  const player = {};
  const listeners = new Map();
  const calls = [];
  const sdk = {
    getPlayer: async options => { assert.deepEqual(options, { scopes: false }); return player; },
    on: (event, callback) => listeners.set(event, callback),
    features: {
      LoadingAPI: { ready: () => calls.push('ready') },
      GameplayAPI: { start: () => calls.push('start') },
    },
    adv: { showRewardedVideo: ({ callbacks }) => callbacks.onRewarded() },
  };
  globalThis.YaGames = { init: async () => sdk };
  t.after(() => { delete globalThis.YaGames; });
  const platform = createYandexPlatform();
  await platform.connect({ onPause: () => calls.push('pause'), onResume: () => calls.push('resume') });
  platform.start();
  assert.equal(platform.getPlayer(), player);
  assert.equal(platform.hasAds(), true);
  listeners.get('game_api_pause')();
  listeners.get('game_api_resume')();
  assert.equal(platform.showRewardedAd({ onRewarded: () => calls.push('reward'), onError: assert.fail }), true);
  assert.deepEqual(calls, ['ready', 'start', 'pause', 'resume', 'reward']);
});
