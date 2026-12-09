/**
 * highlight.js · Destaque dos termos buscados com <mark>, sem diferenciar
 * maiúsculas nem acentos ("noticias" destaca "Notícias").
 *
 * Usado pelas buscas das páginas Projetos, Notícias e Perguntas frequentes.
 */
import { escapeHTML } from './dom.js';
import { normalize } from './format.js';

/**
 * Separa a busca em termos normalizados ("Git  Hub" vira ["git", "hub"]).
 * @param {string} consulta
 * @returns {string[]}
 */
export const searchTerms = (consulta) => normalize(consulta).split(/\s+/).filter(Boolean);

/**
 * true se o texto contém todos os termos da busca (busca vazia combina com tudo).
 * @param {string} texto texto já normalizado com normalize()
 * @param {string[]} termos resultado de searchTerms()
 */
export const matchesAll = (texto, termos) => termos.every((termo) => texto.includes(termo));

/**
 * Texto seguro para HTML com os termos da busca envolvidos em <mark>.
 * Compara caractere a caractere na versão sem acentos e marca as mesmas
 * posições no texto original, para o destaque cair na palavra acentuada.
 * @param {string} texto texto original (sem HTML)
 * @param {string} consulta o que a pessoa digitou
 * @returns {string} HTML
 */
export function highlightTerms(texto, consulta) {
  const original = String(texto ?? '');
  const termos = searchTerms(consulta);
  if (!termos.length) return escapeHTML(original);

  const caracteres = [...original];
  const normalizados = caracteres.map((c) => normalize(c) || c);
  // Algum caractere virou mais de uma letra (ligaduras raras): melhor não destacar.
  if (normalizados.some((c) => c.length !== 1)) return escapeHTML(original);
  const base = normalizados.join('');

  const marcado = new Array(caracteres.length).fill(false);
  for (const termo of termos) {
    let inicio = base.indexOf(termo);
    while (inicio !== -1) {
      for (let i = inicio; i < inicio + termo.length; i += 1) marcado[i] = true;
      inicio = base.indexOf(termo, inicio + termo.length);
    }
  }

  let html = '';
  let dentro = false;
  caracteres.forEach((c, i) => {
    if (marcado[i] && !dentro) html += '<mark>';
    if (!marcado[i] && dentro) html += '</mark>';
    dentro = marcado[i];
    html += escapeHTML(c);
  });
  return dentro ? `${html}</mark>` : html;
}
