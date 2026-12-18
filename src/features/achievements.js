import { $ } from '../ui/dom.js';
import { formatNum } from '../core/format.js';
import { audio } from '../services/audio.js';
import { showModal } from '../ui/modal.js';
import { ACHIEVEMENTS } from '../data/progress.js';
import { createParticles, createReactionEmoji, createRipple, toast } from '../ui/effects.js';
import { creditCoins } from '../core/economy.js';

export function createAchievements({ state, commit }) {
  function getAchievementProgress(ach) {
    switch(ach.type) {
      case 'clicks': return state.totalClicks;
      case 'totalCoins': return state.totalCoins;
      case 'ownedMemes': return state.ownedMemes.length;
      case 'ownedSounds': return state.ownedSounds.length;
      case 'ownedMusic': return state.ownedMusic.length;
      case 'crits': return state.totalCrits;
      case 'prestigeLevel': return state.prestigeLevel;
      case 'bossesKilled': return state.bossesKilled || 0;
      case 'totalQuestsDone': return state.totalQuestsDone || 0;
      case 'chestsOpened': return state.chestsOpened || 0;
      default: return 0;
    }
  }
  function isAchievementComplete(ach) { return getAchievementProgress(ach) >= ach.target; }
  function isAchievementClaimed(ach) { return !!(state.achievements[ach.id] && state.achievements[ach.id].claimed); }
  function countClaimableAchievements() { return ACHIEVEMENTS.filter(a => isAchievementComplete(a) && !isAchievementClaimed(a)).length; }
  function updateAchBtn() {
    const btn = $('achBtn');
    if (btn) btn.classList.toggle('claimable', countClaimableAchievements() > 0);
  }
  function claimAchievement(id) {
    const ach = ACHIEVEMENTS.find(a => a.id === id);
    if (!ach || !isAchievementComplete(ach) || isAchievementClaimed(ach)) return;
    creditCoins(state, ach.reward);
    state.achievements[id] = { claimed: true };
    audio.achievement();
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    createRipple(cx, cy, '#ffdd00');
    setTimeout(() => createRipple(cx, cy, '#ff00aa'), 100);
    createParticles(cx, cy, 20);
    createReactionEmoji(cx, cy);
    toast('🏆 ' + ach.name + '! +' + formatNum(ach.reward) + ' 🪙', 2500);
    commit();
  }
  function showAchievementsModal() {
    const total = ACHIEVEMENTS.length;
    const completed = ACHIEVEMENTS.filter(a => isAchievementComplete(a)).length;
    const claimed = ACHIEVEMENTS.filter(a => isAchievementClaimed(a)).length;
    let html = '<div class="ach-summary"><span>Выполнено: <span class="progress">' + completed + ' / ' + total + '</span></span><span>Наград: ' + claimed + '</span></div>';
    html += '<div class="ach-bar"><div class="ach-bar-fill" style="width:' + (completed/total*100) + '%"></div></div>';
    html += '<div style="display:flex;flex-direction:column;gap:6px;text-align:left;max-height:55dvh;overflow-y:auto">';
    const sorted = ACHIEVEMENTS.slice().sort((a, b) => {
      const ac = isAchievementClaimed(a) ? 2 : (isAchievementComplete(a) ? 0 : 1);
      const bc = isAchievementClaimed(b) ? 2 : (isAchievementComplete(b) ? 0 : 1);
      return ac - bc;
    });
    sorted.forEach(ach => {
      const complete = isAchievementComplete(ach);
      const claimed = isAchievementClaimed(ach);
      const progress = getAchievementProgress(ach);
      const pct = Math.min(100, Math.floor(progress / ach.target * 100));
      const canClaim = complete && !claimed;
      const classes = [];
      if (claimed) classes.push('completed');
      if (canClaim) classes.push('claimable');
      html += '<div class="item-card ' + classes.join(' ') + '" data-ach="' + ach.id + '" style="cursor:' + (canClaim ? 'pointer' : 'default') + '">' +
        '<div class="item-icon">' + ach.emoji + '</div>' +
        '<div class="item-info">' +
          '<div class="item-name">' + ach.name + '</div>' +
          '<div class="item-desc">' + ach.desc + '</div>' +
          (claimed ? '' : '<div class="ach-progress-row"><div class="ach-progress-line"><div class="ach-progress-line-fill" style="width:' + pct + '%"></div></div><div class="ach-progress-num">' + formatNum(Math.min(progress, ach.target)) + ' / ' + formatNum(ach.target) + '</div></div>') +
        '</div>' +
        '<div class="item-action ' + (claimed ? 'equipped' : (canClaim ? 'claim' : '')) + '">' + (claimed ? '✓' : (canClaim ? 'Забрать' : '🔒')) + '</div>' +
      '</div>';
    });
    html += '</div>';
    const dialog = showModal({ title: '🏆 Достижения', html, buttons: [{ label: 'Закрыть', primary: true }] });
    dialog.querySelectorAll('[data-ach]').forEach(el => {
      const id = el.dataset.ach;
      const ach = ACHIEVEMENTS.find(a => a.id === id);
      if (ach && isAchievementComplete(ach) && !isAchievementClaimed(ach)) {
        el.addEventListener('click', () => { claimAchievement(id); showAchievementsModal(); });
      }
    });
  }

  return { updateAchBtn, showAchievementsModal };
}
