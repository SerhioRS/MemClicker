export const DAY_MS = 24 * 60 * 60 * 1000;

export function getDateKey(date = new Date()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function updateStreak(state, date = new Date()) {
  const today = getDateKey(date);
  if (state.lastStreakDay === today) return;
  const yesterday = new Date(date);
  yesterday.setDate(yesterday.getDate() - 1);
  state.streakDays = state.lastStreakDay === getDateKey(yesterday) ? state.streakDays + 1 : 1;
  state.lastStreakDay = today;
}
