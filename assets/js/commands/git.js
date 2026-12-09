/**
 * commands/git.js · "git" do terminal: a história da Liga contada como commits.
 *
 * git log [--oneline] · git status · git checkout -b <ramo> · git blame
 * A história vem de data/sobre.json (campo "historia").
 */
import { registerCommand } from '../components/terminal.js';
import { fetchJSON } from '../core/data.js';
import { escapeHTML } from '../core/dom.js';
import { formatRange, shortHash } from '../core/format.js';
import { termCmd } from './util.js';

const SUBCOMANDOS = [
  ['log', 'história da liga (use --oneline para resumir)'],
  ['status', 'situação do seu ramo'],
  ['checkout -b <ramo>', 'cria um ramo novo (dica: voce-na-laes)'],
  ['blame', 'quem escreveu este site'],
];

const ajuda = () =>
  [
    'uso: git <comando>',
    '',
    ...SUBCOMANDOS.map(([nome, descricao]) => `  ${termCmd(nome.padEnd(20))}<span class="tok-c">${escapeHTML(descricao)}</span>`),
  ].join('\n');

async function log(args, term) {
  const { historia } = await fetchJSON('data/sobre.json');
  const resumido = args.includes('--oneline');

  const blocos = historia.map((item) => {
    const hash = shortHash(`${item.data}|${item.titulo}`);
    const ref = item.ref ? ` <span class="tok-p">(${escapeHTML(item.ref)})</span>` : '';
    if (resumido) return `<span class="tok-warn">${hash}</span>${ref} ${escapeHTML(item.titulo)}`;

    const data = formatRange(item.data, item.dataFim);
    return [
      `<span class="tok-warn">commit ${hash}</span>${ref}`,
      `Date:   ${data ? escapeHTML(data) : '<span class="tok-warn">a confirmar pela LAES</span>'}`,
      '',
      `    ${escapeHTML(item.titulo)}`,
    ].join('\n');
  });

  term.printHTML(blocos.join(resumido ? '\n' : '\n\n'));
}

function status(term) {
  term.printHTML(
    [
      'No ramo main',
      "Seu ramo está atualizado com 'origin/main'.",
      '',
      'Arquivos não monitorados:',
      `  (use "${termCmd('participar')}" para fazer parte da liga)`,
      '        <span class="tok-err">voce/</span>',
    ].join('\n'),
  );
}

function checkout(args, term) {
  const criar = ['-b', '-B', '-c'].includes(args[0]);
  if (!criar) {
    const alvo = args[0] ?? '';
    term.printHTML(
      `<span class="tok-err">error:</span> o caminho '${escapeHTML(alvo)}' não corresponde a nenhum ramo. Tente ${termCmd('git checkout -b voce-na-laes')}`,
    );
    return;
  }
  const ramo = args[1] || 'voce-na-laes';
  term.printHTML(`Alternado para um novo ramo '<span class="tok-ok">${escapeHTML(ramo)}</span>'`);
  term.goTo('processo-seletivo.html', 'Processo seletivo');
}

function blame(term) {
  const hash = shortHash('site-laes');
  term.printHTML(
    `<span class="tok-warn">^${hash}</span> (<span class="tok-p">turma de Soluções para Internet</span> <span class="tok-n">2026</span>) site oficial da LAES, feito por estudantes do UniCatólica`,
  );
}

registerCommand('git', {
  descricao: 'git log, git status, git checkout -b ...',
  run: async (args, term) => {
    const [sub, ...resto] = args;
    switch ((sub ?? '').toLowerCase()) {
      case 'log':
        await log(resto, term);
        break;
      case 'status':
        status(term);
        break;
      case 'checkout':
      case 'switch':
        checkout(resto, term);
        break;
      case 'blame':
        blame(term);
        break;
      case '':
      case 'help':
      case '--help':
        term.printHTML(ajuda());
        break;
      default:
        term.printHTML(
          `git: '${escapeHTML(sub)}' não é um comando git deste terminal. Veja ${termCmd('git help')}.`,
        );
    }
  },
});
