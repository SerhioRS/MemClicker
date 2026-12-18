import { $ } from '../ui/dom.js';
import { formatNum } from '../core/format.js';
import { audio, playClickSound } from '../services/audio.js';
import { getComboMultiplier, isComboExpired, recordClick } from '../core/economy.js';
import { createCritText, createFloater, createParticles, createReactionEmoji, createRipple, flashScreen, screenShake } from '../ui/effects.js';

export function createClicker({ state, commit, isPaused, incrementQuestProgress, setQuestProgress }) {
  function updateComboUI() {
    const display = $('comboDisplay');
    const btn = $('memeBtn');
    const mult = getComboMultiplier(state);
    if (mult > 1) {
      display.textContent = '🔥 КОМБО x' + mult;
      display.classList.add('visible');
      display.classList.remove('bump');
      void display.offsetWidth;
      display.classList.add('bump');
      btn.classList.remove('combo-1','combo-2','combo-3');
      if (mult >= 3) btn.classList.add('combo-3');
      else if (mult >= 2) btn.classList.add('combo-2');
      else btn.classList.add('combo-1');
    } else {
      display.classList.remove('visible');
      btn.classList.remove('combo-1','combo-2','combo-3');
    }
  }

  function bind() {
    setInterval(() => {
      if (state.comboCount > 0 && isComboExpired(state)) {
        state.comboCount = 0;
        updateComboUI();
      }
    }, 200);
    memeBtn.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); onMemeClick(e); });
    // Native button activation from the keyboard or assistive technology.
    memeBtn.addEventListener('click', (e) => { if (e.detail === 0) onMemeClick(e); });
  }

  const memeBtn = $('memeBtn');
  function onMemeClick(e) {
    if (isPaused()) return;
    const { gain, comboMult, isCrit } = recordClick(state);
    incrementQuestProgress('clicks', 1);
    if (isCrit) incrementQuestProgress('crits', 1);
    setQuestProgress('coins', state.totalCoins);
    if (comboMult >= 2) setQuestProgress('combo', 2);
    if (comboMult >= 3) setQuestProgress('combo', 3);

    const rect = memeBtn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const x = (e && e.clientX) || cx, y = (e && e.clientY) || cy;

    if (isCrit) {
      createFloater(cx, cy - 40, 'КРИТ! +' + formatNum(gain), 34);
      createCritText(cx, cy);
      createParticles(cx, cy, 22);
      createRipple(cx, cy, '#ffdd00');
      setTimeout(() => createRipple(cx, cy, '#ff00aa'), 80);
      setTimeout(() => createRipple(cx, cy, '#ffffff'), 160);
      screenShake(2);
      flashScreen();
      if (state.soundOn) audio.crit();
      if (state.soundOn && navigator.vibrate) { try { navigator.vibrate([15, 10, 25]); } catch(err) {} }
      memeBtn.classList.add('flash');
      setTimeout(() => memeBtn.classList.remove('flash'), 300);
    } else {
      createFloater(cx, cy - 20, '+' + formatNum(gain), 24 + Math.min(12, state.comboCount));
      createParticles(x, y, 12);
      createRipple(x, y, comboMult > 1 ? '#ff00aa' : '#aa00ff');
      screenShake(0);
      if (state.soundOn) playClickSound(state.equippedSound);
      if (state.soundOn && navigator.vibrate) { try { navigator.vibrate(6); } catch(err) {} }
    }
    if (Math.random() < 0.12) createReactionEmoji(cx, cy);
    memeBtn.classList.remove('pop');
    void memeBtn.offsetWidth;
    memeBtn.classList.add('pop');
    updateComboUI();
    commit();
  }

  return { bind };
}
