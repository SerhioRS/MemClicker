import { expireBoost } from '../core/economy.js';
import { formatNum } from '../core/format.js';
import { $ } from './dom.js';

export function renderHud(state) {
  $('coins').textContent = formatNum(state.coins);
  $('cps').textContent = formatNum(state.cps);
  $('clickPowerInfo').textContent = formatNum(state.clickPower);
  const streak = $('streakBadge');
  streak.textContent = `🔥 ${state.streakDays} дн.`;
  streak.classList.toggle('hidden', state.streakDays === 0);
}

export function renderBoost(state, now = Date.now()) {
  expireBoost(state, now);
  const badge = $('boostBadge');
  const active = state.boostUntil > now && state.boostMultiplier > 1;
  badge.classList.toggle('visible', active);
  if (!active) return;
  const left = Math.ceil((state.boostUntil - now) / 1000);
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const label = {
    all: ['⚡', 'ко всему'],
    click: ['💎', 'клик'],
    cps: ['⚡', 'доход'],
  }[state.boostType];
  badge.textContent = `${label[0]} x${state.boostMultiplier} ${label[1]} · ${time}`;
}
