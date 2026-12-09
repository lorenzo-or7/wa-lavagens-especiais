import { $, $$ } from './dom';

/** Lightbox acessível: <dialog> nativo, teclado (setas/Esc), toque (deslizar) e foco devolvido. */
export function initGallery() {
  const tiles = $$<HTMLButtonElement>('[data-gallery] .tile');
  const dialog = $<HTMLDialogElement>('[data-lightbox]');
  if (!tiles.length || !dialog) return;

  const frame = $('[data-lightbox-frame]', dialog)!;
  const caption = $('[data-lightbox-caption]', dialog)!;
  const count = $('[data-lightbox-count]', dialog)!;
  let index = 0;
  let opener: HTMLElement | null = null;

  const show = (i: number) => {
    index = (i + tiles.length) % tiles.length;
    const tile = tiles[index];
    const img = document.createElement('img');
    img.src = tile.dataset.full ?? '';
    img.width = Number(tile.dataset.w);
    img.height = Number(tile.dataset.h);
    img.alt = tile.querySelector('img')?.alt ?? '';
    img.decoding = 'async';
    frame.replaceChildren(img);
    caption.textContent = tile.dataset.caption ?? '';
    count.textContent = `${String(index + 1).padStart(2, '0')} / ${String(tiles.length).padStart(2, '0')}`;
  };

  tiles.forEach((tile, i) =>
    tile.addEventListener('click', () => {
      opener = tile;
      show(i);
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    }),
  );

  const close = () => dialog.close();
  dialog.addEventListener('close', () => {
    document.body.style.overflow = '';
    frame.replaceChildren();
    opener?.focus();
  });
  $('[data-lightbox-close]', dialog)?.addEventListener('click', close);
  $('[data-lightbox-prev]', dialog)?.addEventListener('click', () => show(index - 1));
  $('[data-lightbox-next]', dialog)?.addEventListener('click', () => show(index + 1));

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });

  // clique fora da foto fecha
  dialog.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.classList.contains('lightbox__inner') || t === dialog) close();
  });

  // deslizar no toque
  let x0: number | null = null;
  dialog.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') x0 = e.clientX;
  });
  dialog.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 48) show(index + (dx < 0 ? 1 : -1));
  });
}
