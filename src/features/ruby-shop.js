import { formatNum } from '../core/format.js';
import { audio } from '../services/audio.js';
import { showModal, closeModal } from '../ui/modal.js';
import { creditCoins, setBoost } from '../core/economy.js';
import { CHEST_RARITIES, RUBY_SHOP } from '../data/encounters.js';
import { createParticles, createRipple, toast } from '../ui/effects.js';

export function createRubyShop({ state, commit }) {
  function openChest(forceRarity) {
    let rarity;
    if (forceRarity) rarity = CHEST_RARITIES.find(r => r.id === forceRarity);
    else {
      const roll = Math.random();
      let acc = 0;
      for (const r of CHEST_RARITIES) { acc += r.chance; if (roll <= acc) { rarity = r; break; } }
      if (!rarity) rarity = CHEST_RARITIES[0];
    }
    state.chestsOpened = (state.chestsOpened || 0) + 1;
    const baseReward = Math.max(500, Math.floor(state.clickPower * 30 + state.cps * 30));
    const coins = Math.floor(baseReward * rarity.mult);
    let html = '<div class="chest-reward rarity-' + rarity.id + '">' +
      '<div class="chest-reward-icon">' + rarity.emoji + '</div>' +
      '<div class="chest-reward-info">' +
        '<div class="chest-reward-name">' + rarity.name + ' сундук!</div>' +
        '<div class="chest-reward-desc">+' + formatNum(coins) + ' 🪙</div>' +
      '</div>' +
    '</div>';
    const bonusRoll = Math.random();
    if (bonusRoll < 0.15 && rarity.id !== 'common') {
      html += '<div style="padding:10px;text-align:center;font-size:13px;color:var(--green);font-weight:800">💎 +1 рубин!</div>';
      state.rubies = (state.rubies || 0) + 1;
    } else if (bonusRoll < 0.25 && rarity.id === 'legendary') {
      html += '<div style="padding:10px;text-align:center;font-size:13px;color:var(--gold);font-weight:800">🌟 ×2 к монетам!</div>';
      state.coins += coins;
    } else if (bonusRoll < 0.35 && rarity.id === 'epic') {
      html += '<div style="padding:10px;text-align:center;font-size:13px;color:var(--pink);font-weight:800">⚡ x2 /сек на 60 сек!</div>';
      setBoost(state, 'cps', 2, 60000);
    }
    creditCoins(state, coins);
    audio.reward(); audio.achievement();
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    createParticles(cx, cy, 20);
    createRipple(cx, cy, rarity.color);
    showModal({ title: rarity.emoji + ' Сундук открыт!', html, buttons: [{ label: 'Круто!', primary: true }] });
    commit();
  }

  function showRubyShopModal() {
    let html = '<div class="ruby-balance"><span class="ruby-ico">💎</span> Рубины: <span style="color:var(--gold)">' + (state.rubies || 0) + '</span></div>';
    html += '<div style="font-size:11px;color:rgba(255,255,255,.55);margin-bottom:10px;text-align:center">Рубины дают за квесты, боссов, сундуки и престиж</div>';
    RUBY_SHOP.forEach(item => {
      const canBuy = (state.rubies || 0) >= item.cost;
      html += '<button class="ruby-shop-item ' + (canBuy ? 'can-buy' : '') + '" data-ruby="' + item.id + '">' +
        '<div class="item-icon" style="font-size:26px">' + item.emoji + '</div>' +
        '<div class="item-info"><div class="item-name">' + item.name + '</div><div class="item-desc">' + item.desc + '</div></div>' +
        '<div class="item-action" style="color:' + (canBuy ? 'var(--blue)' : 'var(--gold)') + '">💎 ' + item.cost + '</div>' +
      '</button>';
    });
    const dialog = showModal({ title: '💎 Магазин рубинов', html, buttons: [{ label: 'Закрыть', primary: true }] });
    dialog.querySelectorAll('[data-ruby]').forEach(el => {
      el.addEventListener('click', () => buyRubyItem(el.dataset.ruby));
    });
  }
  function buyRubyItem(id) {
    const item = RUBY_SHOP.find(x => x.id === id);
    if (!item || (state.rubies || 0) < item.cost) { audio.error(); return; }
    state.rubies -= item.cost;
    if (item.action === 'boostClick') { setBoost(state, 'click', 3, 300000); toast('💪 x3 клик на 5 минут!', 3000); }
    else if (item.action === 'boostCps') { setBoost(state, 'cps', 3, 300000); toast('⚡ x3 /сек на 5 минут!', 3000); }
    else if (item.action === 'boostAll') { setBoost(state, 'all', 2, 600000); toast('🌟 x2 ко всему на 10 минут!', 3000); }
    else if (item.action === 'chestRare') { closeModal(); openChest('rare'); return; }
    else if (item.action === 'chestEpic') { closeModal(); openChest('epic'); return; }
    else if (item.action === 'chestLeg') { closeModal(); openChest('legendary'); return; }
    audio.buy();
    commit();
    showRubyShopModal();
  }

  return { showRubyShopModal };
}
