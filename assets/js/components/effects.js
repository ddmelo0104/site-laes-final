/**
 * effects.js · Efeitos visuais leves usados em todas as páginas.
 *
 * - initReveal(): elementos com [data-reveal] aparecem suavemente ao rolar
 * - initSpotlight(): cartões .card--spotlight ganham um brilho que segue o mouse
 * - initScrollProgress(): barra fina no topo mostra quanto da página já foi lido
 *
 * Tudo respeita a preferência do sistema por menos movimento.
 */
import { $$, prefersReducedMotion } from '../core/dom.js';

let observador;

/**
 * Observa os elementos [data-reveal] dentro de "raiz".
 * Chame de novo depois de inserir conteúdo vindo de um JSON.
 * @param {ParentNode} [raiz]
 */
export function observeReveal(raiz = document) {
  const elementos = $$('[data-reveal]:not(.is-visible)', raiz);

  for (const grupo of $$('[data-reveal-group]', raiz)) {
    $$('[data-reveal]', grupo).forEach((el, i) => {
      el.style.setProperty('--reveal-delay', `${Math.min(i, 8) * 70}ms`);
    });
  }

  if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
    elementos.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  observador ??= new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        if (entrada.isIntersecting) {
          entrada.target.classList.add('is-visible');
          observador.unobserve(entrada.target);
        }
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
  );

  elementos.forEach((el) => observador.observe(el));
}

export const initReveal = () => observeReveal(document);

/** Brilho que acompanha o ponteiro nos cartões (só em telas com mouse). */
export function initSpotlight() {
  if (!window.matchMedia('(hover: hover)').matches) return;
  document.addEventListener(
    'pointermove',
    (evento) => {
      const cartao = evento.target.closest?.('.card--spotlight');
      if (!cartao) return;
      const caixa = cartao.getBoundingClientRect();
      cartao.style.setProperty('--mx', `${evento.clientX - caixa.left}px`);
      cartao.style.setProperty('--my', `${evento.clientY - caixa.top}px`);
    },
    { passive: true },
  );
}

/** Barra de progresso de leitura no topo da janela. */
export function initScrollProgress() {
  const barra = document.createElement('div');
  barra.className = 'scroll-progress';
  barra.setAttribute('aria-hidden', 'true');
  document.body.prepend(barra);

  let agendado = false;
  const atualizar = () => {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    const progresso = total > 0 ? Math.min(window.scrollY / total, 1) : 0;
    barra.style.setProperty('--progress', progresso.toFixed(4));
    agendado = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!agendado) {
        agendado = true;
        requestAnimationFrame(atualizar);
      }
    },
    { passive: true },
  );
  window.addEventListener('resize', atualizar, { passive: true });
  atualizar();
}
