import { creditCoins } from './economy.js';

const STAGES = [
  { title: 'Разогрей мем', hint: 'Нажми на мем 10 раз', target: 10, value: s => s.totalClicks, coins: 25 },
  { title: 'Усиль клик', hint: 'Купи «Крепкий палец» в улучшениях', target: 1, value: s => s.upgrades.click1, coins: 55, tab: 'upgrades' },
  { title: 'Запусти пассивный доход', hint: 'Купи «Мемного бота»', target: 1, value: s => s.upgrades.bot1, coins: 100, tab: 'upgrades' },
  { title: 'Пополни коллекцию', hint: 'Купи любой новый мем', target: 2, value: s => s.ownedMemes.length, offset: 1, coins: 150, rubies: 1, tab: 'memes' },
  { title: 'Первая тысяча', hint: 'Заработай 1 000 монет всего', target: 1000, value: s => s.totalCoins, coins: 250, rubies: 1 },
  { title: 'Охотник за мемами', hint: 'Победи первого босса', target: 1, value: s => s.bossesKilled, coins: 1000, rubies: 2 },
  { title: 'Путь к легенде', hint: 'Сделай первый престиж', target: 1, value: s => s.prestigeLevel, coins: 5000, rubies: 5 },
];

export const JOURNEY_LENGTH = STAGES.length;

export function getJourneyStage(state) {
  const stage = STAGES[state.journeyStep];
  if (!stage) return null;
  const offset = stage.offset ?? 0;
  return {
    ...stage,
    target: stage.target - offset,
    progress: Math.max(0, Math.min(stage.target, Math.floor(stage.value(state))) - offset),
    complete: stage.value(state) >= stage.target,
  };
}

export function claimJourneyStage(state) {
  const stage = getJourneyStage(state);
  if (!stage?.complete) return null;
  state.journeyStep++;
  creditCoins(state, stage.coins);
  state.rubies += stage.rubies ?? 0;
  return stage;
}

export function restoreJourneyStep(step, state) {
  if (step != null) return Math.min(JOURNEY_LENGTH, Math.max(0, Math.floor(Number(step) || 0)));
  // Legacy players skip only the completed prefix; their unfinished goals remain visible.
  const firstOpen = STAGES.findIndex(stage => stage.value(state) < stage.target);
  return firstOpen < 0 ? JOURNEY_LENGTH : firstOpen;
}
