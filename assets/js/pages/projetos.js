/**
 * projetos.js · Projetos da Liga (projetos.html).
 *
 * - Cartões no estilo da lista de repositórios do GitHub (laes/<repo>)
 * - Busca (tecla "/"), filtro por situação e por tecnologia, com o estado
 *   guardado na URL (ex.: projetos.html?situacao=em-andamento&tec=javascript)
 * - "README" de cada projeto em uma janela modal
 * - Link direto para um projeto: projetos.html#site-oficial
 *
 * Os projetos ficam em data/projetos.json (ver README para cadastrar novos).
 */
import { $, $$, escapeHTML, text, isPending, pendingBadge, copyToClipboard, debounce } from '../core/dom.js';
import { fetchJSON, renderState, renderLoadError } from '../core/data.js';
import { formatShortDate, normalize, plural } from '../core/format.js';
import { highlightTerms, searchTerms, matchesAll } from '../core/highlight.js';
import { icon } from '../core/icons.js';
import { openModal } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { observeReveal } from '../components/effects.js';

const lista = $('[data-projetos]');
const campoBusca = $('#busca-projetos');
const contagem = $('[data-contagem]');
const botaoLimpar = $('[data-limpar]');

const estado = { q: '', situacao: 'todos', tec: 'todas' };
let dados = null;
let jaAnimou = false;

/** Ordem de exibição: o que está andando primeiro, depois o concluído e o planejado. */
const ORDEM_SITUACAO = ['em-andamento', 'concluido', 'planejado'];

const CLASSE_SITUACAO = {
  'em-andamento': 'badge--accent badge--live',
  concluido: 'badge--success',
  planejado: 'badge--warning',
};

/* ---- Funções de apoio -------------------------------------------------------------------- */

/**
 * Rótulo legível da situação de um projeto ("em andamento", "concluído"...).
 * @param {string} chave situação no JSON
 * @returns {string}
 */
const rotuloSituacao = (chave) => dados.situacoes?.[chave]?.rotulo ?? chave;

/** Rótulo para uma contagem: "1 concluído", "5 concluídos" (usa rotuloPlural quando existe). */
const rotuloContado = (chave, total) =>
  `${total} ${total > 1 ? (dados.situacoes?.[chave]?.rotuloPlural ?? rotuloSituacao(chave)) : rotuloSituacao(chave)}`;

/**
 * Dados de uma tecnologia (rótulo e cor). Tecnologia fora da lista vira só o nome.
 * @param {string} chave
 * @returns {{rotulo: string, cor: string}}
 */
const tecnologia = (chave) => dados.tecnologias?.[chave] ?? { rotulo: chave, cor: '' };

/**
 * Cor segura para usar no atributo style: só aceita o formato #RGB ou #RRGGBB.
 * Qualquer outra coisa (texto digitado errado no JSON) cai na cor de destaque do tema.
 * @param {string} cor
 * @returns {string} declaração CSS ou texto vazio
 */
function estiloDaCor(cor) {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(cor ?? '') ? `--dot: ${cor}` : '';
}

/** Endereço completo do projeto (usado no botão "copiar link"). */
const urlDoProjeto = (projeto) => new URL(`projetos.html#${encodeURIComponent(projeto.id)}`, location.href).href;

/**
 * Ordena os projetos pela situação (ORDEM_SITUACAO) e, dentro dela, pelo nome.
 * @param {object[]} projetos
 * @returns {object[]} nova lista
 */
function ordenar(projetos) {
  const peso = (p) => {
    const indice = ORDEM_SITUACAO.indexOf(p.situacao);
    return indice === -1 ? ORDEM_SITUACAO.length : indice;
  };
  return [...projetos].sort((a, b) => peso(a) - peso(b) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

/* ---- Estado <-> URL ------------------------------------------------------------------------ */

/** Lê busca e filtros do endereço (?q=...&situacao=...&tec=...). */
function lerURL() {
  const parametros = new URLSearchParams(location.search);
  estado.q = parametros.get('q') ?? '';
  const situacao = parametros.get('situacao');
  estado.situacao = situacao && dados.situacoes?.[situacao] ? situacao : 'todos';
  const tec = parametros.get('tec');
  estado.tec = tec && dados.projetos.some((p) => p.tecnologias?.includes(tec)) ? tec : 'todas';
}

/** Escreve busca e filtros no endereço, sem recarregar e sem criar histórico. */
function escreverURL() {
  const parametros = new URLSearchParams();
  if (estado.q) parametros.set('q', estado.q);
  if (estado.situacao !== 'todos') parametros.set('situacao', estado.situacao);
  if (estado.tec !== 'todas') parametros.set('tec', estado.tec);
  const busca = parametros.toString();
  history.replaceState(null, '', `${location.pathname}${busca ? `?${busca}` : ''}${location.hash}`);
}

const filtrosAtivos = () => Boolean(estado.q) || estado.situacao !== 'todos' || estado.tec !== 'todas';

/* ---- Busca e filtros ------------------------------------------------------------------------ */

/** Todo o texto de um projeto, sem acentos, para a busca. */
function textoDeBusca(projeto) {
  return normalize(
    [
      projeto.nome, projeto.repo, projeto.id, projeto.resumo, ...(projeto.descricao ?? []),
      rotuloSituacao(projeto.situacao), projeto.equipe,
      ...(projeto.tecnologias ?? []).map((chave) => tecnologia(chave).rotulo),
    ].join(' '),
  );
}

/**
 * Projetos que passam pela busca e pelos filtros atuais, já ordenados.
 * @returns {object[]}
 */
function filtrar() {
  const termos = searchTerms(estado.q);
  return ordenar(dados.projetos).filter((projeto) => {
    if (estado.situacao !== 'todos' && projeto.situacao !== estado.situacao) return false;
    if (estado.tec !== 'todas' && !projeto.tecnologias?.includes(estado.tec)) return false;
    return matchesAll(textoDeBusca(projeto), termos);
  });
}

/* ---- Cartão ---------------------------------------------------------------------------------- */

function selos(projeto) {
  return [
    `<span class="badge ${CLASSE_SITUACAO[projeto.situacao] ?? ''}">${escapeHTML(rotuloSituacao(projeto.situacao))}</span>`,
    projeto.provisorio ? pendingBadge('provisório · a confirmar pela LAES') : '',
  ].join('');
}

function tecnologiasDoCartao(projeto) {
  const itens = (projeto.tecnologias ?? []).map((chave) => {
    const tec = tecnologia(chave);
    return `<li><span class="repo__dot" style="${estiloDaCor(tec.cor)}" aria-hidden="true"></span>${highlightTerms(tec.rotulo, estado.q)}</li>`;
  });
  if (!itens.length) itens.push(`<li>${icon('code')}<span>tecnologias: ${pendingBadge()}</span></li>`);
  if (projeto.inicio) {
    itens.push(`<li>${icon('calendar')}<span>desde ${escapeHTML(formatShortDate(projeto.inicio))}</span></li>`);
  }
  return `<ul class="repo__meta" role="list">${itens.join('')}</ul>`;
}

function barraDeTecnologias(projeto) {
  const tecs = projeto.tecnologias ?? [];
  if (!tecs.length) return '';
  const partes = tecs.map((chave) => `<span style="${estiloDaCor(tecnologia(chave).cor)}"></span>`).join('');
  return `<div class="repo__bar" aria-hidden="true">${partes}</div>`;
}

/** Links do projeto, cada um abrindo em nova aba. */
function linksDoProjeto(projeto, classe) {
  return (projeto.links ?? [])
    .filter((link) => link.url)
    .map(
      (link) =>
        `<a class="${classe}" href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(link.rotulo)}${icon('external', { className: 'icon--external' })}</a>`,
    )
    .join('');
}

/** id do evento ligado ao projeto (data/eventos.json), só se for um id válido. */
const eventoDoProjeto = (projeto) => (/^[a-z0-9-]+$/.test(projeto.evento ?? '') ? projeto.evento : '');

/** "Ver na agenda": abre eventos.html#id na mesma aba (é uma página do próprio site). */
function linkDaAgenda(projeto, classe) {
  const evento = eventoDoProjeto(projeto);
  return evento ? `<a class="${classe}" href="eventos.html#${evento}">${icon('calendar')}Ver na agenda</a>` : '';
}

function cartao(projeto) {
  const classes = ['repo', projeto.provisorio ? 'repo--provisional' : ''].filter(Boolean).join(' ');
  return `
    <article class="${classes}" id="${escapeHTML(projeto.id)}" data-projeto="${escapeHTML(projeto.id)}" tabindex="-1" aria-labelledby="${escapeHTML(projeto.id)}-nome" data-reveal>
      <div class="repo__head">
        <h3 class="repo__name" id="${escapeHTML(projeto.id)}-nome">
          ${icon('folder')}<span><span class="repo__owner">laes/</span><span class="repo__repo">${highlightTerms(projeto.repo || projeto.id, estado.q)}</span></span>
        </h3>
        <div class="repo__badges">${selos(projeto)}</div>
      </div>
      <p class="repo__title">${highlightTerms(projeto.nome, estado.q)}</p>
      <p class="repo__summary">${text(projeto.resumo)}</p>
      ${barraDeTecnologias(projeto)}
      ${tecnologiasDoCartao(projeto)}
      <div class="repo__actions">
        <button type="button" class="btn btn--secondary btn--sm" data-acao="readme">${icon('news')}README</button>
        ${linkDaAgenda(projeto, 'btn btn--ghost btn--sm')}
        ${linksDoProjeto(projeto, 'btn btn--ghost btn--sm')}
        <button type="button" class="btn btn--ghost btn--sm btn--icon" data-acao="link" aria-label="Copiar link de ${escapeHTML(projeto.nome)}" title="Copiar link">${icon('link')}</button>
      </div>
    </article>`;
}

/* ---- Lista ------------------------------------------------------------------------------------ */

function renderLista(projetos) {
  if (!projetos.length) {
    renderState(
      lista,
      filtrosAtivos()
        ? {
            tipo: 'vazio',
            titulo: 'Nenhum projeto encontrado com esses filtros.',
            codigo: 'projetos.filter(...) // []',
            acao: { rotulo: 'Limpar filtros', onClick: limparFiltros },
          }
        : { tipo: 'vazio', titulo: 'Nenhum projeto publicado ainda.', codigo: 'projetos.length === 0' },
    );
    return;
  }
  lista.innerHTML = projetos.map(cartao).join('');
  lista.dataset.revealGroup = '';
  if (jaAnimou) $$('[data-reveal]', lista).forEach((el) => el.classList.add('is-visible'));
  else observeReveal(lista.parentElement);
  jaAnimou = true;
}

/** Chips de tecnologia, com a quantidade de projetos que usam cada uma. */
function renderTecnologias() {
  const contagens = new Map();
  for (const projeto of dados.projetos) {
    for (const chave of projeto.tecnologias ?? []) contagens.set(chave, (contagens.get(chave) ?? 0) + 1);
  }
  const chips = [
    `<button type="button" class="chip" data-tec="todas" aria-pressed="${estado.tec === 'todas'}">${icon('grid')}Todas <span class="chip__count">${dados.projetos.length}</span></button>`,
    ...[...contagens].map(([chave, total]) => {
      const tec = tecnologia(chave);
      return `<button type="button" class="chip" data-tec="${escapeHTML(chave)}" aria-pressed="${estado.tec === chave}"><span class="repo__dot" style="${estiloDaCor(tec.cor)}" aria-hidden="true"></span>${escapeHTML(tec.rotulo)} <span class="chip__count">${total}</span></button>`;
    }),
  ];
  $('[data-tecnologias]').innerHTML = chips.join('');
}

function atualizarControles() {
  $$('[data-situacao]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.situacao === estado.situacao)));
  $$('[data-tec]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tec === estado.tec)));
  if (campoBusca.value !== estado.q) campoBusca.value = estado.q;
  botaoLimpar.hidden = !filtrosAtivos();
}

/** Aplica busca e filtros e redesenha a lista e a contagem. */
function renderizar() {
  const filtrados = filtrar();
  atualizarControles();
  const total = dados.projetos.length;
  contagem.textContent = filtrosAtivos()
    ? `${plural(filtrados.length, 'projeto encontrado', 'projetos encontrados')} de ${total}${estado.q ? ` para "${estado.q}"` : ''}`
    : plural(total, 'projeto');
  renderLista(filtrados);
}

function limparFiltros() {
  estado.q = '';
  estado.situacao = 'todos';
  estado.tec = 'todas';
  escreverURL();
  renderizar();
}

function renderResumo() {
  const contagem = (situacao) => dados.projetos.filter((p) => p.situacao === situacao).length;
  const partes = ORDEM_SITUACAO.map((s) => [s, contagem(s)])
    .filter(([, total]) => total)
    .map(([s, total]) => rotuloContado(s, total));
  $('[data-resumo]').innerHTML = `
    <span class="repo-summary__cmd" aria-hidden="true">$ gh repo list laes</span>
    <span class="repo-summary__out">${plural(dados.projetos.length, 'repositório', 'repositórios')}${partes.length ? ` · ${escapeHTML(partes.join(' · '))}` : ''}</span>`;
  const atualizado = formatShortDate(dados.atualizadoEm);
  $('[data-atualizado]').textContent = atualizado ? `// lista atualizada em ${atualizado}` : '';
}

/* ---- README ------------------------------------------------------------------------------------- */

function abrirReadme(projeto) {
  const tecnologias = (projeto.tecnologias ?? []).length
    ? `<ul class="repo__meta" role="list">${projeto.tecnologias
        .map((chave) => {
          const tec = tecnologia(chave);
          return `<li><span class="repo__dot" style="${estiloDaCor(tec.cor)}" aria-hidden="true"></span>${escapeHTML(tec.rotulo)}</li>`;
        })
        .join('')}</ul>`
    : `<p>${pendingBadge()}</p>`;

  const evento = eventoDoProjeto(projeto);
  const links = [
    ...(evento ? [`<li><a href="eventos.html#${evento}">Ver na agenda</a> <span class="subtle mono">eventos.html#${evento}</span></li>`] : []),
    ...(projeto.links ?? [])
      .filter((link) => link.url)
      .map(
        (link) =>
          `<li><a href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(link.rotulo)}${icon('external', { className: 'icon--external' })}</a> <span class="subtle mono">${escapeHTML(link.url.replace(/^https?:\/\//, ''))}</span></li>`,
      ),
  ];
  const conteudo = `
    <div class="readme">
      <p class="readme__file">${icon('news')}laes/${escapeHTML(projeto.repo || projeto.id)} / README.md</p>
      <div class="readme__body">
        <div class="repo__badges">${selos(projeto)}</div>
        ${(projeto.descricao?.length ? projeto.descricao : [projeto.resumo]).map((paragrafo) => `<p>${text(paragrafo)}</p>`).join('')}
        <h3>Tecnologias</h3>
        ${tecnologias}
        <h3>Equipe</h3>
        <p>${text(projeto.equipe)}</p>
        ${projeto.inicio ? `<h3>Início</h3><p>${escapeHTML(formatShortDate(projeto.inicio))}</p>` : ''}
        <h3>Links</h3>
        ${links.length ? `<ul class="readme__links" role="list">${links.join('')}</ul>` : `<p>${pendingBadge()}</p>`}
        ${isPending(projeto.fonte) ? '' : `<h3>Fonte</h3><p>${escapeHTML(projeto.fonte)}</p>`}
      </div>
    </div>`;

  const { dialogo } = openModal({
    titulo: projeto.nome,
    subtitulo: `laes/${projeto.repo || projeto.id} · ${rotuloSituacao(projeto.situacao)}`,
    conteudo,
    rodape: `<button type="button" class="btn btn--ghost" data-acao="link">${icon('link')}Copiar link</button>`,
    larga: true,
  });
  dialogo.addEventListener('click', (e) => {
    if (e.target.closest('[data-acao="link"]')) executarAcao('link', projeto);
  });
}

/* ---- Ações -------------------------------------------------------------------------------------- */

async function executarAcao(acao, projeto) {
  if (acao === 'readme') abrirReadme(projeto);
  else if (acao === 'link') {
    const ok = await copyToClipboard(urlDoProjeto(projeto));
    toast(ok ? 'Link do projeto copiado.' : 'Não foi possível copiar o link.', { tipo: ok ? 'sucesso' : 'erro' });
  }
}

function aoClicar(e) {
  const botao = e.target.closest('[data-acao]');
  if (!botao) return;
  const id = botao.closest('[data-projeto]')?.dataset.projeto;
  const projeto = dados.projetos.find((p) => p.id === id);
  if (projeto) executarAcao(botao.dataset.acao, projeto);
}

/** projetos.html#id: rola até o projeto, destaca e põe o foco nele (mesmo que os filtros o escondam). */
function mostrarProjetoDoEndereco() {
  const id = decodeURIComponent(location.hash.slice(1));
  const projeto = id && dados.projetos.find((p) => p.id === id);
  if (!projeto) return;
  if (!filtrar().includes(projeto)) limparFiltros();
  const alvo = document.getElementById(projeto.id);
  if (!alvo) return;
  alvo.classList.add('is-visible', 'is-target');
  alvo.scrollIntoView({ block: 'center' });
  alvo.focus({ preventScroll: true });
  setTimeout(() => alvo.classList.remove('is-target'), 2600);
}

/* ---- Inicialização ------------------------------------------------------------------------------- */

function ligarControles() {
  const buscar = debounce(() => {
    estado.q = campoBusca.value.trim();
    escreverURL();
    renderizar();
  }, 140);
  campoBusca.addEventListener('input', buscar);
  campoBusca.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && campoBusca.value) {
      e.preventDefault();
      campoBusca.value = '';
      buscar();
    }
  });

  $$('[data-situacao]').forEach((botao) =>
    botao.addEventListener('click', () => {
      estado.situacao = botao.dataset.situacao;
      escreverURL();
      renderizar();
    }),
  );

  $('[data-tecnologias]').addEventListener('click', (e) => {
    const botao = e.target.closest('[data-tec]');
    if (!botao) return;
    estado.tec = botao.dataset.tec;
    escreverURL();
    renderizar();
  });

  botaoLimpar.addEventListener('click', limparFiltros);
  lista.addEventListener('click', aoClicar);
  window.addEventListener('hashchange', mostrarProjetoDoEndereco);
}

async function iniciar() {
  renderState(lista, { tipo: 'carregando', titulo: 'carregando projetos' });
  try {
    dados = await fetchJSON('data/projetos.json');
  } catch (erro) {
    renderLoadError(lista, erro, iniciar);
    return;
  }
  lerURL();
  renderResumo();
  renderTecnologias();
  ligarControles();
  renderizar();
  mostrarProjetoDoEndereco();
}

iniciar();
