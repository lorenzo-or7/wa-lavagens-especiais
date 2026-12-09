import { $, $$ } from './dom';

export const WA_NUMBER = '5541997170016';
export const waLink = (message: string): string => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;

/** "Lavagem detalhada" → "lavagem detalhada"; siglas (PPF) ficam como estão. */
const inSentence = (name: string): string => (/^[A-Z]{2,}/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

export const serviceMessage = (service: string): string =>
  `Olá, WA! Gostaria de solicitar um orçamento para ${inSentence(service)}.`;

export function initWhatsAppLinks() {
  for (const a of $$<HTMLAnchorElement>('[data-wa-service]')) {
    const service = a.dataset.waService ?? '';
    a.href = waLink(serviceMessage(service));
    if (a.classList.contains('svc__cta')) {
      a.setAttribute('aria-label', `Solicitar orçamento de ${service} pelo WhatsApp (abre em nova aba)`);
    }
  }
  for (const a of $$<HTMLAnchorElement>('[data-wa-message]')) {
    a.href = waLink(a.dataset.waMessage ?? '');
  }
}

export function initQuoteForm() {
  const form = $<HTMLFormElement>('[data-quote-form]');
  const preview = $('[data-quote-preview]');
  if (!form || !preview) return;

  const build = (): string => {
    const data = new FormData(form);
    const service = String(data.get('servico') ?? '').trim();
    const type = String(data.get('tipo') ?? 'carro');
    const model = String(data.get('modelo') ?? '').trim().slice(0, 60);
    const first = service ? serviceMessage(service) : 'Olá, WA! Gostaria de solicitar um orçamento.';
    const vehicle = model ? `${type}, ${model}` : type;
    return `${first}\nVeículo: ${vehicle}.`;
  };

  const update = () => {
    preview.textContent = build();
  };

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const a = document.createElement('a');
    a.href = waLink(build());
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.append(a);
    a.click();
    a.remove();
  });
  update();
}
