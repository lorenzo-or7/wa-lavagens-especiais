import { $, $$ } from './dom';

/** Revelações únicas ao entrar na tela (não somem ao voltar a rolagem). */
export function initReveal() {
  const targets = $$('[data-reveal], [data-reveal-group], [data-reveal-img]');
  $$('[data-reveal-group]').forEach((g) =>
    Array.from(g.children).forEach((c, i) => (c as HTMLElement).style.setProperty('--i', String(i))),
  );
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
  );
  targets.forEach((t) => io.observe(t));
}

/**
 * Mapa oficial do Google Maps (código de incorporação gerado em "Compartilhar >
 * Incorporar um mapa" na ficha da WA). Carregado apenas depois do clique, por
 * privacidade e desempenho; até lá aparece a foto real da fachada.
 */
const MAP_EMBED =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3603.734731887877!2d-49.26063250000001!3d-25.4136886!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x94dce5cade7667d3%3A0x1b73458021a7fba3!2sWA%20Lavagens%20Especiais%20%2F%20Est%C3%A9tica%20Automotiva%2C%20Funilaria%20e%20Pintura%2C%20Reparos%20em%20Geral!5e0!3m2!1spt-BR!2sbr!4v1796710759017!5m2!1spt-BR!2sbr';

export function initMap() {
  const map = $('[data-map]');
  const btn = $('[data-map-load]');
  const consent = $('[data-map-consent]');
  const status = $('[data-map-loading]');
  if (!map || !btn || !consent || !status) return;

  btn.addEventListener('click', () => {
    map.classList.add('is-loading');
    status.textContent = 'Carregando o mapa do Google…';
    const iframe = document.createElement('iframe');
    iframe.title = 'Mapa do Google: WA Lavagens Especiais, Rua Campos Sales, 623, Juvevê, Curitiba';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allowFullscreen = true;
    iframe.src = MAP_EMBED;

    const timeout = window.setTimeout(() => {
      if (map.classList.contains('is-loaded')) return;
      status.textContent = 'O mapa está demorando para carregar. Use “Traçar rota” para abrir no Google Maps.';
    }, 12000);

    iframe.addEventListener('load', () => {
      window.clearTimeout(timeout);
      map.classList.remove('is-loading');
      map.classList.add('is-loaded');
      status.textContent = '';
    });

    consent.remove();
    map.append(iframe);
    iframe.focus();
  });
}

/** WhatsApp flutuante: aparece depois do hero e some perto do contato/rodapé. */
export function initFloatingWhatsApp() {
  const btn = $('[data-wa-float]');
  const hero = $('[data-hero]');
  if (!btn) return;
  const blockers = new Set<Element>();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? blockers.add(e.target) : blockers.delete(e.target);
    update();
  });
  ['#contato', '.site-footer', '.carousel__controls'].forEach((sel) => {
    const el = $(sel);
    if (el) io.observe(el);
  });
  const update = () => {
    const past = hero ? hero.getBoundingClientRect().bottom < window.innerHeight * 0.5 : window.scrollY > 400;
    btn.classList.toggle('is-visible', past && blockers.size === 0);
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}

export function initPrivacy() {
  const dialog = $<HTMLDialogElement>('[data-privacy]');
  const open = $('[data-privacy-open]');
  if (!dialog || !open) return;
  open.addEventListener('click', () => dialog.showModal());
  $('[data-privacy-close]', dialog)?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => open.focus());
}

export function initYear() {
  $$('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));
}
