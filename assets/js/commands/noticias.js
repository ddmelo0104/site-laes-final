/**
 * commands/noticias.js · Comando "noticias" do terminal (data/noticias.json).
 *
 * Mostra as notícias mais recentes como as primeiras linhas de um CHANGELOG.
 * "noticias 2" mostra só as duas últimas.
 */
import { registerCommand, termRow } from '../components/terminal.js';
import { fetchJSON } from '../core/data.js';
import { escapeHTML, isPending } from '../core/dom.js';
import { parseDate } from '../core/format.js';
import { termCmd } from './util.js';

const PADRAO = 5;

registerCommand('noticias', {
  descricao: 'últimas notícias da liga (ex.: noticias 2)',
  apelidos: ['news', 'changelog'],
  run: async (args, term) => {
    const pedido = Number.parseInt(args[0], 10);
    const quantas = Number.isInteger(pedido) && pedido > 0 ? Math.min(pedido, 20) : PADRAO;
    const { noticias = [] } = await fetchJSON('data/noticias.json');
    const validas = noticias
      .filter((n) => n && /^[a-z0-9-]+$/.test(n.id ?? '') && n.titulo && !isPending(n.titulo) && parseDate(n.data))
      .sort((a, b) => b.data.localeCompare(a.data));

    if (!validas.length) {
      term.printHTML('<span class="tok-c">$ head CHANGELOG.md</span>\n<span class="tok-warn">nenhuma notícia publicada ainda.</span>');
      return;
    }

    const linhas = validas
      .slice(0, quantas)
      .map((n) => termRow(`<span class="tok-p">${escapeHTML(n.data)}</span>`, `<a href="noticias.html#${encodeURIComponent(n.id)}">${escapeHTML(n.titulo)}</a>`, 12));
    const resto = validas.length - quantas;
    term.printHTML(
      [
        `<span class="tok-c">$ head -n ${quantas} CHANGELOG.md</span>`,
        ...linhas,
        ...(resto > 0 ? [`<span class="tok-c">// mais ${resto} na página de notícias</span>`] : []),
        '',
        `Mais em ${termCmd('cd noticias')}`,
      ].join('\n'),
    );
  },
});
