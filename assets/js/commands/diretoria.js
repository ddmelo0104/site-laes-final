/**
 * commands/diretoria.js · Comando "diretoria" do terminal (data/diretoria.json).
 *
 * Mostra só os membros com "autorizado": true, como a página diretoria.html.
 */
import { registerCommand, termRow } from '../components/terminal.js';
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

    // Cargos podem ser longos ("Diretoria de Extensão, Pesquisa e Ensino"): uma pessoa por linha,
    // e o que não couber quebra mantendo o recuo.
    const linhas = publicos.map((m) => {
      const cargo = isPending(m.cargo) ? termText(m.cargo) : `<span class="tok-p">${escapeHTML(m.cargo)}</span>`;
      const nome = `<a href="diretoria.html#membro-${encodeURIComponent(slugify(m.nome))}">${escapeHTML(m.nome)}</a>`;
      return termRow('', `${cargo} <span class="tok-c">→</span> ${nome}`, 2);
    });
    term.printHTML(
      [`<span class="tok-c">// ${plural(publicos.length, 'pessoa publicada', 'pessoas publicadas')}</span>`, ...linhas, '', `Mais em ${termCmd('cd diretoria')}`].join('\n'),
    );
  },
});
