export const AD_COOLDOWN_MS = 3 * 60 * 1000;

export function getAdOffer(state, now = Date.now()) {
  return {
    unlocked: state.cps > 0 || state.totalClicks >= 25 || state.prestigeLevel > 0,
    waitMs: state.lastBonusAdAt ? Math.max(0, state.lastBonusAdAt + AD_COOLDOWN_MS - now) : 0,
    coins: Math.max(150, Math.floor(state.clickPower * 55 + state.cps * 90)),
    canBoost: !(state.boostUntil > now && state.boostMultiplier > 1),
  };
}
