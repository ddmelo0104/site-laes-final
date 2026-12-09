/**
 * diretoria.js · Diretoria e membros (diretoria.html).
 *
 * Privacidade por padrão: data/diretoria.json pode ter qualquer pessoa na
 * lista, mas a página só mostra quem tiver "autorizado": true, e só mostra a
 * foto com "fotoAutorizada": true (sem ela, um círculo com as iniciais).
 *
 * - Arquivo .github/CODEOWNERS montado a partir dos membros autorizados
 * - Cartões dos membros, com link direto: diretoria.html#membro-<nome>
 * - Modelo em JSON para a Liga preencher
 */
import { $, escapeHTML, text, isPending } from '../core/dom.js';
import { fetchJSON, getSite, renderState, renderLoadError } from '../core/data.js';
import { formatShortDate, plural, slugify } from '../core/format.js';
import { highlightJSON } from '../core/syntax.js';
import { icon } from '../core/icons.js';
import { observeReveal } from '../components/effects.js';

const grade = $('[data-membros]');

/**
 * Só os membros que autorizaram a publicação (e que têm nome preenchido).
 * @param {object[]} membros lista completa do JSON
 * @returns {object[]}
 */
function membrosPublicos(membros = []) {
  return membros.filter((membro) => membro.autorizado === true && !isPending(membro.nome));
}

/**
 * Iniciais para o monograma: primeira letra do primeiro e do último nome.
 * "Ana Maria Souza" vira "AS"; "Ana" vira "A". Títulos abreviados ("Prof.", "Me.")
 * não contam: "Prof. Me. Silvano Malfatti" vira "SM".
 * @param {string} nome
 * @returns {string}
 */
function iniciais(nome) {
  const partes = String(nome)
    .trim()
    .split(/\s+/)
    .filter((p) => !p.endsWith('.'))
    .filter((p) => p.length > 2 || /^[A-ZÀ-Ý]/.test(p));
  if (!partes.length) return '?';
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return `${primeira}${ultima}`.toUpperCase();
}

/**
 * Aceita só endereços http(s) completos. Qualquer outra coisa (como "javascript:")
 * é descartada, porque o valor vem de um JSON editado à mão.
 * @param {string} url
 * @returns {string} o endereço ou texto vazio
 */
function urlSegura(url) {
  return /^https?:\/\/[^\s"<>]+$/i.test(url ?? '') ? url : '';
}

/**
 * Caminho de foto aceito: relativo ao site (ex.: assets/img/membros/ana.jpg) ou https.
 * @param {string} caminho
 * @returns {string}
 */
function fotoSegura(caminho) {
  if (!caminho) return '';
  if (/^https:\/\/[^\s"<>]+$/i.test(caminho)) return caminho;
  return /^[\w./-]+\.(?:jpe?g|png|webp|avif)$/i.test(caminho) && !caminho.startsWith('/') && !caminho.includes('..')
    ? caminho
    : '';
}

/** id do cartão de um membro (vira o link diretoria.html#membro-ana-souza). */
const idDoMembro = (membro) => `membro-${slugify(membro.nome)}`;

/**
 * Dono da linha no CODEOWNERS: o @usuário do GitHub quando a pessoa informou o perfil;
 * sem perfil, o próprio nome (para não sugerir uma conta do GitHub que pode ser de outra pessoa).
 */
function donoNoCodeowners(membro) {
  const usuario = urlSegura(membro.github).match(/github\.com\/([\w-]+)/i)?.[1];
  return usuario ? `@${usuario}` : membro.nome;
}

/* ---- Cartões ------------------------------------------------------------------------------ */

function avatar(membro) {
  const foto = membro.fotoAutorizada === true ? fotoSegura(membro.foto) : '';
  if (foto) {
    return `<div class="member__avatar"><img src="${escapeHTML(foto)}" alt="Foto de ${escapeHTML(membro.nome)}" width="64" height="64" loading="lazy" decoding="async"></div>`;
  }
  return `<div class="member__avatar" aria-hidden="true">${escapeHTML(iniciais(membro.nome))}</div>`;
}

function linksDoMembro(membro) {
  const links = [
    ['linkedin', 'LinkedIn', urlSegura(membro.linkedin)],
    ['github', 'GitHub', urlSegura(membro.github)],
  ].filter(([, , url]) => url);
  if (!links.length) return '';
  return `<div class="member__links">${links
    .map(
      ([icone, rede, url]) =>
        `<a class="icon-btn" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" aria-label="${rede} de ${escapeHTML(membro.nome)} (abre em nova aba)">${icon(icone)}</a>`,
    )
    .join('')}</div>`;
}

function cartao(membro) {
  return `
    <article class="member" id="${escapeHTML(idDoMembro(membro))}" tabindex="-1" data-reveal>
      ${avatar(membro)}
      <div class="member__body">
        <h4 class="member__name">${escapeHTML(membro.nome)}</h4>
        <p class="member__role">${text(membro.cargo)}</p>
        ${isPending(membro.area) ? '' : `<span class="tag member__area">${escapeHTML(membro.area)}</span>`}
        ${linksDoMembro(membro)}
      </div>
    </article>`;
}

function renderMembros(publicos) {
  if (!publicos.length) {
    renderState(grade, {
      tipo: 'vazio',
      titulo: 'Nenhum nome publicado ainda. Os nomes da diretoria e dos membros entram aqui quando cada pessoa autorizar a publicação.',
      codigo: 'membros.filter((m) => m.autorizado) // []',
    });
    return;
  }
  grade.innerHTML = publicos.map(cartao).join('');
  grade.dataset.revealGroup = '';
  observeReveal(grade.parentElement);
}

/* ---- CODEOWNERS ------------------------------------------------------------------------------ */

/**
 * Linhas do arquivo CODEOWNERS (HTML colorido): uma por membro autorizado.
 * @param {object[]} publicos
 * @returns {string}
 */
function codeowners(publicos) {
  const comentario = (texto) => `<span class="tok-c"># ${escapeHTML(texto)}</span>`;
  const pendente = '<span class="tok-warn">a confirmar pela LAES</span>';
  const caminho = (membro) => (isPending(membro.area) ? '*' : `/${slugify(membro.area)}/`);
  // Colunas alinhadas pelo maior valor de cada uma (cargos e nomes podem ser longos).
  const largCaminho = Math.max(1, ...publicos.map((m) => caminho(m).length));
  const largDono = Math.max('@laes'.length, ...publicos.map((m) => donoNoCodeowners(m).length));
  const linhas = publicos.map((membro) => {
    const cargo = isPending(membro.cargo) ? pendente : `<span class="tok-c"># ${escapeHTML(membro.cargo)}</span>`;
    return `<span class="tok-p">${escapeHTML(caminho(membro).padEnd(largCaminho))}</span>  <span class="tok-f">${escapeHTML(donoNoCodeowners(membro).padEnd(largDono))}</span>  ${cargo}`;
  });
  const geral = linhas.length ? comentario('diretoria da Liga') : `${comentario('diretoria:')} ${pendente}`;

  return [
    comentario('.github/CODEOWNERS'),
    comentario('Quem cuida de cada parte da LAES.'),
    comentario('Só entra quem autorizou a publicação.'),
    '',
    `<span class="tok-p">${'*'.padEnd(largCaminho)}</span>  <span class="tok-f">${'@laes'.padEnd(largDono)}</span>  ${geral}`,
    ...(linhas.length ? linhas : ['', comentario('nenhum membro publicado ainda')]),
  ].join('\n');
}

/* ---- Ficha, modelo e resumo ------------------------------------------------------------------- */

function renderFicha(site, dados, publicos) {
  $('[data-ficha]').innerHTML = `
    <div><dt>membros publicados</dt><dd>${publicos.length}</dd></div>
    <div><dt>orientação docente</dt><dd>${text(site.orientacao)}</dd></div>
    <div><dt>como entrar</dt><dd><a href="processo-seletivo.html">processo seletivo</a></dd></div>
    ${isPending(dados.fonte) ? '' : `<div><dt>fonte</dt><dd>${escapeHTML(dados.fonte)}</dd></div>`}
    ${dados.atualizadoEm ? `<div><dt>atualizado em</dt><dd>${escapeHTML(formatShortDate(dados.atualizadoEm))}</dd></div>` : ''}`;
}

function renderResumo(publicos) {
  $('[data-resumo]').innerHTML = `
    <span class="team-summary__cmd" aria-hidden="true">$ grep -c autorizado data/diretoria.json</span>
    <span class="team-summary__out">${publicos.length ? plural(publicos.length, 'pessoa publicada', 'pessoas publicadas') : 'nenhum nome publicado ainda'}</span>`;
}

/** diretoria.html#membro-<nome>: rola até o cartão, destaca e foca. */
function mostrarMembroDoEndereco() {
  const id = decodeURIComponent(location.hash.slice(1));
  const alvo = id.startsWith('membro-') ? document.getElementById(id) : null;
  if (!alvo) return;
  alvo.classList.add('is-visible', 'is-target');
  alvo.scrollIntoView({ block: 'center' });
  alvo.focus({ preventScroll: true });
  setTimeout(() => alvo.classList.remove('is-target'), 2600);
}

/* ---- Inicialização ------------------------------------------------------------------------------ */

async function iniciar() {
  renderState(grade, { tipo: 'carregando', titulo: 'carregando membros' });
  let site;
  let dados;
  try {
    [site, dados] = await Promise.all([getSite(), fetchJSON('data/diretoria.json')]);
  } catch (erro) {
    renderLoadError(grade, erro, iniciar);
    $('[data-codeowners]').innerHTML = '<span class="tok-err"># não foi possível carregar a lista</span>';
    return;
  }
  const publicos = membrosPublicos(dados.membros);
  renderResumo(publicos);
  renderFicha(site, dados, publicos);
  $('[data-codeowners]').innerHTML = codeowners(publicos);
  $('[data-modelo]').innerHTML = highlightJSON({ membros: [dados._exemploDeMembro ?? {}] });
  renderMembros(publicos);
  window.addEventListener('hashchange', mostrarMembroDoEndereco);
  mostrarMembroDoEndereco();
}

iniciar();
