/**
 * noticias.js · Notícias (noticias.html), no formato de um CHANGELOG.
 *
 * - Notícias agrupadas por ano, com a data no formato AAAA-MM-DD
 * - "Ler mais" abre o texto completo na própria lista (aria-expanded)
 * - Link direto: noticias.html#<id> abre e destaca a notícia
 * - Copiar link, "Ver na agenda" (eventos.html#id) e "Ver o projeto"
 *
 * O conteúdo fica em data/noticias.json (ver README).
 */
import { $, escapeHTML, text, isPending, copyToClipboard } from '../core/dom.js';
import { fetchJSON, renderState, renderLoadError } from '../core/data.js';
import { parseDate, formatDate, formatShortDate, plural } from '../core/format.js';
import { icon } from '../core/icons.js';
import { observeReveal } from '../components/effects.js';
import { toast } from '../components/toast.js';

const lista = $('[data-noticias]');

let dados = { noticias: [], categorias: {} };

/** Notícias válidas: id no formato de link, título e data AAAA-MM-DD. */
const noticiasValidas = (json) =>
  (json.noticias ?? []).filter(
    (n) => n && /^[a-z0-9-]+$/.test(n.id ?? '') && n.titulo && !isPending(n.titulo) && parseDate(n.data),
  );

/** Só aceita endereços https (o JSON é editado à mão). */
const urlSegura = (url) => (/^https:\/\/[^\s"<>]+$/i.test(url ?? '') ? url : '');

/** Mais recentes primeiro ("desc") ou mais antigas primeiro ("asc"). */
function ordenar(noticias, ordem = 'desc') {
  const fator = ordem === 'asc' ? 1 : -1;
  return [...noticias].sort((a, b) => fator * a.data.localeCompare(b.data) || a.titulo.localeCompare(b.titulo, 'pt-BR'));
}

/* ---- Notícia --------------------------------------------------------------------------------- */

function categoriasDaNoticia(noticia) {
  return (noticia.categorias ?? [])
    .map((chave) => `<span class="tag tag--neutral">${escapeHTML(dados.categorias[chave]?.rotulo ?? chave)}</span>`)
    .join('');
}

function textoCompleto(noticia) {
  const paragrafos = (noticia.corpo ?? []).map((p) => `<p>${text(p)}</p>`).join('');
  const citacao = noticia.citacao && !isPending(noticia.citacao)
    ? `<blockquote class="entry__quote"><p>“${escapeHTML(noticia.citacao)}”</p></blockquote>`
    : '';
  const url = urlSegura(noticia.fonte?.url);
  const fonte = url
    ? `<p class="entry__source">fonte: <a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(noticia.fonte.rotulo || url)}${icon('external', { className: 'icon--external' })}</a></p>`
    : '';
  return `${paragrafos}${citacao}${fonte}`;
}

function acoes(noticia) {
  const temTexto = (noticia.corpo ?? []).length || noticia.citacao || urlSegura(noticia.fonte?.url);
  const titulo = `<span class="visually-hidden">: ${escapeHTML(noticia.titulo)}</span>`;
  return `
    <div class="entry__actions">
      ${temTexto ? `<button type="button" class="btn btn--secondary btn--sm" aria-expanded="false" aria-controls="${noticia.id}-texto" data-expandir="${noticia.id}">${icon('chevron-down')}<span data-rotulo>Ler mais</span>${titulo}</button>` : ''}
      ${noticia.evento ? `<a class="btn btn--ghost btn--sm" href="eventos.html#${encodeURIComponent(noticia.evento)}">${icon('calendar')}Ver na agenda${titulo}</a>` : ''}
      ${noticia.projeto ? `<a class="btn btn--ghost btn--sm" href="projetos.html#${encodeURIComponent(noticia.projeto)}">${icon('folder')}Ver o projeto${titulo}</a>` : ''}
      <button type="button" class="icon-btn entry__copy" data-copiar="${noticia.id}" aria-label="Copiar link da notícia: ${escapeHTML(noticia.titulo)}" title="Copiar link">${icon('link')}</button>
    </div>`;
}

function entrada(noticia) {
  return `
    <li>
      <article class="entry" id="${noticia.id}" tabindex="-1" aria-labelledby="${noticia.id}-titulo" data-reveal>
        <time class="entry__date" datetime="${escapeHTML(noticia.data)}">
          <span aria-hidden="true">${escapeHTML(noticia.data)}</span>
          <span class="visually-hidden">${escapeHTML(formatDate(noticia.data))}</span>
        </time>
        <div class="entry__body">
          <div class="entry__tags">${categoriasDaNoticia(noticia)}</div>
          <h3 class="entry__title" id="${noticia.id}-titulo">${escapeHTML(noticia.titulo)}</h3>
          <p class="entry__summary">${text(noticia.resumo)}</p>
          <div class="entry__more" id="${noticia.id}-texto" hidden>${textoCompleto(noticia)}</div>
          ${acoes(noticia)}
        </div>
      </article>
    </li>`;
}

/** Lista agrupada por ano: cada ano é um "## 2026" do CHANGELOG. */
function renderLista(noticias) {
  if (!noticias.length) {
    renderState(lista, { tipo: 'vazio', titulo: 'Nenhuma notícia publicada ainda.', codigo: 'CHANGELOG.md: 0 linhas' });
    return;
  }
  const anos = new Map();
  noticias.forEach((n) => {
    const ano = n.data.slice(0, 4);
    if (!anos.has(ano)) anos.set(ano, []);
    anos.get(ano).push(n);
  });
  lista.innerHTML = [...anos]
    .map(
      ([ano, doAno]) => `
      <section class="changelog__year" aria-labelledby="ano-${ano}">
        <h2 class="changelog__heading" id="ano-${ano}"><span aria-hidden="true">## </span>${ano}</h2>
        <ol class="changelog__list" role="list">${doAno.map(entrada).join('')}</ol>
      </section>`,
    )
    .join('');
  observeReveal(lista);
}

/* ---- Abrir, copiar e link direto -------------------------------------------------------------------- */

function alternar(id, abrir) {
  const botao = lista.querySelector(`[data-expandir="${CSS.escape(id)}"]`);
  const texto = document.getElementById(`${id}-texto`);
  if (!botao || !texto) return;
  const aberto = abrir ?? botao.getAttribute('aria-expanded') !== 'true';
  botao.setAttribute('aria-expanded', String(aberto));
  botao.querySelector('[data-rotulo]').textContent = aberto ? 'Mostrar menos' : 'Ler mais';
  texto.hidden = !aberto;
}

async function copiarLink(id) {
  const url = new URL(`#${id}`, location.href.split('#')[0]).href;
  const ok = await copyToClipboard(url);
  toast(ok ? 'Link da notícia copiado.' : 'Não foi possível copiar o link.', { tipo: ok ? 'sucesso' : 'erro' });
}

function aoClicar(evento) {
  const expandir = evento.target.closest('[data-expandir]');
  if (expandir) {
    alternar(expandir.dataset.expandir);
    return;
  }
  const copiar = evento.target.closest('[data-copiar]');
  if (copiar) copiarLink(copiar.dataset.copiar);
}

/** Com #id no endereço, abre a notícia, rola até ela e destaca. */
function mostrarNoticiaDoEndereco() {
  const id = decodeURIComponent(location.hash.slice(1));
  const alvo = id ? document.getElementById(id) : null;
  if (!alvo?.classList.contains('entry')) return;
  alternar(id, true);
  alvo.classList.add('is-visible', 'is-target');
  alvo.scrollIntoView({ block: 'start' });
  alvo.focus({ preventScroll: true });
  setTimeout(() => alvo.classList.remove('is-target'), 2600);
}

/* ---- Cabeçalho --------------------------------------------------------------------------------------- */

function renderResumo(noticias) {
  const ultima = ordenar(noticias)[0];
  $('[data-resumo]').innerHTML = ultima
    ? `$ head CHANGELOG.md <span aria-hidden="true">→</span> <strong>${escapeHTML(plural(noticias.length, 'notícia', 'notícias'))}</strong>, a mais recente em ${escapeHTML(formatShortDate(ultima.data))}`
    : '$ head CHANGELOG.md <span aria-hidden="true">→</span> nenhuma notícia ainda';
  const atualizado = formatShortDate(dados.atualizadoEm);
  $('[data-atualizado]').textContent = atualizado ? `// lista atualizada em ${atualizado}` : '';
}

/* ---- Inicialização ------------------------------------------------------------------------------------ */

async function iniciar() {
  try {
    dados = await fetchJSON('data/noticias.json');
  } catch (erro) {
    renderLoadError(lista, erro, iniciar);
    return;
  }
  dados.categorias ??= {};
  const noticias = noticiasValidas(dados);
  renderResumo(noticias);
  renderLista(ordenar(noticias));
  mostrarNoticiaDoEndereco();
}

lista.addEventListener('click', aoClicar);
window.addEventListener('hashchange', mostrarNoticiaDoEndereco);
iniciar();
