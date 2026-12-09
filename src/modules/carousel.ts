import { $, $$, reducedMotion } from './dom';

/** Carrossel de avaliações: rolagem nativa com snap, botões, teclado e contador. Sem autoplay. */
export function initCarousel() {
  const root = $('[data-carousel]');
  const track = $('[data-carousel-track]');
  if (!root || !track) return;
  const cards = $$('li', track);
  const prev = $<HTMLButtonElement>('[data-carousel-prev]', root);
  const next = $<HTMLButtonElement>('[data-carousel-next]', root);
  const current = $('[data-carousel-current]', root);
  const total = $('[data-carousel-total]', root);
  const bar = $('[data-carousel-bar]', root);
  if (total) total.textContent = String(cards.length).padStart(2, '0');

  const step = () => {
    if (cards.length < 2) return track.clientWidth;
    return cards[1].offsetLeft - cards[0].offsetLeft;
  };

  const update = () => {
    const s = step();
    const max = track.scrollWidth - track.clientWidth;
    const idx = Math.round(track.scrollLeft / s);
    const visible = Math.max(1, Math.floor((track.clientWidth + 14) / s));
    const atEnd = track.scrollLeft >= max - 4;
    const shown = atEnd ? cards.length : Math.min(cards.length, idx + visible);
    if (current) current.textContent = String(Math.min(cards.length, idx + 1)).padStart(2, '0');
    bar?.style.setProperty('--cp', String(shown / cards.length));
    if (prev) prev.disabled = track.scrollLeft <= 4;
    if (next) next.disabled = atEnd;
  };

  const go = (dir: 1 | -1) =>
    track.scrollBy({ left: dir * step(), behavior: reducedMotion() ? 'auto' : 'smooth' });

  prev?.addEventListener('click', () => go(-1));
  next?.addEventListener('click', () => go(1));
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    }
  });

  let raf = 0;
  track.addEventListener(
    'scroll',
    () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          update();
        });
    },
    { passive: true },
  );
  window.addEventListener('resize', update, { passive: true });
  update();
}
