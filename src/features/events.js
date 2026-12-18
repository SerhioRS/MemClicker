import { $ } from '../ui/dom.js';
import { formatNum } from '../core/format.js';
import { audio } from '../services/audio.js';
import { creditCoins, setBoost } from '../core/economy.js';
import { EVENT_TYPES } from '../data/encounters.js';
import { UNLOCKABLE_MEMES } from '../data/shop.js';
import { createFloater, createRipple, toast } from '../ui/effects.js';

export function createEvents({ state, commit, isPaused, incrementQuestProgress }) {
  const EVENT_MIN_MS = 2 * 60 * 1000;
  const EVENT_MAX_MS = 5 * 60 * 1000;
  let eventEndTimer = null;
  let goldenMemeTimer = null;

  function scheduleEvent() {
    if (!state.eventNextAt) state.eventNextAt = Date.now() + EVENT_MIN_MS + Math.random() * (EVENT_MAX_MS - EVENT_MIN_MS);
  }
  function maybeSpawnEvent() {
    if (state.eventUntil > Date.now()) return;
    if (!state.eventNextAt) { scheduleEvent(); return; }
    if (Date.now() < state.eventNextAt) return;
    if (isPaused() || document.hidden) return;
    const evt = EVENT_TYPES[Math.floor(Math.random() * EVENT_TYPES.length)];
    startEvent(evt);
  }
  function startEvent(evt) {
    state.eventType = evt.id;
    state.eventUntil = Date.now() + evt.duration;
    state.eventNextAt = Date.now() + EVENT_MIN_MS + Math.random() * (EVENT_MAX_MS - EVENT_MIN_MS);
    const banner = $('eventBanner');
    if (banner) { banner.textContent = evt.name; banner.classList.add('visible'); }
    audio.achievement();
    if (evt.type === 'click') { setBoost(state, 'click', evt.mult, evt.duration); }
    else if (evt.type === 'cps') { setBoost(state, 'cps', evt.mult, evt.duration); }
    else if (evt.type === 'golden') { for (let i = 0; i < 3; i++) setTimeout(() => spawnGoldenMeme(), i * 300); }
    else if (evt.type === 'crit') state.critBoostUntil = Date.now() + evt.duration;
    if (eventEndTimer) clearTimeout(eventEndTimer);
    eventEndTimer = setTimeout(() => {
      const b = $('eventBanner');
      if (b) b.classList.remove('visible');
      state.eventType = null;
    }, evt.duration);
    toast(evt.name + ' начался!', 3000);
  }

  const GOLDEN_MIN_MS = 45000, GOLDEN_MAX_MS = 90000, GOLDEN_LIFETIME_MS = 12000;
  function scheduleGoldenMeme() {
    clearTimeout(goldenMemeTimer);
    goldenMemeTimer = setTimeout(spawnGoldenMeme, GOLDEN_MIN_MS + Math.random() * (GOLDEN_MAX_MS - GOLDEN_MIN_MS));
  }
  function spawnGoldenMeme() {
    if (isPaused() || document.hidden) { scheduleGoldenMeme(); return; }
    const existing = document.querySelector('.golden-meme');
    if (existing) existing.remove();
    const meme = UNLOCKABLE_MEMES.find(m => m.id === state.equippedMeme);
    const emoji = meme ? meme.emoji : '🗿';
    const el = document.createElement('div');
    el.className = 'golden-meme';
    el.textContent = emoji;
    const padX = 60, padTop = 120, padBottom = 230;
    const w = window.innerWidth, h = window.innerHeight;
    const x = padX + Math.random() * Math.max(50, w - padX * 2);
    const y = padTop + Math.random() * Math.max(50, h - padTop - padBottom);
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    document.body.appendChild(el);
    let collected = false;
    const handleClick = (e) => {
      if (collected) return;
      collected = true;
      e.preventDefault(); e.stopPropagation();
      grantGoldenReward(x, y);
      el.classList.add('collected');
      setTimeout(() => el.remove(), 320);
      clearTimeout(expireTimer);
    };
    el.addEventListener('pointerdown', handleClick);
    const expireTimer = setTimeout(() => {
      if (collected) return;
      el.classList.add('expired');
      setTimeout(() => el.remove(), 320);
    }, GOLDEN_LIFETIME_MS);
    scheduleGoldenMeme();
  }
  function grantGoldenReward(x, y) {
    const roll = Math.random();
    audio.reward();
    const hasActiveBoost = state.boostUntil > Date.now() && state.boostMultiplier > 1;
    if (roll < 0.4 || hasActiveBoost) {
      const bonus = Math.max(200, Math.floor(state.clickPower * 50 + state.cps * 30 + state.coins * 0.05));
      creditCoins(state, bonus);
      createFloater(x, y, '+' + formatNum(bonus), 30);
      createRipple(x, y, '#ffdd00');
      toast('🌟 Золотой мем: +' + formatNum(bonus) + ' монет!', 2500);
    } else if (roll < 0.7) {
      setBoost(state, 'click', 7, 30000);
      toast('💎 x7 к клику на 30 сек!', 2500);
    } else {
      setBoost(state, 'cps', 7, 30000);
      toast('⚡ x7 к доходу на 30 сек!', 2500);
    }
    incrementQuestProgress('golden', 1);
    commit();
  }

  return { scheduleEvent, maybeSpawnEvent, scheduleGoldenMeme };
}
