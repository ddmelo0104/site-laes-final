/**
 * faq.js · Perguntas frequentes (faq.html), no formato de uma página de
 * manual: LAES(1).
 *
 * - Sanfona acessível: cada pergunta é um botão com aria-expanded que abre a
 *   resposta logo abaixo
 * - Busca com destaque (<mark>), sem diferenciar acentos; a resposta que
 *   contém o termo buscado já aparece aberta
 * - Filtro por seção, guardado no endereço: faq.html?q=entrar&secao=participar
 * - Link direto: faq.html#<id> abre a pergunta; botão para copiar o link
 *
 * O conteúdo fica em data/faq.json (ver README).
 */
import { $, $$, escapeHTML, text, isPending, copyToClipboard, debounce, isAppLink, linkAttrs, PENDENTE } from '../core/dom.js';
import { fetchJSON, renderState, renderLoadError } from '../core/data.js';
import { formatShortDate, normalize, plural } from '../core/format.js';
import { searchTerms, matchesAll, highlightTerms } from '../core/highlight.js';
import { icon } from '../core/icons.js';
import { observeReveal } from '../components/effects.js';
import { toast } from '../components/toast.js';

const corpo = $('[data-perguntas]');
const campoBusca = $('#busca-faq');

let dados = { secoes: {}, perguntas: [] };
let todas = [];
const estado = { q: '', secao: 'todas' };
/** Perguntas que a pessoa abriu (continuam abertas ao filtrar). */
const abertas = new Set();
let jaAnimou = false;

/** Perguntas válidas: id no formato de link, pergunta preenchida e seção conhecida. */
const perguntasValidas = (json) =>
  (json.perguntas ?? []).filter(
    (p) => p && /^[a-z0-9-]+$/.test(p.id ?? '') && p.pergunta && !isPending(p.pergunta) && json.secoes?.[p.secao],
  );

/** Links das respostas: páginas do próprio site, endereços https ou e-mail (mailto:). */
function hrefSeguro(href) {
  const valor = String(href ?? '');
  if (/^https:\/\/[^\s"<>]+$/i.test(valor)) return valor;
  if (/^mailto:[^\s"<>@]+@[^\s"<>@]+\.[a-z]{2,}$/i.test(valor)) return valor;
  if (/^[a-z0-9-]+\.html(?:[?#][\w=&%.-]*)?$/i.test(valor)) return valor;
  return '';
}

/* ---- Endereço (busca e seção na URL) ----------------------------------------------------------- */

function lerURL() {
  const parametros = new URLSearchParams(location.search);
  estado.q = parametros.get('q') ?? '';
  const secao = parametros.get('secao');
  estado.secao = secao && dados.secoes[secao] ? secao : 'todas';
}

/** Escreve busca e seção no endereço, sem recarregar e sem criar histórico. */
function escreverURL() {
  const parametros = new URLSearchParams();
  if (estado.q) parametros.set('q', estado.q);
  if (estado.secao !== 'todas') parametros.set('secao', estado.secao);
  const busca = parametros.toString();
  history.replaceState(null, '', `${location.pathname}${busca ? `?${busca}` : ''}${location.hash}`);
}

const filtrosAtivos = () => Boolean(estado.q.trim()) || estado.secao !== 'todas';

/* ---- Busca ------------------------------------------------------------------------------------------ */

function textosDeBusca(pergunta) {
  return {
    pergunta: normalize([pergunta.pergunta, dados.secoes[pergunta.secao]?.rotulo].join(' ')),
    resposta: normalize([...(pergunta.resposta ?? []), ...(pergunta.links ?? []).map((l) => l.rotulo)].join(' ')),
  };
}

function filtrar(perguntas) {
  const termos = searchTerms(estado.q);
  return perguntas.filter((p) => {
    if (estado.secao !== 'todas' && p.secao !== estado.secao) return false;
    if (!termos.length) return true;
    const textos = textosDeBusca(p);
    return matchesAll(`${textos.pergunta} ${textos.resposta}`, termos);
  });
}

/** A busca achou algo na resposta: a pergunta já aparece aberta. */
function achouNaResposta(pergunta) {
  const termos = searchTerms(estado.q);
  return termos.length > 0 && termos.some((t) => textosDeBusca(pergunta).resposta.includes(t));
}

/** Destaca a busca, mas mantém o aviso "a confirmar pela LAES" quando o texto tem o marcador. */
function realcar(valor) {
  const texto = String(valor ?? '');
  if (!texto.trim() || texto.includes(PENDENTE)) return text(texto);
  return highlightTerms(texto, estado.q);
}

/* ---- Pergunta e resposta ------------------------------------------------------------------------------ */

function linksDaResposta(pergunta) {
  const links = (pergunta.links ?? [])
    .map((l) => ({ ...l, href: hrefSeguro(l.href) }))
    .filter((l) => l.href && l.rotulo);
  if (!links.length) return '';
  const itens = links.map((l) => {
    // Páginas do site abrem na mesma aba; https em nova aba; mailto: no aplicativo de e-mail.
    const externo = l.href.startsWith('https://');
    const atributos = externo || isAppLink(l.href) ? linkAttrs(l.href) : `href="${escapeHTML(l.href)}"`;
    return `<li><a ${atributos}>${realcar(l.rotulo)}${externo ? icon('external', { className: 'icon--external' }) : ''}</a></li>`;
  });
  return `<ul class="faq-item__links" role="list">${itens.join('')}</ul>`;
}

function item(pergunta) {
  const aberta = abertas.has(pergunta.id) || achouNaResposta(pergunta);
  const paragrafos = (pergunta.resposta ?? []).map((p) => `<p>${realcar(p)}</p>`).join('') || `<p>${text('')}</p>`;
  return `
    <div class="faq-item" id="${pergunta.id}" data-reveal>
      <h3 class="faq-item__q">
        <button type="button" class="faq-item__btn" id="${pergunta.id}-botao" aria-expanded="${aberta}" aria-controls="${pergunta.id}-resposta" data-pergunta="${pergunta.id}">
          <span class="faq-item__text">${realcar(pergunta.pergunta)}</span>
          ${icon('chevron-down', { className: 'faq-item__chevron' })}
        </button>
      </h3>
      <div class="faq-item__a" id="${pergunta.id}-resposta"${aberta ? '' : ' hidden'}>
        ${paragrafos}
        ${linksDaResposta(pergunta)}
        <button type="button" class="btn btn--ghost btn--sm faq-item__copy" data-copiar="${pergunta.id}">${icon('link')}Copiar link<span class="visually-hidden"> desta pergunta</span></button>
      </div>
    </div>`;
}

/** Cabeçalho "NOME / SINOPSE" de uma página de manual, mostrado sem filtros. */
const cabecalhoDoManual = () => `
  <div class="manpage__intro">
    <p><span class="manpage__label">NOME</span> laes - perguntas frequentes sobre a Liga Acadêmica de Engenharia de Software do UniCatólica</p>
    <p><span class="manpage__label">SINOPSE</span> <code>man laes [termo]</code>, também no terminal da <a href="index.html">página inicial</a></p>
  </div>`;

function renderPerguntas(perguntas) {
  if (!perguntas.length) {
    renderState(
      corpo,
      filtrosAtivos()
        ? {
            tipo: 'vazio',
            titulo: 'Nenhuma pergunta encontrada. Tente outra palavra ou mande sua dúvida pelo contato.',
            codigo: `man: nenhuma entrada para "${estado.q.trim() || estado.secao}"`,
            acao: { rotulo: 'Limpar filtros', onClick: limparFiltros },
          }
        : { tipo: 'vazio', titulo: 'Nenhuma pergunta publicada ainda.', codigo: 'man: nenhuma entrada de manual para laes' },
    );
    return;
  }
  const secoes = Object.entries(dados.secoes)
    .map(([chave, secao]) => [chave, secao, perguntas.filter((p) => p.secao === chave)])
    .filter(([, , doGrupo]) => doGrupo.length);
  corpo.innerHTML =
    (filtrosAtivos() ? '' : cabecalhoDoManual()) +
    secoes
      .map(
        ([chave, secao, doGrupo]) => `
        <section class="man-section" aria-labelledby="secao-${escapeHTML(chave)}">
          <h2 class="man-section__title" id="secao-${escapeHTML(chave)}">${escapeHTML(secao.rotulo)}</h2>
          <div class="man-section__items">${doGrupo.map(item).join('')}</div>
        </section>`,
      )
      .join('');
  if (jaAnimou) $$('[data-reveal]', corpo).forEach((el) => el.classList.add('is-visible'));
  else observeReveal(corpo);
  jaAnimou = true;
}

/** Chips de seção, com a quantidade de perguntas em cada uma. */
function renderSecoes() {
  const chip = (chave, rotulo, total) =>
    `<button type="button" class="chip" data-secao="${escapeHTML(chave)}" aria-pressed="${estado.secao === chave}">${escapeHTML(rotulo)} <span class="chip__count">${total}</span></button>`;
  const chips = Object.entries(dados.secoes)
    .map(([chave, { rotulo }]) => [chave, rotulo, todas.filter((p) => p.secao === chave).length])
    .filter(([, , total]) => total > 0)
    .map(([chave, rotulo, total]) => chip(chave, rotulo, total));
  $('[data-secoes]').innerHTML = [chip('todas', 'todas', todas.length), ...chips].join('');
}

function atualizarControles(encontradas) {
  if (campoBusca.value !== estado.q) campoBusca.value = estado.q;
  $$('[data-secao]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.secao === estado.secao)));
  $('[data-limpar]').hidden = !filtrosAtivos();
  const total = plural(todas.length, 'pergunta', 'perguntas');
  $('[data-contagem]').textContent = filtrosAtivos()
    ? `${encontradas} de ${total}${estado.q.trim() ? ` para "${estado.q.trim()}"` : ''}`
    : total;
}

function renderizar() {
  const encontradas = filtrar(todas);
  renderPerguntas(encontradas);
  renderSecoes();
  atualizarControles(encontradas.length);
  escreverURL();
}

function limparFiltros() {
  estado.q = '';
  estado.secao = 'todas';
  renderizar();
  campoBusca.focus();
}

/* ---- Abrir, fechar, copiar e link direto ----------------------------------------------------------- */

function alternar(id, abrir) {
  const botao = document.getElementById(`${id}-botao`);
  const resposta = document.getElementById(`${id}-resposta`);
  if (!botao || !resposta) return;
  const aberta = abrir ?? botao.getAttribute('aria-expanded') !== 'true';
  botao.setAttribute('aria-expanded', String(aberta));
  resposta.hidden = !aberta;
  if (aberta) abertas.add(id);
  else abertas.delete(id);
}

async function copiarLink(id) {
  const url = new URL(`#${id}`, location.href.split('#')[0]).href;
  const ok = await copyToClipboard(url);
  toast(ok ? 'Link da pergunta copiado.' : 'Não foi possível copiar o link.', { tipo: ok ? 'sucesso' : 'erro' });
}

function aoClicar(evento) {
  const botao = evento.target.closest('[data-pergunta]');
  if (botao) {
    alternar(botao.dataset.pergunta);
    return;
  }
  const copiar = evento.target.closest('[data-copiar]');
  if (copiar) copiarLink(copiar.dataset.copiar);
}

/** Com #id no endereço, abre a pergunta, rola até ela e põe o foco no botão. */
function mostrarPerguntaDoEndereco() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id || !todas.some((p) => p.id === id)) return;
  // A pergunta pode estar escondida pelos filtros: nesse caso, os filtros são limpos.
  if (!document.getElementById(id)) {
    estado.q = '';
    estado.secao = 'todas';
    renderizar();
  }
  const alvo = document.getElementById(id);
  if (!alvo) return;
  alternar(id, true);
  alvo.classList.add('is-visible', 'is-target');
  alvo.scrollIntoView({ block: 'center' });
  document.getElementById(`${id}-botao`)?.focus({ preventScroll: true });
  setTimeout(() => alvo.classList.remove('is-target'), 2600);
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
  $('[data-secoes]').addEventListener('click', (evento) => {
    const chip = evento.target.closest('[data-secao]');
    if (!chip) return;
    estado.secao = chip.dataset.secao === estado.secao ? 'todas' : chip.dataset.secao;
    renderizar();
  });
  $('[data-limpar]').addEventListener('click', limparFiltros);
  $('[data-abrir-todas]').addEventListener('click', () => $$('[data-pergunta]', corpo).forEach((b) => alternar(b.dataset.pergunta, true)));
  $('[data-fechar-todas]').addEventListener('click', () => $$('[data-pergunta]', corpo).forEach((b) => alternar(b.dataset.pergunta, false)));
  corpo.addEventListener('click', aoClicar);
  window.addEventListener('hashchange', mostrarPerguntaDoEndereco);
}

/* ---- Inicialização ------------------------------------------------------------------------------------ */

function renderResumo() {
  const secoes = new Set(todas.map((p) => p.secao)).size;
  $('[data-resumo]').innerHTML = `$ man laes <span aria-hidden="true">→</span> <strong>${escapeHTML(
    plural(todas.length, 'pergunta', 'perguntas'),
  )}</strong> em ${escapeHTML(plural(secoes, 'seção', 'seções'))}`;
  const atualizado = formatShortDate(dados.atualizadoEm);
  $('[data-rodape-data]').textContent = atualizado ? `atualizado em ${atualizado}` : '';
}

async function iniciar() {
  try {
    dados = await fetchJSON('data/faq.json');
  } catch (erro) {
    renderLoadError(corpo, erro, iniciar);
    return;
  }
  dados.secoes ??= {};
  todas = perguntasValidas(dados);
  lerURL();
  renderResumo();
  renderizar();
  mostrarPerguntaDoEndereco();
}

ligarControles();
iniciar();
