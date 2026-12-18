import { claimJourneyStage, getJourneyStage, JOURNEY_LENGTH } from '../core/journey.js';
import { formatNum } from '../core/format.js';
import { audio } from '../services/audio.js';
import { $ } from '../ui/dom.js';
import { toast } from '../ui/effects.js';

export function createJourney({ state, commit, openTab }) {
  const action = $('journeyAction');
  const progress = $('journeyProgress');

  function setText(id, value) {
    const element = $(id);
    if (element.textContent !== value) element.textContent = value;
  }

  function render() {
    const stage = getJourneyStage(state);
    setText('journeyStep', stage ? `ПУТЬ МЕМА · ${state.journeyStep + 1}/${JOURNEY_LENGTH}` : 'ПУТЬ МЕМА · ПРОЙДЕН');
    setText('journeyTitle', stage?.title ?? 'Ты стал легендой!');
    setText('journeyHint', stage ? `${stage.hint} · ${formatNum(stage.progress)}/${formatNum(stage.target)}` : 'Собирай коллекцию и выполняй ежедневные квесты.');
    const label = stage?.complete ? `+${formatNum(stage.coins)} 🪙` : stage?.tab ? 'Открыть →' : '';
    if (action.textContent !== label) action.textContent = label;
    action.hidden = !label;
    action.classList.toggle('claim-ready', Boolean(stage?.complete));
    action.setAttribute('aria-label', stage?.complete ? `Забрать награду: ${stage.coins} монет` : 'Открыть раздел цели');
    progress.max = stage?.target ?? 1;
    progress.value = stage?.progress ?? 1;
  }

  action.addEventListener('click', () => {
    const stage = getJourneyStage(state);
    if (!stage?.complete) { if (stage?.tab) openTab(stage.tab); return; }
    const reward = claimJourneyStage(state);
    if (!reward) return;
    audio.achievement();
    toast(`Цель выполнена! +${formatNum(reward.coins)} 🪙${reward.rubies ? ` · +${reward.rubies} 💎` : ''}`);
    commit();
  });

  return { render };
}
