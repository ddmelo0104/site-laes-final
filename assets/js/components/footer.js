/**
 * footer.js · Rodapé com links, contatos e uma "status bar" de editor de código.
 *
 * A parte fixa aparece na hora; contatos e endereço vêm de data/site.json.
 */
import { PAGES } from '../core/pages.js';
import { icon } from '../core/icons.js';
import { $, escapeHTML, text, isPending } from '../core/dom.js';
import { getSite } from '../core/data.js';

const ANO = new Date().getFullYear();

function montarHTML() {
  const paginas = PAGES.filter((p) => p.id !== 'inicio');
  return `
  <footer class="site-footer">
    <div class="container site-footer__grid">
      <div class="site-footer__brand">
        <a class="brand" href="index.html" aria-label="LAES, página inicial">
          <img src="assets/img/logo-laes.png" width="38" height="38" alt="" loading="lazy">
          <span class="brand__text">
            <span class="brand__name">LAES</span>
            <span class="brand__sub">Liga Acadêmica · Eng. de Software</span>
          </span>
        </a>
        <p data-footer-descricao>Liga acadêmica do curso de Engenharia de Software do UniCatólica, em Palmas, Tocantins.</p>
        <div class="social" data-footer-social></div>
      </div>

      <nav aria-label="Páginas do site">
        <h2 class="site-footer__title">páginas</h2>
        <ul class="site-footer__links site-footer__links--cols">
          ${paginas.map((p) => `<li><a href="${p.href}">${escapeHTML(p.tituloCurto || p.titulo)}</a></li>`).join('')}
        </ul>
      </nav>

      <div>
        <h2 class="site-footer__title">contato</h2>
        <ul class="site-footer__links" data-footer-contatos>
          <li><a href="contato.html">Formulário de contato</a></li>
        </ul>
      </div>

      <div>
        <h2 class="site-footer__title">onde estamos</h2>
        <address data-footer-endereco>UniCatólica, Palmas-TO</address>
      </div>
    </div>

    <div class="status-bar">
      <div class="container status-bar__inner">
        <div class="status-bar__group">
          <span class="status-bar__item">${icon('git-branch')} main</span>
          <span class="status-bar__item status-bar__item--optional">${icon('code')} HTML · CSS · JS</span>
          <span class="status-bar__item">© ${ANO} LAES</span>
        </div>
        <div class="status-bar__group">
          <button type="button" class="status-bar__item" data-theme-toggle aria-label="Alternar tema">
            <span data-theme-icon>${icon('moon')}</span> tema: <span data-theme-label>claro</span>
          </button>
          <span class="status-bar__item status-bar__item--optional" aria-hidden="true" data-status-linha>Ln 1, Col 1</span>
          <span class="status-bar__item status-bar__item--optional">UTF-8</span>
          <span class="status-bar__item">pt-BR</span>
          <a class="status-bar__item" href="#topo">${icon('arrow-up')} topo</a>
        </div>
      </div>
    </div>
  </footer>`;
}

/** Preenche redes, contatos e endereço com os dados de data/site.json. */
async function preencherComDados(rodape) {
  let site;
  try {
    site = await getSite();
  } catch (erro) {
    console.warn('[LAES] Rodapé sem dados de contato:', erro);
    return;
  }

  const descricao = $('[data-footer-descricao]', rodape);
  if (descricao && site.descricaoCurta) descricao.textContent = site.descricaoCurta;

  const redesPublicadas = (site.redes || []).filter((r) => r.url && !isPending(r.url));

  $('[data-footer-social]', rodape).innerHTML = redesPublicadas
    .map(
      (r) =>
        `<a class="icon-btn" href="${escapeHTML(r.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(r.rede)} da LAES (abre em nova aba)">${icon(r.icone || 'link')}</a>`,
    )
    .join('');

  const itensContato = (site.redes || [])
    .map((r) => {
      const valor = r.url && !isPending(r.url)
        ? `<a href="${escapeHTML(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(r.usuario || r.rede)}</a>`
        : text(r.usuario);
      return `<li><span class="site-footer__key">${escapeHTML(r.rede.toLowerCase())}:</span> ${valor}</li>`;
    })
    .join('');
  $('[data-footer-contatos]', rodape).insertAdjacentHTML('beforeend', itensContato);

  const unidade = site.instituicao?.unidades?.[0];
  if (unidade) {
    $('[data-footer-endereco]', rodape).innerHTML = `
      <strong>${escapeHTML(site.instituicao.sigla)}, ${escapeHTML(unidade.nome)}</strong><br>
      ${escapeHTML(unidade.endereco)}<br>
      ${escapeHTML(unidade.cidade)}<br>
      <a href="${escapeHTML(unidade.mapa)}" target="_blank" rel="noopener noreferrer">Abrir no mapa ${icon('external')}</a>`;
  }
}

/** Atualiza o "Ln" da status bar conforme a rolagem (brincadeira com editores de código). */
function ligarLinha(rodape) {
  const alvo = $('[data-status-linha]', rodape);
  if (!alvo) return;
  let agendado = false;
  window.addEventListener(
    'scroll',
    () => {
      if (agendado) return;
      agendado = true;
      requestAnimationFrame(() => {
        alvo.textContent = `Ln ${Math.round(window.scrollY / 24) + 1}, Col 1`;
        agendado = false;
      });
    },
    { passive: true },
  );
}

/** Monta o rodapé no lugar de <div data-component="footer">. */
export function mountFooter() {
  const marcador = document.querySelector('[data-component="footer"]');
  if (!marcador) return;
  const modelo = document.createElement('template');
  modelo.innerHTML = montarHTML().trim();
  const rodape = modelo.content.firstElementChild;
  marcador.replaceWith(rodape);
  ligarLinha(rodape);
  preencherComDados(rodape);
}
