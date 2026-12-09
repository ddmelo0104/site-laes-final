/**
 * dom.js · Funções pequenas para trabalhar com o DOM com segurança.
 *
 * Todo texto que vem dos arquivos JSON passa por escapeHTML() (ou por text())
 * antes de virar HTML. Assim, um caractere "<" digitado pela Liga em um JSON
 * nunca quebra a página.
 */

/** Marcador oficial para conteúdo que a LAES ainda precisa confirmar. */
export const PENDENTE = '[conteúdo a confirmar pela LAES]';

/** Atalho para document.querySelector. */
export const $ = (seletor, raiz = document) => raiz.querySelector(seletor);

/** Atalho para document.querySelectorAll, já convertido em array. */
export const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

/**
 * Converte qualquer valor em texto seguro para HTML.
 * @param {unknown} valor
 * @returns {string}
 */
export function escapeHTML(valor) {
  return String(valor ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Diz se um valor ainda está pendente de confirmação pela LAES.
 * Vazio, null ou texto com o marcador contam como pendente.
 * @param {unknown} valor
 */
export function isPending(valor) {
  if (valor === null || valor === undefined) return true;
  if (typeof valor !== 'string') return false;
  return valor.trim() === '' || valor.includes(PENDENTE);
}

/** HTML do selo visual usado no lugar do marcador. */
export const pendingBadge = (rotulo = 'a confirmar pela LAES') =>
  `<span class="pending" title="${escapeHTML(PENDENTE)}">${escapeHTML(rotulo)}</span>`;

/** true para links mailto: e tel:, que abrem o aplicativo de e-mail ou de telefone. */
export const isAppLink = (url) => /^(mailto|tel):/i.test(String(url ?? ''));

/**
 * Atributos de um link vindo do JSON: endereços da web abrem em nova aba;
 * mailto: e tel: abrem o aplicativo da pessoa, sem aba nova.
 * @param {string} url
 * @returns {string} trecho de HTML com href (e target/rel quando for o caso)
 */
export function linkAttrs(url) {
  const href = `href="${escapeHTML(url)}"`;
  return isAppLink(url) ? href : `${href} target="_blank" rel="noopener noreferrer"`;
}

/**
 * Texto seguro para HTML em que o marcador [conteúdo a confirmar pela LAES]
 * vira um selo visual. Se o valor estiver vazio, mostra só o selo.
 * @param {unknown} valor
 * @returns {string} HTML
 */
export function text(valor) {
  if (valor === null || valor === undefined || String(valor).trim() === '') {
    return pendingBadge();
  }
  return escapeHTML(valor).replaceAll(escapeHTML(PENDENTE), pendingBadge());
}

/**
 * Cria um elemento a partir de uma string HTML (apenas HTML gerado pelo site).
 * @param {string} html
 * @returns {Element}
 */
export function htmlToElement(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html.trim();
  return tpl.content.firstElementChild;
}

/**
 * Atrasa a execução de uma função até o usuário parar de digitar.
 * @param {Function} fn
 * @param {number} espera em milissegundos
 */
export function debounce(fn, espera = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), espera);
  };
}

/** true se a pessoa pediu ao sistema para reduzir animações. */
export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** true se o foco está em um campo de texto (para não roubar atalhos de teclado). */
export function isTyping(evento) {
  const alvo = evento.target;
  return (
    alvo instanceof HTMLElement &&
    (alvo.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName))
  );
}

/**
 * Copia um texto para a área de transferência.
 * @param {string} conteudo
 * @returns {Promise<boolean>} true se deu certo
 */
export async function copyToClipboard(conteudo) {
  try {
    await navigator.clipboard.writeText(conteudo);
    return true;
  } catch {
    return false;
  }
}
