/**
 * commands/projetos.js · Comando "projetos" do terminal (data/projetos.json).
 *
 *   projetos            lista os projetos como [situação] laes/<repo>
 *   projetos <termo>    filtra pelo nome, repositório ou tecnologia
 */
import { registerCommand } from '../components/terminal.js';
import { fetchJSON } from '../core/data.js';
import { escapeHTML } from '../core/dom.js';
import { normalize, plural } from '../core/format.js';
import { termCmd, termText } from './util.js';

const CLASSE = { 'em-andamento': 'tok-ok', concluido: 'tok-f', planejado: 'tok-warn' };

registerCommand('projetos', {
  descricao: 'lista os projetos da liga (projetos <termo>)',
  apelidos: ['proj', 'repos'],
  run: async (args, term) => {
    const { projetos, situacoes, tecnologias } = await fetchJSON('data/projetos.json');
    const termo = normalize(args.join(' '));
    const lista = projetos.filter((p) =>
      normalize([p.nome, p.repo, p.id, ...(p.tecnologias ?? []).map((t) => tecnologias?.[t]?.rotulo ?? t)].join(' ')).includes(termo),
    );

    if (!lista.length) {
      term.printHTML(`Nenhum projeto encontrado para "${escapeHTML(args.join(' '))}". Digite ${termCmd('projetos')} para ver todos.`);
      return;
    }

    const rotulo = (p) => `[${situacoes?.[p.situacao]?.rotulo ?? p.situacao}]`;
    const largura = Math.max(...lista.map((p) => rotulo(p).length)) + 2;
    const linhas = lista.map((p) => {
      const repo = `laes/${p.repo || p.id}`;
      return [
        `<span class="${CLASSE[p.situacao] ?? 'tok-c'}">${escapeHTML(rotulo(p).padEnd(largura))}</span>`,
        `<a href="projetos.html#${encodeURIComponent(p.id)}">${escapeHTML(repo)}</a>`,
        `  <span class="tok-c">${escapeHTML(p.nome)}</span>${p.provisorio ? ` ${termText('')}` : ''}`,
      ].join('');
    });

    term.printHTML(
      [
        `<span class="tok-c">// ${plural(lista.length, 'projeto')} em data/projetos.json</span>`,
        ...linhas,
        '',
        `README de cada projeto: ${termCmd('cd projetos')}`,
      ].join('\n'),
    );
  },
});
