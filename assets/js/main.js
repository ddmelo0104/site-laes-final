/**
 * main.js · Ponto de entrada comum a todas as páginas.
 *
 * Cada página HTML carrega este arquivo e, depois, o seu próprio script em
 * assets/js/pages/<página>.js. Aqui ficam só as partes compartilhadas.
 */
import { mountHeader } from './components/header.js';
import { mountFooter } from './components/footer.js';
import { initTheme } from './components/theme.js';
import { initCommandPalette } from './components/command-palette.js';
import { initReveal, initSpotlight, initScrollProgress } from './components/effects.js';
import { initTabs } from './components/tabs.js';
import './search-sources.js';

mountHeader();
mountFooter();
initTheme();
initCommandPalette();
initScrollProgress();
initSpotlight();
initTabs();
initReveal();
