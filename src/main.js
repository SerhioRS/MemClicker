import { createGameState } from './core/state.js';
import { updateStreak } from './core/calendar.js';
import { creditCoins, getPassiveIncome, getPrestigeRequirement } from './core/economy.js';
import { formatNum } from './core/format.js';
import { MUSIC_TRACKS } from './data/music.js';
import { bindAdRewards } from './features/ad-rewards.js';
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
import { renderBoost, renderHud } from './ui/hud.js';
import { createShop } from './ui/shop.js';

async function boot() {
  const state = createGameState();
  const platform = createYandexPlatform();
  const saves = createSaveStore({ state, getPlayer: platform.getPlayer });
  let paused = false;
  let ready = false;
  let lastPlayingMusic = null;

  const achievements = createAchievements({ state, commit });
  const quests = createQuests({ state, commit });
  const prestige = createPrestige({ state, commit });
  const rubyShop = createRubyShop({ state, commit });
  const shop = createShop({ state, commit, incrementQuestProgress: quests.incrementQuestProgress });
  const clicker = createClicker({
    state, commit,
    incrementQuestProgress: quests.incrementQuestProgress,
    setQuestProgress: quests.setQuestProgress,
  });
  const events = createEvents({ state, commit, isPaused, incrementQuestProgress: quests.incrementQuestProgress });
  const bosses = createBosses({ state, commit, isPaused });
  const rewards = createRewards({ state, commit, isPaused, platform });

  function isPaused() { return paused; }

  function render() {
    renderHud(state);
    shop.updateTabStates();
    rewards.updateDailyBtn();
    prestige.updatePrestigeBtn();
    achievements.updateAchBtn();
    quests.updateQuestsBadge();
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
    bindAdRewards({ state, platform, commit });
  }

  await platform.connect({
    onPause() {
      paused = true;
      musicPlayer.stop();
      if (ready) saves.flush();
    },
    onResume() {
      paused = false;
      const track = MUSIC_TRACKS.find(item => item.id === state.currentMusic);
      if (track && state.soundOn) musicPlayer.play(track);
    },
  });
  await saves.load();
  ready = true;

  updateStreak(state);
  shop.switchTab('upgrades');
  shop.syncMemeEmoji();
  renderSoundButton();
  render();
  rewards.updateBgProgressUI();
  bindControls();
  platform.start();

  const passiveTickMs = 100;
  setInterval(() => {
    if (paused || state.cps <= 0) return;
    creditCoins(state, getPassiveIncome(state, passiveTickMs / 1000));
    commit();
  }, passiveTickMs);
  setInterval(() => renderBoost(state), 500);
  rewards.startBgRewardLoop();
  bosses.startBossTimer();
  bosses.scheduleBoss();
  events.scheduleEvent();
  events.scheduleGoldenMeme();
  setInterval(() => {
    events.maybeSpawnEvent();
    if (bosses.shouldSpawnBoss()) bosses.spawnBoss();
  }, 5000);

  setTimeout(() => {
    if (!rewards.applyOfflineEarnings() && rewards.canClaimDaily()) {
      setTimeout(() => { if (rewards.canClaimDaily()) rewards.showDailyModal(); }, 500);
    }
  }, 800);

  window.addEventListener('beforeunload', saves.flush);
  window.addEventListener('pagehide', saves.flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saves.flush(); });
  document.addEventListener('pointerdown', () => audio.init(), { once: true });
}

boot().catch(error => console.error('Game startup failed:', error));
