/**
 * processo-seletivo.js · Processo seletivo (processo-seletivo.html).
 *
 * - Situação do processo (a confirmar, em breve, aberto, encerrado), calculada
 *   pelas datas de "periodo" quando elas existem
 * - Etapas como um workflow de CI: cada etapa é um job concluído, atual ou
 *   próximo, comparando as datas com o dia de hoje
 * - Visão alternativa em ".yml" e lista de requisitos
 * - Formulário "quero ser avisado": envia pelo serviço de formulários do site
 *   (components/form.js) e, sem serviço configurado, mostra como mandar a
 *   mensagem por outro canal. O navegador guarda só a data do registro.
 *
 * O conteúdo fica em data/processo-seletivo.json (ver README).
 */
import { $, $$, escapeHTML, text, isPending, pendingBadge, prefersReducedMotion, linkAttrs } from '../core/dom.js';
import { fetchJSON, renderLoadError } from '../core/data.js';
import { parseDate, formatRange, formatShortDate, slugify, toISODate, today } from '../core/format.js';
import { icon } from '../core/icons.js';
import { storage } from '../core/storage.js';
import { setupForm, sendForm, formToText, renderNoEndpoint } from '../components/form.js';
import { toast } from '../components/toast.js';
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
      <p class="job__name">aguardando o próximo edital</p>
      <p class="job__meta">${pendingBadge()}</p>
      <p class="job__desc">As etapas, as datas e a forma de avaliação saem no edital, elaborado e divulgado pela diretoria da LAES. Este pipeline se atualiza sozinho quando elas forem publicadas.</p>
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
      chave('aguardando-o-edital', 1),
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
    <div><dt>inscrição</dt><dd>${textoInscricao(dados, situacao)}</dd></div>
    ${isPending(dados.fonte) ? '' : `<div><dt>fonte</dt><dd>${escapeHTML(dados.fonte)}</dd></div>`}`;
}

/** Informações que só saem no edital ainda sem valor? */
function faltaEdital(dados) {
  const semPeriodo = !parseDate(dados.periodo?.inicio) || !parseDate(dados.periodo?.fim);
  return semPeriodo || isPending(dados.vagas) || !validSteps(dados).length;
}

/**
 * Aviso do edital: a regra informada pela LAES, o que ainda sai no próximo edital
 * e, quando houver, o link para o edital publicado.
 */
function renderEdital(dados) {
  const caixa = $('[data-edital]');
  const { texto, url, rotulo } = dados.edital ?? {};
  if (!caixa || isPending(texto)) return;
  const link = /^https?:\/\//i.test(url ?? '')
    ? ` <a ${linkAttrs(url)}>${escapeHTML(rotulo || 'Ler o edital')}${icon('external', { className: 'icon--external' })}</a>`
    : '';
  const falta = faltaEdital(dados)
    ? ' Período, vagas e etapas saem no próximo edital; até lá, aparecem aqui como "a confirmar pela LAES".'
    : '';
  caixa.innerHTML = `${icon('info')}<p><strong>Edital.</strong> ${escapeHTML(texto)}${falta}${link}</p>`;
  caixa.hidden = false;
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
    ${situacao === 'aberto' && /^https?:\/\//i.test(url ?? '') ? `<a class="btn btn--primary btn--sm" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(dados.inscricao.rotulo || 'Inscrever-se')}${icon('external', { className: 'icon--external' })}</a>` : ''}
    ${situacao !== 'aberto' ? `<a class="btn btn--secondary btn--sm" href="#avise-me">${icon('mail')}Quero ser avisado</a>` : ''}`;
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

/* ---- Formulário "quero ser avisado" ---------------------------------------------------------- */

const CHAVE_INTERESSE = 'processo-seletivo:interesse';
const ASSUNTO_INTERESSE = '[Site LAES] Interesse no processo seletivo';
const ROTULOS = {
  nome: 'Nome',
  email: 'E-mail',
  curso: 'Curso',
  periodo: 'Período',
  consentimento: 'Autoriza o uso dos dados para o aviso',
};

/** Se a pessoa já registrou interesse neste navegador, avisa acima do formulário. */
function mostrarInteresseRegistrado() {
  const aviso = $('[data-interesse]');
  const quando = formatShortDate(storage.get(CHAVE_INTERESSE)?.em);
  if (!aviso || !quando) return;
  aviso.textContent = `[info] Você já registrou interesse neste navegador em ${quando}. Se mudou de e-mail, pode enviar de novo.`;
  aviso.hidden = false;
}

/** Troca o formulário por uma confirmação, com a opção de registrar outro e-mail. */
function mostrarSucesso(formulario, dados) {
  const painel = document.createElement('div');
  painel.className = 'ps-form-success form-success';
  painel.setAttribute('role', 'status');
  painel.innerHTML = `
    <p class="form-success__cmd">[ok] interesse enviado para a LAES</p>
    <h3 class="ps-form-success__title">Obrigado, ${escapeHTML(dados.nome.split(' ')[0])}!</h3>
    <p class="muted">Seu interesse foi enviado com o e-mail <strong>${escapeHTML(dados.email)}</strong>.
    Para saber das novidades, acompanhe esta página e o Instagram da Liga.</p>
    <div class="cluster">
      <button type="button" class="btn btn--secondary" data-novo-interesse>${icon('refresh')}Registrar outro e-mail</button>
      <a class="btn btn--ghost" href="eventos.html">Ver eventos</a>
    </div>`;
  formulario.hidden = true;
  formulario.before(painel);
  painel.querySelector('[data-novo-interesse]').addEventListener('click', () => {
    painel.remove();
    formulario.reset();
    formulario.hidden = false;
    $('#interesse-nome').focus();
  });
  painel.querySelector('[data-novo-interesse]').focus();
}

function ligarFormulario() {
  const formulario = $('[data-form-interesse]');
  if (!formulario) return;
  const alternativa = $('[data-fallback]', formulario);

  setupForm(formulario, {
    aoEnviar: async (dados, { status }) => {
      const resultado = await sendForm(dados, { assunto: ASSUNTO_INTERESSE });

      // Sem serviço configurado nada foi enviado: mostra como mandar por outro canal.
      if (!resultado.enviado) {
        renderNoEndpoint(alternativa, {
          assunto: ASSUNTO_INTERESSE,
          texto: formToText(dados, ROTULOS),
          email: resultado.email,
          instagram: resultado.instagram,
        });
        alternativa.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        status('info', 'Envio automático indisponível. Use uma das opções acima.');
        return;
      }

      storage.set(CHAVE_INTERESSE, { em: toISODate(today()) });
      toast('Interesse enviado para a LAES.');
      alternativa.innerHTML = '';
      $('[data-interesse]').hidden = true;
      mostrarSucesso(formulario, dados);
    },
  });

  formulario.addEventListener('reset', () => {
    alternativa.innerHTML = '';
  });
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
  renderEdital(dados);
  renderEtapas(dados);
  $('[data-yml]').innerHTML = gerarYAML(dados);
  renderFicha(dados, situacao);
  renderRequisitos(dados);
  ligarVista();
}

ligarFormulario();
mostrarInteresseRegistrado();
iniciar();
