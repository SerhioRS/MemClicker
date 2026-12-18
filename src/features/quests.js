import { $, escapeHtml } from '../ui/dom.js';
import { formatNum } from '../core/format.js';
import { audio } from '../services/audio.js';
import { showModal } from '../ui/modal.js';
import { getDateKey } from '../core/calendar.js';
import { QUEST_TEMPLATES } from '../data/quests.js';
import { createParticles, createRipple, toast } from '../ui/effects.js';
import { creditCoins } from '../core/economy.js';

export function createQuests({ state, commit }) {
  function generateDailyQuests() {
    const pool = QUEST_TEMPLATES.slice();
    const result = [];
    for (let i = 0; i < 3; i++) {
      if (pool.length === 0) break;
      const idx = Math.floor(Math.random() * pool.length);
      const q = pool.splice(idx, 1)[0];
      result.push({
        id: q.type + '_' + q.target + '_' + Date.now() + '_' + i,
        type: q.type, target: q.target, reward: q.reward, name: q.name, desc: q.desc, emoji: q.emoji,
        progress: 0, claimed: false,
      });
    }
    return result;
  }
  function ensureQuests() {
    const today = getDateKey();
    if (!state.quests || state.quests.date !== today) {
      state.quests = { date: today, list: generateDailyQuests() };
    }
  }
  function incrementQuestProgress(type, amount) {
    ensureQuests();
    if (!state.quests.list) return;
    state.quests.list.forEach(q => {
      if (q.claimed) return;
      if (q.type === type) q.progress = Math.min(q.target, (q.progress || 0) + amount);
    });
  }
  function setQuestProgress(type, value) {
    ensureQuests();
    if (!state.quests.list) return;
    state.quests.list.forEach(q => {
      if (q.claimed) return;
      if (q.type === type && value > (q.progress || 0)) q.progress = Math.min(q.target, value);
    });
  }
  function isQuestComplete(q) { return (q.progress || 0) >= q.target; }
  function countClaimableQuests() { ensureQuests(); if (!state.quests.list) return 0; return state.quests.list.filter(q => isQuestComplete(q) && !q.claimed).length; }
  function updateQuestsBadge() {
    const btn = $('questsBtn');
    if (btn) btn.classList.toggle('claimable', countClaimableQuests() > 0);
  }
  function claimQuest(id) {
    ensureQuests();
    const q = state.quests.list.find(x => x.id === id);
    if (!q || !isQuestComplete(q) || q.claimed) return;
    q.claimed = true;
    state.totalQuestsDone++;
    if (q.reward.coins) { creditCoins(state, q.reward.coins); }
    if (q.reward.rubies) state.rubies = (state.rubies || 0) + q.reward.rubies;
    audio.achievement();
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    createRipple(cx, cy, '#ffdd00');
    createParticles(cx, cy, 15);
    toast('📜 ' + q.name + '! 🪙+' + formatNum(q.reward.coins) + (q.reward.rubies ? ' 💎+' + q.reward.rubies : ''), 2500);
    commit();
  }
  function showQuestsModal() {
    ensureQuests();
    const list = state.quests.list || [];
    let html = '<div style="font-size:11px;color:rgba(255,255,255,.5);margin-bottom:10px;text-align:center">Ежедневные задания — сбрасываются в полночь</div>';
    list.forEach(q => {
      const complete = isQuestComplete(q);
      const pct = Math.min(100, Math.floor((q.progress || 0) / q.target * 100));
      const claimable = complete && !q.claimed;
      html += '<div class="quest-card ' + (claimable ? 'complete' : '') + ' ' + (q.claimed ? 'claimed' : '') + '" data-quest="' + escapeHtml(q.id) + '">' +
        '<div class="quest-header">' +
          '<span style="font-size:20px">' + q.emoji + '</span>' +
          '<span class="quest-title">' + q.name + '</span>' +
          '<span class="quest-reward">🪙 ' + formatNum(q.reward.coins) + (q.reward.rubies ? ' 💎 ' + q.reward.rubies : '') + '</span>' +
        '</div>' +
        '<div class="quest-progress-bar"><div class="quest-progress-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="quest-progress-text">' + q.desc + ' · ' + formatNum(Math.min(q.progress || 0, q.target)) + ' / ' + formatNum(q.target) + (q.claimed ? ' ✓' : (claimable ? ' — Забрать!' : '')) + '</div>' +
      '</div>';
    });
    const dialog = showModal({ title: '📜 Ежедневные квесты', html, buttons: [{ label: 'Закрыть', primary: true }] });
    dialog.querySelectorAll('[data-quest]').forEach(el => {
      const id = el.dataset.quest;
      const q = (state.quests.list || []).find(x => x.id === id);
      if (q && isQuestComplete(q) && !q.claimed) el.addEventListener('click', () => { claimQuest(id); showQuestsModal(); });
    });
  }

  return { ensureQuests, incrementQuestProgress, setQuestProgress, updateQuestsBadge, showQuestsModal };
}
