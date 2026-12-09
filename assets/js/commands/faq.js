/**
 * commands/faq.js · Comando "man" do terminal (data/faq.json).
 *
 *   man laes      mostra o manual: seções e perguntas, com link para cada uma
 *   man entrar    procura "entrar" nas perguntas e respostas
 *   faq           o mesmo que "man laes"
 */
import { registerCommand, termRow } from '../components/terminal.js';
import { fetchJSON } from '../core/data.js';
import { escapeHTML, isPending } from '../core/dom.js';
import { normalize } from '../core/format.js';
import { searchTerms, matchesAll } from '../core/highlight.js';
import { termCmd } from './util.js';

/** Pergunta com link, recuada 4 colunas (a quebra de linha mantém o recuo). */
const linkDaPergunta = (p) => termRow('', `<a href="faq.html#${encodeURIComponent(p.id)}">${escapeHTML(p.pergunta)}</a>`, 4);

registerCommand('man', {
  descricao: 'perguntas frequentes (ex.: man laes, man entrar)',
  apelidos: ['faq'],
  run: async (args, term) => {
    const { secoes = {}, perguntas = [] } = await fetchJSON('data/faq.json');
    const validas = perguntas.filter((p) => p && /^[a-z0-9-]+$/.test(p.id ?? '') && p.pergunta && !isPending(p.pergunta) && secoes[p.secao]);
    const consulta = args.join(' ').trim();

    // Sem termo (ou "man laes"): o manual inteiro, por seção.
    if (!consulta || normalize(consulta) === 'laes') {
      const blocos = Object.entries(secoes)
        .map(([chave, secao]) => [secao.rotulo, validas.filter((p) => p.secao === chave)])
        .filter(([, doGrupo]) => doGrupo.length)
        .flatMap(([rotulo, doGrupo]) => [
          `<span class="tok-k">${escapeHTML(rotulo.toUpperCase())}</span>`,
          ...doGrupo.map((p) => linkDaPergunta(p)),
        ]);
      term.printHTML(
        [
          '<span class="tok-c">LAES(1)                Manual da Liga</span>',
          '<span class="tok-k">NOME</span>',
          termRow('', 'laes - perguntas frequentes sobre a Liga', 4),
          ...blocos,
          '',
          `Procure uma palavra com ${termCmd('man entrar')} ou abra ${termCmd('cd faq')}.`,
        ].join('\n'),
      );
      return;
    }

    // Com termo: perguntas que contêm todas as palavras.
    const termos = searchTerms(consulta);
    const achadas = validas.filter((p) => matchesAll(normalize([p.pergunta, ...(p.resposta ?? [])].join(' ')), termos));
    if (!achadas.length) {
      term.printHTML(
        `Nenhuma entrada de manual para ${escapeHTML(consulta)}.\nVeja tudo com ${termCmd('man laes')} ou pergunte pelo ${termCmd('contato')}.`,
      );
      return;
    }
    term.printHTML(
      [
        `<span class="tok-c">$ man -k ${escapeHTML(consulta)}</span>`,
        ...achadas.map((p) => linkDaPergunta(p)),
      ].join('\n'),
    );
  },
});
