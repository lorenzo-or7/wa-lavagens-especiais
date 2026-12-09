import { $, $$ } from './dom';

/**
 * Seletor personalizado a partir de um <select> nativo (aprimoramento progressivo).
 * Padrão "select-only combobox" do WAI-ARIA APG:
 * - botão com role="combobox" + listbox com grupos (optgroup) e opções;
 * - clique, toque e teclado (setas, Home/End, PageUp/PageDown, Enter/Espaço, Tab,
 *   Esc e busca por letra inicial, opcional);
 * - fecha com Esc e com clique fora; abre para cima quando falta espaço abaixo;
 * - o <select> original continua no formulário e recebe o valor + evento "change".
 */

interface Opt {
  el: HTMLElement;
  value: string;
  label: string;
  group: string;
}

let uid = 0;

export function initSelects() {
  for (const wrap of $$('[data-select]')) enhance(wrap);
}

function enhance(wrap: HTMLElement) {
  const select = $<HTMLSelectElement>('select', wrap);
  if (!select) return;
  const id = `cs${++uid}`;
  const label = select.id ? $<HTMLLabelElement>(`label[for="${select.id}"]`) : null;

  const root = document.createElement('div');
  root.className = 'cselect';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cselect__btn';
  btn.id = `${id}-btn`;
  btn.setAttribute('role', 'combobox');
  btn.setAttribute('aria-haspopup', 'listbox');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', `${id}-list`);
  if (label) {
    if (!label.id) label.id = `${id}-label`;
    label.htmlFor = btn.id;
    btn.setAttribute('aria-labelledby', label.id);
  }
  btn.innerHTML =
    '<span class="cselect__value"><span class="cselect__cat"></span><span class="cselect__name"></span></span>' +
    '<span class="cselect__chev" aria-hidden="true"><svg><use href="#i-chevron-down"/></svg></span>';
  const catEl = $('.cselect__cat', btn)!;
  const nameEl = $('.cselect__name', btn)!;

  const list = document.createElement('div');
  list.className = 'cselect__list';
  list.id = `${id}-list`;
  list.setAttribute('role', 'listbox');
  list.tabIndex = -1;
  if (label) list.setAttribute('aria-labelledby', label.id);

  const opts: Opt[] = [];
  const makeOpt = (o: HTMLOptionElement, group: string, lead = false): HTMLElement => {
    const el = document.createElement('div');
    el.className = `cselect__opt${lead ? ' cselect__opt--lead' : ''}`;
    el.id = `${id}-o${opts.length}`;
    el.setAttribute('role', 'option');
    el.setAttribute('aria-selected', 'false');
    el.dataset.index = String(opts.length);
    const text = document.createElement('span');
    text.textContent = o.textContent ?? '';
    el.append(text);
    el.insertAdjacentHTML('beforeend', '<svg class="cselect__tick" aria-hidden="true"><use href="#i-check"/></svg>');
    opts.push({ el, value: o.value, label: o.textContent ?? '', group });
    return el;
  };

  let g = 0;
  for (const child of Array.from(select.children)) {
    if (child instanceof HTMLOptionElement) {
      list.append(makeOpt(child, '', true));
    } else if (child instanceof HTMLOptGroupElement) {
      g += 1;
      const group = document.createElement('div');
      group.setAttribute('role', 'group');
      const gl = document.createElement('div');
      gl.className = 'cselect__glabel';
      gl.id = `${id}-g${g}`;
      gl.setAttribute('aria-hidden', 'true');
      gl.innerHTML = `<b>${String(g).padStart(2, '0')}</b>`;
      gl.append(document.createTextNode(child.label));
      group.setAttribute('aria-label', child.label);
      group.append(gl);
      for (const o of Array.from(child.querySelectorAll('option'))) group.append(makeOpt(o, child.label));
      list.append(group);
    }
  }

  root.append(btn, list);
  wrap.append(root);
  wrap.classList.add('is-enhanced');

  let selected = Math.max(0, opts.findIndex((o) => o.value === select.value));
  let active = selected;
  let isOpen = false;

  const render = () => {
    opts.forEach((o, i) => o.el.setAttribute('aria-selected', String(i === selected)));
    const cur = opts[selected];
    nameEl.textContent = cur.label;
    catEl.textContent = cur.group;
  };

  const setActive = (i: number) => {
    active = Math.max(0, Math.min(opts.length - 1, i));
    opts.forEach((o, k) => o.el.classList.toggle('is-active', k === active));
    btn.setAttribute('aria-activedescendant', opts[active].el.id);
    // mantém a opção ativa visível dentro da lista, sem rolar a página
    const el = opts[active].el;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < list.scrollTop + 8) list.scrollTop = Math.max(0, top - 36);
    else if (bottom > list.scrollTop + list.clientHeight - 8) list.scrollTop = bottom - list.clientHeight + 8;
  };

  const choose = (i: number) => {
    selected = i;
    render();
    if (select.value !== opts[i].value) {
      select.value = opts[i].value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  const place = () => {
    const r = btn.getBoundingClientRect();
    const header = $('[data-header]')?.getBoundingClientRect().bottom ?? 0;
    const below = window.innerHeight - r.bottom - 16;
    const above = r.top - Math.max(0, header) - 16;
    const needed = Math.min(380, list.scrollHeight + 2);
    const up = below < Math.min(needed, 280) && above > below;
    root.classList.toggle('is-up', up);
    list.style.setProperty('--list-max', `${Math.max(176, Math.min(380, up ? above : below))}px`);
  };

  const onOutside = (e: PointerEvent) => {
    if (!root.contains(e.target as Node)) close(false);
  };
  const onViewport = () => isOpen && place();

  function open(at = selected) {
    if (isOpen) return;
    isOpen = true;
    place();
    root.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    setActive(at);
    document.addEventListener('pointerdown', onOutside, true);
    window.addEventListener('resize', onViewport, { passive: true });
    window.addEventListener('scroll', onViewport, { passive: true });
  }

  function close(focus = true) {
    if (!isOpen) return;
    isOpen = false;
    root.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
    btn.removeAttribute('aria-activedescendant');
    opts.forEach((o) => o.el.classList.remove('is-active'));
    document.removeEventListener('pointerdown', onOutside, true);
    window.removeEventListener('resize', onViewport);
    window.removeEventListener('scroll', onViewport);
    if (focus) btn.focus();
  }

  // busca opcional por letra inicial (a seleção nunca depende dela)
  let typed = '';
  let typedAt = 0;
  const typeAhead = (ch: string) => {
    const now = performance.now();
    typed = now - typedAt > 700 ? ch : typed + ch;
    typedAt = now;
    const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const q = norm(typed);
    const start = typed.length === 1 ? active + 1 : active;
    for (let k = 0; k < opts.length; k++) {
      const i = (start + k) % opts.length;
      if (norm(opts[i].label).startsWith(q)) return i;
    }
    return -1;
  };

  btn.addEventListener('click', () => (isOpen ? close() : open()));

  btn.addEventListener('keydown', (e) => {
    const { key } = e;
    if (!isOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) {
        e.preventDefault();
        open();
      } else if (key === 'Home' || key === 'End') {
        e.preventDefault();
        open(key === 'Home' ? 0 : opts.length - 1);
      } else if (key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const i = typeAhead(key);
        if (i >= 0) choose(i);
      }
      return;
    }
    switch (key) {
      case 'ArrowDown':
        e.preventDefault();
        setActive(active + 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (e.altKey) {
          choose(active);
          close();
        } else setActive(active - 1);
        break;
      case 'Home':
        e.preventDefault();
        setActive(0);
        break;
      case 'End':
        e.preventDefault();
        setActive(opts.length - 1);
        break;
      case 'PageDown':
        e.preventDefault();
        setActive(active + 5);
        break;
      case 'PageUp':
        e.preventDefault();
        setActive(active - 5);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        choose(active);
        close();
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        close();
        break;
      case 'Tab':
        choose(active);
        close(false);
        break;
      default:
        if (key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const i = typeAhead(key);
          if (i >= 0) setActive(i);
        }
    }
  });

  list.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[role="option"]');
    if (!el) return;
    choose(Number(el.dataset.index));
    close();
  });
  list.addEventListener('pointermove', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[role="option"]');
    if (el && Number(el.dataset.index) !== active) {
      active = Number(el.dataset.index);
      opts.forEach((o, k) => o.el.classList.toggle('is-active', k === active));
      btn.setAttribute('aria-activedescendant', el.id);
    }
  });
  // o foco fica no botão: impede que o clique na lista o roube
  list.addEventListener('mousedown', (e) => e.preventDefault());

  render();
}
