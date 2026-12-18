import { withTimeout } from './timeout.js';

export function createYandexPlatform() {
  let sdk;
  let player;
  let adInFlight = false;
  let readySent = false;
  let gameplay = false;
  let onAdChange = () => {};

  async function connect({ onPause, onResume, onAdChange: onChange = () => {} }) {
    if (!globalThis.YaGames) return;
    onAdChange = onChange;
    try {
      sdk = await withTimeout(globalThis.YaGames.init(), 5000, 'SDK initialization');
    } catch (error) {
      console.warn('[SDK] init failed:', error);
      return;
    }
    try {
      sdk?.on?.('game_api_pause', onPause);
      sdk?.on?.('game_api_resume', onResume);
    } catch (error) {
      console.warn('[SDK] game events unavailable:', error);
    }
    try {
      player = await withTimeout(sdk?.getPlayer({ scopes: false }), 3000, 'Player initialization');
    } catch (error) {
      console.warn('[SDK] no player:', error);
    }
  }

  function ready() {
    if (readySent) return;
    readySent = true;
    try { sdk?.features?.LoadingAPI?.ready?.(); }
    catch (error) { console.warn('[SDK] loading lifecycle failed:', error); }
  }

  function setPlaying(value) {
    if (!readySent || value === gameplay) return;
    gameplay = value;
    try {
      const api = sdk?.features?.GameplayAPI;
      if (value) api?.start?.();
      else api?.stop?.();
    } catch (error) { console.warn('[SDK] gameplay lifecycle failed:', error); }
  }

  function hasAds() {
    return typeof sdk?.adv?.showRewardedVideo === 'function';
  }

  function showRewardedAd() {
    if (!hasAds()) return Promise.resolve('unavailable');
    if (adInFlight) return Promise.resolve('busy');
    adInFlight = true;
    onAdChange(true);
    return new Promise(resolve => {
      let earned = false;
      let settled = false;
      function finish(status) {
        if (settled) return;
        settled = true;
        adInFlight = false;
        onAdChange(false);
        resolve(status);
      }
      try {
        sdk.adv.showRewardedVideo({ callbacks: {
          onRewarded() { earned = true; },
          onClose() { finish(earned ? 'rewarded' : 'closed'); },
          onError(error) {
            console.warn('[SDK] rewarded video failed:', error);
            finish(earned ? 'rewarded' : 'error');
          },
        } });
      } catch (error) {
        console.warn('[SDK] rewarded video failed:', error);
        finish('error');
      }
    });
  }

  return { connect, ready, setPlaying, getPlayer: () => player, hasAds, showRewardedAd };
}
