/**
 * noticias.js · Notícias (noticias.html), no formato de um CHANGELOG.
 *
 * - Notícias agrupadas por ano, com a data no formato AAAA-MM-DD
 * - "Ler mais" abre o texto completo na própria lista (aria-expanded)
 * - Link direto: noticias.html#<id> abre e destaca a notícia
 * - Copiar link, "Ver na agenda" (eventos.html#id) e "Ver o projeto"
 * - Busca com destaque (<mark>), filtro por categoria e ordem, guardados no
 *   endereço: noticias.html?q=git&categoria=evento&ordem=asc
 *
 * O conteúdo fica em data/noticias.json (ver README).
 */
import { $, $$, escapeHTML, text, isPending, copyToClipboard, debounce, PENDENTE } from '../core/dom.js';
import { fetchJSON, renderState, renderLoadError } from '../core/data.js';
import { parseDate, formatDate, formatShortDate, normalize, plural } from '../core/format.js';
import { searchTerms, matchesAll, highlightTerms } from '../core/highlight.js';
import { icon } from '../core/icons.js';
import { observeReveal } from '../components/effects.js';
import { toast } from '../components/toast.js';

const lista = $('[data-noticias]');
const campoBusca = $('#busca-noticias');

let dados = { noticias: [], categorias: {} };
let todas = [];
const estado = { q: '', categoria: 'todas', ordem: 'desc' };
/** Notícias que a pessoa abriu com "Ler mais" (continuam abertas ao filtrar). */
const abertas = new Set();
let jaAnimou = false;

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

/* ---- Endereço (busca e filtros na URL) ------------------------------------------------------- */

function lerURL() {
  const parametros = new URLSearchParams(location.search);
  estado.q = parametros.get('q') ?? '';
  const categoria = parametros.get('categoria');
  estado.categoria = categoria && dados.categorias[categoria] ? categoria : 'todas';
  estado.ordem = parametros.get('ordem') === 'asc' ? 'asc' : 'desc';
}

/** Escreve busca e filtros no endereço, sem recarregar e sem criar histórico. */
function escreverURL() {
  const parametros = new URLSearchParams();
  if (estado.q) parametros.set('q', estado.q);
  if (estado.categoria !== 'todas') parametros.set('categoria', estado.categoria);
  if (estado.ordem !== 'desc') parametros.set('ordem', estado.ordem);
  const busca = parametros.toString();
  history.replaceState(null, '', `${location.pathname}${busca ? `?${busca}` : ''}${location.hash}`);
}

const filtrosAtivos = () => Boolean(estado.q.trim()) || estado.categoria !== 'todas';

/* ---- Busca e filtros ------------------------------------------------------------------------ */

/** Texto do resumo (título, resumo, categorias) e do texto completo, normalizados para a busca. */
function textosDeBusca(noticia) {
  const categorias = (noticia.categorias ?? []).map((c) => dados.categorias[c]?.rotulo ?? c);
  return {
    topo: normalize([noticia.titulo, noticia.resumo, ...categorias].join(' ')),
    texto: normalize([...(noticia.corpo ?? []), noticia.citacao, noticia.fonte?.rotulo].join(' ')),
  };
}

function filtrar(noticias) {
  const termos = searchTerms(estado.q);
  return noticias.filter((n) => {
    if (estado.categoria !== 'todas' && !(n.categorias ?? []).includes(estado.categoria)) return false;
    if (!termos.length) return true;
    const { topo, texto } = textosDeBusca(n);
    return matchesAll(`${topo} ${texto}`, termos);
  });
}

/** A busca achou algo no texto completo: a notícia já aparece aberta. */
function achouNoTexto(noticia) {
  const termos = searchTerms(estado.q);
  return termos.length > 0 && termos.some((t) => textosDeBusca(noticia).texto.includes(t));
}

/** Destaca a busca, mas mantém o aviso "a confirmar pela LAES" quando o texto tem o marcador. */
function realcar(valor) {
  const texto = String(valor ?? '');
  if (!texto.trim() || texto.includes(PENDENTE)) return text(texto);
  return highlightTerms(texto, estado.q);
}

/* ---- Notícia --------------------------------------------------------------------------------- */

function categoriasDaNoticia(noticia) {
  return (noticia.categorias ?? [])
    .map((chave) => `<span class="tag tag--neutral">${escapeHTML(dados.categorias[chave]?.rotulo ?? chave)}</span>`)
    .join('');
}

function textoCompleto(noticia) {
  const paragrafos = (noticia.corpo ?? []).map((p) => `<p>${realcar(p)}</p>`).join('');
  const citacao = noticia.citacao && !isPending(noticia.citacao)
    ? `<blockquote class="entry__quote"><p>“${realcar(noticia.citacao)}”</p></blockquote>`
    : '';
  const url = urlSegura(noticia.fonte?.url);
  const fonte = url
    ? `<p class="entry__source">fonte: <a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(noticia.fonte.rotulo || url)}${icon('external', { className: 'icon--external' })}</a></p>`
    : '';
  return `${paragrafos}${citacao}${fonte}`;
}

function acoes(noticia, aberta) {
  const temTexto = (noticia.corpo ?? []).length || noticia.citacao || urlSegura(noticia.fonte?.url);
  const titulo = `<span class="visually-hidden">: ${escapeHTML(noticia.titulo)}</span>`;
  return `
    <div class="entry__actions">
      ${temTexto ? `<button type="button" class="btn btn--secondary btn--sm" aria-expanded="${aberta}" aria-controls="${noticia.id}-texto" data-expandir="${noticia.id}">${icon('chevron-down')}<span data-rotulo>${aberta ? 'Mostrar menos' : 'Ler mais'}</span>${titulo}</button>` : ''}
      ${noticia.evento ? `<a class="btn btn--ghost btn--sm" href="eventos.html#${encodeURIComponent(noticia.evento)}">${icon('calendar')}Ver na agenda${titulo}</a>` : ''}
      ${noticia.projeto ? `<a class="btn btn--ghost btn--sm" href="projetos.html#${encodeURIComponent(noticia.projeto)}">${icon('folder')}Ver o projeto${titulo}</a>` : ''}
      <button type="button" class="icon-btn entry__copy" data-copiar="${noticia.id}" aria-label="Copiar link da notícia: ${escapeHTML(noticia.titulo)}" title="Copiar link">${icon('link')}</button>
    </div>`;
}

function entrada(noticia) {
  const aberta = abertas.has(noticia.id) || achouNoTexto(noticia);
  return `
    <li>
      <article class="entry" id="${noticia.id}" tabindex="-1" aria-labelledby="${noticia.id}-titulo" data-reveal>
        <time class="entry__date" datetime="${escapeHTML(noticia.data)}">
          <span aria-hidden="true">${escapeHTML(noticia.data)}</span>
          <span class="visually-hidden">${escapeHTML(formatDate(noticia.data))}</span>
        </time>
        <div class="entry__body">
          <div class="entry__tags">${categoriasDaNoticia(noticia)}</div>
          <h3 class="entry__title" id="${noticia.id}-titulo">${realcar(noticia.titulo)}</h3>
          <p class="entry__summary">${realcar(noticia.resumo)}</p>
          <div class="entry__more" id="${noticia.id}-texto"${aberta ? '' : ' hidden'}>${textoCompleto(noticia)}</div>
          ${acoes(noticia, aberta)}
        </div>
      </article>
    </li>`;
}

/** Lista agrupada por ano: cada ano é um "## 2026" do CHANGELOG. */
function renderLista(noticias) {
  if (!noticias.length) {
    renderState(
      lista,
      filtrosAtivos()
        ? {
            tipo: 'vazio',
            titulo: 'Nenhuma notícia encontrada com esses filtros.',
            codigo: 'grep: CHANGELOG.md: nenhum resultado',
            acao: { rotulo: 'Limpar filtros', onClick: limparFiltros },
          }
        : { tipo: 'vazio', titulo: 'Nenhuma notícia publicada ainda.', codigo: 'CHANGELOG.md: 0 linhas' },
    );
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
  // Na primeira vez as notícias entram com animação; ao filtrar, aparecem direto.
  if (jaAnimou) $$('[data-reveal]', lista).forEach((el) => el.classList.add('is-visible'));
  else observeReveal(lista);
  jaAnimou = true;
}

/** Chips de categoria, com a quantidade de notícias em cada uma. */
function renderCategorias() {
  const chip = (chave, rotulo, total) =>
    `<button type="button" class="chip" data-categoria="${escapeHTML(chave)}" aria-pressed="${estado.categoria === chave}">${escapeHTML(rotulo)} <span class="chip__count">${total}</span></button>`;
  const chips = Object.entries(dados.categorias)
    .map(([chave, { rotulo }]) => [chave, rotulo, todas.filter((n) => (n.categorias ?? []).includes(chave)).length])
    .filter(([, , total]) => total > 0)
    .map(([chave, rotulo, total]) => chip(chave, rotulo, total));
  $('[data-categorias]').innerHTML = [chip('todas', 'todas', todas.length), ...chips].join('');
}

function atualizarControles(encontradas) {
  if (campoBusca.value !== estado.q) campoBusca.value = estado.q;
  $$('[data-ordem]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ordem === estado.ordem)));
  $$('[data-categoria]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.categoria === estado.categoria)));
  $('[data-limpar]').hidden = !filtrosAtivos();
  const total = plural(todas.length, 'notícia', 'notícias');
  $('[data-contagem]').textContent = filtrosAtivos()
    ? `${encontradas} de ${total}${estado.q.trim() ? ` para "${estado.q.trim()}"` : ''}`
    : total;
}

function renderizar() {
  const encontradas = ordenar(filtrar(todas), estado.ordem);
  renderLista(encontradas);
  renderCategorias();
  atualizarControles(encontradas.length);
  escreverURL();
}

function limparFiltros() {
  estado.q = '';
  estado.categoria = 'todas';
  renderizar();
  campoBusca.focus();
}

/* ---- Abrir, copiar e link direto -------------------------------------------------------------------- */

function alternar(id, abrir) {
  const botao = lista.querySelector(`[data-expandir="${CSS.escape(id)}"]`);
  const texto = document.getElementById(`${id}-texto`);
  if (!botao || !texto) return;
  const aberto = abrir ?? botao.getAttribute('aria-expanded') !== 'true';
  if (aberto) abertas.add(id);
  else abertas.delete(id);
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
  if (!id || !todas.some((n) => n.id === id)) return;
  // A notícia pode estar escondida pelos filtros: nesse caso, os filtros são limpos.
  if (!document.getElementById(id)) {
    estado.q = '';
    estado.categoria = 'todas';
    renderizar();
  }
  const alvo = document.getElementById(id);
  if (!alvo) return;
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

function ligarControles() {
  const buscar = debounce(() => {
    estado.q = campoBusca.value;
    renderizar();
  }, 120);
  campoBusca.addEventListener('input', buscar);
  campoBusca.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && campoBusca.value) {
      evento.stopPropagation();
      campoBusca.value = '';
      estado.q = '';
      renderizar();
    }
  });
  $('[data-categorias]').addEventListener('click', (evento) => {
    const chip = evento.target.closest('[data-categoria]');
    if (!chip) return;
    estado.categoria = chip.dataset.categoria === estado.categoria ? 'todas' : chip.dataset.categoria;
    renderizar();
  });
  $$('[data-ordem]').forEach((botao) =>
    botao.addEventListener('click', () => {
      estado.ordem = botao.dataset.ordem;
      renderizar();
    }),
  );
  $('[data-limpar]').addEventListener('click', limparFiltros);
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
  todas = noticiasValidas(dados);
  lerURL();
  renderResumo(todas);
  renderizar();
  mostrarNoticiaDoEndereco();
}

ligarControles();
lista.addEventListener('click', aoClicar);
window.addEventListener('hashchange', mostrarNoticiaDoEndereco);
iniciar();
