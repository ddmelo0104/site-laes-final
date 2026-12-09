/**
 * commands/processo-seletivo.js · Comando "seletivo" do terminal
 * (data/processo-seletivo.json).
 *
 * Mostra a situação, o período e as etapas no estilo "gh run view", com as
 * mesmas regras de data da página (core/processo.js).
 */
import { registerCommand } from '../components/terminal.js';
import { fetchJSON } from '../core/data.js';
import { escapeHTML } from '../core/dom.js';
import { formatRange } from '../core/format.js';
import { SITUACOES_PROCESSO, STATUS_ETAPA, getProcessStatus, getStepStatus, validSteps } from '../core/processo.js';
import { termCmd, termExternalLink, termLink, termPair, termText } from './util.js';

/** Marcador e cor de cada situação de etapa, como no log de um workflow. */
const MARCAS = {
  concluida: ['[x]', 'tok-ok'],
  atual: ['[>]', 'tok-f'],
  futura: ['[ ]', 'tok-c'],
  'a-definir': ['[?]', 'tok-warn'],
};

function linhaDaEtapa(etapa) {
  const status = getStepStatus(etapa);
  const [marca, classe] = MARCAS[status];
  const quando = formatRange(etapa.data, etapa.dataFim);
  const detalhe = quando ? `${escapeHTML(quando)} · ${escapeHTML(STATUS_ETAPA[status].rotulo)}` : 'data a confirmar';
  return `  <span class="${classe}">${marca}</span> ${escapeHTML(etapa.titulo)} <span class="tok-c">· ${detalhe}</span>`;
}

registerCommand('seletivo', {
  descricao: 'situação e etapas do processo seletivo',
  apelidos: ['processo', 'ps'],
  run: async (_args, term) => {
    const dados = await fetchJSON('data/processo-seletivo.json');
    const situacao = getProcessStatus(dados);
    const etapas = validSteps(dados);
    const periodo = formatRange(dados.periodo?.inicio, dados.periodo?.fim);
    const url = dados.inscricao?.url ?? '';
    const classe = { aberto: 'tok-ok', 'em-breve': 'tok-f', encerrado: 'tok-c' }[situacao] ?? 'tok-warn';

    const inscricao =
      situacao === 'aberto' && /^https?:\/\//i.test(url)
        ? termExternalLink(url, dados.inscricao.rotulo || 'Inscrever-se')
        : termLink('processo-seletivo.html#avise-me', 'quero ser avisado');

    term.printHTML(
      [
        '<span class="tok-c">$ gh run view processo-seletivo</span>',
        termPair('situação', `<span class="${classe}">${escapeHTML(SITUACOES_PROCESSO[situacao].rotulo)}</span>`),
        termPair('período', periodo ? escapeHTML(periodo) : termText('')),
        termPair('inscrição', inscricao),
        '',
        '<span class="tok-p">etapas</span>',
        ...(etapas.length
          ? etapas.map(linhaDaEtapa)
          : ['  <span class="tok-warn">[?]</span> aguardando a LAES <span class="tok-c">· etapas e datas a confirmar</span>']),
        '',
        `Requisitos e detalhes em ${termCmd('cd processo-seletivo')}`,
      ].join('\n'),
    );
  },
});
