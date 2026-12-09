// Fontes self-hosted (SIL Open Font License): Archivo variável (peso + largura) e IBM Plex Mono
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';

import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/sections.css';
import './styles/footer.css';

import { initTheme } from './modules/theme';
import { initStatus } from './modules/status';
import { initNav, initServiceNav } from './modules/nav';
import { initWhatsAppLinks, initQuoteForm } from './modules/whatsapp';
import { initSelects } from './modules/select';
import { initCompare } from './modules/compare';
import { initGallery } from './modules/gallery';
import { initCarousel } from './modules/carousel';
import { initReveal, initMap, initFloatingWhatsApp, initPrivacy, initYear } from './modules/misc';

initTheme();
initStatus();
initWhatsAppLinks();
initNav();
initServiceNav();
initReveal();
initCompare();
initGallery();
initCarousel();
initSelects();
initQuoteForm();
initMap();
initFloatingWhatsApp();
initPrivacy();
initYear();
