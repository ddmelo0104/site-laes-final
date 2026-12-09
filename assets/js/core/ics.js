/**
 * ics.js · Gera arquivos .ics para adicionar eventos à agenda
 * (Google Agenda, Outlook, Apple Calendário...).
 *
 * Palmas-TO fica no fuso de Brasília sem horário de verão (UTC-3),
 * então os horários locais são convertidos para UTC somando 3 horas.
 */
import { parseDate, toISODate } from './format.js';

const OFFSET_PALMAS_HORAS = 3;

/** Escapa texto conforme a RFC 5545. */
const escapar = (texto = '') =>
  String(texto).replaceAll('\\', '\\\\').replaceAll(';', '\\;').replaceAll(',', '\\,').replace(/\r?\n/g, '\\n');

/** Quebra linhas com mais de 75 bytes (exigência do formato). */
function dobrar(linha) {
  const codificador = new TextEncoder();
  if (codificador.encode(linha).length <= 75) return linha;
  const partes = [];
  let atual = '';
  for (const caractere of linha) {
    const limite = partes.length ? 74 : 75; // as continuações começam com um espaço
    if (codificador.encode(atual + caractere).length > limite) {
      partes.push(atual);
      atual = caractere;
    } else {
      atual += caractere;
    }
  }
  partes.push(atual);
  return partes.join('\r\n ');
}

const doisDigitos = (n) => String(n).padStart(2, '0');

/** Date -> "20261111T220000Z" */
const formatarUTC = (instante) =>
  `${instante.getUTCFullYear()}${doisDigitos(instante.getUTCMonth() + 1)}${doisDigitos(instante.getUTCDate())}` +
  `T${doisDigitos(instante.getUTCHours())}${doisDigitos(instante.getUTCMinutes())}${doisDigitos(instante.getUTCSeconds())}Z`;

/** "2026-11-11" + "19:00" (horário de Palmas) -> "20261111T220000Z" */
function utc(dataISO, hora) {
  const data = parseDate(dataISO);
  const [h, m] = hora.split(':').map(Number);
  return formatarUTC(new Date(Date.UTC(data.getFullYear(), data.getMonth(), data.getDate(), h + OFFSET_PALMAS_HORAS, m)));
}

const dataCompacta = (iso) => iso.replaceAll('-', '');

/** Dia seguinte em "AAAAMMDD" (o fim de eventos de dia inteiro é exclusivo). */
function diaSeguinte(iso) {
  const data = parseDate(iso);
  data.setDate(data.getDate() + 1);
  return dataCompacta(toISODate(data));
}

/** true se o evento tem data para ir à agenda. */
export const canExportEvent = (evento) => Boolean(parseDate(evento.dataInicio));

/**
 * Conteúdo do arquivo .ics de um evento.
 * @param {{id: string, titulo: string, dataInicio: string, dataFim?: string, horaInicio?: string,
 *   horaFim?: string, local?: string, resumo?: string, horario?: string}} evento
 * @param {string} [url] endereço do evento no site
 */
export function buildICS(evento, url = '') {
  const carimbo = formatarUTC(new Date());
  const temHora = /^\d{2}:\d{2}$/.test(evento.horaInicio ?? '');
  const fimISO = evento.dataFim || evento.dataInicio;

  const descricao = [evento.resumo, evento.horario && !temHora ? `Horário: ${evento.horario}` : '', url]
    .filter(Boolean)
    .join('\n\n');

  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LAES//Site da LAES//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${evento.id}@laes`,
    `DTSTAMP:${carimbo}`,
    ...(temHora
      ? [
          `DTSTART:${utc(evento.dataInicio, evento.horaInicio)}`,
          `DTEND:${utc(fimISO, /^\d{2}:\d{2}$/.test(evento.horaFim ?? '') ? evento.horaFim : evento.horaInicio)}`,
        ]
      : [`DTSTART;VALUE=DATE:${dataCompacta(evento.dataInicio)}`, `DTEND;VALUE=DATE:${diaSeguinte(fimISO)}`]),
    `SUMMARY:${escapar(evento.titulo)}`,
    descricao ? `DESCRIPTION:${escapar(descricao)}` : '',
    evento.local ? `LOCATION:${escapar(evento.local)}` : '',
    url ? `URL:${url}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  return `${linhas.map(dobrar).join('\r\n')}\r\n`;
}

/**
 * Baixa o arquivo .ics de um evento.
 * @param {object} evento
 * @param {string} [url]
 */
export function downloadICS(evento, url = '') {
  const arquivo = new Blob([buildICS(evento, url)], { type: 'text/calendar;charset=utf-8' });
  const endereco = URL.createObjectURL(arquivo);
  const link = document.createElement('a');
  link.href = endereco;
  link.download = `${evento.id}.ics`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(endereco), 1000);
}
