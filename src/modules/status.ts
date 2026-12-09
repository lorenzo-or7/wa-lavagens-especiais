import { $$ } from './dom';

/** Horário confirmado: segunda a sexta, 08h às 18h (America/Sao_Paulo). Sem regra de feriados. */
const OPEN_MIN = 8 * 60;
const CLOSE_MIN = 18 * 60;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export interface OpenStatus {
  open: boolean;
  text: string;
  short: string;
}

export function getStatus(now: Date = new Date()): OpenStatus {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '0';
  const day = WEEKDAYS.indexOf(get('weekday'));
  const minutes = (Number(get('hour')) % 24) * 60 + Number(get('minute'));
  const isWeekday = day >= 1 && day <= 5;

  if (isWeekday && minutes >= OPEN_MIN && minutes < CLOSE_MIN) {
    return { open: true, text: 'Aberto agora · até 18h', short: 'Aberto agora' };
  }
  if (isWeekday && minutes < OPEN_MIN) {
    return { open: false, text: 'Fechado · abre hoje às 8h', short: 'Fechado' };
  }
  let next = (day + 1) % 7;
  while (next === 0 || next === 6) next = (next + 1) % 7;
  const when = next === (day + 1) % 7 ? 'amanhã' : NAMES[next];
  return { open: false, text: `Fechado · abre ${when} às 8h`, short: 'Fechado' };
}

export function initStatus(): () => void {
  const render = () => {
    const s = getStatus();
    for (const el of $$('[data-status]')) {
      el.dataset.state = s.open ? 'open' : 'closed';
      const label = el.querySelector('.status__text');
      if (label) label.textContent = el.classList.contains('status--compact') ? s.short : s.text;
    }
  };
  render();
  const id = window.setInterval(render, 60_000);
  const onVis = () => document.visibilityState === 'visible' && render();
  document.addEventListener('visibilitychange', onVis);
  return () => {
    window.clearInterval(id);
    document.removeEventListener('visibilitychange', onVis);
  };
}
