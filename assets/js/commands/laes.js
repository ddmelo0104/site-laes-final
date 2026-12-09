/**
 * commands/laes.js · Comandos do terminal sobre a Liga.
 *
 * neofetch, sobre, unicatolica, contato e participar, mais alguns easter eggs.
 * Os dados vêm de data/site.json e data/sobre.json.
 */
import { registerCommand } from '../components/terminal.js';
import { getTheme } from '../components/theme.js';
import { fetchJSON, getSite } from '../core/data.js';
import { escapeHTML, isPending } from '../core/dom.js';
import { termText, termLink, termExternalLink, termPair, termCmd } from './util.js';

// "LAES" em arte ASCII (fonte "small" do figlet).
const ARTE = [
  ' _      _   ___ ___ ',
  '| |    /_\\ | __/ __|',
  '| |__ / _ \\| _|\\__ \\',
  '|____/_/ \\_\\___|___/',
].join('\n');

const getSobre = () => fetchJSON('data/sobre.json');

/** "Palmas-TO, CEP 77061-002" vira "Palmas-TO". */
const cidadeDaSede = (site) => site.instituicao.unidades?.[0]?.cidade?.split(',')[0]?.trim() || 'Palmas-TO';

registerCommand('neofetch', {
  descricao: 'resumo da liga em uma tela',
  apelidos: ['laes', 'info'],
  run: async (_args, term) => {
    const [site, sobre] = await Promise.all([getSite(), getSobre()]);
    const instagram = site.redes.find((rede) => rede.rede === 'Instagram');
    const atividades = sobre.atividades.map((a) => escapeHTML(a.fn.replace(/\(\)$/, ''))).join(', ');

    term.printHTML(
      [
        `<span class="tok-k">${escapeHTML(ARTE)}</span>`,
        '',
        '<span class="tok-prompt">visitante</span>@<span class="tok-prompt">laes</span>',
        '<span class="tok-c">--------------</span>',
        termPair('liga', escapeHTML(site.nome)),
        termPair('onde', `${escapeHTML(site.instituicao.sigla)} · ${escapeHTML(cidadeDaSede(site))}`),
        termPair('curso', escapeHTML(site.instituicao.curso)),
        termPair('atividades', atividades),
        termPair('instagram', instagram?.url ? termExternalLink(instagram.url, instagram.usuario) : termText('')),
        termPair('tema', getTheme() === 'dark' ? 'escuro' : 'claro'),
        '',
        `Digite ${termCmd('help')} para ver os comandos.`,
      ].join('\n'),
    );
  },
});

registerCommand('sobre', {
  descricao: 'o que é a LAES',
  apelidos: ['about'],
  run: async (_args, term) => {
    const sobre = await getSobre();
    term.printHTML(
      [...sobre.oQueE.map(termText), `Leia mais em ${termLink('sobre.html')} ou digite ${termCmd('cd sobre')}.`].join('\n\n'),
    );
  },
});

registerCommand('unicatolica', {
  descricao: 'a instituição onde a liga acontece',
  apelidos: ['faculdade', 'uni', 'catolica', 'católica'],
  run: async (_args, term) => {
    const { unicatolica: uni } = await getSobre();
    const fatos = uni.fatos
      .slice(0, 4)
      .map((fato) => `  <span class="tok-p">${escapeHTML(fato.rotulo)}:</span> ${termText(fato.valor)}`);
    term.printHTML(
      [
        `<span class="tok-f">${escapeHTML(uni.nome)}</span> (${escapeHTML(uni.sigla)})`,
        termText(uni.resumo),
        '',
        ...fatos,
        '',
        `Curso, missão e fontes em ${termLink('sobre.html#unicatolica')}`,
      ].join('\n'),
    );
  },
});

registerCommand('contato', {
  descricao: 'redes sociais e formas de contato',
  apelidos: ['contatos', 'redes'],
  run: async (_args, term) => {
    const site = await getSite();
    const linhas = site.redes.map((rede) => {
      const valor = rede.url
        ? termExternalLink(rede.url, isPending(rede.usuario) ? rede.url : rede.usuario)
        : termText(rede.usuario);
      return termPair(rede.rede.toLowerCase(), valor);
    });
    term.printHTML([...linhas, '', `Para mandar uma mensagem: ${termCmd('cd contato')}`].join('\n'));
  },
});

registerCommand('participar', {
  descricao: 'como fazer parte da liga',
  apelidos: ['join', 'entrar'],
  run: (_args, term) => term.goTo('processo-seletivo.html', 'Processo seletivo'),
});

/* ---- Easter eggs (não aparecem no "help") ------------------------------------------ */

registerCommand('npm', {
  oculto: true,
  apelidos: ['yarn', 'pnpm'],
  run: (args, term) => {
    if (!['install', 'i', 'add'].includes(args[0])) {
      term.print('uso: npm install <pacote>');
      return;
    }
    const pacote = args[1] || 'laes';
    term.printHTML(
      [
        '<span class="tok-c">resolvendo dependências...</span>',
        `<span class="tok-ok">added 1 package:</span> ${escapeHTML(pacote)}@latest`,
        `<span class="tok-warn">peer dependency ausente:</span> você. Resolva com ${termCmd('participar')}.`,
      ].join('\n'),
    );
  },
});

registerCommand('cafe', {
  oculto: true,
  apelidos: ['café', 'coffee'],
  run: (_args, term) =>
    term.printHTML('<span class="tok-c">passando café...</span>\n<span class="tok-ok">[ok]</span> café pronto. Agora sim: bora codar.'),
});
