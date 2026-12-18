import { $ } from '../ui/dom.js';
import { formatNum } from '../core/format.js';
import { audio } from '../services/audio.js';
import { getAdOffer } from '../core/ad-offers.js';
import { DAY_MS } from '../core/calendar.js';
import { showModal, closeModal, setModalBusy } from '../ui/modal.js';
import { DAILY_REWARDS } from '../data/progress.js';
import { calculateOfflineEarnings, creditCoins } from '../core/economy.js';
import { createFloater, toast } from '../ui/effects.js';

export function createRewards({ state, commit, isPaused, platform }) {
  const BG_REWARD_INTERVAL = 30000;
  const BG_REWARD_MULT = 5;

  let bgRewardInterval = null;
  function startBgRewardLoop() {
    if (bgRewardInterval) clearInterval(bgRewardInterval);
    bgRewardInterval = setInterval(() => {
      if (isPaused() || document.hidden) return;
      state.bgProgress += 1000 / BG_REWARD_INTERVAL;
      if (state.bgProgress >= 1 - 1e-9) { state.bgProgress = 0; grantBgReward(); }
      updateBgProgressUI();
    }, 1000);
  }
  function updateBgProgressUI() {
    const bar = $('bgProgress');
    if (bar) bar.style.width = (state.bgProgress * 100) + '%';
  }
  function grantBgReward() {
    const reward = Math.max(50, Math.floor((state.clickPower * 3 + state.cps * 5) * BG_REWARD_MULT));
    creditCoins(state, reward);
    audio.bgReward();
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2 - 80;
    createFloater(cx, cy, '⏳ +' + formatNum(reward), 22);
    commit();
  }

  function getDailyRewardAmount(idx) {
    const base = DAILY_REWARDS[idx % 7].coins;
    const scale = Math.max(1, (state.clickPower * 0.5 + state.cps * 20) / 100);
    return Math.floor(base * Math.min(50, scale));
  }
  function canClaimDaily() { if (!state.lastDailyClaim) return true; return Date.now() - state.lastDailyClaim >= DAY_MS; }
  function updateDailyBtn() { const btn = $('dailyBtn'); if (btn) btn.classList.toggle('hidden', !canClaimDaily()); }
  function showDailyModal() {
    const today = state.dailyStreak % 7;
    let html = '<div class="daily-grid">';
    for (let i = 0; i < 7; i++) {
      const r = DAILY_REWARDS[i];
      const claimed = i < today, current = i === today;
      const amount = getDailyRewardAmount(i);
      html += '<div class="daily-day ' + (current ? 'current' : '') + ' ' + (claimed ? 'claimed' : '') + '"><div class="daily-day-emoji">' + r.emoji + '</div><div class="daily-day-label">День ' + (i + 1) + '</div><div class="daily-day-reward">' + formatNum(amount) + '</div></div>';
    }
    html += '</div>';
    const reward = getDailyRewardAmount(today);
    html += '<div style="text-align:center;margin-top:10px;font-weight:800">Награда сегодня: 🪙 ' + formatNum(reward) + '</div>';
    const hasAds = platform.hasAds();
    const buttons = [];
    buttons.push({ label: '🎁 Забрать без рекламы', primary: true, action: () => claimDailyReward(reward) });
    if (hasAds && getAdOffer(state).unlocked) {
      buttons.push({ label: '📺 Смотреть рекламу · награда x2', close: false, action: () => claimDailyWithAd(reward, dialog) });
    }
    buttons.push({ label: 'Позже' });
    const dialog = showModal({ title: '🎁 Ежедневная награда', html, buttons });
  }

  function claimDailyReward(reward, doubled = false) {
    if (!canClaimDaily()) return;
    const amount = doubled ? reward * 2 : reward;
    creditCoins(state, amount);
    state.dailyStreak++;
    state.lastDailyClaim = Date.now();
    audio.reward();
    toast(`🎁 ${doubled ? 'x2 Награда' : 'Награда'}: +${formatNum(amount)} монет!`);
    commit();
  }

  async function claimDailyWithAd(reward, dialog) {
    if (!canClaimDaily()) return;
    setModalBusy(dialog, true);
    const result = await platform.showRewardedAd();
    setModalBusy(dialog, false);
    if (result === 'rewarded') {
      claimDailyReward(reward, true);
      closeModal(dialog);
    } else {
      toast('Видео не завершено. Обычная награда всё ещё доступна.');
    }
  }

  function applyOfflineEarnings() {
    const earnings = calculateOfflineEarnings(state);
    if (!earnings) return false;
    const { coins, durationMs } = earnings;
    creditCoins(state, coins);
    const hours = Math.floor(durationMs / 3600000), mins = Math.floor((durationMs % 3600000) / 60000);
    const timeStr = hours > 0 ? (hours + 'ч ' + mins + 'м') : (mins + ' мин');
    showModal({
      title: '💤 С возвращением!',
      html: '<div style="font-size:44px;margin:10px 0">🪙</div><div style="font-size:26px;font-weight:900;color:var(--gold);margin-bottom:10px">+' + formatNum(coins) + '</div><div>Вы отсутствовали: <b>' + timeStr + '</b></div><div style="margin-top:8px;font-size:11px;color:rgba(255,255,255,.5)">Пассивный доход 25% (макс. 2 часа)</div>',
      buttons: [{ label: 'Продолжить', primary: true }]
    });
    commit();
    return true;
  }

  return { startBgRewardLoop, updateBgProgressUI, canClaimDaily, updateDailyBtn, showDailyModal, applyOfflineEarnings };
}
