/**
 * 404.js · Página "não encontrada" (404.html).
 *
 * - Mostra o endereço pedido como um erro do bash ("cd: ...: No such file or directory")
 * - Sugere a página mais parecida ("Você quis dizer eventos.html?"), pela
 *   distância de edição entre o endereço digitado e o nome de cada página
 * - Lista as páginas do site e traz o terminal da LAES com todos os comandos
 *
 * O <base> criado no <head> faz os caminhos relativos partirem da raiz do site,
 * mesmo quando o endereço errado está dentro de uma pasta.
 */
import '../commands/index.js';
import { $, escapeHTML } from '../core/dom.js';
import { normalize, slugify } from '../core/format.js';
import { PAGES } from '../core/pages.js';
import { createTerminal } from '../components/terminal.js';

/** Caminho pedido, sem a raiz do site (ex.: "pasta/evento"). */
function caminhoPedido() {
  const raiz = new URL(document.baseURI).pathname;
  let caminho = location.pathname.startsWith(raiz) ? location.pathname.slice(raiz.length) : location.pathname;
  try {
    caminho = decodeURIComponent(caminho);
  } catch {
    /* endereço com % inválido: mostra como veio */
  }
  return caminho.replace(/^\/+|\/+$/g, '').slice(0, 80);
}

/** Distância de edição (Levenshtein): quantas letras trocar, incluir ou tirar. */
function distancia(a, b) {
  let anterior = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const atual = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      atual[j] = Math.min(anterior[j] + 1, atual[j - 1] + 1, anterior[j - 1] + custo);
    }
    anterior = atual;
  }
  return anterior[b.length];
}

/**
 * Página mais parecida com o último pedaço do endereço, ou null.
 * "evento" sugere eventos.html; "processo" sugere processo-seletivo.html.
 */
function sugerir(caminho) {
  const nome = slugify(normalize(caminho.split('/').pop()).replace(/\.html?$/, ''));
  if (nome.length < 2) return null;
  let melhor = null;
  for (const pagina of PAGES) {
    const chaves = [
      pagina.id,
      pagina.arquivo.replace(/\.html$/, ''),
      slugify(pagina.titulo),
      pagina.tituloCurto && slugify(pagina.tituloCurto),
      pagina.id === 'inicio' && 'home',
    ].filter(Boolean);
    for (const chave of chaves) {
      const comeca = nome.length >= 3 && (chave.startsWith(nome) || nome.startsWith(chave));
      const d = comeca ? 0 : distancia(nome, chave);
      if (!melhor || d < melhor.d) melhor = { pagina, d };
    }
  }
  const limite = Math.max(2, Math.floor(nome.length / 3));
  return melhor && melhor.d <= limite ? melhor.pagina : null;
}

function renderErro(caminho, sugestao) {
  const alvo = caminho || 'esta página';
  $('[data-erro]').textContent = `bash: cd: ${alvo}: No such file or directory`;
  if (sugestao) {
    const caixa = $('[data-sugestao]');
    caixa.innerHTML = `Você quis dizer <a href="${escapeHTML(sugestao.href)}">${escapeHTML(sugestao.arquivo)}</a>? <span class="nf-hero__desc">${escapeHTML(sugestao.descricao)}</span>`;
    caixa.hidden = false;
  }
}

function renderPaginas() {
  $('[data-paginas]').innerHTML = PAGES.map(
    (p) => `
      <li>
        <a class="nf-list__link" href="${escapeHTML(p.href)}">
          <span class="nf-list__file">${escapeHTML(p.arquivo)}</span>
          <span class="nf-list__desc">${escapeHTML(p.descricao)}</span>
        </a>
      </li>`,
  ).join('');
}

/** Com o <base>, "#conteudo" apontaria para a raiz do site: o link de pular usa o endereço atual. */
function corrigirLinkDePular() {
  const link = $('[data-skip-link]');
  if (link) link.href = `${location.href.split('#')[0]}#conteudo`;
}

const caminho = caminhoPedido();
const sugestao = sugerir(caminho);
corrigirLinkDePular();
renderErro(caminho, sugestao);
renderPaginas();

const raizTerminal = $('[data-terminal]');
if (raizTerminal) {
  const term = createTerminal(raizTerminal);
  term.printHTML(`<span class="tok-err">bash: cd: ${escapeHTML(caminho || 'esta página')}: No such file or directory</span>`);
  if (sugestao) term.printHTML(`Tente <span class="tok-f">cd ${escapeHTML(sugestao.id === 'inicio' ? '~' : sugestao.id)}</span>`);
}
