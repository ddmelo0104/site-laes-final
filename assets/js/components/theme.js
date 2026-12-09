/**
 * theme.js · Modo claro e escuro.
 *
 * - O tema inicial é aplicado por um script curto no <head> de cada página
 *   (antes da página aparecer), para a tela não "piscar" em branco.
 * - Sem escolha salva, o site segue a preferência do sistema operacional.
 * - Qualquer botão com o atributo data-theme-toggle alterna o tema.
 * - Ao trocar, dispara o evento "laes:tema" (o fundo animado escuta esse evento).
 */
import { $$, prefersReducedMotion } from '../core/dom.js';
import { icon } from '../core/icons.js';

const CHAVE = 'laes-tema';
const COR_BARRA = { light: '#fbfaff', dark: '#0c0822' };

/** Tema em uso: "light" ou "dark". */
export function getTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function temaSalvo() {
  try {
    const valor = localStorage.getItem(CHAVE);
    return valor === 'light' || valor === 'dark' ? valor : null;
  } catch {
    return null;
  }
}

/**
 * Aplica um tema.
 * @param {'light'|'dark'} tema
 * @param {{salvar?: boolean}} [opcoes] salvar=false quando quem decide é o sistema
 */
export function setTheme(tema, { salvar = true } = {}) {
  document.documentElement.dataset.theme = tema;
  if (salvar) {
    try {
      localStorage.setItem(CHAVE, tema);
    } catch {
      /* sem armazenamento: o tema vale só nesta visita */
    }
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_BARRA[tema]);
  atualizarBotoes();
  window.dispatchEvent(new CustomEvent('laes:tema', { detail: { tema } }));
}

/**
 * Alterna entre claro e escuro. Quando o navegador permite, a troca acontece
 * com um círculo que se expande a partir do botão clicado.
 * @param {{x?: number, y?: number}} [origem] ponto de partida da animação
 */
export function toggleTheme(origem = {}) {
  const proximo = getTheme() === 'dark' ? 'light' : 'dark';

  if (!document.startViewTransition || prefersReducedMotion()) {
    setTheme(proximo);
    return;
  }

  const x = origem.x ?? window.innerWidth - 40;
  const y = origem.y ?? 32;
  const raio = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  const transicao = document.startViewTransition(() => setTheme(proximo));
  transicao.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
        { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    })
    .catch(() => {
      /* a transição foi pulada pelo navegador: o tema já foi aplicado */
    });
}

function atualizarBotoes() {
  const escuro = getTheme() === 'dark';
  for (const botao of $$('[data-theme-toggle]')) {
    botao.setAttribute('aria-label', escuro ? 'Ativar tema claro' : 'Ativar tema escuro');
    botao.setAttribute('title', escuro ? 'Tema claro' : 'Tema escuro');
    const alvoIcone = botao.querySelector('[data-theme-icon]');
    if (alvoIcone) alvoIcone.innerHTML = icon(escuro ? 'sun' : 'moon');
    const alvoTexto = botao.querySelector('[data-theme-label]');
    if (alvoTexto) alvoTexto.textContent = escuro ? 'escuro' : 'claro';
  }
}

/** Liga os botões de tema e acompanha a preferência do sistema. */
export function initTheme() {
  document.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-theme-toggle]');
    if (!botao) return;
    const caixa = botao.getBoundingClientRect();
    toggleTheme({ x: caixa.left + caixa.width / 2, y: caixa.top + caixa.height / 2 });
  });

  window
    .matchMedia('(prefers-color-scheme: dark)')
    .addEventListener('change', (evento) => {
      if (!temaSalvo()) setTheme(evento.matches ? 'dark' : 'light', { salvar: false });
    });

  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_BARRA[getTheme()]);
  atualizarBotoes();
}

/** Atualiza ícones de botões criados depois da inicialização. */
export const refreshThemeButtons = atualizarBotoes;
