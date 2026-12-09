/**
 * main.js · Ponto de entrada comum a todas as páginas.
 *
 * Cada página HTML carrega este arquivo e, depois, o seu próprio script em
 * assets/js/pages/<página>.js. Aqui ficam só as partes compartilhadas.
 */
import { mountHeader } from './components/header.js';
import { mountFooter } from './components/footer.js';
import { initTheme } from './components/theme.js';

mountHeader();
mountFooter();
initTheme();
