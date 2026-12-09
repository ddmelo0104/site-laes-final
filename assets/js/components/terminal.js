/**
 * terminal.js · Terminal interativo (página inicial).
 *
 * O visitante digita comandos como "help", "ls", "cd eventos" ou "git log".
 * Novos comandos podem ser registrados de qualquer módulo:
 *
 *   import { registerCommand } from './terminal.js';
 *   registerCommand('ping', {
 *     descricao: 'responde pong',
 *     run: (args, term) => term.print('pong'),
 *   });
 *
 * O objeto "term" recebido por cada comando tem: print(), printHTML(),
 * clear(), goTo() e o histórico de comandos.
 */
import { escapeHTML, prefersReducedMotion } from '../core/dom.js';
import { PAGES } from '../core/pages.js';
import { toggleTheme, setTheme, getTheme } from './theme.js';

/** @type {Map<string, {nome: string, descricao: string, run: Function, oculto: boolean}>} */
const comandos = new Map();

/**
 * Registra um comando do terminal.
 * @param {string} nome nome digitado pelo visitante
 * @param {{descricao?: string, run: (args: string[], term: object) => any, oculto?: boolean, apelidos?: string[]}} definicao
 *   oculto: não aparece no "help" (bom para easter eggs)
 */
export function registerCommand(nome, { descricao = '', run, oculto = false, apelidos = [] }) {
  const comando = { nome, descricao, run, oculto };
  comandos.set(nome, comando);
  for (const apelido of apelidos) comandos.set(apelido, { ...comando, oculto: true });
}

/** Converte "sobre", "sobre.html", "~" ou ".." no endereço de uma página. */
function resolverPagina(alvo = '') {
  const limpo = alvo.trim().toLowerCase().replace(/^\.?\//, '').replace(/\/$/, '');
  if (['', '~', '..', 'inicio', 'início', 'home', 'index', 'index.html'].includes(limpo)) {
    return PAGES.find((p) => p.id === 'inicio');
  }
  const semExtensao = limpo.replace(/\.html$/, '');
  return PAGES.find(
    (p) => p.id === semExtensao || p.arquivo === limpo || p.id.startsWith(semExtensao) || p.titulo.toLowerCase() === limpo,
  );
}

/**
 * Linha "chave  valor" em duas colunas. Se o valor não couber na largura do
 * terminal, ele quebra e continua alinhado à coluna do valor (e não à margem).
 * @param {string} chaveHTML HTML já seguro da chave
 * @param {string} valorHTML HTML já seguro do valor
 * @param {number} largura colunas (em caracteres) reservadas para a chave
 */
export function termRow(chaveHTML, valorHTML, largura) {
  return `<span class="term-row" style="--term-col: ${largura}ch"><span class="term-row__key">${chaveHTML}</span><span class="term-row__val">${valorHTML}</span></span>`;
}

/* ---- Comandos que todo terminal da LAES conhece ----------------------------------- */

registerCommand('help', {
  descricao: 'mostra esta lista de comandos',
  apelidos: ['ajuda', '?'],
  run: (_args, term) => {
    const visiveis = [...comandos.values()].filter((c) => !c.oculto);
    const largura = Math.max(...visiveis.map((c) => c.nome.length)) + 5; // 2 de recuo + 3 de espaço
    const linhas = visiveis.map((c) =>
      termRow(`  <span class="tok-f">${escapeHTML(c.nome)}</span>`, `<span class="tok-c">${escapeHTML(c.descricao)}</span>`, largura),
    );
    term.printHTML(`Comandos disponíveis:\n${linhas.join('\n')}\n\nDica: use Tab para completar e as setas para o histórico.`);
  },
});

registerCommand('ls', {
  descricao: 'lista as páginas do site',
  run: (args, term) => {
    const detalhado = args.includes('-l') || args.includes('-la');
    if (detalhado) {
      const linhas = PAGES.map(
        (p) => `<span class="tok-c">-rw-r--r--</span>  <a href="${p.href}">${escapeHTML(p.arquivo.padEnd(24))}</a><span class="tok-c">${escapeHTML(p.descricao)}</span>`,
      );
      term.printHTML(linhas.join('\n'));
      return;
    }
    term.printHTML(PAGES.map((p) => `<a href="${p.href}">${escapeHTML(p.arquivo)}</a>`).join('   '));
  },
});

registerCommand('cd', {
  descricao: 'abre uma página (ex.: cd eventos)',
  apelidos: ['open', 'abrir'],
  run: (args, term) => {
    const pagina = resolverPagina(args.join(' '));
    if (!pagina) {
      term.print(`cd: página não encontrada: ${args.join(' ')}. Use "ls" para ver as páginas.`, 'tok-err');
      return;
    }
    term.goTo(pagina.href, pagina.tituloLongo || pagina.titulo);
  },
});

registerCommand('clear', {
  descricao: 'limpa a tela (ou Ctrl + L)',
  apelidos: ['cls', 'limpar'],
  run: (_args, term) => term.clear(),
});

registerCommand('history', {
  descricao: 'lista os comandos já digitados',
  run: (_args, term) => {
    if (!term.historico.length) {
      term.print('Nenhum comando no histórico ainda.');
      return;
    }
    term.print(term.historico.map((c, i) => `${String(i + 1).padStart(4)}  ${c}`).join('\n'));
  },
});

registerCommand('echo', {
  descricao: 'repete o texto digitado',
  run: (args, term) => term.print(args.join(' ')),
});

registerCommand('date', {
  descricao: 'mostra a data e a hora atuais',
  run: (_args, term) =>
    term.print(new Date().toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' })),
});

registerCommand('whoami', {
  descricao: 'quem é você por aqui',
  run: (_args, term) => term.print('visitante (e, quem sabe, futuro membro da LAES)'),
});

registerCommand('tema', {
  descricao: 'alterna o tema (ou: tema claro | tema escuro)',
  apelidos: ['theme'],
  run: (args, term) => {
    const pedido = (args[0] || '').toLowerCase();
    if (['claro', 'light'].includes(pedido)) setTheme('light');
    else if (['escuro', 'dark'].includes(pedido)) setTheme('dark');
    else toggleTheme();
    term.print(`tema ativo: ${getTheme() === 'dark' ? 'escuro' : 'claro'}`, 'tok-ok');
  },
});

registerCommand('sudo', {
  oculto: true,
  run: (_args, term) =>
    term.printHTML(
      '<span class="tok-err">Permissão negada:</span> só membros da liga usam sudo.\nQuer entrar? Digite <span class="tok-f">cd processo-seletivo</span>.',
    ),
});

registerCommand('exit', {
  oculto: true,
  apelidos: ['quit', 'sair'],
  run: (_args, term) => term.print('Ninguém sai da LAES assim tão fácil. (Mas pode fechar a aba quando quiser.)'),
});

registerCommand('hello', {
  oculto: true,
  apelidos: ['ola', 'olá', 'hello-world'],
  run: (_args, term) => term.print('Olá, mundo! Todo projeto começa assim.'),
});

registerCommand('vim', {
  oculto: true,
  apelidos: ['vi', 'nano', 'code'],
  run: (_args, term) => term.print('Dica de sobrevivência: para sair do vim, Esc e depois :q!'),
});

registerCommand('rm', {
  oculto: true,
  run: (_args, term) => term.print('Calma! Por aqui a gente só apaga bug.', 'tok-warn'),
});

/* ---- Criação do terminal ------------------------------------------------------------ */

/**
 * Liga um terminal a um elemento com a estrutura de .terminal (ver index.html).
 * @param {HTMLElement} raiz elemento [data-terminal]
 * @param {{prompt?: string, apresentacao?: string[]}} [opcoes]
 * @returns {object} API do terminal (a mesma recebida pelos comandos)
 */
export function createTerminal(raiz, { prompt = 'visitante@laes:~$', apresentacao = [] } = {}) {
  const saida = raiz.querySelector('.terminal__body');
  const formulario = raiz.querySelector('.terminal__form');
  const campo = raiz.querySelector('.terminal__input');
  const historico = [];
  let posicaoHistorico = 0;
  /** Animação de digitação em andamento: { cancelada, fim } ou null. */
  let animacao = null;
  /** Vira true quando o visitante usa o terminal (aí a apresentação não começa mais). */
  let visitanteUsou = false;

  const promptHTML = `<span class="terminal__prompt">${escapeHTML(prompt)}</span>`;

  const rolarParaFim = () => {
    saida.scrollTop = saida.scrollHeight;
  };

  const term = {
    historico,

    /** Escreve texto simples (escapado). */
    print(texto, classe = '') {
      const linha = document.createElement('div');
      linha.className = `terminal__out ${classe}`.trim();
      linha.textContent = texto;
      saida.append(linha);
      rolarParaFim();
    },

    /** Escreve HTML gerado pelo próprio site (nunca texto digitado sem escapar). */
    printHTML(html) {
      const linha = document.createElement('div');
      linha.className = 'terminal__out';
      linha.innerHTML = html;
      saida.append(linha);
      rolarParaFim();
    },

    clear() {
      saida.innerHTML = '';
    },

    /** Mostra "abrindo ..." e navega para outra página. */
    goTo(href, rotulo = href) {
      term.printHTML(`<span class="tok-ok">abrindo</span> ${escapeHTML(rotulo)} <span class="tok-c">(${escapeHTML(href)})</span>`);
      setTimeout(() => {
        location.href = href;
      }, prefersReducedMotion() ? 0 : 450);
    },

    /** Executa uma linha de comando. */
    async run(linhaDeComando) {
      const texto = linhaDeComando.trim();
      const eco = document.createElement('div');
      eco.className = 'terminal__line';
      eco.innerHTML = `${promptHTML} ${escapeHTML(texto)}`;
      saida.append(eco);
      rolarParaFim();
      if (!texto) return;

      historico.push(texto);
      posicaoHistorico = historico.length;

      const [nome, ...args] = texto.split(/\s+/);
      const comando = comandos.get(nome.toLowerCase());
      if (!comando) {
        term.printHTML(
          `<span class="tok-err">comando não encontrado:</span> ${escapeHTML(nome)}. Digite <span class="tok-f">help</span> para ver a lista.`,
        );
        return;
      }
      try {
        await comando.run(args, term);
      } catch (erro) {
        console.warn('[LAES] Erro no comando do terminal:', erro);
        term.print(`erro ao executar "${nome}". Tente de novo.`, 'tok-err');
      }
    },

    /**
     * Digita um comando letra por letra e executa (usado nos atalhos e na apresentação).
     * Se o visitante começar a digitar no meio, a animação para e o comando não roda.
     * @returns {Promise<boolean>} true se o comando foi executado
     */
    async typeAndRun(linhaDeComando) {
      if (animacao) {
        animacao.cancelada = true;
        await animacao.fim;
      }
      let terminar;
      const atual = { cancelada: false, fim: new Promise((resolve) => (terminar = resolve)) };
      animacao = atual;
      campo.value = '';
      if (!prefersReducedMotion()) {
        for (const letra of linhaDeComando) {
          if (atual.cancelada) break;
          campo.value += letra;
          await new Promise((r) => setTimeout(r, 38 + Math.random() * 40));
        }
        if (!atual.cancelada) await new Promise((r) => setTimeout(r, 160));
      }
      animacao = null;
      terminar();
      if (atual.cancelada) return false;
      campo.value = '';
      await term.run(linhaDeComando);
      return true;
    },
  };

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    visitanteUsou = true;
    if (animacao && !animacao.cancelada) return;
    const valor = campo.value;
    campo.value = '';
    term.run(valor);
  });

  campo.addEventListener('keydown', (evento) => {
    // O visitante começou a digitar durante uma animação: ela para e o campo fica com ele.
    if (!['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'CapsLock'].includes(evento.key)) {
      visitanteUsou = true;
      if (animacao && !animacao.cancelada) {
        animacao.cancelada = true;
        campo.value = '';
      }
    }
    if (evento.key === 'ArrowUp' && historico.length) {
      evento.preventDefault();
      posicaoHistorico = Math.max(0, posicaoHistorico - 1);
      campo.value = historico[posicaoHistorico];
    } else if (evento.key === 'ArrowDown' && historico.length) {
      evento.preventDefault();
      posicaoHistorico = Math.min(historico.length, posicaoHistorico + 1);
      campo.value = historico[posicaoHistorico] ?? '';
    } else if (evento.key === 'Tab' && campo.value.trim()) {
      evento.preventDefault();
      completar();
    } else if (evento.key.toLowerCase() === 'l' && evento.ctrlKey) {
      evento.preventDefault();
      term.clear();
    } else if (evento.key.toLowerCase() === 'c' && evento.ctrlKey && campo.selectionStart === campo.selectionEnd) {
      // Ctrl+C sem texto selecionado cancela a linha, como em um terminal de verdade.
      // Com texto selecionado, o navegador copia normalmente.
      evento.preventDefault();
      term.printHTML(`${promptHTML} ${escapeHTML(campo.value)}^C`);
      campo.value = '';
    }
  });

  /** Completa o nome do comando (ou da página depois de "cd "). */
  function completar() {
    const valor = campo.value;
    const partes = valor.split(/\s+/);
    if (partes.length === 1) {
      const opcoes = [...comandos.values()].filter((c) => !c.oculto && c.nome.startsWith(partes[0].toLowerCase()));
      if (opcoes.length === 1) campo.value = `${opcoes[0].nome} `;
      else if (opcoes.length > 1) term.print(opcoes.map((c) => c.nome).join('   '));
      return;
    }
    if (['cd', 'open', 'abrir'].includes(partes[0])) {
      const inicio = partes.slice(1).join(' ').toLowerCase();
      const opcoes = PAGES.filter((p) => p.id.startsWith(inicio));
      if (opcoes.length === 1) campo.value = `${partes[0]} ${opcoes[0].id}`;
      else if (opcoes.length > 1) term.print(opcoes.map((p) => p.id).join('   '));
    }
  }

  // Clicar em qualquer parte do terminal foca o campo (sem atrapalhar links e seleção de texto).
  raiz.addEventListener('click', (evento) => {
    if (evento.target.closest('a, button')) return;
    if (window.getSelection()?.toString()) return;
    campo.focus({ preventScroll: true });
  });

  for (const atalho of raiz.querySelectorAll('[data-term-cmd]')) {
    atalho.addEventListener('click', () => {
      visitanteUsou = true;
      term.typeAndRun(atalho.dataset.termCmd);
    });
  }

  raiz.querySelector('[data-term-clear]')?.addEventListener('click', () => term.clear());

  // Apresentação automática quando o terminal aparece na tela pela primeira vez.
  if (apresentacao.length) {
    const iniciar = async () => {
      if (visitanteUsou) return; // já está usando o terminal: sem apresentação
      term.clear();
      for (const cmd of apresentacao) {
        if (!(await term.typeAndRun(cmd))) break;
      }
    };
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          obs.disconnect();
          iniciar();
        }
      });
      obs.observe(raiz);
    } else {
      iniciar();
    }
  }

  return term;
}
