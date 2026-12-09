/**
 * commands/diretoria.js · Comando "diretoria" do terminal (data/diretoria.json).
 *
 * Mostra só os membros com "autorizado": true, como a página diretoria.html.
 */
import { registerCommand } from '../components/terminal.js';
import { fetchJSON } from '../core/data.js';
import { escapeHTML, isPending } from '../core/dom.js';
import { plural, slugify } from '../core/format.js';
import { termCmd, termText } from './util.js';

registerCommand('diretoria', {
  descricao: 'quem faz a liga acontecer',
  apelidos: ['membros', 'equipe'],
  run: async (_args, term) => {
    const { membros = [] } = await fetchJSON('data/diretoria.json');
    const publicos = membros.filter((m) => m.autorizado === true && !isPending(m.nome));

    if (!publicos.length) {
      term.printHTML(
        [
          '<span class="tok-c">$ cat .github/CODEOWNERS</span>',
          `<span class="tok-warn">nenhum membro publicado ainda:</span> os nomes entram quando cada pessoa autorizar.`,
          '',
          `Quer fazer parte? ${termCmd('participar')}`,
        ].join('\n'),
      );
      return;
    }

    // "a confirmar pela LAES" tem 21 caracteres: a coluna do nome fica alinhada nos dois casos.
    const PENDENTE_LARGURA = 21;
    const largura = Math.max(...publicos.map((m) => (isPending(m.cargo) ? PENDENTE_LARGURA : m.cargo.length))) + 2;
    const linhas = publicos.map((m) => {
      const cargo = isPending(m.cargo)
        ? `${termText('')}${' '.repeat(largura - PENDENTE_LARGURA)}`
        : `<span class="tok-p">${escapeHTML(m.cargo.padEnd(largura))}</span>`;
      return `${cargo}<a href="diretoria.html#membro-${encodeURIComponent(slugify(m.nome))}">${escapeHTML(m.nome)}</a>`;
    });
    term.printHTML(
      [`<span class="tok-c">// ${plural(publicos.length, 'pessoa publicada', 'pessoas publicadas')}</span>`, ...linhas, '', `Mais em ${termCmd('cd diretoria')}`].join('\n'),
    );
  },
});
