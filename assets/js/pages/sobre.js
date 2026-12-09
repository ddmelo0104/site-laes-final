/**
 * sobre.js · Página Sobre (sobre.html).
 *
 * Monta a página com data/site.json e data/sobre.json:
 * ficha da Liga, missão/visão/valores em abas, história estilo "git log",
 * o UniCatólica e a lista de fontes.
 */
import { $, $$, escapeHTML, text, isPending, pendingBadge } from '../core/dom.js';
import { fetchJSON, getSite, renderLoadError } from '../core/data.js';
import { highlightJSON } from '../core/syntax.js';
import { formatRange, shortHash } from '../core/format.js';
import { icon } from '../core/icons.js';
import { storage } from '../core/storage.js';
import { observeReveal } from '../components/effects.js';

let fontes = {};

/**
 * Link para a fonte, mostrado ao lado da informação. Fonte com endereço abre em nova aba;
 * fonte sem endereço (como o questionário respondido pela LAES) leva à lista de fontes.
 */
function linkFonte(id) {
  const fonte = fontes[id];
  if (!fonte) return '';
  if (!fonte.url) {
    return `<a class="source-link" href="#fonte-${escapeHTML(id)}" title="${escapeHTML(fonte.rotulo)}"
      aria-label="Fonte ${escapeHTML(id)}: ${escapeHTML(fonte.rotulo)}">${escapeHTML(id)}</a>`;
  }
  return `<a class="source-link" href="${escapeHTML(fonte.url)}" target="_blank" rel="noopener noreferrer"
    title="${escapeHTML(fonte.rotulo)}" aria-label="Fonte ${escapeHTML(id)}: ${escapeHTML(fonte.rotulo)} (abre em nova aba)">${escapeHTML(id)}${icon('external')}</a>`;
}

/** Valor da ficha: texto ou o selo de pendência. */
const valorOuPendente = (valor) => (isPending(valor) ? pendingBadge() : text(valor));

/* ---- O que é ---------------------------------------------------------------------- */

function renderOQueE(site, sobre) {
  // "Promover educação..." vira "A LAES existe para promover educação..."
  const proposito = site.proposito ? site.proposito.charAt(0).toLowerCase() + site.proposito.slice(1) : '';
  $('[data-proposito]').innerHTML = isPending(proposito) ? text(proposito) : `A LAES existe para ${text(proposito)}`;
  $('[data-oque]').innerHTML = sobre.oQueE.map((paragrafo) => `<p>${text(paragrafo)}</p>`).join('');

  if (site.nomeObservacao) {
    $('[data-nome-obs]').innerHTML = `
      <p class="pending-note">${icon('info')}<span>${text(site.nomeObservacao)}</span></p>`;
  }

  $('[data-frentes]').innerHTML = sobre.atividades
    .map(
      (atividade) => `
      <li>
        <a class="front" href="${escapeHTML(atividade.link)}">
          <span class="front__icon">${icon(atividade.icone)}</span>
          <span class="front__text">
            <span class="front__fn">laes.${escapeHTML(atividade.fn)}</span>
            <span class="front__title">${escapeHTML(atividade.titulo)}</span>
          </span>
          ${icon('arrow-right', { className: 'icon--arrow' })}
        </a>
      </li>`,
    )
    .join('');

  const instagram = site.redes.find((rede) => rede.rede === 'Instagram');
  const unidade = site.instituicao.unidades?.[0];
  const ficha = [
    ['nome', escapeHTML(site.nome)],
    ['sigla', escapeHTML(site.sigla)],
    ['instituição', `${escapeHTML(site.instituicao.nome)} (${escapeHTML(site.instituicao.sigla)})`],
    ['curso', `<a href="${escapeHTML(site.instituicao.paginaDoCurso)}" target="_blank" rel="noopener noreferrer">${escapeHTML(site.instituicao.curso)}</a>`],
    ['cidade', unidade ? escapeHTML(unidade.cidade.split(',')[0]) : pendingBadge()],
    ['fundação', valorOuPendente(site.fundacao)],
    ['orientação', valorOuPendente(site.orientacao)],
    ['coordenação do curso', valorOuPendente(site.coordenacaoCurso)],
    ['instagram', instagram?.url ? `<a href="${escapeHTML(instagram.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(instagram.usuario)}</a>` : pendingBadge()],
  ];
  $('[data-ficha]').innerHTML = ficha.map(([chave, valor]) => `<div><dt>${chave}</dt><dd>${valor}</dd></div>`).join('');
}

/* ---- Missão, visão e valores ---------------------------------------------------------- */

const AVISO_PROPOSTA = `
  <p class="pending-note">${icon('info')}<span>Texto oficial a confirmar pela LAES. Esta é uma proposta
  do grupo que desenvolveu o site, escrita a partir das fontes públicas, para a Liga aprovar ou corrigir.</span></p>`;

function painelTexto(titulo, { texto, proposta }) {
  const oficial = !isPending(texto);
  return `
    <div class="mvv">
      <p class="mvv__file"># ${escapeHTML(titulo)}</p>
      ${oficial ? '' : '<p><span class="pending">proposta do grupo · a confirmar pela LAES</span></p>'}
      <blockquote class="mvv__text">${text(oficial ? texto : proposta)}</blockquote>
      ${oficial ? '' : AVISO_PROPOSTA}
    </div>`;
}

const VISAO_VALORES = storage.get('sobre:valores') === 'json' ? 'json' : 'cartoes';

function painelValores({ itens, proposta }) {
  const oficial = Array.isArray(itens) && itens.length > 0;
  const lista = oficial ? itens : proposta;
  // A descrição de cada valor é opcional: sem ela, o cartão mostra só o nome.
  const json = lista.map(({ nome, titulo, descricao }) => ({ nome, titulo, ...(descricao ? { descricao } : {}) }));
  const cartoes = lista
    .map(
      (valor) => `
      <li class="value-card">
        <span class="value-card__name">${escapeHTML(valor.nome)}</span>
        <h3 class="value-card__title">${escapeHTML(valor.titulo ?? valor.nome)}</h3>
        ${valor.descricao ? `<p class="value-card__text">${text(valor.descricao)}</p>` : ''}
      </li>`,
    )
    .join('');

  return `
    <div class="values">
      <div class="values__toolbar">
        ${oficial ? '<span></span>' : '<span class="pending">proposta do grupo · a confirmar pela LAES</span>'}
        <div class="segmented" role="group" aria-label="Formato dos valores">
          <button type="button" data-valores="cartoes" aria-pressed="${VISAO_VALORES === 'cartoes'}">${icon('grid')}cartões</button>
          <button type="button" data-valores="json" aria-pressed="${VISAO_VALORES === 'json'}">${icon('code')}JSON</button>
        </div>
      </div>
      <ul class="values__grid" role="list" data-valores-vista="cartoes" ${VISAO_VALORES === 'json' ? 'hidden' : ''}>${cartoes}</ul>
      <div class="code-window values__json" data-valores-vista="json" ${VISAO_VALORES === 'cartoes' ? 'hidden' : ''}>
        <div class="code-window__bar">
          <span class="code-window__dots" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="code-window__title">valores.json</span>
        </div>
        <pre class="code"><code>${highlightJSON(json)}</code></pre>
      </div>
      ${oficial ? '' : AVISO_PROPOSTA}
    </div>`;
}

function renderMissao(sobre) {
  $('[data-painel="missao"]').innerHTML = painelTexto('Missão', sobre.missao);
  $('[data-painel="visao"]').innerHTML = painelTexto('Visão', sobre.visao);
  const painelVal = $('[data-painel="valores"]');
  painelVal.innerHTML = painelValores(sobre.valores);

  painelVal.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-valores]');
    if (!botao) return;
    const vista = botao.dataset.valores;
    $$('[data-valores]', painelVal).forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
    $$('[data-valores-vista]', painelVal).forEach((el) => {
      el.hidden = el.dataset.valoresVista !== vista;
    });
    storage.set('sobre:valores', vista);
  });
}

/** sobre.html#visao e sobre.html#valores abrem a aba certa. */
function abrirAbaDoEndereco() {
  const alvo = location.hash.replace('#', '');
  const aba = document.getElementById(`aba-${alvo}`);
  if (!['missao', 'visao', 'valores'].includes(alvo) || !aba) return;
  aba.click();
  if (alvo !== 'missao') $('#missao').scrollIntoView({ block: 'start' });
}

/* ---- História ------------------------------------------------------------------------------ */

function renderHistoria(sobre) {
  const lista = $('[data-historia]');
  lista.innerHTML = sobre.historia
    .map((item) => {
      const pendente = !item.data || isPending(item.descricao);
      const quando = formatRange(item.data, item.dataFim);
      const links = [
        item.link ? `<a href="${escapeHTML(item.link)}">Ver na agenda ${icon('arrow-right', { className: 'icon--arrow' })}</a>` : '',
        item.fonte ? linkFonte(item.fonte) : '',
      ].filter(Boolean);
      return `
      <li class="gitlog__item${pendente ? ' gitlog__item--pending' : ''}" data-reveal>
        <span class="gitlog__node" aria-hidden="true"></span>
        <div class="gitlog__body">
          <p class="gitlog__meta">
            <span class="gitlog__hash" aria-hidden="true">${shortHash(`${item.data}|${item.titulo}`)}</span>
            ${item.ref ? `<span class="gitlog__ref">${escapeHTML(item.ref)}</span>` : ''}
            ${quando ? `<time datetime="${escapeHTML(item.data)}">${escapeHTML(quando)}</time>` : pendingBadge('data a confirmar pela LAES')}
          </p>
          <h3 class="gitlog__title">${escapeHTML(item.titulo)}</h3>
          <p class="gitlog__text">${text(item.descricao)}</p>
          ${links.length ? `<p class="gitlog__links">${links.join('')}</p>` : ''}
        </div>
      </li>`;
    })
    .join('');

  const botoes = $$('[data-formato]');
  const aplicar = (formato) => {
    lista.classList.toggle('gitlog--oneline', formato === 'oneline');
    botoes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.formato === formato)));
  };
  botoes.forEach((botao) => botao.addEventListener('click', () => aplicar(botao.dataset.formato)));
}

/* ---- UniCatólica -------------------------------------------------------------------------------- */

function renderUnicatolica(site, sobre) {
  const uni = sobre.unicatolica;
  $('[data-uni-resumo]').innerHTML = text(uni.resumo);

  $('[data-uni-fatos]').innerHTML = uni.fatos
    .map(
      (fato) => `
      <div>
        <dt>${escapeHTML(fato.rotulo.toLowerCase())}</dt>
        <dd>${text(fato.valor)} ${linkFonte(fato.fonte)}</dd>
      </div>`,
    )
    .join('');

  const curso = uni.curso;
  $('[data-curso]').innerHTML = `
    <div class="course-card__head">
      <span class="card__icon">${icon('graduation')}</span>
      <div>
        <p class="course-card__kicker">o curso da liga</p>
        <h3 id="curso-titulo" class="course-card__title">${escapeHTML(curso.nome)}</h3>
      </div>
    </div>
    <ul class="course-card__tags" role="list">
      <li class="tag">${escapeHTML(curso.grau)}</li>
      <li class="tag">${escapeHTML(curso.turno)}</li>
      <li class="tag tag--neutral">${escapeHTML(curso.coordenacao)}</li>
    </ul>
    <ul class="practices" role="list">
      ${curso.praticas
        .map(
          (pratica) => `
        <li>
          <h4 class="practices__title">${escapeHTML(pratica.titulo)}</h4>
          <p class="practices__text">${text(pratica.descricao)}</p>
        </li>`,
        )
        .join('')}
    </ul>
    <p class="course-card__foot">
      <a class="btn btn--secondary btn--sm" href="${escapeHTML(curso.url)}" target="_blank" rel="noopener noreferrer">
        Página do curso ${icon('external', { className: 'icon--external' })}
      </a>
      ${linkFonte(curso.fonte)}
    </p>`;

  $('[data-unidades]').innerHTML = (site.instituicao.unidades ?? [])
    .map(
      (unidade) => `
      <div class="unit-card">
        <p class="unit-card__name">${icon('map-pin')}${escapeHTML(unidade.nome)}</p>
        <p class="unit-card__address">${escapeHTML(unidade.endereco)}<br>${escapeHTML(unidade.cidade)}</p>
        <a class="unit-card__map" href="${escapeHTML(unidade.mapa)}" target="_blank" rel="noopener noreferrer">
          Abrir no mapa ${icon('external', { className: 'icon--external' })}
        </a>
      </div>`,
    )
    .join('');
}

/* ---- Fontes -------------------------------------------------------------------------------------- */

function renderFontes() {
  $('[data-fontes]').innerHTML = Object.entries(fontes)
    .map(
      ([id, fonte]) => `
      <li id="fonte-${escapeHTML(id)}">
        <span class="sources__id">[${escapeHTML(id)}]</span>
        ${
          fonte.url
            ? `<a href="${escapeHTML(fonte.url)}" target="_blank" rel="noopener noreferrer">
          ${escapeHTML(fonte.rotulo)} ${icon('external', { className: 'icon--external' })}
        </a>`
            : `<span>${escapeHTML(fonte.rotulo)}</span>`
        }
      </li>`,
    )
    .join('');
}

/* ---- Inicialização -------------------------------------------------------------------------------- */

async function iniciar() {
  try {
    const [site, sobre] = await Promise.all([getSite(), fetchJSON('data/sobre.json')]);
    fontes = sobre.fontes ?? {};
    renderOQueE(site, sobre);
    renderMissao(sobre);
    renderHistoria(sobre);
    renderUnicatolica(site, sobre);
    renderFontes();
    observeReveal(document);
    abrirAbaDoEndereco();
  } catch (erro) {
    renderLoadError($('[data-oque]'), erro, () => location.reload());
  }
}

window.addEventListener('hashchange', abrirAbaDoEndereco);
iniciar();
