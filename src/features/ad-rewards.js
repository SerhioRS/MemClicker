import { creditCoins, setBoost } from '../core/economy.js';
import { formatNum } from '../core/format.js';
import { audio } from '../services/audio.js';
import { $ } from '../ui/dom.js';
import { toast } from '../ui/effects.js';

export function bindAdRewards({ state, platform, commit }) {
  if (!platform.hasAds()) return;

  function onError(error) {
    console.warn('Rewarded ad failed:', error);
    toast('Не удалось показать рекламу');
  }

  const bonusButton = $('bonusBtn');
  bonusButton.classList.remove('hidden');
  bonusButton.addEventListener('click', () => platform.showRewardedAd({
    onRewarded() {
      const bonus = Math.max(100, Math.floor(state.clickPower * 100 + state.cps * 30));
      creditCoins(state, bonus);
      commit();
      audio.reward();
      toast(`🎁 Награда: +${formatNum(bonus)} монет!`, 3000);
    },
    onError,
  }));

  const boostButton = $('adBoostBtn');
  boostButton.classList.remove('hidden');
  boostButton.addEventListener('click', () => {
    if (state.boostUntil > Date.now() && state.boostType === 'all') {
      toast('Усиление x2 уже активно!');
      return;
    }
    platform.showRewardedAd({
      onRewarded() {
        setBoost(state, 'all', 2, 120_000);
        audio.reward();
        toast('⚡ x2 ко ВСЕМУ доходу на 2 минуты!', 3000);
        commit();
      },
      onError,
    });
  });
}
