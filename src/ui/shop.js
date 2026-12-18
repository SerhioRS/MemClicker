import { $ } from './dom.js';
import { formatNum } from '../core/format.js';
import { audio, musicPlayer, playSound } from '../services/audio.js';
import { getUpgradeCost, recalculateIncome } from '../core/economy.js';
import { UPGRADES, UNLOCKABLE_MEMES, CLICK_SOUNDS } from '../data/shop.js';
import { MUSIC_TRACKS } from '../data/music.js';
import { toast, shakeEl } from './effects.js';

export function createShop({ state, commit, incrementQuestProgress }) {
  const body = $('tabBody');
  const tabs = document.querySelectorAll('.tab');
  const catalog = {
    upgrades: { items: UPGRADES, purchase: buyUpgrade },
    memes: { items: UNLOCKABLE_MEMES, owned: state => state.ownedMemes, selected: state => state.equippedMeme, label: 'Надеть', purchase: selectMeme },
    sounds: { items: CLICK_SOUNDS, owned: state => state.ownedSounds, selected: state => state.equippedSound, label: 'Выбрать', purchase: selectSound },
    music: { items: MUSIC_TRACKS, owned: state => state.ownedMusic, selected: state => state.currentMusic, label: '▶', purchase: selectMusic },
  };
  let currentTab = 'upgrades';
  let cards = [];
  let memeAnimation;

  function bind() {
    for (const tab of tabs) tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  }

  function switchTab(tabId) {
    currentTab = tabId;
    const { items, purchase } = catalog[tabId];
    for (const tab of tabs) tab.classList.toggle('active', tab.dataset.tab === tabId);
    cards = items.map(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'item-card';
      button.dataset.id = item.id;
      const badge = tabId === 'upgrades' ? '<span class="lvl"></span>' :
        tabId === 'memes' ? `<span class="year-badge">${item.year}</span>` : '';
      // Item markup comes only from the static catalogs.
      button.innerHTML = `<div class="item-icon">${item.emoji}</div>
        <div class="item-info"><div class="item-name">${item.name} ${badge}</div>
        <div class="item-desc">${item.desc || 'Без бонуса'}</div></div>
        <div class="item-action"></div>`;
      button.addEventListener('click', () => purchase(item, button));
      return { item, button, action: button.querySelector('.item-action'), level: button.querySelector('.lvl') };
    });
    body.replaceChildren(...cards.map(card => card.button));
    body.scrollTop = 0;
    updateTabStates();
  }

  function updateTabStates() {
    const { owned, selected, label } = catalog[currentTab];
    const music = currentTab === 'music';
    for (const { item, button, action, level } of cards) {
      const price = level ? getUpgradeCost(state, item) : item.price;
      const isOwned = owned?.(state).includes(item.id) ?? false;
      const isSelected = selected?.(state) === item.id;
      button.classList.toggle('can-buy', !isOwned && state.coins >= price);
      button.classList.toggle('owned', isOwned);
      button.classList.toggle(music ? 'playing' : 'equipped', isSelected);
      if (level) level.textContent = `ур. ${state.upgrades[item.id] || 0}`;
      let style = 'buy';
      let text = `🪙 ${formatNum(price)}`;
      if (isSelected) {
        style = music ? 'playing' : 'equipped';
        text = music ? '⏸' : '✓';
      } else if (isOwned) {
        style = music ? 'play' : 'equip';
        text = label;
      }
      if (action.textContent !== text) action.textContent = text;
      const className = `item-action ${style}`;
      if (action.className !== className) action.className = className;
    }
  }

  function spend(price, button) {
    if (state.coins < price) {
      audio.error();
      shakeEl(button);
      return false;
    }
    state.coins -= price;
    audio.buy();
    button.classList.add('bought');
    setTimeout(() => button.classList.remove('bought'), 400);
    return true;
  }

  function buyUpgrade(item, button) {
    if (!spend(getUpgradeCost(state, item), button)) return;
    state.upgrades[item.id]++;
    incrementQuestProgress('buy', 1);
    recalculateIncome(state);
    commit();
  }

  function selectMeme(item, button) {
    if (state.equippedMeme === item.id) return;
    if (!state.ownedMemes.includes(item.id)) {
      if (!spend(item.price, button)) return;
      state.ownedMemes.push(item.id);
      recalculateIncome(state);
      toast(`🎉 Мем «${item.name}» куплен!`);
    } else audio.buy();
    state.equippedMeme = item.id;
    animateMeme();
    commit();
  }

  function syncMemeEmoji() {
    const meme = UNLOCKABLE_MEMES.find(({ id }) => id === state.equippedMeme);
    $('memeEmoji').textContent = meme?.emoji ?? '🗿';
  }

  function animateMeme() {
    const emoji = $('memeEmoji');
    emoji.style.transform = 'scale(0) rotate(180deg)';
    emoji.style.opacity = '0';
    clearTimeout(memeAnimation);
    memeAnimation = setTimeout(() => {
      syncMemeEmoji();
      emoji.style.transform = 'scale(1) rotate(0deg)';
      emoji.style.opacity = '1';
    }, 200);
  }

  function selectSound(item, button) {
    if (!state.ownedSounds.includes(item.id)) {
      if (!spend(item.price, button)) return;
      state.ownedSounds.push(item.id);
      toast(`🔊 Звук «${item.name}» куплен!`);
    }
    state.equippedSound = item.id;
    commit();
    if (state.soundOn) playSound(item.id);
  }

  function selectMusic(item, button) {
    if (!state.ownedMusic.includes(item.id)) {
      if (!spend(item.price, button)) return;
      state.ownedMusic.push(item.id);
      toast(`🎵 Трек «${item.name}» куплен!`);
      if (!state.soundOn) { commit(); return; }
    }
    if (state.currentMusic !== item.id) {
      playMusicTrack(item.id);
      return;
    }
    state.currentMusic = null;
    musicPlayer.stop();
    commit();
  }

  function playMusicTrack(id) {
    if (!state.soundOn) { toast('Включи звук 🔊 чтобы слушать музыку'); return; }
    const track = MUSIC_TRACKS.find(item => item.id === id);
    if (!track) return;
    state.currentMusic = id;
    musicPlayer.play(track);
    commit();
  }

  return { bind, switchTab, updateTabStates, syncMemeEmoji, playMusicTrack };
}
