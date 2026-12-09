import { $, $$, clamp, reducedMotion } from './dom';

/** Comparador antes/etapa: arraste (mouse e toque), teclado e modo lado a lado. */
export function initCompare() {
  const box = $('[data-compare]');
  const handle = $('[data-compare-handle]');
  if (!box || !handle) return;

  const tagBefore = $('[data-tag-before]', box);
  const tagAfter = $('[data-tag-after]', box);
  let pos = 50;
  const set = (v: number) => {
    pos = clamp(v, 0, 100);
    box.style.setProperty('--pos', `${pos}%`);
    tagBefore?.classList.toggle('is-hidden', pos < 22);
    tagAfter?.classList.toggle('is-hidden', pos > 78);
    const n = Math.round(pos);
    handle.setAttribute('aria-valuenow', String(n));
    handle.setAttribute('aria-valuetext', `${n}% da foto de antes visível`);
  };

  const fromEvent = (e: PointerEvent) => {
    const r = box.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  };

  let dragging = false;
  box.addEventListener('pointerdown', (e) => {
    if (box.dataset.mode !== 'slider') return;
    dragging = true;
    box.classList.add('is-dragging');
    box.setPointerCapture(e.pointerId);
    fromEvent(e);
  });
  box.addEventListener('pointermove', (e) => dragging && fromEvent(e));
  const stop = () => {
    dragging = false;
    box.classList.remove('is-dragging');
  };
  box.addEventListener('pointerup', stop);
  box.addEventListener('pointercancel', stop);

  handle.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 10 : 5;
    const map: Record<string, number> = {
      ArrowLeft: pos - step,
      ArrowDown: pos - step,
      ArrowRight: pos + step,
      ArrowUp: pos + step,
      PageDown: pos - 20,
      PageUp: pos + 20,
      Home: 0,
      End: 100,
    };
    if (e.key in map) {
      e.preventDefault();
      set(map[e.key]);
    }
  });

  // modos de visualização
  const modeBtns = $$<HTMLButtonElement>('[data-compare-mode]');
  modeBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      const mode = btn.dataset.compareMode ?? 'slider';
      box.dataset.mode = mode;
      modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    }),
  );

  set(50);

  // uma única varredura suave ao entrar na tela, para sinalizar que é interativo
  if (!reducedMotion()) {
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const keys = [50, 68, 34, 50];
        const t0 = performance.now();
        const dur = 2200;
        const tick = (now: number) => {
          if (dragging) return;
          const k = clamp((now - t0) / dur, 0, 1);
          const seg = Math.min(keys.length - 2, Math.floor(k * (keys.length - 1)));
          const local = k * (keys.length - 1) - seg;
          const e = local < 0.5 ? 2 * local * local : 1 - Math.pow(-2 * local + 2, 2) / 2;
          set(keys[seg] + (keys[seg + 1] - keys[seg]) * e);
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    io.observe(box);
  }
}
