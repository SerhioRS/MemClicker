import { formatNum } from '../core/format.js';
import { audio } from '../services/audio.js';
import { BOSS_TEMPLATES } from '../data/encounters.js';
import { createParticles, createReactionEmoji, createRipple, flashScreen, toast } from '../ui/effects.js';
import { creditCoins } from '../core/economy.js';

export function createBosses({ state, commit, isPaused }) {
  const BOSS_MIN_MS = 4 * 60 * 1000;
  const BOSS_MAX_MS = 7 * 60 * 1000;
  let currentBoss = null;
  let bossTimerInterval = null;
  let lastTick = 0;

  function scheduleBoss() {
    const first = state.bossesKilled === 0 && !state.bossNextAt;
    const min = first ? 90_000 : BOSS_MIN_MS;
    const max = first ? 120_000 : BOSS_MAX_MS;
    state.bossNextAt = Date.now() + min + Math.random() * (max - min);
  }

  function bossDamage() {
    return Math.max(1, Math.round(state.clickPower * 2 + state.cps * 0.5));
  }
  function shouldSpawnBoss() { return Boolean(state.bossNextAt) && Date.now() >= state.bossNextAt; }
  function spawnBoss() {
    if (currentBoss || isPaused() || document.hidden) return;
    const template = BOSS_TEMPLATES[Math.floor(Math.random() * BOSS_TEMPLATES.length)];
    const scaledHp = Math.max(100, Math.floor((state.clickPower * 200 + state.cps * 150) * template.hpMult / 200));
    const baseHp = state.bossesKilled === 0 ? Math.min(scaledHp, bossDamage() * 32) : scaledHp;
    currentBoss = {
      template, maxHp: baseHp, hp: baseHp,
      remainingMs: 30000,
      reward: Math.max(1000, Math.floor(state.clickPower * 500 * template.rewardMult / 10 + state.cps * 200)),
      running: true,
    };
    lastTick = performance.now();
    showBossOverlay();
    audio.error();
    scheduleBoss();
  }
  function showBossOverlay() {
    if (!currentBoss) return;
    closeBossOverlay();
    const b = currentBoss;
    const overlay = document.createElement('div');
    overlay.className = 'boss-overlay';
    overlay.id = 'bossOverlay';
    overlay.innerHTML =
      '<div class="boss-container">' +
        '<div class="boss-title">⚔️ ' + b.template.name + ' ⚔️</div>' +
        '<button type="button" class="boss-meme" id="bossMeme" aria-label="Ударить босса">' + b.template.emoji + '</button>' +
        '<div class="boss-hp">' +
          '<div class="boss-hp-text" id="bossHpText">' + formatNum(b.hp) + ' / ' + formatNum(b.maxHp) + '</div>' +
          '<div class="boss-hp-fill" id="bossHpFill" style="width:100%"></div>' +
        '</div>' +
        '<div class="boss-timer" id="bossTimer">30с</div>' +
        '<div style="font-size:12px;color:rgba(255,255,255,.7);text-align:center">Кликай по боссу! 🪙 ' + formatNum(b.reward) + '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    const memeEl = overlay.querySelector('#bossMeme');
    memeEl.addEventListener('click', hitBoss);
    memeEl.focus();
  }
  function closeBossOverlay() {
    const el = document.getElementById('bossOverlay');
    if (el) {
      el.remove();
      document.getElementById('memeBtn')?.focus();
    }
  }
  function hitBoss() {
    if (isPaused() || !currentBoss || !currentBoss.running) return;
    const damage = bossDamage();
    currentBoss.hp = Math.max(0, currentBoss.hp - damage);
    const memeEl = document.getElementById('bossMeme');
    if (memeEl) { memeEl.classList.remove('hit'); void memeEl.offsetWidth; memeEl.classList.add('hit'); }
    const fill = document.getElementById('bossHpFill');
    const text = document.getElementById('bossHpText');
    if (fill) fill.style.width = (currentBoss.hp / currentBoss.maxHp * 100) + '%';
    if (text) text.textContent = formatNum(currentBoss.hp) + ' / ' + formatNum(currentBoss.maxHp);
    if (state.soundOn) audio.crit();
    if (currentBoss.hp <= 0) killBoss();
  }
  function killBoss() {
    if (!currentBoss || !currentBoss.running) return;
    currentBoss.running = false;
    const reward = currentBoss.reward;
    creditCoins(state, reward);
    state.bossesKilled = (state.bossesKilled || 0) + 1;
    const rubyDrop = Math.random() < 0.5 ? 1 : 0;
    if (rubyDrop) state.rubies = (state.rubies || 0) + 1;
    audio.reward();
    audio.achievement();
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    for (let i = 0; i < 4; i++) setTimeout(() => createRipple(cx, cy, i % 2 === 0 ? '#ffdd00' : '#ff0066'), i * 80);
    createParticles(cx, cy, 30);
    for (let i = 0; i < 6; i++) setTimeout(() => createReactionEmoji(cx, cy), i * 80);
    flashScreen();
    currentBoss = null;
    closeBossOverlay();
    toast('⚔️ Босс побеждён! 🪙+' + formatNum(reward) + (rubyDrop ? ' 💎+1' : ''), 3500);
    commit();
  }
  function bossTimeout() {
    if (!currentBoss || !currentBoss.running) return;
    currentBoss.running = false;
    currentBoss = null;
    closeBossOverlay();
    toast('⏰ Босс сбежал!', 2000);
  }
  function startBossTimer() {
    if (bossTimerInterval) clearInterval(bossTimerInterval);
    bossTimerInterval = setInterval(() => {
      if (!currentBoss || !currentBoss.running) return;
      const now = performance.now();
      const elapsed = Math.min(now - lastTick, 500);
      lastTick = now;
      if (isPaused()) return;
      currentBoss.remainingMs -= elapsed;
      const left = Math.max(0, Math.ceil(currentBoss.remainingMs / 1000));
      const timerEl = document.getElementById('bossTimer');
      if (timerEl) { timerEl.textContent = left + 'с'; timerEl.classList.toggle('urgent', left <= 10); }
      if (left <= 0) bossTimeout();
    }, 200);
  }

  return { scheduleBoss, shouldSpawnBoss, spawnBoss, startBossTimer };
}
