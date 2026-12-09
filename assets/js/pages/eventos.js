/**
 * eventos.js · Agenda de eventos (eventos.html).
 *
 * - Busca, filtro por tipo e por situação, com o estado guardado na URL
 *   (ex.: eventos.html?tipo=workshop&status=realizados), para poder compartilhar
 * - Lista ou calendário mensal
 * - Detalhes em janela modal, inscrição com formulário e arquivo .ics para a agenda
 * - Links diretos para um evento: eventos.html#hackarun-2026
 *
 * Os eventos ficam em data/eventos.json (ver README para cadastrar novos).
 */
import { $, $$, escapeHTML, text, isPending, pendingBadge, copyToClipboard, debounce } from '../core/dom.js';
import { fetchJSON, renderState, renderLoadError } from '../core/data.js';
import {
  parseDate, toISODate, today, formatRange, formatDate, formatMonthYear, dateParts, normalize, plural,
} from '../core/format.js';
import { getEventStatus, sortEvents, noDateLabel, EVENT_STATUS_LABEL } from '../core/events.js';
import { canExportEvent, downloadICS } from '../core/ics.js';
import { icon } from '../core/icons.js';
import { storage } from '../core/storage.js';
import { openModal } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { setupForm, sendForm, formToText, renderNoEndpoint } from '../components/form.js';
import { observeReveal } from '../components/effects.js';
import { registerPaletteItems } from '../components/command-palette.js';

const lista = $('[data-lista]');
const calendario = $('[data-calendario]');
const campoBusca = $('#busca-eventos');
const contagem = $('[data-contagem]');
const botaoLimpar = $('[data-limpar]');

const estado = { q: '', tipo: 'todos', status: 'todos', vista: 'lista', mes: null };
let dados = null;
let jaAnimou = false;

const CLASSE_STATUS = {
  acontecendo: 'badge--success badge--live',
  proximo: 'badge--accent badge--live',
  'a-definir': 'badge--warning',
  realizado: '',
};

const tipoDe = (evento) => dados.tipos[evento.tipo] ?? { rotulo: evento.tipo, icone: 'calendar' };
const urlDoEvento = (evento) => new URL(`eventos.html#${encodeURIComponent(evento.id)}`, location.href).href;

/* ---- Inscrições já enviadas neste navegador ------------------------------------------- */

const inscricoes = () => storage.get('inscricoes', {});
const jaInscrito = (evento) => Boolean(inscricoes()[evento.id]);
function salvarInscricao(evento) {
  storage.set('inscricoes', { ...inscricoes(), [evento.id]: { em: toISODate(today()) } });
}

/* ---- Estado <-> URL ---------------------------------------------------------------------- */

function lerURL() {
  const parametros = new URLSearchParams(location.search);
  estado.q = parametros.get('q') ?? '';
  const tipo = parametros.get('tipo');
  estado.tipo = tipo && dados.tipos[tipo] ? tipo : 'todos';
  const status = parametros.get('status');
  estado.status = ['proximos', 'realizados'].includes(status) ? status : 'todos';
  estado.vista = parametros.get('vista') === 'calendario' ? 'calendario' : 'lista';
  const mes = parametros.get('mes')?.match(/^(\d{4})-(\d{2})$/);
  estado.mes = mes ? new Date(Number(mes[1]), Number(mes[2]) - 1, 1) : null;
}

function escreverURL() {
  const parametros = new URLSearchParams();
  if (estado.q) parametros.set('q', estado.q);
  if (estado.tipo !== 'todos') parametros.set('tipo', estado.tipo);
  if (estado.status !== 'todos') parametros.set('status', estado.status);
  if (estado.vista === 'calendario') {
    parametros.set('vista', 'calendario');
    if (estado.mes) parametros.set('mes', toISODate(estado.mes).slice(0, 7));
  }
  const busca = parametros.toString();
  history.replaceState(null, '', `${location.pathname}${busca ? `?${busca}` : ''}${location.hash}`);
}

const filtrosAtivos = () => Boolean(estado.q) || estado.tipo !== 'todos' || estado.status !== 'todos';

/* ---- Filtro e busca ------------------------------------------------------------------------- */

function textoDeBusca(evento) {
  return normalize(
    [
      evento.titulo, evento.resumo, evento.descricao, evento.local, evento.papel, tipoDe(evento).rotulo,
      ...(evento.tags ?? []), ...(evento.parceiros ?? []), ...(evento.programacao ?? []).map((item) => item.titulo),
    ].join(' '),
  );
}

function filtrar({ ignorarStatus = false } = {}) {
  const termos = normalize(estado.q).split(/\s+/).filter(Boolean);
  return sortEvents(dados.eventos).filter((evento) => {
    if (estado.tipo !== 'todos' && evento.tipo !== estado.tipo) return false;
    const status = getEventStatus(evento);
    if (!ignorarStatus && estado.status === 'proximos' && status === 'realizado') return false;
    if (!ignorarStatus && estado.status === 'realizados' && status !== 'realizado') return false;
    if (!termos.length) return true;
    const alvo = textoDeBusca(evento);
    return termos.every((termo) => alvo.includes(termo));
  });
}

/** Destaca o termo buscado (sem diferenciar acentos) com <mark>. */
function destacar(texto) {
  const seguro = escapeHTML(texto);
  const termos = normalize(estado.q).split(/\s+/).filter(Boolean);
  if (!termos.length) return seguro;

  const caracteres = [...String(texto)];
  const normalizados = caracteres.map((c) => normalize(c) || c);
  if (normalizados.some((c) => c.length !== 1)) return seguro;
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

/* ---- Partes de um evento ----------------------------------------------------------------- */

function blocoDeData(evento) {
  const inicio = dateParts(evento.dataInicio);
  if (!inicio) {
    return `<span class="event__day">??</span><span class="event__month">${evento.realizado ? 'a confirmar' : 'a definir'}</span>`;
  }
  const fim = dateParts(evento.dataFim);
  const mesmoMes = fim && fim.mes === inicio.mes && fim.ano === inicio.ano;
  const dia = mesmoMes && fim.dia !== inicio.dia ? `${inicio.dia}–${fim.dia}` : inicio.dia;
  const mes = fim && !mesmoMes ? `${inicio.mes}–${fim.mes}` : inicio.mes;
  const classeDia = dia.length > 2 ? 'event__day event__day--range' : 'event__day';
  return `<span class="${classeDia}">${dia}</span><span class="event__month">${mes}</span><span class="event__year">${inicio.ano}</span>`;
}

function selos(evento) {
  const status = getEventStatus(evento);
  const tipo = tipoDe(evento);
  return [
    `<span class="tag">${icon(tipo.icone)}${escapeHTML(tipo.rotulo)}</span>`,
    `<span class="badge ${CLASSE_STATUS[status]}">${EVENT_STATUS_LABEL[status]}</span>`,
    evento.destaque ? '<span class="badge badge--accent">destaque</span>' : '',
    evento.provisorio ? pendingBadge('provisório · a confirmar pela LAES') : '',
    jaInscrito(evento) ? '<span class="badge badge--success">inscrição enviada</span>' : '',
  ].join('');
}

/** Botão de inscrição, link externo ou aviso, conforme inscricao.status. */
function acaoDeInscricao(evento, classe = 'btn--sm') {
  const inscricao = evento.inscricao ?? {};
  if (inscricao.status !== 'aberta') return '';
  const rotulo = escapeHTML(inscricao.rotulo || 'Inscrever-se');
  if (inscricao.url) {
    return `<a class="btn btn--primary ${classe}" href="${escapeHTML(inscricao.url)}" target="_blank" rel="noopener noreferrer">${rotulo}${icon('external', { className: 'icon--external' })}</a>`;
  }
  return `<button type="button" class="btn btn--primary ${classe}" data-acao="inscrever">${rotulo}</button>`;
}

const textoInscricao = (evento) =>
  ({
    aberta: 'Inscrições abertas',
    'em-breve': 'Inscrições em breve',
    encerrada: 'Inscrições encerradas',
    'nao-se-aplica': 'Sem inscrição',
  })[evento.inscricao?.status] ?? pendingBadge();

function cartao(evento) {
  const status = getEventStatus(evento);
  const podeAgendar = canExportEvent(evento) && status !== 'realizado';
  const classes = ['event', evento.destaque ? 'event--featured' : '', evento.provisorio ? 'event--provisional' : '']
    .filter(Boolean)
    .join(' ');
  return `
    <article class="${classes}" id="${escapeHTML(evento.id)}" data-evento="${escapeHTML(evento.id)}" tabindex="-1" data-reveal>
      <p class="event__date">${blocoDeData(evento)}</p>
      <div class="event__main">
        <div class="event__badges">${selos(evento)}</div>
        <h3 class="event__title">${destacar(evento.titulo)}</h3>
        <p class="event__summary">${text(evento.resumo)}</p>
        <ul class="event__meta" role="list">
          <li>${icon('clock')}<span>${text(evento.horario)}</span></li>
          <li>${icon('map-pin')}<span>${text(evento.local)}</span></li>
          ${evento.papel ? `<li>${icon('users')}<span>LAES: ${escapeHTML(evento.papel.toLowerCase())}</span></li>` : ''}
        </ul>
        <div class="event__actions">
          ${acaoDeInscricao(evento)}
          <button type="button" class="btn btn--secondary btn--sm" data-acao="detalhes">Detalhes</button>
          ${podeAgendar ? `<button type="button" class="btn btn--ghost btn--sm" data-acao="ics">${icon('calendar-plus')}Adicionar à agenda</button>` : ''}
          <button type="button" class="btn btn--ghost btn--sm btn--icon" data-acao="link" aria-label="Copiar link de ${escapeHTML(evento.titulo)}" title="Copiar link">${icon('link')}</button>
        </div>
      </div>
    </article>`;
}

/* ---- Lista ---------------------------------------------------------------------------------- */

function grupo(titulo, comando, eventos) {
  if (!eventos.length) return '';
  return `
    <section class="events-group" aria-label="${escapeHTML(titulo)}">
      <h2 class="events-group__title">
        <span class="events-group__cmd" aria-hidden="true">${escapeHTML(comando)}</span>
        ${escapeHTML(titulo)} <span class="events-group__count">${eventos.length}</span>
      </h2>
      <div class="events-group__list" data-reveal-group>${eventos.map(cartao).join('')}</div>
    </section>`;
}

function renderLista(filtrados) {
  if (!filtrados.length) {
    renderState(lista, {
      tipo: 'vazio',
      titulo: 'Nenhum evento encontrado com esses filtros.',
      codigo: 'eventos.filter(...) // []',
      acao: { rotulo: 'Limpar filtros', onClick: limparFiltros },
    });
    return;
  }
  const emBreve = filtrados.filter((evento) => getEventStatus(evento) !== 'realizado');
  const realizados = filtrados.filter((evento) => getEventStatus(evento) === 'realizado');
  lista.innerHTML = grupo('Em breve', 'git checkout proximos', emBreve) + grupo('Realizados', 'git log --realizados', realizados);
  // A animação de entrada só acontece na primeira vez; ao filtrar, os cartões aparecem direto.
  if (jaAnimou) $$('[data-reveal]', lista).forEach((el) => el.classList.add('is-visible'));
  else observeReveal(lista);
  jaAnimou = true;
}

/* ---- Calendário ------------------------------------------------------------------------------ */

const DIAS_DA_SEMANA = [
  ['dom', 'domingo'], ['seg', 'segunda-feira'], ['ter', 'terça-feira'], ['qua', 'quarta-feira'],
  ['qui', 'quinta-feira'], ['sex', 'sexta-feira'], ['sáb', 'sábado'],
];

/** Mapa "AAAA-MM-DD" -> eventos daquele dia (eventos de vários dias aparecem em todos). */
function eventosPorDia(eventos) {
  const mapa = new Map();
  for (const evento of eventos) {
    const inicio = parseDate(evento.dataInicio);
    if (!inicio) continue;
    const fim = parseDate(evento.dataFim) ?? inicio;
    for (let dia = new Date(inicio); dia <= fim; dia.setDate(dia.getDate() + 1)) {
      const chave = toISODate(dia);
      if (!mapa.has(chave)) mapa.set(chave, []);
      mapa.get(chave).push(evento);
    }
  }
  return mapa;
}

const inicioDoMes = (data) => new Date(data.getFullYear(), data.getMonth(), 1);
const mesmoMes = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

/** Mês inicial: o do próximo evento com data; senão o atual (se tiver evento); senão o do último evento. */
function mesPadrao(eventos) {
  const comData = eventos.filter((evento) => parseDate(evento.dataInicio));
  const futuros = comData.filter((evento) => getEventStatus(evento) !== 'realizado');
  if (futuros.length) return inicioDoMes(parseDate(sortEvents(futuros)[0].dataInicio));
  const hoje = today();
  if (comData.some((evento) => mesmoMes(parseDate(evento.dataInicio), hoje))) return inicioDoMes(hoje);
  if (comData.length) return inicioDoMes(parseDate(sortEvents(comData)[0].dataInicio));
  return inicioDoMes(hoje);
}

function renderCalendario(filtrados) {
  estado.mes ??= mesPadrao(filtrados);
  const mes = estado.mes;
  const ano = mes.getFullYear();
  const indiceMes = mes.getMonth();
  const primeiro = new Date(ano, indiceMes, 1);
  const diasNoMes = new Date(ano, indiceMes + 1, 0).getDate();
  const semanas = Math.ceil((primeiro.getDay() + diasNoMes) / 7);
  const porDia = eventosPorDia(filtrados);
  const hojeISO = toISODate(today());

  let linhas = '';
  for (let semana = 0; semana < semanas; semana += 1) {
    let celulas = '';
    for (let diaDaSemana = 0; diaDaSemana < 7; diaDaSemana += 1) {
      const dia = new Date(ano, indiceMes, 1 - primeiro.getDay() + semana * 7 + diaDaSemana);
      const chave = toISODate(dia);
      const fora = dia.getMonth() !== indiceMes;
      const doDia = porDia.get(chave) ?? [];
      const ehHoje = chave === hojeISO;
      celulas += `
        <td class="cal__day${fora ? ' is-outside' : ''}${ehHoje ? ' is-today' : ''}${doDia.length ? ' has-events' : ''}"${ehHoje ? ' aria-current="date"' : ''}>
          <span class="cal__num">${dia.getDate()}</span>
          ${doDia
            .map(
              (evento) => `
            <button type="button" class="cal__event" data-acao="detalhes" data-evento="${escapeHTML(evento.id)}">
              <span class="visually-hidden">${escapeHTML(formatDate(chave))}: </span>${escapeHTML(evento.titulo)}
            </button>`,
            )
            .join('')}
        </td>`;
    }
    linhas += `<tr>${celulas}</tr>`;
  }

  const doMes = filtrados.filter((evento) => {
    const inicio = parseDate(evento.dataInicio);
    if (!inicio) return false;
    const fim = parseDate(evento.dataFim) ?? inicio;
    return inicio <= new Date(ano, indiceMes + 1, 0) && fim >= primeiro;
  });
  const semData = filtrados.filter((evento) => !parseDate(evento.dataInicio));
  const comData = filtrados.filter((evento) => parseDate(evento.dataInicio)).map((evento) => parseDate(evento.dataInicio));
  const anterior = comData.filter((data) => data < primeiro).sort((a, b) => b - a)[0];
  const seguinte = comData.filter((data) => data > new Date(ano, indiceMes + 1, 0)).sort((a, b) => a - b)[0];

  const itemDaAgenda = (evento) => `
    <li>
      <button type="button" class="cal-agenda__item" data-acao="detalhes" data-evento="${escapeHTML(evento.id)}">
        <span class="cal-agenda__date">${escapeHTML(formatRange(evento.dataInicio, evento.dataFim) || noDateLabel(evento))}</span>
        <span class="cal-agenda__title">${escapeHTML(evento.titulo)}</span>
        <span class="cal-agenda__type">${icon(tipoDe(evento).icone)}${escapeHTML(tipoDe(evento).rotulo)}</span>
      </button>
    </li>`;

  calendario.innerHTML = `
    <div class="cal">
      <div class="cal__head">
        <button type="button" class="icon-btn" data-mes="-1" aria-label="Mês anterior">${icon('chevron-left')}</button>
        <h2 class="cal__title" aria-live="polite">${escapeHTML(formatMonthYear(mes))}</h2>
        <button type="button" class="icon-btn" data-mes="1" aria-label="Próximo mês">${icon('chevron-right')}</button>
        <button type="button" class="btn btn--secondary btn--sm cal__today" data-mes="hoje">Hoje</button>
      </div>
      <div class="cal__scroll">
        <table class="cal__grid">
          <caption class="visually-hidden">Eventos de ${escapeHTML(formatMonthYear(mes))}</caption>
          <thead><tr>${DIAS_DA_SEMANA.map(([curto, longo]) => `<th scope="col"><abbr title="${longo}">${curto}</abbr></th>`).join('')}</tr></thead>
          <tbody>${linhas}</tbody>
        </table>
      </div>
      <div class="cal-agenda">
        <h3 class="cal-agenda__heading">Em ${escapeHTML(formatMonthYear(mes))}</h3>
        ${
          doMes.length
            ? `<ul class="cal-agenda__list" role="list">${doMes.map(itemDaAgenda).join('')}</ul>`
            : `<p class="cal-agenda__empty">Nenhum evento neste mês.
                ${anterior ? `<button type="button" class="btn btn--ghost btn--sm" data-ir-para="${toISODate(anterior)}">${icon('chevron-left')}${escapeHTML(formatMonthYear(anterior))}</button>` : ''}
                ${seguinte ? `<button type="button" class="btn btn--ghost btn--sm" data-ir-para="${toISODate(seguinte)}">${escapeHTML(formatMonthYear(seguinte))}${icon('chevron-right')}</button>` : ''}
              </p>`
        }
        ${
          semData.length
            ? `<h3 class="cal-agenda__heading">Sem data definida</h3><ul class="cal-agenda__list" role="list">${semData.map(itemDaAgenda).join('')}</ul>`
            : ''
        }
      </div>
    </div>`;
}

function mudarMes(destino) {
  const atual = estado.mes ?? inicioDoMes(today());
  if (destino === 'hoje') estado.mes = inicioDoMes(today());
  else estado.mes = new Date(atual.getFullYear(), atual.getMonth() + Number(destino), 1);
  escreverURL();
  renderCalendario(filtrar());
}

/* ---- Renderização geral ------------------------------------------------------------------------------ */

function renderTipos() {
  const contagens = new Map();
  for (const evento of dados.eventos) contagens.set(evento.tipo, (contagens.get(evento.tipo) ?? 0) + 1);
  const chips = [['todos', { rotulo: 'Todos', icone: 'grid' }, dados.eventos.length]];
  for (const [chave, tipo] of Object.entries(dados.tipos)) {
    if (contagens.get(chave)) chips.push([chave, tipo, contagens.get(chave)]);
  }
  $('[data-tipos]').innerHTML = chips
    .map(
      ([chave, tipo, total]) => `
      <button type="button" class="chip" data-tipo="${escapeHTML(chave)}" aria-pressed="${estado.tipo === chave}">
        ${icon(tipo.icone)}${escapeHTML(tipo.rotulo)} <span class="chip__count">${total}</span>
      </button>`,
    )
    .join('');
}

function atualizarControles() {
  $$('[data-tipo]').forEach((botao) => botao.setAttribute('aria-pressed', String(botao.dataset.tipo === estado.tipo)));
  $$('[data-status]').forEach((botao) => botao.setAttribute('aria-pressed', String(botao.dataset.status === estado.status)));
  $$('[data-vista]').forEach((botao) => botao.setAttribute('aria-pressed', String(botao.dataset.vista === estado.vista)));
  if (campoBusca.value !== estado.q) campoBusca.value = estado.q;
  botaoLimpar.hidden = !filtrosAtivos();
}

function renderizar() {
  const filtrados = filtrar();
  atualizarControles();

  const total = dados.eventos.length;
  contagem.textContent = filtrosAtivos()
    ? `${plural(filtrados.length, 'evento encontrado', 'eventos encontrados')} de ${total}${estado.q ? ` para "${estado.q}"` : ''}`
    : `${plural(total, 'evento')}`;

  lista.hidden = estado.vista !== 'lista';
  calendario.hidden = estado.vista !== 'calendario';
  if (estado.vista === 'lista') renderLista(filtrados);
  else renderCalendario(filtrados);
}

function limparFiltros() {
  estado.q = '';
  estado.tipo = 'todos';
  estado.status = 'todos';
  escreverURL();
  renderizar();
}

function renderResumo() {
  const status = dados.eventos.map((evento) => getEventStatus(evento));
  const realizados = status.filter((s) => s === 'realizado').length;
  const emBreve = status.length - realizados;
  $('[data-resumo]').innerHTML = `
    <span class="events-summary__cmd" aria-hidden="true">$ cat data/eventos.json | wc</span>
    <span class="events-summary__out">${plural(status.length, 'evento')} · ${emBreve} em breve · ${plural(realizados, 'realizado')}</span>`;
  const atualizado = formatDate(dados.atualizadoEm);
  $('[data-atualizado]').textContent = atualizado ? `// agenda atualizada em ${atualizado}` : '';
}

/* ---- Detalhes ------------------------------------------------------------------------------------- */

function programacao(evento) {
  if (!evento.programacao?.length) return '';
  return `
    <h3 class="event-detail__heading">Programação</h3>
    <ol class="event-detail__schedule" role="list">
      ${evento.programacao
        .map(
          (item) => `
        <li>
          ${item.data || item.horario ? `<p class="event-detail__when">${escapeHTML([item.data ? formatDate(item.data) : '', item.horario ?? ''].filter(Boolean).join(' · '))}</p>` : ''}
          <p class="event-detail__item">${escapeHTML(item.titulo)}</p>
          ${item.detalhe ? `<p class="event-detail__more">${text(item.detalhe)}</p>` : ''}
        </li>`,
        )
        .join('')}
    </ol>`;
}

function abrirDetalhes(evento) {
  const status = getEventStatus(evento);
  const podeAgendar = canExportEvent(evento) && status !== 'realizado';
  const links = [
    ...(evento.links ?? []).map(
      (link) => `<a href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(link.rotulo)}${icon('external', { className: 'icon--external' })}</a>`,
    ),
    evento.fonte?.url
      ? `<a class="source-link" href="${escapeHTML(evento.fonte.url)}" target="_blank" rel="noopener noreferrer">fonte: ${escapeHTML(evento.fonte.rotulo)}${icon('external')}</a>`
      : '',
    // Fonte sem endereço (como o questionário respondido pela LAES): só o nome.
    !evento.fonte?.url && evento.fonte?.rotulo ? `<span class="source-link">fonte: ${escapeHTML(evento.fonte.rotulo)}</span>` : '',
  ].filter(Boolean);

  // Sem data e sem horário confirmados, "quando" mostra um único selo de pendência.
  const quando = formatRange(evento.dataInicio, evento.dataFim);
  const mostrarHorario = evento.horario && (quando || !isPending(evento.horario));
  const conteudo = `
    <div class="event-detail">
      <div class="event__badges">${selos(evento)}</div>
      <p class="event-detail__desc">${text(evento.descricao)}</p>
      <dl class="facts">
        <div><dt>quando</dt><dd>${escapeHTML(quando) || pendingBadge()}${mostrarHorario ? `<br><span class="muted">${text(evento.horario)}</span>` : ''}</dd></div>
        <div><dt>onde</dt><dd>${text(evento.local)}</dd></div>
        ${evento.papel ? `<div><dt>papel da LAES</dt><dd>${escapeHTML(evento.papel)}</dd></div>` : ''}
        ${evento.parceiros?.length ? `<div><dt>parceria</dt><dd>${evento.parceiros.map(escapeHTML).join(', ')}</dd></div>` : ''}
        <div><dt>inscrição</dt><dd>${textoInscricao(evento)}</dd></div>
      </dl>
      ${programacao(evento)}
      ${evento.tags?.length ? `<ul class="event-detail__tags" role="list">${evento.tags.map((tag) => `<li class="tag tag--neutral">#${escapeHTML(tag)}</li>`).join('')}</ul>` : ''}
      ${links.length ? `<p class="event-detail__links">${links.join('')}</p>` : ''}
    </div>`;

  const rodape = `
    ${acaoDeInscricao(evento, '')}
    ${podeAgendar ? `<button type="button" class="btn btn--secondary" data-acao="ics">${icon('calendar-plus')}Adicionar à agenda</button>` : ''}
    <button type="button" class="btn btn--ghost" data-acao="link">${icon('link')}Copiar link</button>`;

  let depoisDeFechar = null;
  const { dialogo, fechar } = openModal({
    titulo: evento.titulo,
    subtitulo: `${tipoDe(evento).rotulo} · ${EVENT_STATUS_LABEL[status]}`,
    conteudo,
    rodape,
    larga: true,
    aoFechar: () => depoisDeFechar?.(),
  });

  dialogo.addEventListener('click', (e) => {
    const botao = e.target.closest('[data-acao]');
    if (!botao) return;
    if (botao.dataset.acao === 'inscrever') {
      // Abre a inscrição só depois que esta janela fechar e devolver o foco.
      depoisDeFechar = () => abrirInscricao(evento);
      fechar();
    } else {
      executarAcao(botao.dataset.acao, evento);
    }
  });
}

/* ---- Inscrição -------------------------------------------------------------------------------------- */

const ROTULOS_INSCRICAO = {
  evento: 'Evento',
  nome: 'Nome',
  email: 'E-mail',
  vinculo: 'Vínculo',
  periodo: 'Período',
  observacoes: 'Observações',
  consentimento: 'Autoriza o uso dos dados para este evento',
};

function abrirInscricao(evento) {
  const id = `inscricao-${evento.id}`;
  const rotulo = evento.inscricao?.rotulo || 'Inscrever-se';
  const conteudo = `
    <form class="form" data-form-inscricao>
      <p class="muted">${text(evento.resumo)}</p>
      ${jaInscrito(evento) ? '<p class="form-note">[info] Você já enviou uma inscrição para este evento neste navegador. Pode enviar de novo se precisar corrigir algum dado.</p>' : ''}
      <div class="form__row form__row--2">
        <div class="field">
          <label class="label" for="${id}-nome">Nome completo<span class="label__req" aria-hidden="true">*</span></label>
          <input class="input" id="${id}-nome" name="nome" autocomplete="name" required minlength="3" maxlength="120">
          <p class="field__error"></p>
        </div>
        <div class="field">
          <label class="label" for="${id}-email">E-mail<span class="label__req" aria-hidden="true">*</span></label>
          <input class="input" id="${id}-email" name="email" type="email" autocomplete="email" required maxlength="160" placeholder="nome@exemplo.com">
          <p class="field__error"></p>
        </div>
      </div>
      <div class="form__row form__row--2">
        <div class="field">
          <label class="label" for="${id}-vinculo">Vínculo<span class="label__req" aria-hidden="true">*</span></label>
          <select class="select" id="${id}-vinculo" name="vinculo" required>
            <option value="">Selecione</option>
            <option>Estudante de Engenharia de Software do UniCatólica</option>
            <option>Estudante de outro curso do UniCatólica</option>
            <option>Estudante de outra instituição</option>
            <option>Professor(a) ou profissional</option>
            <option>Outro</option>
          </select>
          <p class="field__error"></p>
        </div>
        <div class="field">
          <label class="label" for="${id}-periodo">Período <span class="label__opt">(opcional)</span></label>
          <input class="input" id="${id}-periodo" name="periodo" maxlength="30" placeholder="Ex.: 3º período">
          <p class="field__error"></p>
        </div>
      </div>
      <div class="field">
        <label class="label" for="${id}-obs">Observações <span class="label__opt">(opcional)</span></label>
        <textarea class="textarea textarea--short" id="${id}-obs" name="observacoes" maxlength="500" placeholder="Dúvidas ou alguma necessidade de acessibilidade"></textarea>
        <p class="field__counter" data-counter-for="${id}-obs" aria-hidden="true">0/500</p>
        <p class="field__error"></p>
      </div>
      <div class="field">
        <label class="check"><input type="checkbox" name="consentimento" value="sim" required><span>Autorizo a LAES a usar estes dados apenas para a organização deste evento.<span class="label__req" aria-hidden="true">*</span></span></label>
        <p class="field__error"></p>
      </div>
      <div class="hp-field" aria-hidden="true">
        <label>Não preencha este campo <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label>
      </div>
      <div data-fallback></div>
      <div class="form__actions">
        <button type="submit" class="btn btn--primary">${icon('send')}${escapeHTML(rotulo)}</button>
        <p class="form-status" role="status" aria-live="polite"></p>
      </div>
    </form>`;

  const { corpo, fechar } = openModal({
    titulo: `${rotulo}: ${evento.titulo}`,
    subtitulo: formatRange(evento.dataInicio, evento.dataFim) || noDateLabel(evento),
    conteudo,
    larga: true,
    focoInicial: `#${id}-nome`,
  });

  setupForm($('[data-form-inscricao]', corpo), {
    aoEnviar: async (dadosDoForm, { status }) => {
      const envio = { evento: evento.titulo, ...dadosDoForm };
      const assunto = `${rotulo}: ${evento.titulo}`;
      const resultado = await sendForm(envio, { assunto });

      if (!resultado.enviado) {
        const alternativa = $('[data-fallback]', corpo);
        renderNoEndpoint(alternativa, {
          assunto,
          texto: formToText(envio, ROTULOS_INSCRICAO),
          email: resultado.email,
          instagram: resultado.instagram,
        });
        alternativa.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        status('info', 'Envio automático indisponível. Use uma das opções acima.');
        return;
      }

      salvarInscricao(evento);
      toast(`Inscrição enviada: ${evento.titulo}`);
      corpo.innerHTML = `
        <div class="form-success" role="status">
          <p class="form-success__cmd">[ok] inscrição enviada para a LAES</p>
          <p>Obrigado, ${escapeHTML(dadosDoForm.nome.split(' ')[0])}! Os dados de <strong>${escapeHTML(evento.titulo)}</strong> foram enviados. Fique de olho no e-mail informado e no Instagram da Liga.</p>
          <div class="cluster">
            ${canExportEvent(evento) && getEventStatus(evento) !== 'realizado' ? `<button type="button" class="btn btn--secondary" data-acao-sucesso="ics">${icon('calendar-plus')}Adicionar à agenda</button>` : ''}
            <button type="button" class="btn btn--primary" data-modal-close>Fechar</button>
          </div>
        </div>`;
      $('[data-acao-sucesso="ics"]', corpo)?.addEventListener('click', () => executarAcao('ics', evento));
      $('[data-modal-close]', corpo)?.focus();
      renderizar();
    },
  });

  return fechar;
}

/* ---- Ações -------------------------------------------------------------------------------------- */

async function executarAcao(acao, evento) {
  if (acao === 'detalhes') abrirDetalhes(evento);
  else if (acao === 'inscrever') abrirInscricao(evento);
  else if (acao === 'ics') {
    downloadICS(evento, urlDoEvento(evento));
    toast('Arquivo .ics baixado. Abra-o para adicionar à sua agenda.', { tipo: 'info' });
  } else if (acao === 'link') {
    const ok = await copyToClipboard(urlDoEvento(evento));
    toast(ok ? 'Link do evento copiado.' : 'Não foi possível copiar o link.', { tipo: ok ? 'sucesso' : 'erro' });
  }
}

function aoClicarEmEvento(e) {
  const botao = e.target.closest('[data-acao]');
  if (!botao) return;
  const id = botao.dataset.evento ?? botao.closest('[data-evento]')?.dataset.evento;
  const evento = dados.eventos.find((item) => item.id === id);
  if (evento) executarAcao(botao.dataset.acao, evento);
}

/** eventos.html#id: mostra o evento na lista, mesmo que os filtros o escondam. */
function mostrarEventoDoEndereco() {
  const id = decodeURIComponent(location.hash.slice(1));
  const evento = id && dados.eventos.find((item) => item.id === id);
  if (!evento) return;
  if (estado.vista !== 'lista' || !filtrar().includes(evento)) {
    estado.q = '';
    estado.tipo = 'todos';
    estado.status = 'todos';
    estado.vista = 'lista';
    escreverURL();
    renderizar();
  }
  const cartaoDoEvento = document.getElementById(evento.id);
  if (!cartaoDoEvento) return;
  cartaoDoEvento.classList.add('is-visible', 'is-target');
  cartaoDoEvento.scrollIntoView({ block: 'center' });
  cartaoDoEvento.focus({ preventScroll: true });
  setTimeout(() => cartaoDoEvento.classList.remove('is-target'), 2600);
}

/* ---- Inicialização ------------------------------------------------------------------------------------ */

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

  $('[data-tipos]').addEventListener('click', (e) => {
    const botao = e.target.closest('[data-tipo]');
    if (!botao) return;
    estado.tipo = botao.dataset.tipo;
    escreverURL();
    renderizar();
  });

  $$('[data-status]').forEach((botao) =>
    botao.addEventListener('click', () => {
      estado.status = botao.dataset.status;
      escreverURL();
      renderizar();
    }),
  );

  $$('[data-vista]').forEach((botao) =>
    botao.addEventListener('click', () => {
      estado.vista = botao.dataset.vista;
      storage.set('eventos:vista', estado.vista);
      escreverURL();
      renderizar();
    }),
  );

  botaoLimpar.addEventListener('click', limparFiltros);
  lista.addEventListener('click', aoClicarEmEvento);
  calendario.addEventListener('click', (e) => {
    const mes = e.target.closest('[data-mes]');
    if (mes) {
      mudarMes(mes.dataset.mes);
      return;
    }
    const irPara = e.target.closest('[data-ir-para]');
    if (irPara) {
      estado.mes = inicioDoMes(parseDate(irPara.dataset.irPara));
      escreverURL();
      renderCalendario(filtrar());
      return;
    }
    aoClicarEmEvento(e);
  });

  window.addEventListener('hashchange', mostrarEventoDoEndereco);

  registerPaletteItems([
    {
      id: 'eventos-calendario',
      titulo: 'Ver eventos no calendário',
      grupo: 'Nesta página',
      icone: 'calendar',
      palavras: 'calendario mes agenda',
      acao: () => $('[data-vista="calendario"]').click(),
    },
    {
      id: 'eventos-lista',
      titulo: 'Ver eventos em lista',
      grupo: 'Nesta página',
      icone: 'list',
      palavras: 'lista eventos',
      acao: () => $('[data-vista="lista"]').click(),
    },
    {
      id: 'eventos-realizados',
      titulo: 'Mostrar só eventos realizados',
      grupo: 'Nesta página',
      icone: 'git-commit',
      palavras: 'passados antigos historico',
      acao: () => $('[data-status="realizados"]').click(),
    },
  ]);
}

async function iniciar() {
  try {
    dados = await fetchJSON('data/eventos.json');
  } catch (erro) {
    renderLoadError(lista, erro, iniciar);
    return;
  }
  lerURL();
  if (!new URLSearchParams(location.search).has('vista') && storage.get('eventos:vista') === 'calendario') {
    estado.vista = 'calendario';
  }
  renderTipos();
  renderResumo();
  ligarControles();
  renderizar();
  mostrarEventoDoEndereco();
}

iniciar();
