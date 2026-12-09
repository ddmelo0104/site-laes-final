/**
 * format.js · Datas, textos e buscas em português do Brasil.
 *
 * As datas nos JSON usam o formato ISO "AAAA-MM-DD" (ex.: "2026-11-11").
 * parseDate() monta a data no fuso local; new Date("2026-11-11") usaria UTC
 * e mostraria o dia anterior no horário de Brasília.
 */

const LOCALE = 'pt-BR';

const fmtLonga = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
const fmtCurta = new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: 'short', year: 'numeric' });
const fmtMes = new Intl.DateTimeFormat(LOCALE, { month: 'short' });
const fmtMesAno = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' });
const fmtDiaSemana = new Intl.DateTimeFormat(LOCALE, { weekday: 'long' });
const fmtRelativo = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });

/**
 * Converte "AAAA-MM-DD" em Date no fuso local.
 * @param {string} iso
 * @returns {Date|null} null se a data for inválida ou não informada
 */
export function parseDate(iso) {
  if (!iso || typeof iso !== 'string') return null;
  const partes = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!partes) return null;
  const [, ano, mes, dia] = partes.map(Number);
  const data = new Date(ano, mes - 1, dia);
  // Recusa datas impossíveis: new Date(2026, 12, 40) "transborda" para 2027.
  const valida = data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia;
  return valida ? data : null;
}

/** Converte um Date em "AAAA-MM-DD". */
export function toISODate(data) {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

/** Hoje, à meia-noite (horário local). */
export function today() {
  const agora = new Date();
  return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
}

/** "26 de abril de 2025" */
export function formatDate(iso) {
  const data = parseDate(iso);
  return data ? fmtLonga.format(data) : '';
}

/** "26 de abr. de 2025" */
export function formatShortDate(iso) {
  const data = parseDate(iso);
  return data ? fmtCurta.format(data) : '';
}

/** "novembro de 2026" */
export function formatMonthYear(data) {
  return fmtMesAno.format(data);
}

/** "quarta-feira" */
export function formatWeekday(iso) {
  const data = parseDate(iso);
  return data ? fmtDiaSemana.format(data) : '';
}

/** Partes para montar o "bloco de data" dos cartões: { dia: "26", mes: "abr", ano: "2025" } */
export function dateParts(iso) {
  const data = parseDate(iso);
  if (!data) return null;
  return {
    dia: String(data.getDate()).padStart(2, '0'),
    mes: fmtMes.format(data).replace('.', ''),
    ano: String(data.getFullYear()),
  };
}

/**
 * Intervalo de datas legível: "11 a 14 de novembro de 2026".
 * @param {string} inicio ISO
 * @param {string} [fim] ISO (opcional)
 */
export function formatRange(inicio, fim) {
  const a = parseDate(inicio);
  const b = parseDate(fim);
  if (!a) return '';
  if (!b || a.getTime() === b.getTime()) return fmtLonga.format(a);

  if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) {
    return `${a.getDate()} a ${fmtLonga.format(b)}`;
  }
  if (a.getFullYear() === b.getFullYear()) {
    const semAno = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long' });
    return `${semAno.format(a)} a ${fmtLonga.format(b)}`;
  }
  return `${fmtLonga.format(a)} a ${fmtLonga.format(b)}`;
}

/**
 * Distância relativa até hoje: "há 7 meses", "em 3 dias", "hoje".
 * @param {string} iso
 */
export function formatRelative(iso) {
  const data = parseDate(iso);
  if (!data) return '';
  const dias = Math.round((data - today()) / 86_400_000);
  const abs = Math.abs(dias);
  if (abs < 1) return 'hoje';
  if (abs < 7) return fmtRelativo.format(dias, 'day');
  if (abs < 31) return fmtRelativo.format(Math.round(dias / 7), 'week');
  if (abs < 365) return fmtRelativo.format(Math.round(dias / 30), 'month');
  return fmtRelativo.format(Math.round(dias / 365), 'year');
}

/**
 * Texto em minúsculas e sem acentos, para buscas ("Notícias" vira "noticias").
 * @param {unknown} valor
 */
export function normalize(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** "Hackathon de IA" vira "hackathon-de-ia". */
export function slugify(valor) {
  return normalize(valor)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Gera um "hash de commit" curto e estável a partir de um texto
 * (algoritmo FNV-1a). Usado só como enfeite na linha do tempo estilo git log.
 * @param {string} texto
 * @returns {string} 7 caracteres hexadecimais
 */
export function shortHash(texto) {
  let hash = 0x811c9dc5;
  for (const caractere of String(texto)) {
    hash ^= caractere.codePointAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0').slice(0, 7);
}

/** Plural simples: plural(1, "evento") = "1 evento"; plural(3, "evento") = "3 eventos". */
export function plural(n, singular, pluralForma = `${singular}s`) {
  return `${n} ${n === 1 ? singular : pluralForma}`;
}
