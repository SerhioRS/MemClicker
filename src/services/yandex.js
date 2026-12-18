export function createYandexPlatform() {
  let sdk;
  let player;

  async function connect({ onPause, onResume }) {
    if (!globalThis.YaGames) return;
    try {
      sdk = await globalThis.YaGames.init();
    } catch (error) {
      console.warn('[SDK] init failed:', error);
      return;
    }
    try {
      player = await sdk?.getPlayer({ scopes: false });
    } catch (error) {
      console.warn('[SDK] no player:', error);
    }
    try {
      sdk?.on?.('game_api_pause', onPause);
      sdk?.on?.('game_api_resume', onResume);
    } catch (error) {
      console.warn('[SDK] game events unavailable:', error);
    }
  }

  function start() {
    try {
      sdk?.features?.LoadingAPI?.ready?.();
      sdk?.features?.GameplayAPI?.start?.();
    } catch (error) {
      console.warn('[SDK] lifecycle failed:', error);
    }
  }

  function hasAds() {
    return typeof sdk?.adv?.showRewardedVideo === 'function';
  }

  function showRewardedAd({ onRewarded, onError }) {
    if (!hasAds()) return false;
    try {
      sdk.adv.showRewardedVideo({ callbacks: { onRewarded, onError } });
    } catch (error) {
      onError(error);
    }
    return true;
  }

  return { connect, start, getPlayer: () => player, hasAds, showRewardedAd };
}
