import { $ } from './dom.js';

const MAX_PARTICLES = 150;

let toastTimer = null;
export function toast(msg, ms = 2200) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}
export function shakeEl(el) {
  if (!el) return;
  el.animate([
    { transform: 'translateX(0)' }, { transform: 'translateX(-5px)' },
    { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' },
    { transform: 'translateX(0)' },
  ], { duration: 250 });
}

let shakeTimeout = null;
export function screenShake(level) {
  const app = $('app');
  if (!app) return;
  app.classList.remove('shake-s','shake-m','shake-l');
  if (shakeTimeout) clearTimeout(shakeTimeout);
  if (level === 0) { app.classList.add('shake-s'); shakeTimeout = setTimeout(()=>app.classList.remove('shake-s'), 120); }
  else if (level === 1) { app.classList.add('shake-m'); shakeTimeout = setTimeout(()=>app.classList.remove('shake-m'), 180); }
  else { app.classList.add('shake-l'); shakeTimeout = setTimeout(()=>app.classList.remove('shake-l'), 280); }
}
export function flashScreen() {
  const f = $('screenFlash');
  if (!f) return;
  f.classList.remove('crit');
  void f.offsetWidth;
  f.classList.add('crit');
}
export function createRipple(x, y, color) {
  const r = document.createElement('div');
  r.className = 'ripple';
  r.style.left = x + 'px';
  r.style.top = y + 'px';
  if (color) r.style.borderColor = color;
  document.body.appendChild(r);
  setTimeout(() => r.remove(), 570);
}
const REACTION_EMOJIS = ['💯','🔥','⚡','💥','✨','😎','🗿','💎','🚀','⭐','🎉','👑'];
export function createReactionEmoji(x, y) {
  const e = REACTION_EMOJIS[Math.floor(Math.random() * REACTION_EMOJIS.length)];
  const el = document.createElement('div');
  el.className = 'reaction-emoji';
  el.textContent = e;
  el.style.left = (x + (Math.random()-0.5)*70) + 'px';
  el.style.top = (y + (Math.random()-0.5)*40) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}
const COLORS = ['#ff00aa','#00aaff','#aa00ff','#ffdd00','#ff6600','#00ff88','#ffffff'];
export function createParticles(x, y, count) {
  const container = $('particles');
  if (container.childElementCount > MAX_PARTICLES) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
    const dist = 40 + Math.random() * 110;
    const size = 5 + Math.random() * 9;
    p.style.left = x + 'px';
    p.style.top = y + 'px';
    p.style.width = size + 'px';
    p.style.height = size + 'px';
    p.style.background = COLORS[Math.floor(Math.random() * COLORS.length)];
    p.style.boxShadow = '0 0 12px currentColor';
    p.style.setProperty('--dx', (Math.cos(angle) * dist) + 'px');
    p.style.setProperty('--dy', (Math.sin(angle) * dist) + 'px');
    container.appendChild(p);
    setTimeout(() => p.remove(), 720);
  }
}
export function createFloater(x, y, text, size) {
  const container = $('floaters');
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  if (size) el.style.fontSize = size + 'px';
  container.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}
export function createCritText(x, y) {
  const el = document.createElement('div');
  el.className = 'crit-text';
  el.textContent = 'КРИТ!';
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}
