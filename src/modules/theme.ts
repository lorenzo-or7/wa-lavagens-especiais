import { $, $$ } from './dom';

type Theme = 'dark' | 'light';
const KEY = 'wa-theme';

const current = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  const meta = $<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'light' ? '#EEF2F6' : '#0B0F16';
  for (const btn of $$('[data-theme-toggle]')) {
    btn.setAttribute('aria-label', theme === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro');
  }
}

export function initTheme() {
  apply(current());
  for (const btn of $$('[data-theme-toggle]')) {
    btn.addEventListener('click', () => {
      const next: Theme = current() === 'dark' ? 'light' : 'dark';
      apply(next);
      try {
        localStorage.setItem(KEY, next);
      } catch {
        /* armazenamento indisponível: o tema vale só nesta visita */
      }
    });
  }
}
