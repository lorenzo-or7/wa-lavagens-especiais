import { $, $$, trapFocus } from './dom';

/** Navbar: estado ao rolar, link ativo e menu mobile acessível. */
export function initNav() {
  const header = $('[data-header]');
  if (!header) return;

  // estado "scrolled": mostra a régua inferior assim que a página sai do topo
  const onScroll = () => header.toggleAttribute('data-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // seção ativa
  const links = $$<HTMLAnchorElement>('[data-nav-link]');
  const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const a of links) a.removeAttribute('aria-current');
        byId.get(entry.target.id)?.setAttribute('aria-current', 'true');
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  for (const id of byId.keys()) {
    const section = document.getElementById(id);
    if (section) io.observe(section);
  }
  // no topo (hero e apresentação) nenhum item fica ativo
  const top = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) for (const a of links) a.removeAttribute('aria-current');
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  ['#inicio', '.intro'].forEach((sel) => {
    const el = $(sel);
    if (el) top.observe(el);
  });

  initMobileMenu();
}

function initMobileMenu() {
  const menu = $('[data-menu]');
  const openBtn = $('[data-menu-open]');
  const closeBtn = $('[data-menu-close]');
  if (!menu || !openBtn || !closeBtn) return;

  let release: (() => void) | null = null;
  $$('.mobile-menu__links a', menu).forEach((a, i) => a.style.setProperty('--i', String(i)));

  const open = () => {
    menu.hidden = false;
    document.body.style.overflow = 'hidden';
    openBtn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => menu.classList.add('is-open'));
    release = trapFocus(menu);
    closeBtn.focus();
  };
  const close = (restoreFocus = true) => {
    menu.classList.remove('is-open');
    menu.hidden = true;
    document.body.style.overflow = '';
    openBtn.setAttribute('aria-expanded', 'false');
    release?.();
    release = null;
    if (restoreFocus) openBtn.focus();
  };

  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close());
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
  // links: fecha o menu e deixa a âncora rolar normalmente
  $$('a', menu).forEach((a) => a.addEventListener('click', () => close(false)));
  // se a janela crescer até o layout desktop, fecha
  window.matchMedia('(min-width: 1120px)').addEventListener('change', (e) => {
    if (e.matches && !menu.hidden) close(false);
  });
}

/** Navegação interna de categorias de serviço: destaca a categoria visível. */
export function initServiceNav() {
  const links = $$<HTMLAnchorElement>('[data-svc-link]');
  const groups = $$('[data-svc-group]');
  if (!links.length || !groups.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const a of links) {
          if (a.hash === `#${entry.target.id}`) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        }
      }
    },
    { rootMargin: '-40% 0px -55% 0px' },
  );
  groups.forEach((g) => io.observe(g));
}
