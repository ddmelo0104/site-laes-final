/**
 * commands/eventos.js · Comando "eventos" do terminal (data/eventos.json).
 */
import { registerCommand } from '../components/terminal.js';
import { fetchJSON } from '../core/data.js';
import { escapeHTML } from '../core/dom.js';
import { parseDate, plural } from '../core/format.js';
import { sortEvents, isUpcoming } from '../core/events.js';
import { termCmd } from './util.js';

const fmtData = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

registerCommand('eventos', {
  descricao: 'lista os eventos (eventos --proximos)',
  apelidos: ['agenda'],
  run: async (args, term) => {
    const { eventos, tipos } = await fetchJSON('data/eventos.json');
    const soProximos = args.some((arg) => ['--proximos', '--próximos', '-p'].includes(arg));
    const lista = sortEvents(soProximos ? eventos.filter((e) => isUpcoming(e)) : eventos);

    if (!lista.length) {
      term.printHTML(`Nenhum evento encontrado. Acompanhe as novidades com ${termCmd('contato')}.`);
      return;
    }

    const linhas = lista.map((evento) => {
      const data = parseDate(evento.dataInicio);
      const quando = data ? fmtData.format(data) : evento.realizado ? 'a confirmar' : 'a definir';
      const tipo = tipos[evento.tipo]?.rotulo ?? evento.tipo;
      return [
        `<span class="tok-n">${escapeHTML(quando.padEnd(11))}</span>`,
        `<a href="eventos.html#${encodeURIComponent(evento.id)}">${escapeHTML(evento.titulo)}</a>`,
        `<span class="tok-c">${escapeHTML(tipo.toLowerCase())}</span>`,
      ].join('  ');
    });

    term.printHTML(
      [
        `<span class="tok-c">// ${plural(lista.length, 'evento')} em data/eventos.json</span>`,
        ...linhas,
        '',
        `Agenda com filtros, calendário e inscrição: ${termCmd('cd eventos')}`,
      ].join('\n'),
    );
  },
});
