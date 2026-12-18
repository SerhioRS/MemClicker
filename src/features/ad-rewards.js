import { getAdOffer } from '../core/ad-offers.js';
import { creditCoins, setBoost } from '../core/economy.js';
import { formatNum } from '../core/format.js';
import { audio } from '../services/audio.js';
import { $ } from '../ui/dom.js';
import { toast } from '../ui/effects.js';
import { closeModal, setModalBusy, showModal } from '../ui/modal.js';

export function createAdRewards({ state, platform, commit }) {
  const button = $('bonusBtn');
  function render() {
    button.hidden = !platform.hasAds() || !getAdOffer(state).unlocked;
  }

  function showOffers() {
    const offer = getAdOffer(state);
    const seconds = Math.ceil(offer.waitMs / 1000);
    const wait = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    const buttons = offer.waitMs ? [] : [
      { label: `Смотреть рекламу · +${formatNum(offer.coins)} 🪙`, primary: true, close: false, action: () => redeem('coins', dialog) },
      { label: offer.canBoost ? 'Смотреть рекламу · x2 на 2 мин' : 'Усиление уже активно', disabled: !offer.canBoost, close: false, action: () => redeem('boost', dialog) },
    ];
    buttons.push({ label: 'Продолжить игру' });
    const dialog = showModal({
      title: '▶ Бонусы за рекламу',
      html: `<p>Выбери награду за добровольный просмотр видео. Без рекламы доступна вся игра.</p>${offer.waitMs ? `<p class="offer-wait">Следующий бонус через ${wait}</p>` : ''}`,
      buttons,
    });
  }

  async function redeem(kind, dialog) {
    const offer = getAdOffer(state);
    if (!offer.unlocked || offer.waitMs || (kind === 'boost' && !offer.canBoost)) return;
    setModalBusy(dialog, true);
    const result = await platform.showRewardedAd();
    setModalBusy(dialog, false);
    if (result !== 'rewarded') {
      toast(result === 'closed' ? 'Видео закрыто. Награда не начислена.' : 'Видео недоступно. Можно продолжить игру.');
      return;
    }
    state.lastBonusAdAt = Date.now();
    if (kind === 'coins') creditCoins(state, offer.coins);
    else setBoost(state, 'all', 2, 120_000);
    closeModal(dialog);
    audio.reward();
    commit();
    toast(kind === 'coins' ? `Бонус: +${formatNum(offer.coins)} 🪙` : '⚡ x2 к кликам и доходу на 2 минуты!');
  }

  button.addEventListener('click', showOffers);
  return { render };
}
