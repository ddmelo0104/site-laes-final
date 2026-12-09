/**
 * commands/parceiros.js · Comando "parceiros" do terminal (data/parceiros.json).
 *
 * Lista os parceiros como a árvore do "npm ls", com link para o cartão de
 * cada um em parceiros.html.
 */
import { registerCommand } from '../components/terminal.js';
import { fetchJSON } from '../core/data.js';
import { escapeHTML, isPending } from '../core/dom.js';
import { plural } from '../core/format.js';
import { termCmd } from './util.js';

registerCommand('parceiros', {
  descricao: 'instituições, comunidades e empresas parceiras',
  apelidos: ['deps'],
  run: async (_args, term) => {
    const { parceiros = [], tipos = {} } = await fetchJSON('data/parceiros.json');
    const lista = parceiros.filter((p) => p && p.id && p.nome && !isPending(p.nome));

    if (!lista.length) {
      term.printHTML(['<span class="tok-c">$ npm ls --depth=0</span>', 'laes@2026 ~/laes', '└── (vazio)', '', `Propor parceria: ${termCmd('cd contato')}`].join('\n'));
      return;
    }

    const linhas = lista.map((p, i) => {
      const ramo = i === lista.length - 1 ? '└──' : '├──';
      const tipo = tipos[p.tipo]?.rotulo ?? p.tipo ?? '';
      return `<span class="tok-c">${ramo}</span> <a href="parceiros.html#parceiro-${encodeURIComponent(p.id)}">${escapeHTML(p.nome)}</a>${tipo ? ` <span class="tok-c">· ${escapeHTML(tipo)}</span>` : ''}`;
    });
    term.printHTML(
      [
        '<span class="tok-c">$ npm ls --depth=0</span>',
        `laes@2026 ~/laes <span class="tok-c">// ${plural(lista.length, 'parceiro', 'parceiros')}</span>`,
        ...linhas,
        '',
        '<span class="tok-warn">fontes públicas:</span> a LAES confirma quem aparece na lista.',
        `Detalhes em ${termCmd('cd parceiros')}`,
      ].join('\n'),
    );
  },
});
