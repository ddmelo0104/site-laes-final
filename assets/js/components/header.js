/**
 * header.js · Cabeçalho do site: logotipo, menu, busca (Ctrl+K), tema e menu móvel.
 *
 * Cada página tem <div data-component="header"></div>; esta função troca esse
 * marcador pelo cabeçalho completo. Assim o menu existe em um lugar só.
 */
import { PAGES, currentPageId } from '../core/pages.js';
import { icon } from '../core/icons.js';
import { $, escapeHTML } from '../core/dom.js';

const ehMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const ATALHO_PALETA = ehMac ? '⌘ K' : 'Ctrl K';

function linkPrincipal(pagina, atual) {
  const corrente = pagina.id === atual ? ' aria-current="page"' : '';
  return `<li><a class="site-nav__link" href="${pagina.href}"${corrente}>${escapeHTML(pagina.titulo)}</a></li>`;
}

function montarHTML(atual) {
  const principais = PAGES.filter((p) => p.grupo === 'principal' && p.id !== 'contato');
  const mais = PAGES.filter((p) => p.grupo === 'mais');
  const contato = PAGES.find((p) => p.id === 'contato');
  const maisAtivo = mais.some((p) => p.id === atual);

  return `
  <header class="site-header" id="topo">
    <div class="container site-header__inner">
      <a class="brand" href="index.html" aria-label="LAES, página inicial">
        <img src="assets/img/logo-laes.png" width="38" height="38" alt="">
        <span class="brand__text">
          <span class="brand__name">LAES</span>
          <span class="brand__sub">Liga Acadêmica · Eng. de Software</span>
        </span>
      </a>

      <nav class="site-nav" aria-label="Menu principal">
        <ul class="site-nav__list">
          ${principais.map((p) => linkPrincipal(p, atual)).join('')}
          <li class="site-nav__more">
            <button type="button" class="site-nav__link" aria-expanded="false" aria-controls="menu-mais"${maisAtivo ? ' data-active' : ''}>
              Mais ${icon('chevron-down')}
            </button>
            <ul class="site-nav__menu" id="menu-mais" hidden>
              ${mais
                .map(
                  (p) => `<li><a href="${p.href}"${p.id === atual ? ' aria-current="page"' : ''}>${escapeHTML(p.tituloLongo || p.titulo)}<span>${escapeHTML(p.descricao)}</span></a></li>`,
                )
                .join('')}
            </ul>
          </li>
          ${linkPrincipal(contato, atual)}
        </ul>
      </nav>

      <div class="site-header__actions">
        <button type="button" class="palette-trigger" data-palette-open aria-label="Buscar no site (${ATALHO_PALETA})">
          ${icon('search')}
          <span class="palette-trigger__label">Buscar</span>
          <span class="kbd" aria-hidden="true">${ATALHO_PALETA}</span>
        </button>
        <button type="button" class="icon-btn theme-toggle" data-theme-toggle aria-label="Alternar tema">
          <span data-theme-icon>${icon('moon')}</span>
        </button>
        <a class="btn btn--primary btn--sm site-header__cta" href="processo-seletivo.html">Participe</a>
        <button type="button" class="icon-btn nav-toggle" aria-expanded="false" aria-controls="menu-movel" aria-label="Abrir menu">
          ${icon('menu')}
        </button>
      </div>
    </div>
  </header>`;
}

function montarMenuMovel(atual) {
  const paginas = PAGES.filter((p) => p.grupo !== 'oculto');
  const inicio = PAGES.find((p) => p.id === 'inicio');
  const itens = [inicio, ...paginas]
    .map((p, i) => {
      const numero = String(i).padStart(2, '0');
      const corrente = p.id === atual ? ' aria-current="page"' : '';
      return `<li><a href="${p.href}"${corrente}><span>${numero}</span>${escapeHTML(p.tituloLongo || p.titulo)}</a></li>`;
    })
    .join('');

  const menu = document.createElement('div');
  menu.className = 'mobile-nav';
  menu.id = 'menu-movel';
  menu.hidden = true;
  menu.innerHTML = `
    <nav aria-label="Menu do celular">
      <ul class="mobile-nav__list">${itens}</ul>
    </nav>
    <div class="cluster">
      <a class="btn btn--primary" href="processo-seletivo.html">Quero participar ${icon('arrow-right')}</a>
      <button type="button" class="btn btn--secondary" data-theme-toggle>
        <span data-theme-icon>${icon('moon')}</span> Tema <span data-theme-label class="mono">claro</span>
      </button>
    </div>`;
  return menu;
}

/** Liga o menu "Mais" (abre, fecha com Esc e ao clicar fora). */
function ligarMenuMais(cabecalho) {
  const botao = $('.site-nav__more > button', cabecalho);
  const menu = $('#menu-mais', cabecalho);
  if (!botao || !menu) return;

  const fechar = (devolverFoco = false) => {
    botao.setAttribute('aria-expanded', 'false');
    menu.hidden = true;
    if (devolverFoco) botao.focus();
  };

  botao.addEventListener('click', () => {
    const aberto = botao.getAttribute('aria-expanded') === 'true';
    botao.setAttribute('aria-expanded', String(!aberto));
    menu.hidden = aberto;
  });

  document.addEventListener('click', (evento) => {
    if (!evento.target.closest('.site-nav__more')) fechar();
  });

  menu.parentElement.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && !menu.hidden) {
      evento.stopPropagation();
      fechar(true);
    }
  });

  menu.parentElement.addEventListener('focusout', (evento) => {
    if (!menu.parentElement.contains(evento.relatedTarget)) fechar();
  });
}

/** Liga o menu do celular (botão sanduíche). */
function ligarMenuMovel(cabecalho, menu) {
  const botao = $('.nav-toggle', cabecalho);

  const abrir = (aberto) => {
    botao.setAttribute('aria-expanded', String(aberto));
    botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    botao.innerHTML = icon(aberto ? 'close' : 'menu');
    menu.hidden = !aberto;
    document.documentElement.classList.toggle('nav-open', aberto);
  };

  botao.addEventListener('click', () => abrir(menu.hidden));

  menu.addEventListener('click', (evento) => {
    if (evento.target.closest('a')) abrir(false);
  });

  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && !menu.hidden) {
      abrir(false);
      botao.focus();
    }
  });

  // Se a janela ficar larga (menu completo visível), fecha o menu móvel.
  window.matchMedia('(min-width: 1180px)').addEventListener('change', (evento) => {
    if (evento.matches) abrir(false);
  });
}

/** Marca o cabeçalho quando a página rola (mostra a borda inferior). */
function ligarRolagem(cabecalho) {
  let agendado = false;
  const atualizar = () => {
    cabecalho.classList.toggle('is-scrolled', window.scrollY > 8);
    agendado = false;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!agendado) {
        agendado = true;
        requestAnimationFrame(atualizar);
      }
    },
    { passive: true },
  );
  atualizar();
}

/** Monta o cabeçalho no lugar de <div data-component="header">. */
export function mountHeader() {
  const marcador = document.querySelector('[data-component="header"]');
  if (!marcador) return;

  const atual = currentPageId();
  const modelo = document.createElement('template');
  modelo.innerHTML = montarHTML(atual).trim();
  const cabecalho = modelo.content.firstElementChild;
  marcador.replaceWith(cabecalho);

  const menu = montarMenuMovel(atual);
  cabecalho.after(menu);

  ligarMenuMais(cabecalho);
  ligarMenuMovel(cabecalho, menu);
  ligarRolagem(cabecalho);
}
