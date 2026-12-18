import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createYandexPlatform } from '../src/services/yandex.js';

const noop = () => {};

test('without the SDK the platform has no player or ads', async () => {
  const platform = createYandexPlatform();
  await platform.connect({ onPause: noop, onResume: noop });
  platform.ready();
  platform.setPlaying(true);
  assert.equal(platform.getPlayer(), undefined);
  assert.equal(platform.hasAds(), false);
  assert.equal(await platform.showRewardedAd(), 'unavailable');
});

test('SDK lifecycle is idempotent; rewarded video waits for close and grants once', async (t) => {
  const player = {};
  const listeners = new Map();
  const calls = [];
  let callbacks;
  const sdk = {
    getPlayer: async options => { assert.deepEqual(options, { scopes: false }); return player; },
    on: (event, callback) => listeners.set(event, callback),
    features: {
      LoadingAPI: { ready: () => calls.push('ready') },
      GameplayAPI: { start: () => calls.push('start'), stop: () => calls.push('stop') },
    },
    adv: { showRewardedVideo: video => { callbacks = video.callbacks; } },
  };
  globalThis.YaGames = { init: async () => sdk };
  t.after(() => { delete globalThis.YaGames; });
  const platform = createYandexPlatform();
  await platform.connect({
    onPause: () => platform.setPlaying(false),
    onResume: () => platform.setPlaying(true),
    onAdChange: active => calls.push(active ? 'ad start' : 'ad end'),
  });
  platform.setPlaying(true);
  platform.ready();
  platform.ready();
  platform.setPlaying(true);
  platform.setPlaying(true);
  assert.equal(platform.getPlayer(), player);
  listeners.get('game_api_pause')();
  listeners.get('game_api_resume')();
  const watch = platform.showRewardedAd();
  assert.equal(await platform.showRewardedAd(), 'busy');
  callbacks.onRewarded();
  callbacks.onRewarded();
  assert.equal(calls.at(-1), 'ad start');
  callbacks.onClose();
  callbacks.onClose();
  assert.equal(await watch, 'rewarded');
  const skipped = platform.showRewardedAd();
  callbacks.onClose();
  assert.equal(await skipped, 'closed');
  assert.deepEqual(calls, ['ready', 'start', 'stop', 'start', 'ad start', 'ad end', 'ad start', 'ad end']);
});
