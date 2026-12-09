/**
 * processo.js · Regras do processo seletivo (data/processo-seletivo.json).
 *
 * Usado pela página processo-seletivo.html e pelo comando "seletivo" do
 * terminal, para que os dois concordem sobre a situação e as etapas.
 */
import { isPending } from './dom.js';
import { parseDate, today, toISODate } from './format.js';

/** Situações possíveis do processo e como cada uma aparece. */
export const SITUACOES_PROCESSO = {
  'a-confirmar': { rotulo: 'a confirmar pela LAES', classe: 'badge--warning' },
  'em-breve': { rotulo: 'inscrições em breve', classe: 'badge--accent' },
  aberto: { rotulo: 'inscrições abertas', classe: 'badge--success badge--live' },
  encerrado: { rotulo: 'processo encerrado', classe: '' },
};

/** Situações de uma etapa (um "job" do pipeline). */
export const STATUS_ETAPA = {
  concluida: { rotulo: 'concluída', icone: 'check' },
  atual: { rotulo: 'acontecendo agora', icone: 'play' },
  futura: { rotulo: 'próxima', icone: 'clock' },
  'a-definir': { rotulo: 'data a definir', icone: 'clock' },
};

/**
 * Situação do processo. Com início e fim preenchidos, a data de hoje decide;
 * sem as datas, vale o campo "situacao" do JSON.
 * @param {object} dados conteúdo de data/processo-seletivo.json
 * @param {string} [hoje] "AAAA-MM-DD"
 * @returns {'a-confirmar'|'em-breve'|'aberto'|'encerrado'}
 */
export function getProcessStatus(dados, hoje = toISODate(today())) {
  const { inicio, fim } = dados.periodo ?? {};
  if (parseDate(inicio) && parseDate(fim)) {
    if (hoje < inicio) return 'em-breve';
    if (hoje > fim) return 'encerrado';
    return 'aberto';
  }
  return SITUACOES_PROCESSO[dados.situacao] ? dados.situacao : 'a-confirmar';
}

/**
 * Situação de uma etapa em relação a hoje.
 * @param {{data?: string, dataFim?: string}} etapa
 * @param {string} [hoje] "AAAA-MM-DD"
 * @returns {'concluida'|'atual'|'futura'|'a-definir'}
 */
export function getStepStatus(etapa, hoje = toISODate(today())) {
  if (!parseDate(etapa.data)) return 'a-definir';
  const fim = parseDate(etapa.dataFim) ? etapa.dataFim : etapa.data;
  if (fim < hoje) return 'concluida';
  if (etapa.data <= hoje) return 'atual';
  return 'futura';
}

/**
 * Etapas com título preenchido, na ordem do JSON (o modelo vazio não conta).
 * @param {object} dados
 * @returns {object[]}
 */
export const validSteps = (dados) => (dados.etapas ?? []).filter((etapa) => etapa && !isPending(etapa.titulo));
