/**
 * home.js · Página inicial (index.html).
 *
 * - Hero: palavra que se reescreve sozinha e fundo de trilhas de circuito
 * - Terminal interativo (os comandos ficam em assets/js/commands/)
 * - laes.config.js: a Liga descrita como um objeto JavaScript, com botão Executar
 * - Atividades, prévia da agenda e UniCatólica, montados a partir dos JSON
 */
import '../commands/index.js';
import { $, $$, escapeHTML, text, isPending, prefersReducedMotion } from '../core/dom.js';
import { fetchJSON, getSite, renderLoadError } from '../core/data.js';
import { codeLines, linesToHTML, highlightJSON } from '../core/syntax.js';
import { dateParts, formatRange, shortHash, plural } from '../core/format.js';
import { getEventStatus, sortEvents, EVENT_STATUS_LABEL } from '../core/events.js';
import { icon } from '../core/icons.js';
import { createTerminal, registerCommand } from '../components/terminal.js';
import { createCircuitBackground } from '../components/circuit-bg.js';
import { observeReveal } from '../components/effects.js';
import { registerPaletteItems } from '../components/command-palette.js';
import { ATALHO_PALETA } from '../components/header.js';

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));
const rolagem = () => (prefersReducedMotion() ? 'auto' : 'smooth');

/* ---- Hero ------------------------------------------------------------------------- */

const PALAVRAS = ['constrói', 'testa', 'versiona', 'refatora', 'documenta', 'compartilha'];

/** A palavra do título é "apagada" e "digitada" de novo, como em um editor. */
function iniciarRotador() {
  const alvo = $('[data-rotator]');
  const hero = $('.hero');
  if (!alvo || !hero || prefersReducedMotion()) return;

  let visivel = true;
  new IntersectionObserver(([entrada]) => {
    visivel = entrada.isIntersecting;
  }).observe(hero);

  let indice = 0;
  (async function ciclo() {
    for (;;) {
      await esperar(2600);
      if (!visivel || document.hidden) continue;
      const atual = alvo.textContent;
      for (let n = atual.length - 1; n >= 0; n -= 1) {
        alvo.textContent = atual.slice(0, n);
        await esperar(42);
      }
      indice = (indice + 1) % PALAVRAS.length;
      const proxima = PALAVRAS[indice];
      for (let n = 1; n <= proxima.length; n += 1) {
        alvo.textContent = proxima.slice(0, n);
        await esperar(70 + Math.random() * 50);
      }
    }
  })();
}

/* ---- Terminal ------------------------------------------------------------------------ */

const raizTerminal = $('[data-terminal]');

function focarTerminal() {
  if (!raizTerminal) return;
  raizTerminal.scrollIntoView({ behavior: rolagem(), block: 'center' });
  $('.terminal__input', raizTerminal)?.focus({ preventScroll: true });
}

/* ---- laes.config.js --------------------------------------------------------------------- */

const janelaConfig = $('.config-window');
const codigoConfig = $('[data-config-code]');
const consoleConfig = $('[data-config-console]');
const botaoExecutar = $('[data-config-run]');
let objetoConfig = null;
let executando = false;

/** Quebra um texto longo em linhas de até "largura" caracteres. */
function quebrarTexto(texto, largura) {
  const linhas = [];
  let atual = '';
  for (const palavra of String(texto).split(/\s+/)) {
    if (atual && `${atual} ${palavra}`.length > largura) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = atual ? `${atual} ${palavra}` : palavra;
    }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

function renderConfig(site, sobre) {
  const instagram = site.redes.find((rede) => rede.rede === 'Instagram');
  objetoConfig = {
    nome: site.nome,
    sigla: site.sigla,
    instituicao: site.instituicao.sigla,
    cidade: site.instituicao.unidades?.[0]?.cidade?.split(',')[0]?.trim() ?? null,
    curso: site.instituicao.curso,
    atividades: sobre.atividades.map((atividade) => atividade.fn.replace(/\(\)$/, '')),
    instagram: instagram && !isPending(instagram.usuario) ? instagram.usuario : null,
    fundacao: isPending(site.fundacao) ? null : site.fundacao,
  };

  // Campos sem valor confirmado aparecem como null, com um comentário.
  const comentarios = {};
  for (const [chave, valor] of Object.entries(objetoConfig)) {
    if (valor === null) comentarios[chave] = 'a confirmar pela LAES';
  }

  const linhas = [
    '<span class="tok-c">/**</span>',
    ...quebrarTexto(site.proposito, 46).map((linha) => `<span class="tok-c"> * ${escapeHTML(linha)}</span>`),
    '<span class="tok-c"> */</span>',
    ...codeLines(objetoConfig, {
      estilo: 'js',
      comentarios,
      antes: '<span class="tok-k">const</span> <span class="tok-f">laes</span> <span class="tok-o">=</span> ',
      depois: '<span class="tok-o">;</span>',
    }),
    '',
    '<span class="tok-k">export default</span> laes<span class="tok-o">;</span>',
  ];
  codigoConfig.innerHTML = linesToHTML(linhas, { numerada: true });
}

/** "Executa" o código: percorre as linhas e escreve a saída no console da janela. */
async function executarConfig({ rolar = false } = {}) {
  if (!objetoConfig || executando) return;
  executando = true;
  botaoExecutar?.setAttribute('aria-disabled', 'true');
  if (rolar) janelaConfig?.scrollIntoView({ behavior: rolagem(), block: 'center' });

  consoleConfig.innerHTML = '';
  const animar = !prefersReducedMotion();
  if (animar) {
    for (const linha of $$('.line', codigoConfig)) {
      linha.classList.add('is-active');
      await esperar(30);
      linha.classList.remove('is-active');
    }
  }

  const pendentes = Object.keys(objetoConfig).filter((chave) => objetoConfig[chave] === null);
  const saida = [
    '<span class="tok-prompt">$</span> node laes.config.js',
    `<span class="tok-ok">[ok]</span> objeto laes carregado: ${plural(Object.keys(objetoConfig).length, 'propriedade')}, ${plural(objetoConfig.atividades.length, 'atividade')}`,
    pendentes.length
      ? `<span class="tok-warn">[aviso]</span> ${plural(pendentes.length, 'campo')} a confirmar pela LAES: ${pendentes.join(', ')}`
      : '',
    '<span class="tok-c">Processo finalizado com código 0</span>',
  ].filter(Boolean);

  for (const linha of saida) {
    consoleConfig.insertAdjacentHTML('beforeend', `<p>${linha}</p>`);
    if (animar) await esperar(200);
  }

  executando = false;
  botaoExecutar?.removeAttribute('aria-disabled');
}

botaoExecutar?.addEventListener('click', () => executarConfig());

/* ---- Seções com dados -------------------------------------------------------------------- */

function renderTextoSobre(sobre) {
  const alvo = $('[data-oque-texto]');
  if (alvo) alvo.innerHTML = sobre.oQueE.map((paragrafo) => `<p>${text(paragrafo)}</p>`).join('');
}

function renderAtividades(sobre) {
  const alvo = $('[data-atividades]');
  if (!alvo) return;
  alvo.innerHTML = sobre.atividades
    .map(
      (atividade) => `
      <article class="card card--interactive card--spotlight activity-card" data-reveal>
        <span class="card__icon">${icon(atividade.icone)}</span>
        <span class="card__fn">laes.${escapeHTML(atividade.fn)}</span>
        <h3 class="card__title"><a class="card__link" href="${escapeHTML(atividade.link)}">${escapeHTML(atividade.titulo)}</a></h3>
        <p class="card__text">${text(atividade.descricao)}</p>
        <span class="card__foot activity-card__go" aria-hidden="true">${icon('arrow-right', { className: 'icon--arrow' })}</span>
      </article>`,
    )
    .join('');
  observeReveal(alvo);
}

const CLASSE_STATUS = {
  acontecendo: 'badge--success badge--live',
  proximo: 'badge--accent badge--live',
  'a-definir': 'badge--warning',
  realizado: '',
};

/** Bloco de data do cartão: "11–14 / nov 2026", "-- / a definir" ou "-- / a confirmar" (já realizado). */
function blocoDeData(evento) {
  const inicio = dateParts(evento.dataInicio);
  if (!inicio) {
    return `<span class="event-card__day">--</span><span class="event-card__month">${evento.realizado ? 'a confirmar' : 'a definir'}</span>`;
  }
  const fim = dateParts(evento.dataFim);
  const mesmoMes = fim && fim.mes === inicio.mes && fim.ano === inicio.ano;
  const dia = mesmoMes && fim.dia !== inicio.dia ? `${inicio.dia}–${fim.dia}` : inicio.dia;
  return `<span class="event-card__day">${dia}</span><span class="event-card__month">${inicio.mes} ${inicio.ano}</span>`;
}

function renderAgenda({ eventos, tipos }) {
  const alvo = $('[data-agenda]');
  if (!alvo) return;
  const lista = sortEvents(eventos).slice(0, 3);

  alvo.innerHTML = lista
    .map((evento) => {
      const status = getEventStatus(evento);
      const tipo = tipos[evento.tipo] ?? { rotulo: evento.tipo, icone: 'calendar' };
      const quando = formatRange(evento.dataInicio, evento.dataFim);
      return `
      <li class="event-card${status === 'realizado' ? '' : ' event-card--upcoming'}" data-reveal>
        <div class="event-card__top">
          <span class="event-card__hash">commit ${shortHash(evento.id)}</span>
          <span class="badge ${CLASSE_STATUS[status]}">${EVENT_STATUS_LABEL[status]}</span>
        </div>
        <div class="event-card__body">
          <p class="event-card__date"${quando ? ` title="${escapeHTML(quando)}"` : ''}>${blocoDeData(evento)}</p>
          <div class="event-card__info">
            <h3 class="event-card__title"><a class="card__link" href="eventos.html#${encodeURIComponent(evento.id)}">${escapeHTML(evento.titulo)}</a></h3>
            <p class="event-card__meta">${icon(tipo.icone)}<span>${escapeHTML(tipo.rotulo)}</span></p>
          </div>
        </div>
        <p class="event-card__text">${text(evento.resumo)}</p>
      </li>`;
    })
    .join('');
  observeReveal(alvo);
}

function renderUnicatolica(site, sobre) {
  const uni = sobre.unicatolica;
  const resumo = $('[data-uni-resumo]');
  if (resumo) resumo.innerHTML = text(uni.resumo);

  const chips = $('[data-uni-chips]');
  if (chips) {
    const itens = uni.fatos.filter((fato) => fato.curto).map((fato) => fato.curto);
    if (uni.curso) itens.push(`${uni.curso.nome} · ${uni.curso.grau.toLowerCase()} ${uni.curso.turno.toLowerCase()}`);
    chips.innerHTML = itens.map((item) => `<li class="tag tag--neutral">${escapeHTML(item)}</li>`).join('');
  }

  const unidade = site.instituicao.unidades?.[0];
  const codigo = $('[data-localizacao]');
  if (codigo && unidade) {
    codigo.innerHTML = highlightJSON({
      instituicao: site.instituicao.sigla,
      unidade: unidade.nome,
      endereco: unidade.endereco,
      cidade: unidade.cidade,
      curso: site.instituicao.curso,
    });
  }
  const mapa = $('[data-mapa]');
  if (mapa && unidade?.mapa) mapa.href = unidade.mapa;
}

/* ---- Inicialização ---------------------------------------------------------------------------- */

async function carregarSobre() {
  try {
    const [site, sobre] = await Promise.all([getSite(), fetchJSON('data/sobre.json')]);
    renderTextoSobre(sobre);
    renderConfig(site, sobre);
    renderAtividades(sobre);
    renderUnicatolica(site, sobre);
  } catch (erro) {
    renderLoadError($('[data-atividades]'), erro, carregarSobre);
    if (codigoConfig) {
      codigoConfig.innerHTML = linesToHTML(['<span class="tok-err">// não foi possível carregar data/sobre.json</span>'], { numerada: true });
    }
  }
}

async function carregarAgenda() {
  try {
    renderAgenda(await fetchJSON('data/eventos.json'));
  } catch (erro) {
    renderLoadError($('[data-agenda]'), erro, carregarAgenda);
  }
}

$$('[data-atalho-paleta]').forEach((tecla) => {
  tecla.textContent = ATALHO_PALETA;
});

const canvasHero = $('.hero__canvas');
if (canvasHero) createCircuitBackground(canvasHero);
const canvasChamada = $('.cta-band__canvas');
if (canvasChamada) createCircuitBackground(canvasChamada, { celula: 28, densidade: 0.8, pulsosMax: 8 });

iniciarRotador();

registerCommand('node', {
  descricao: 'executa o laes.config.js desta página',
  run: (args, term) => {
    const arquivo = args[0] ?? '';
    if (!['laes.config.js', 'laes.config', 'laes'].includes(arquivo)) {
      term.printHTML(`node: arquivo não encontrado: ${escapeHTML(arquivo || '(nenhum)')}. Tente <span class="tok-f">node laes.config.js</span>.`);
      return;
    }
    term.print('executando laes.config.js... veja a saída no console da janela de código.', 'tok-ok');
    setTimeout(() => executarConfig({ rolar: true }), prefersReducedMotion() ? 0 : 500);
  },
});

if (raizTerminal) createTerminal(raizTerminal, { apresentacao: ['neofetch'] });

registerPaletteItems([
  {
    id: 'acao-terminal',
    titulo: 'Usar o terminal da LAES',
    subtitulo: 'Comandos como help, eventos e git log',
    grupo: 'Ações',
    icone: 'terminal',
    palavras: 'terminal console comandos shell bash',
    acao: focarTerminal,
  },
  {
    id: 'acao-config',
    titulo: 'Executar laes.config.js',
    subtitulo: 'A Liga descrita em JavaScript',
    grupo: 'Ações',
    icone: 'play',
    palavras: 'node rodar codigo config javascript',
    acao: () => executarConfig({ rolar: true }),
  },
]);

carregarSobre();
carregarAgenda();
