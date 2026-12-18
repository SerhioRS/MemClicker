import { $ } from '../ui/dom.js';
import { audio } from '../services/audio.js';
import { showModal, closeModal } from '../ui/modal.js';
import { getPrestigeRequirement, getPrestigeMultiplier, resetForPrestige } from '../core/economy.js';
import { createParticles, createReactionEmoji, createRipple, toast } from '../ui/effects.js';

export function createPrestige({ state, commit }) {
  function canPrestige() { return state.totalCoins >= getPrestigeRequirement(state); }
  function updatePrestigeBtn() {
    const btn = $('prestigeBtn');
    if (btn) btn.classList.toggle('hidden', !canPrestige());
    const badge = $('prestigeBadge');
    if (badge) {
      if (state.prestigeLevel > 0) { badge.textContent = '×' + getPrestigeMultiplier(state.prestigeLevel).toFixed(2); badge.classList.remove('hidden'); }
      else badge.classList.add('hidden');
    }
  }
  function doPrestige() {
    if (!resetForPrestige(state)) return;
    audio.reward();
    createPrestigeEffect();
    toast('🌟 Престиж ' + state.prestigeLevel + '! ×' + getPrestigeMultiplier(state.prestigeLevel).toFixed(2) + ' 💎+5', 3500);
    commit(); closeModal();
  }
  function showPrestigeModal() {
    const next = state.prestigeLevel + 1;
    const mult = getPrestigeMultiplier(state.prestigeLevel);
    const nextMult = getPrestigeMultiplier(next);
    showModal({
      title: '🌟 Престиж',
      html:
        '<div style="font-size:44px;margin:8px 0">🌟</div>' +
        '<div style="font-weight:800;margin-bottom:6px">Уровень: ' + state.prestigeLevel + '</div>' +
        '<div style="color:var(--gold);font-weight:900;font-size:20px;margin-bottom:12px">Множитель: ×' + mult.toFixed(2) + '</div>' +
        '<div style="font-size:12px;line-height:1.7;color:rgba(255,255,255,0.75)">' +
          '<div>❌ Сбросится: 🪙 монеты, ⚡ апгрейды</div>' +
          '<div>✅ Останется: 🗿 мемы, 🔊 звуки, 🎵 музыка, 🏆 достижения</div>' +
          '<div style="margin-top:8px;color:var(--blue);font-weight:800">💎 +5 рубинов</div>' +
          '<div style="margin-top:4px;color:var(--green);font-weight:800">Следующий: ×' + nextMult.toFixed(2) + '</div>' +
        '</div>',
      buttons: [{ label: '🌟 Престиж!', primary: true, action: () => doPrestige() }, { label: 'Отмена' }]
    });
  }
  function createPrestigeEffect() {
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    for (let i = 0; i < 5; i++) setTimeout(() => createRipple(cx, cy, i % 2 === 0 ? '#ffdd00' : '#ff00aa'), i * 90);
    createParticles(cx, cy, 30);
    for (let i = 0; i < 8; i++) setTimeout(() => createReactionEmoji(cx, cy), i * 100);
  }

  return { canPrestige, updatePrestigeBtn, showPrestigeModal };
}
