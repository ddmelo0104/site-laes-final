/**
 * syntax.js · Transforma objetos JavaScript em código colorido (HTML).
 *
 * Usado para mostrar dados "como um programador veria": o objeto de
 * configuração da Liga na página inicial, o corpo JSON do formulário de
 * contato e a visão em JSON dos cartões.
 */
import { escapeHTML } from './dom.js';

const IDENTIFICADOR = /^[A-Za-z_$][\w$]*$/;

const op = (s) => `<span class="tok-o">${s}</span>`;

function chave(nome, estilo) {
  const texto = estilo === 'js' && IDENTIFICADOR.test(nome) ? nome : `"${nome}"`;
  return `<span class="tok-p">${escapeHTML(texto)}</span>`;
}

/**
 * HTML colorido de um valor simples (texto, número, booleano ou null).
 * @param {unknown} valor
 */
export function primitive(valor) {
  if (valor === null || valor === undefined) return '<span class="tok-b">null</span>';
  if (typeof valor === 'boolean') return `<span class="tok-b">${valor}</span>`;
  if (typeof valor === 'number') return `<span class="tok-n">${valor}</span>`;
  const textoEscapado = String(valor).replaceAll('\\', '\\\\').replaceAll('"', '\\"').replaceAll('\n', '\\n');
  return `<span class="tok-s">"${escapeHTML(textoEscapado)}"</span>`;
}

/**
 * Gera as linhas (HTML) que representam um valor como código.
 * @param {unknown} valor objeto, array ou valor simples
 * @param {{estilo?: 'json'|'js', comentarios?: Record<string,string>, antes?: string, depois?: string}} [opcoes]
 *   estilo "js" tira as aspas das chaves; comentarios adiciona "// texto" ao lado de uma chave.
 * @returns {string[]} uma string HTML por linha
 */
export function codeLines(valor, { estilo = 'json', comentarios = {}, antes = '', depois = '' } = {}) {
  const linhas = [];
  const recuo = (nivel) => '  '.repeat(nivel);
  const comentario = (texto) => (texto ? ` <span class="tok-c">// ${escapeHTML(texto)}</span>` : '');
  const virgulaFinal = estilo === 'js';

  function percorrer(v, nivel, prefixo, sufixo, nota) {
    if (Array.isArray(v)) {
      const simples = v.every((item) => item === null || typeof item !== 'object');
      if (v.length === 0 || (simples && JSON.stringify(v).length <= 64)) {
        const itens = v.map(primitive).join(op(', '));
        linhas.push(`${recuo(nivel)}${prefixo}${op('[')}${itens}${op(']')}${sufixo}${comentario(nota)}`);
        return;
      }
      linhas.push(`${recuo(nivel)}${prefixo}${op('[')}${comentario(nota)}`);
      v.forEach((item, i) => {
        const ultimo = i === v.length - 1;
        percorrer(item, nivel + 1, '', !ultimo || virgulaFinal ? op(',') : '', null);
      });
      linhas.push(`${recuo(nivel)}${op(']')}${sufixo}`);
      return;
    }

    if (v && typeof v === 'object') {
      const entradas = Object.entries(v);
      if (entradas.length === 0) {
        linhas.push(`${recuo(nivel)}${prefixo}${op('{}')}${sufixo}${comentario(nota)}`);
        return;
      }
      linhas.push(`${recuo(nivel)}${prefixo}${op('{')}${comentario(nota)}`);
      entradas.forEach(([k, item], i) => {
        const ultimo = i === entradas.length - 1;
        percorrer(item, nivel + 1, `${chave(k, estilo)}${op(': ')}`, !ultimo || virgulaFinal ? op(',') : '', comentarios[k]);
      });
      linhas.push(`${recuo(nivel)}${op('}')}${sufixo}`);
      return;
    }

    linhas.push(`${recuo(nivel)}${prefixo}${primitive(v)}${sufixo}${comentario(nota)}`);
  }

  percorrer(valor, 0, antes, depois, null);
  return linhas;
}

/**
 * Junta as linhas em HTML pronto para um <code>.
 * @param {string[]} linhas
 * @param {{numerada?: boolean}} [opcoes] numerada envolve cada linha em <span class="line">
 */
export function linesToHTML(linhas, { numerada = false } = {}) {
  if (!numerada) return linhas.join('\n');
  return linhas.map((linha, i) => `<span class="line" data-line="${i + 1}">${linha || ' '}</span>`).join('');
}

/**
 * Atalho: objeto em JSON colorido (string HTML).
 * @param {unknown} valor
 */
export const highlightJSON = (valor) => linesToHTML(codeLines(valor, { estilo: 'json' }));
