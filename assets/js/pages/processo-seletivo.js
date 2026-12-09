/**
 * processo-seletivo.js · Processo seletivo (processo-seletivo.html).
 *
 * - Situação do processo (a confirmar, em breve, aberto, encerrado), calculada
 *   pelas datas de "periodo" quando elas existem
 * - Etapas como um workflow de CI: cada etapa é um job concluído, atual ou
 *   próximo, comparando as datas com o dia de hoje
 * - Visão alternativa em ".yml" e lista de requisitos
 *
 * O conteúdo fica em data/processo-seletivo.json (ver README).
 */
import { $, $$, escapeHTML, text, isPending, pendingBadge } from '../core/dom.js';
import { fetchJSON, renderLoadError } from '../core/data.js';
import { parseDate, formatRange, formatShortDate, slugify } from '../core/format.js';
import { icon } from '../core/icons.js';
import { storage } from '../core/storage.js';
import {
  SITUACOES_PROCESSO as SITUACOES, STATUS_ETAPA, getProcessStatus, getStepStatus, validSteps,
} from '../core/processo.js';

const listaEtapas = $('[data-etapas]');

/* ---- Pipeline --------------------------------------------------------------------------------- */

function job(etapa, indice) {
  const status = getStepStatus(etapa);
  const { rotulo, icone } = STATUS_ETAPA[status];
  const quando = formatRange(etapa.data, etapa.dataFim);
  return `
    <li class="job job--${status}"${status === 'atual' ? ' aria-current="step"' : ''}>
      <span class="job__status">${icon(icone)}</span>
      <div class="job__body">
        <p class="job__name"><span class="visually-hidden">Etapa ${indice + 1}: </span>${escapeHTML(etapa.titulo)}</p>
        <p class="job__meta"><span>${quando ? escapeHTML(quando) : pendingBadge('data a confirmar')}</span><span aria-hidden="true">·</span><span>${escapeHTML(rotulo)}</span></p>
        ${etapa.descricao ? `<p class="job__desc">${text(etapa.descricao)}</p>` : ''}
      </div>
    </li>`;
}

/** Job único mostrado enquanto a Liga não divulga as etapas. */
const jobAguardando = () => `
  <li class="job job--a-definir">
    <span class="job__status">${icon('clock')}</span>
    <div class="job__body">
      <p class="job__name">aguardando a LAES</p>
      <p class="job__meta">${pendingBadge()}</p>
      <p class="job__desc">As etapas, as datas e a forma de avaliação ainda serão divulgadas pela Liga. Este pipeline se atualiza sozinho quando elas forem publicadas.</p>
    </div>
  </li>`;

function renderEtapas(dados) {
  const etapas = validSteps(dados);
  listaEtapas.innerHTML = etapas.length ? etapas.map(job).join('') : jobAguardando();

  const concluidas = etapas.filter((etapa) => getStepStatus(etapa) === 'concluida').length;
  $('[data-workflow-status]').innerHTML = etapas.length
    ? `<span class="badge${concluidas === etapas.length ? ' badge--success' : ' badge--accent'}">etapas concluídas: ${concluidas}/${etapas.length}</span>`
    : pendingBadge('aguardando');
}

/* ---- Visão .yml --------------------------------------------------------------------------------- */

/**
 * As etapas escritas como um arquivo de workflow (HTML colorido).
 * @param {object} dados
 * @returns {string}
 */
function gerarYAML(dados) {
  const chave = (k, nivel = 0) => `${'  '.repeat(nivel)}<span class="tok-p">${escapeHTML(k)}</span><span class="tok-o">:</span>`;
  const valor = (v) => (isPending(v) ? '<span class="tok-warn">a confirmar pela LAES</span>' : `<span class="tok-s">"${escapeHTML(v)}"</span>`);
  const comentario = (c) => `<span class="tok-c"># ${escapeHTML(c)}</span>`;
  const etapas = validSteps(dados);
  const { inicio, fim } = dados.periodo ?? {};

  const linhas = [
    `${chave('name')} <span class="tok-s">processo-seletivo</span>`,
    '',
    chave('on'),
    chave('inscricoes', 1),
    `${chave('inicio', 2)} ${parseDate(inicio) ? `<span class="tok-n">${escapeHTML(inicio)}</span>` : valor('')}`,
    `${chave('fim', 2)} ${parseDate(fim) ? `<span class="tok-n">${escapeHTML(fim)}</span>` : valor('')}`,
    '',
    chave('jobs'),
  ];

  if (!etapas.length) {
    linhas.push(
      chave('aguardando-a-laes', 1),
      `${chave('runs-on', 2)} <span class="tok-s">laes</span>`,
      chave('steps', 2),
      `      <span class="tok-o">-</span> ${chave('run')} <span class="tok-f">echo</span> ${valor('')}`,
    );
    return linhas.join('\n');
  }

  let anterior = '';
  etapas.forEach((etapa, i) => {
    const id = slugify(etapa.titulo) || `etapa-${i + 1}`;
    linhas.push(
      `${chave(id, 1)} ${comentario(STATUS_ETAPA[getStepStatus(etapa)].rotulo)}`,
      `${chave('name', 2)} ${valor(etapa.titulo)}`,
      ...(anterior ? [`${chave('needs', 2)} <span class="tok-s">${escapeHTML(anterior)}</span>`] : []),
      `${chave('when', 2)} ${parseDate(etapa.data) ? `<span class="tok-n">${escapeHTML(formatRange(etapa.data, etapa.dataFim))}</span>` : valor('')}`,
    );
    anterior = id;
  });
  return linhas.join('\n');
}

/* ---- Ficha, requisitos e cabeçalho --------------------------------------------------------------- */

/** Texto da linha "inscrição" de acordo com a situação. */
function textoInscricao(dados, situacao) {
  const url = dados.inscricao?.url;
  if (situacao === 'aberto' && /^https?:\/\//i.test(url ?? '')) {
    return `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(dados.inscricao.rotulo || 'Inscrever-se')}${icon('external', { className: 'icon--external' })}</a>`;
  }
  if (situacao === 'aberto') return 'abertas';
  if (situacao === 'em-breve') return `abrem em ${escapeHTML(formatShortDate(dados.periodo.inicio))}`;
  if (situacao === 'encerrado') return 'encerradas';
  return pendingBadge();
}

function renderFicha(dados, situacao) {
  const periodo = formatRange(dados.periodo?.inicio, dados.periodo?.fim);
  $('[data-ficha]').innerHTML = `
    <div><dt>situação</dt><dd><span class="badge ${SITUACOES[situacao].classe}">${escapeHTML(SITUACOES[situacao].rotulo)}</span></dd></div>
    <div><dt>período</dt><dd>${periodo ? escapeHTML(periodo) : pendingBadge()}</dd></div>
    <div><dt>quem pode participar</dt><dd>${text(dados.publico)}</dd></div>
    <div><dt>vagas</dt><dd>${text(dados.vagas)}</dd></div>
    <div><dt>inscrição</dt><dd>${textoInscricao(dados, situacao)}</dd></div>`;
}

function renderRequisitos(dados) {
  const requisitos = (dados.requisitos ?? []).filter((r) => String(r ?? '').trim());
  const itens = requisitos.length ? requisitos : [''];
  $('[data-requisitos]').innerHTML = itens
    .map((requisito) => `<li><span class="ps-checklist__box" aria-hidden="true">- [ ]</span><span>${text(requisito)}</span></li>`)
    .join('');
}

function renderCabecalho(dados, situacao) {
  const { rotulo, classe } = SITUACOES[situacao];
  const periodo = formatRange(dados.periodo?.inicio, dados.periodo?.fim);
  const url = dados.inscricao?.url;
  $('[data-situacao]').innerHTML = `
    <span class="ps-hero__cmd" aria-hidden="true">$ gh workflow view processo-seletivo</span>
    <span class="badge ${classe}">${escapeHTML(rotulo)}</span>
    <span class="ps-hero__info">período: ${periodo ? escapeHTML(periodo) : 'a confirmar'}</span>
    ${situacao === 'aberto' && /^https?:\/\//i.test(url ?? '') ? `<a class="btn btn--primary btn--sm" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(dados.inscricao.rotulo || 'Inscrever-se')}${icon('external', { className: 'icon--external' })}</a>` : ''}`;
  const atualizado = formatShortDate(dados.atualizadoEm);
  $('[data-atualizado]').textContent = atualizado ? `// informações atualizadas em ${atualizado}` : '';
}

/* ---- Alternar pipeline / .yml ------------------------------------------------------------------ */

function ligarVista() {
  const mostrar = (vista) => {
    $$('[data-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === vista)));
    $$('[data-vista-painel]').forEach((painel) => {
      painel.hidden = painel.dataset.vistaPainel !== vista;
      if (!painel.hidden) painel.classList.add('is-visible');
    });
    storage.set('processo-seletivo:vista', vista);
  };
  $$('[data-vista]').forEach((botao) => botao.addEventListener('click', () => mostrar(botao.dataset.vista)));
  if (storage.get('processo-seletivo:vista') === 'yml') mostrar('yml');
}

/* ---- Inicialização --------------------------------------------------------------------------------- */

async function iniciar() {
  let dados;
  try {
    dados = await fetchJSON('data/processo-seletivo.json');
  } catch (erro) {
    renderLoadError(listaEtapas, erro, iniciar);
    $('[data-ficha]').innerHTML = '<div><dt>resumo</dt><dd>indisponível no momento</dd></div>';
    return;
  }
  const situacao = getProcessStatus(dados);
  renderCabecalho(dados, situacao);
  renderEtapas(dados);
  $('[data-yml]').innerHTML = gerarYAML(dados);
  renderFicha(dados, situacao);
  renderRequisitos(dados);
  ligarVista();
}

iniciar();
