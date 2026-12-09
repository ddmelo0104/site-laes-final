/**
 * command-palette.js · Paleta de comandos estilo editor de código (Ctrl+K ou ⌘K).
 *
 * Busca páginas, ações e conteúdo dos arquivos JSON (eventos, projetos...).
 * Outras partes do site podem acrescentar itens:
 *   - registerPaletteItems([...])  itens fixos (ex.: "Focar o terminal" na home)
 *   - registerSearchSource({...})  itens carregados de um JSON na primeira busca
 */
import { PAGES } from '../core/pages.js';
import { icon } from '../core/icons.js';
import { $, escapeHTML, isTyping, copyToClipboard } from '../core/dom.js';
import { normalize } from '../core/format.js';
import { toggleTheme } from './theme.js';
import { toast } from './toast.js';
import { ATALHO_PALETA } from './header.js';

/**
 * @typedef {Object} ItemPaleta
 * @property {string} id
 * @property {string} titulo
 * @property {string} [subtitulo]
 * @property {string} grupo      nome do grupo exibido (ex.: "Páginas")
 * @property {string} [icone]    nome de um ícone de icons.js
 * @property {string} [href]     destino; ou use "acao"
 * @property {Function} [acao]   função executada ao escolher o item
 * @property {string} [palavras] termos extras para a busca
 */

const ACOES = [
  { id: 'acao-tema', titulo: 'Alternar tema claro/escuro', grupo: 'Ações', icone: 'moon', palavras: 'dark mode escuro claro light tema cores', acao: () => toggleTheme() },
  {
    id: 'acao-copiar-link',
    titulo: 'Copiar o link desta página',
    grupo: 'Ações',
    icone: 'copy',
    palavras: 'compartilhar url endereço',
    acao: async () => {
      const ok = await copyToClipboard(location.href);
      toast(ok ? 'link copiado para a área de transferência' : 'não foi possível copiar o link', { tipo: ok ? 'sucesso' : 'erro' });
    },
  },
  { id: 'acao-topo', titulo: 'Voltar ao topo da página', grupo: 'Ações', icone: 'arrow-up', palavras: 'subir inicio scroll', acao: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
];

const itensExtras = [];
const fontes = [];
let itensDasFontes = [];
let fontesCarregadas = false;

/** Acrescenta itens fixos à paleta. @param {ItemPaleta[]} itens */
export function registerPaletteItems(itens) {
  itensExtras.push(...itens);
}

/**
 * Acrescenta uma fonte de itens carregada sob demanda (só na primeira abertura).
 * @param {{grupo: string, carregar: () => Promise<ItemPaleta[]>}} fonte
 */
export function registerSearchSource(fonte) {
  fontes.push(fonte);
}

function itensDePaginas() {
  return PAGES.map((p) => ({
    id: `pagina-${p.id}`,
    titulo: p.tituloLongo || p.titulo,
    subtitulo: p.descricao,
    grupo: 'Páginas',
    icone: p.icone,
    href: p.href,
    palavras: `${p.titulo} ${p.tituloCurto ?? ''} ${p.arquivo}`,
  }));
}

/**
 * Pontua o quanto um item combina com a busca (-1 = não combina).
 * Prioridade: começo do título > trecho do título > subtítulo/palavras > letras em sequência.
 */
function pontuar(item, consulta) {
  if (!consulta) return 1;
  const titulo = normalize(item.titulo);
  const extras = normalize(`${item.subtitulo ?? ''} ${item.palavras ?? ''} ${item.grupo}`);

  if (titulo.startsWith(consulta)) return 100;
  const posicao = titulo.indexOf(consulta);
  if (posicao >= 0) return 80 - Math.min(posicao, 30) + (titulo[posicao - 1] === ' ' ? 5 : 0);
  if (extras.includes(consulta)) return 45;

  let indice = 0;
  let pontos = 0;
  let anterior = -2;
  for (let i = 0; i < titulo.length && indice < consulta.length; i += 1) {
    if (titulo[i] === consulta[indice]) {
      pontos += i === anterior + 1 ? 3 : 1;
      anterior = i;
      indice += 1;
    }
  }
  return indice === consulta.length ? 10 + pontos : -1;
}

/** Título com as letras encontradas destacadas em <mark>. */
function destacar(titulo, consulta) {
  if (!consulta) return escapeHTML(titulo);
  const base = normalize(titulo);
  const caracteres = [...titulo];
  if (base.length !== caracteres.length) return escapeHTML(titulo);

  const marcados = new Set();
  const posicao = base.indexOf(consulta);
  if (posicao >= 0) {
    for (let i = posicao; i < posicao + consulta.length; i += 1) marcados.add(i);
  } else {
    let indice = 0;
    for (let i = 0; i < base.length && indice < consulta.length; i += 1) {
      if (base[i] === consulta[indice]) {
        marcados.add(i);
        indice += 1;
      }
    }
  }
  return caracteres
    .map((c, i) => (marcados.has(i) ? `<mark>${escapeHTML(c)}</mark>` : escapeHTML(c)))
    .join('');
}

let dialogo;
let campo;
let lista;
let resultados = [];
let selecionado = 0;

function criarDialogo() {
  dialogo = document.createElement('dialog');
  dialogo.className = 'palette';
  dialogo.setAttribute('aria-label', 'Paleta de comandos');
  dialogo.innerHTML = `
    <div class="palette__search">
      ${icon('search')}
      <input class="palette__input" type="text" role="combobox" aria-expanded="true"
        aria-controls="paleta-lista" aria-autocomplete="list" autocomplete="off" spellcheck="false"
        placeholder="Buscar páginas, eventos e ações..." aria-label="Buscar no site">
      <span class="kbd" aria-hidden="true">Esc</span>
    </div>
    <div class="palette__list" id="paleta-lista" role="listbox" aria-label="Resultados"></div>
    <div class="palette__foot" aria-hidden="true">
      <span><span class="kbd">↑</span><span class="kbd">↓</span> navegar</span>
      <span><span class="kbd">Enter</span> abrir</span>
      <span><span class="kbd">Esc</span> fechar</span>
      <span>dica: experimente digitar "tema"</span>
    </div>`;
  document.body.append(dialogo);

  campo = $('.palette__input', dialogo);
  lista = $('.palette__list', dialogo);

  campo.addEventListener('input', () => renderizar());
  campo.addEventListener('keydown', aoTeclar);

  lista.addEventListener('mousemove', (evento) => {
    const opcao = evento.target.closest('[role="option"]');
    if (opcao) selecionar(Number(opcao.dataset.indice), false);
  });
  lista.addEventListener('click', (evento) => {
    const opcao = evento.target.closest('[role="option"]');
    if (opcao) executar(resultados[Number(opcao.dataset.indice)]);
  });

  // Clique no fundo escurecido fecha a paleta.
  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) dialogo.close();
  });
}

function aoTeclar(evento) {
  if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
    evento.preventDefault();
    if (!resultados.length) return;
    const passo = evento.key === 'ArrowDown' ? 1 : -1;
    selecionar((selecionado + passo + resultados.length) % resultados.length, true);
  } else if (evento.key === 'Enter') {
    evento.preventDefault();
    if (resultados[selecionado]) executar(resultados[selecionado]);
  }
}

function selecionar(indice, rolar) {
  selecionado = indice;
  for (const opcao of lista.querySelectorAll('[role="option"]')) {
    const ativo = Number(opcao.dataset.indice) === indice;
    opcao.setAttribute('aria-selected', String(ativo));
    if (ativo) {
      campo.setAttribute('aria-activedescendant', opcao.id);
      if (rolar) opcao.scrollIntoView({ block: 'nearest' });
    }
  }
}

function renderizar() {
  const consulta = normalize(campo.value);
  const todos = [...itensDePaginas(), ...ACOES, ...itensExtras, ...(consulta ? itensDasFontes : [])];

  resultados = todos
    .map((item) => ({ item, pontos: pontuar(item, consulta) }))
    .filter(({ pontos }) => pontos >= 0)
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, 40)
    .map(({ item }) => item);

  if (!consulta) {
    // Sem busca: mantém a ordem natural (páginas, depois ações).
    resultados = todos;
  }

  if (!resultados.length) {
    lista.innerHTML = `<p class="palette__empty">Nenhum resultado para "${escapeHTML(campo.value)}".<br>return null;</p>`;
    campo.removeAttribute('aria-activedescendant');
    return;
  }

  // Agrupa mantendo a ordem de relevância.
  const grupos = new Map();
  resultados.forEach((item, indice) => {
    if (!grupos.has(item.grupo)) grupos.set(item.grupo, []);
    grupos.get(item.grupo).push({ item, indice });
  });

  // A ordem dos índices precisa seguir a ordem visual para as setas funcionarem.
  const ordemVisual = [];
  let html = '';
  let g = 0;
  for (const [grupo, itens] of grupos) {
    g += 1;
    html += `<div role="group" aria-labelledby="paleta-grupo-${g}">
      <div class="palette__group" id="paleta-grupo-${g}" role="presentation">${escapeHTML(grupo.toLowerCase())}</div>`;
    for (const { item } of itens) {
      const indice = ordemVisual.push(item) - 1;
      const dica = item.href ? item.href.replace(/^.*\//, '') : 'executar';
      html += `
        <div class="palette__item" role="option" id="paleta-opcao-${indice}" data-indice="${indice}" aria-selected="false">
          <span class="palette__item-icon">${icon(item.icone || 'arrow-right')}</span>
          <span class="palette__item-text">
            <span class="palette__item-title">${destacar(item.titulo, consulta)}</span>
            ${item.subtitulo ? `<span class="palette__item-sub">${escapeHTML(item.subtitulo)}</span>` : ''}
          </span>
          <span class="palette__item-hint">${escapeHTML(dica)}</span>
        </div>`;
    }
    html += '</div>';
  }
  resultados = ordemVisual;
  lista.innerHTML = html;
  selecionar(0, true);
}

async function carregarFontes() {
  if (fontesCarregadas) return;
  fontesCarregadas = true;
  const listas = await Promise.all(
    fontes.map((fonte) =>
      fonte.carregar().catch((erro) => {
        console.warn(`[LAES] Paleta: não foi possível carregar "${fonte.grupo}"`, erro);
        return [];
      }),
    ),
  );
  itensDasFontes = listas.flat();
  if (dialogo?.open && campo.value) renderizar();
}

function executar(item) {
  if (!item) return;
  dialogo.close();
  if (item.acao) {
    item.acao();
    return;
  }
  if (item.href) {
    const destino = new URL(item.href, location.href);
    const mesmaPagina = destino.pathname === location.pathname;
    if (mesmaPagina && destino.hash) {
      history.pushState(null, '', destino.hash);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      document.querySelector(destino.hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      location.href = destino.href;
    }
  }
}

/** Abre a paleta (opcionalmente já com um texto de busca). */
export function openPalette(consultaInicial = '') {
  if (!dialogo) criarDialogo();
  if (dialogo.open) return;
  campo.value = consultaInicial;
  renderizar();
  dialogo.showModal();
  campo.focus();
  carregarFontes();
}

/** Liga os atalhos de teclado e os botões com data-palette-open. */
export function initCommandPalette() {
  document.addEventListener('keydown', (evento) => {
    const atalho = (evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'k';
    if (atalho) {
      evento.preventDefault();
      if (dialogo?.open) dialogo.close();
      else openPalette();
      return;
    }
    // "/" foca a busca da página (se houver) ou abre a paleta.
    if (evento.key === '/' && !isTyping(evento) && !evento.ctrlKey && !evento.metaKey) {
      const buscaDaPagina = document.querySelector('[data-search-shortcut]');
      evento.preventDefault();
      if (buscaDaPagina) buscaDaPagina.focus();
      else openPalette();
    }
  });

  document.addEventListener('click', (evento) => {
    if (evento.target.closest('[data-palette-open]')) openPalette();
  });
}

export { ATALHO_PALETA };
