import { createGameState } from './core/state.js';
import { updateStreak } from './core/calendar.js';
import { creditCoins, getPassiveIncome, getPrestigeRequirement } from './core/economy.js';
import { formatNum } from './core/format.js';
import { MUSIC_TRACKS } from './data/music.js';
import { createJourney } from './features/journey.js';
import { createAdRewards } from './features/ad-rewards.js';
import { createAchievements } from './features/achievements.js';
import { createBosses } from './features/bosses.js';
import { createClicker } from './features/clicker.js';
import { createEvents } from './features/events.js';
import { createPrestige } from './features/prestige.js';
import { createQuests } from './features/quests.js';
import { createRewards } from './features/rewards.js';
import { createRubyShop } from './features/ruby-shop.js';
import { audio, musicPlayer } from './services/audio.js';
import { createSaveStore } from './services/save.js';
import { createYandexPlatform } from './services/yandex.js';
import { $ } from './ui/dom.js';
import { toast } from './ui/effects.js';
import { hasOpenModal, showModal } from './ui/modal.js';
import { renderBoost, renderHud } from './ui/hud.js';
import { createShop } from './ui/shop.js';

async function boot() {
  const state = createGameState();
  const platform = createYandexPlatform();
  const saves = createSaveStore({ state, getPlayer: platform.getPlayer });
  let sdkPaused = false;
  let adPaused = false;
  let pageHidden = false;
  let wasSuspended;
  let ready = false;
  let lastPlayingMusic = null;

  const achievements = createAchievements({ state, commit });
  const quests = createQuests({ state, commit });
  const prestige = createPrestige({ state, commit });
  const rubyShop = createRubyShop({ state, commit });
  const shop = createShop({ state, commit, incrementQuestProgress: quests.incrementQuestProgress });
  const clicker = createClicker({
    state, commit, isPaused,
    incrementQuestProgress: quests.incrementQuestProgress,
    setQuestProgress: quests.setQuestProgress,
  });
  const events = createEvents({ state, commit, isPaused, incrementQuestProgress: quests.incrementQuestProgress });
  const bosses = createBosses({ state, commit, isPaused });
  const rewards = createRewards({ state, commit, isPaused, platform });

  const journey = createJourney({ state, commit, openTab: shop.switchTab });
  const ads = createAdRewards({ state, platform, commit });

  function isSuspended() { return sdkPaused || adPaused || pageHidden || document.hidden; }
  function isPaused() { return isSuspended() || hasOpenModal(); }

  function syncPause() {
    if (!ready) return;
    const suspended = isSuspended();
    const paused = isPaused();
    $('app').inert = paused;
    platform.setPlaying(!paused);
    if (suspended === wasSuspended) return;
    wasSuspended = suspended;
    audio.setPaused(suspended);
    if (suspended) {
      musicPlayer.stop();
      saves.flush();
    } else {
      const track = MUSIC_TRACKS.find(item => item.id === state.currentMusic);
      if (track && state.soundOn) musicPlayer.play(track);
    }
  }

  function render() {
    renderHud(state);
    shop.updateTabStates();
    rewards.updateDailyBtn();
    prestige.updatePrestigeBtn();
    achievements.updateAchBtn();
    quests.updateQuestsBadge();
    journey.render();
    ads.render();
  }

  function commit() {
    render();
    saves.schedule();
  }

  function renderSoundButton() {
    const button = $('soundBtn');
    button.textContent = state.soundOn ? '🔊' : '🔇';
    button.classList.toggle('off', !state.soundOn);
    audio.enabled = state.soundOn;
  }

  function bindControls() {
    $('soundBtn').addEventListener('click', () => {
      state.soundOn = !state.soundOn;
      renderSoundButton();
      if (state.soundOn) {
        audio.buy();
        if (state.ownedMusic.includes(lastPlayingMusic)) shop.playMusicTrack(lastPlayingMusic);
        lastPlayingMusic = null;
      } else if (state.currentMusic) {
        lastPlayingMusic = state.currentMusic;
        musicPlayer.stop();
        state.currentMusic = null;
      }
      commit();
    });
    $('dailyBtn').addEventListener('click', () => {
      if (rewards.canClaimDaily()) rewards.showDailyModal();
      else toast('Награда завтра!');
    });
    $('prestigeBtn').addEventListener('click', () => {
      if (prestige.canPrestige()) prestige.showPrestigeModal();
      else toast(`Нужно ${formatNum(getPrestigeRequirement(state) - state.totalCoins)} 🪙 до престижа`);
    });
    $('achBtn').addEventListener('click', achievements.showAchievementsModal);
    $('questsBtn').addEventListener('click', quests.showQuestsModal);
    $('rubyBtn').addEventListener('click', rubyShop.showRubyShopModal);
    shop.bind();
    clicker.bind();
    $('helpBtn').addEventListener('click', () => showModal({
      title: 'Как играть',
      html: '<ol class="help-list"><li>Нажимай на мем или используй Enter, когда он в фокусе.</li><li>Покупай улучшения. Боты приносят монеты сами.</li><li>Выполняй цели «Пути мема», собирай мемы и готовься к боссам.</li><li>Возвращайся за ежедневной наградой. Реклама только по желанию.</li></ol>',
      buttons: [{ label: 'Понятно', primary: true }],
    }));
  }

  await platform.connect({
    onPause() { sdkPaused = true; syncPause(); },
    onResume() { sdkPaused = false; syncPause(); },
    onAdChange(active) { adPaused = active; syncPause(); },
  });
  await saves.load();

  updateStreak(state);
  shop.switchTab('upgrades');
  shop.syncMemeEmoji();
  renderSoundButton();
  render();
  rewards.updateBgProgressUI();
  bindControls();
  // Credit offline income once before timers or pagehide can update the last-seen marker.
  rewards.applyOfflineEarnings();
  ready = true;
  document.addEventListener('game-dialog-change', syncPause);
  platform.ready();
  syncPause();

  const passiveTickMs = 100;
  setInterval(() => {
    if (isPaused() || state.cps <= 0) return;
    creditCoins(state, getPassiveIncome(state, passiveTickMs / 1000));
    quests.setQuestProgress('coins', state.totalCoins);
    commit();
  }, passiveTickMs);
  setInterval(() => { renderBoost(state); rewards.updateDailyBtn(); }, 500);
  rewards.startBgRewardLoop();
  bosses.startBossTimer();
  if (!state.bossNextAt) bosses.scheduleBoss();
  events.scheduleEvent();
  events.scheduleGoldenMeme();
  setInterval(() => {
    events.maybeSpawnEvent();
    if (!hasOpenModal() && bosses.shouldSpawnBoss()) bosses.spawnBoss();
  }, 5000);

  window.addEventListener('beforeunload', saves.flush);
  window.addEventListener('pagehide', () => { pageHidden = true; syncPause(); });
  window.addEventListener('pageshow', () => { pageHidden = false; syncPause(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      updateStreak(state);
      render();
    }
    syncPause();
  });
  document.addEventListener('pointerdown', () => audio.init(), { once: true });
}

boot().catch(error => {
  console.error('Game startup failed:', error);
  $('app').inert = true;
  $('startupError').hidden = false;
});
