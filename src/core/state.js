import { UPGRADES } from '../data/shop.js';

export function createGameState() {
  return {
    coins: 0, totalCoins: 0, totalClicks: 0,
    clickPower: 1, cps: 0, soundOn: true,
    upgrades: Object.fromEntries(UPGRADES.map(({ id }) => [id, 0])),
    ownedMemes: ['default'], equippedMeme: 'default',
    ownedSounds: ['default'], equippedSound: 'default',
    ownedMusic: [], currentMusic: null,
    lastSeenAt: 0, lastDailyClaim: 0, dailyStreak: 0,
    boostUntil: 0, boostType: null, boostMultiplier: 1,
    comboCount: 0, comboLastClick: 0,
    prestigeLevel: 0,
    totalCrits: 0,
    achievements: {},
    lastWheelAt: 0, // Legacy v5 save field.
    bgProgress: 0,
    rubies: 0,
    quests: { date: '', list: [] },
    streakDays: 0, lastStreakDay: '',
    bossNextAt: 0, eventNextAt: 0, eventUntil: 0,
    eventType: null,
    chestsOpened: 0, bossesKilled: 0, totalQuestsDone: 0,
    critBoostUntil: 0,
    journeyStep: 0, lastBonusAdAt: 0,
  };
}
