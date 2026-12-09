/**
 * commands/util.js · Funções de apoio para escrever comandos do terminal.
 *
 * O terminal mostra HTML gerado pelo site. Todo texto vindo de JSON passa
 * por termText() (ou escapeHTML) antes de ser impresso.
 */
import { escapeHTML, PENDENTE } from '../core/dom.js';
import { termRow } from '../components/terminal.js';

const AVISO_PENDENTE = '<span class="tok-warn">a confirmar pela LAES</span>';

/**
 * Texto seguro para o terminal. O marcador [conteúdo a confirmar pela LAES]
 * vira um aviso amarelo; valor vazio vira só o aviso.
 * @param {unknown} valor
 */
export function termText(valor) {
  if (valor === null || valor === undefined || String(valor).trim() === '') return AVISO_PENDENTE;
  return escapeHTML(valor).replaceAll(escapeHTML(PENDENTE), AVISO_PENDENTE);
}

/** Link interno (abre na mesma aba). */
export const termLink = (href, rotulo = href) => `<a href="${escapeHTML(href)}">${escapeHTML(rotulo)}</a>`;

/** Link para outro site (abre em nova aba). */
export const termExternalLink = (href, rotulo = href) =>
  `<a href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">${escapeHTML(rotulo)}</a>`;

/**
 * Linha "chave   valor" com a chave alinhada (o valor quebra na própria coluna).
 * @param {string} chave
 * @param {string} valorHTML HTML já seguro
 * @param {number} [largura] colunas reservadas para a chave
 */
export const termPair = (chave, valorHTML, largura = 12) =>
  termRow(`<span class="tok-p">${escapeHTML(chave)}</span>`, valorHTML, largura);

/** Nome de comando destacado, para dicas como "digite cd eventos". */
export const termCmd = (comando) => `<span class="tok-f">${escapeHTML(comando)}</span>`;
