// Single top HUD strip controller: 3 big telemetry numbers, 1 active task badge, and end cue.
import { LANDMARKS, RELAYS } from './config.js';

export function createHud() {
  const relaysEl = document.getElementById('hud-relays');
  const psiEl = document.getElementById('hud-psi');
  const sitesEl = document.getElementById('hud-sites');
  const taskEl = document.getElementById('hud-task');
  const cueEl = document.getElementById('action-cue');
  const endEl = document.getElementById('end-banner');

  function update({ cappedCount, psi, sitesCount, taskText, taskMode, actionCue, finished }) {
    relaysEl.textContent = `${cappedCount}/${RELAYS.length}`;
    relaysEl.className = finished ? 'hud-value done' : 'hud-value';

    psiEl.textContent = String(psi);
    psiEl.className = finished
      ? 'hud-value done'
      : psi >= 86
        ? 'hud-value hot'
        : psi >= 72
          ? 'hud-value warn'
          : 'hud-value';

    sitesEl.textContent = `${sitesCount}/${LANDMARKS.length}`;
    sitesEl.className = finished ? 'hud-value done' : 'hud-value';

    taskEl.textContent = taskText;
    taskEl.className = finished
      ? 'hud-task done'
      : taskMode === 'foot'
        ? 'hud-task foot'
        : 'hud-task';

    if (actionCue) {
      cueEl.textContent = actionCue;
      cueEl.classList.remove('hidden');
    } else {
      cueEl.classList.add('hidden');
    }

    if (finished) {
      endEl.classList.remove('hidden');
    } else {
      endEl.classList.add('hidden');
    }
  }

  return { update };
}
