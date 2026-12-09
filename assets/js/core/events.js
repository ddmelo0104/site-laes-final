/**
 * events.js · Regras dos eventos (data/eventos.json).
 *
 * Usado pela página inicial, pela agenda (eventos.html) e pelo terminal,
 * para que todos concordem sobre o que é "próximo" e o que já foi "realizado".
 */
import { today, toISODate } from './format.js';

/** Rótulos curtos de cada situação. */
export const EVENT_STATUS_LABEL = {
  acontecendo: 'acontecendo agora',
  proximo: 'próximo',
  'a-definir': 'data a definir',
  realizado: 'realizado',
};

/**
 * Situação do evento em relação a hoje. Um evento sem data é "a definir",
 * a não ser que o JSON diga "realizado": true (já aconteceu, data a confirmar).
 * @param {{dataInicio?: string, dataFim?: string, realizado?: boolean}} evento
 * @param {string} [hoje] "AAAA-MM-DD" (padrão: hoje)
 * @returns {'acontecendo'|'proximo'|'a-definir'|'realizado'}
 */
export function getEventStatus(evento, hoje = toISODate(today())) {
  if (!evento.dataInicio) return evento.realizado ? 'realizado' : 'a-definir';
  const fim = evento.dataFim || evento.dataInicio;
  if (fim < hoje) return 'realizado';
  if (evento.dataInicio <= hoje) return 'acontecendo';
  return 'proximo';
}

/** Texto no lugar da data de um evento sem data: "data a confirmar" (já realizado) ou "data a definir". */
export const noDateLabel = (evento) => (evento.realizado ? 'data a confirmar' : 'data a definir');

/** true se o evento ainda vai acontecer (ou está acontecendo, ou não tem data). */
export const isUpcoming = (evento, hoje) => getEventStatus(evento, hoje) !== 'realizado';

const PESO = { acontecendo: 0, proximo: 1, 'a-definir': 2, realizado: 3 };

/**
 * Ordena para exibição: primeiro o que está acontecendo, depois os próximos
 * (do mais perto ao mais longe), os sem data e, por fim, os realizados
 * (do mais recente ao mais antigo).
 * @template T
 * @param {T[]} eventos
 * @param {string} [hoje]
 * @returns {T[]} nova lista (a original não muda)
 */
export function sortEvents(eventos, hoje = toISODate(today())) {
  return [...eventos].sort((a, b) => {
    const sa = getEventStatus(a, hoje);
    const sb = getEventStatus(b, hoje);
    if (sa !== sb) return PESO[sa] - PESO[sb];
    // Realizados sem data (campo vazio ou ausente no JSON) ficam no fim da lista.
    if (sa === 'realizado') return (b.dataInicio || '').localeCompare(a.dataInicio || '');
    return (a.dataInicio || '').localeCompare(b.dataInicio || '');
  });
}
