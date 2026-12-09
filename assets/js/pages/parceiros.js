/**
 * parceiros.js · Parceiros e apoiadores (parceiros.html).
 *
 * - Cartões com sigla (sem logotipo), tipo, o que o parceiro fez com a LAES,
 *   eventos em comum (links para eventos.html#id) e as fontes da informação
 * - Visão alternativa "package.json": os parceiros como dependências
 * - Link direto para um parceiro: parceiros.html#parceiro-<id>
 *
 * O conteúdo fica em data/parceiros.json; os títulos e as datas dos eventos
 * vêm de data/eventos.json.
 */
import { $, $$, escapeHTML, text, isPending } from '../core/dom.js';
import { fetchJSON, renderState, renderLoadError } from '../core/data.js';
import { formatRange, formatShortDate, plural } from '../core/format.js';
import { highlightJSON } from '../core/syntax.js';
import { icon } from '../core/icons.js';
import { storage } from '../core/storage.js';
import { observeReveal } from '../components/effects.js';

const grade = $('[data-parceiros]');

/** Só aceita endereços https (o JSON é editado à mão). */
const urlSegura = (url) => (/^https:\/\/[^\s"<>]+$/i.test(url ?? '') ? url : '');

/** id do cartão (vira o link parceiros.html#parceiro-unicatolica). */
const idDoParceiro = (parceiro) => `parceiro-${parceiro.id}`;

/**
 * Sigla mostrada no lugar do logotipo. Sem "sigla" no JSON, usa as
 * maiúsculas do nome ("Capim Dourado Shopping" vira "CDS").
 */
function sigla(parceiro) {
  if (parceiro.sigla && !isPending(parceiro.sigla)) return parceiro.sigla.slice(0, 4);
  const maiusculas = (parceiro.nome.match(/\p{Lu}/gu) ?? []).join('');
  return (maiusculas || parceiro.nome.charAt(0)).slice(0, 3).toUpperCase();
}

/** Parceiros válidos: com id e nome preenchidos. */
const parceirosValidos = (dados) =>
  (dados.parceiros ?? []).filter((p) => p && p.id && p.nome && !isPending(p.nome));

/* ---- Cartões ------------------------------------------------------------------------------ */

function eventosDoParceiro(parceiro, eventosPorId) {
  const ids = (parceiro.eventos ?? []).filter((id) => eventosPorId.has(id));
  if (!ids.length) return '';
  const itens = ids.map((id) => {
    const evento = eventosPorId.get(id);
    const quando = formatRange(evento.dataInicio, evento.dataFim);
    return `<li>
      <a href="eventos.html#${encodeURIComponent(id)}">${escapeHTML(evento.titulo)}</a>
      ${quando ? `<span class="dep__date">${escapeHTML(quando)}</span>` : ''}
    </li>`;
  });
  return `
    <div>
      <span class="dep__label">eventos em comum</span>
      <ul class="dep__events" role="list">${itens.join('')}</ul>
    </div>`;
}

function rodapeDoParceiro(parceiro) {
  const site = urlSegura(parceiro.site);
  // Fonte com endereço https vira link; fonte sem endereço (documento interno, como o
  // questionário respondido pela LAES) aparece só como texto.
  const fontes = (parceiro.fontes ?? []).filter((f) => urlSegura(f?.url) || (f?.rotulo && !isPending(f.rotulo)));
  if (!site && !fontes.length) return '';
  const linkSite = site
    ? `<a class="btn btn--secondary btn--sm" href="${escapeHTML(site)}" target="_blank" rel="noopener noreferrer">${icon('external')}Site oficial<span class="visually-hidden"> de ${escapeHTML(parceiro.nome)} (abre em nova aba)</span></a>`
    : '';
  const linksFontes = fontes.length
    ? `<div>
        <span class="dep__label">fontes</span>
        <p class="dep__sources">${fontes
          .map((f) =>
            urlSegura(f.url)
              ? `<a href="${escapeHTML(f.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(f.rotulo || f.url)}</a>`
              : `<span>${escapeHTML(f.rotulo)}</span>`,
          )
          .join('')}</p>
      </div>`
    : '';
  return `<div class="dep__foot">${linksFontes}${linkSite ? `<div class="cluster">${linkSite}</div>` : ''}</div>`;
}

function cartao(parceiro, tipos, eventosPorId) {
  const tipo = tipos[parceiro.tipo];
  const nomeCompleto = parceiro.nomeCompleto && !isPending(parceiro.nomeCompleto) ? parceiro.nomeCompleto : '';
  return `
    <article class="dep" id="${escapeHTML(idDoParceiro(parceiro))}" tabindex="-1" aria-labelledby="${escapeHTML(idDoParceiro(parceiro))}-nome" data-reveal>
      <div class="dep__head">
        <span class="dep__mono" aria-hidden="true">${escapeHTML(sigla(parceiro))}</span>
        <div class="dep__title">
          <h3 class="dep__name" id="${escapeHTML(idDoParceiro(parceiro))}-nome">${escapeHTML(parceiro.nome)}</h3>
          <span class="dep__pkg" aria-hidden="true">"${escapeHTML(parceiro.id)}"</span>
        </div>
      </div>
      ${tipo ? `<span class="badge dep__type">${escapeHTML(tipo.rotulo)}</span>` : ''}
      ${nomeCompleto ? `<p class="dep__full">${escapeHTML(nomeCompleto)}</p>` : ''}
      <p class="dep__rel">${text(parceiro.relacao)}</p>
      ${eventosDoParceiro(parceiro, eventosPorId)}
      ${rodapeDoParceiro(parceiro)}
    </article>`;
}

function renderParceiros(parceiros, tipos, eventosPorId) {
  if (!parceiros.length) {
    renderState(grade, {
      tipo: 'vazio',
      titulo: 'Nenhum parceiro publicado ainda. Para propor uma parceria, use o formulário de contato.',
      codigo: '"dependencies": {}',
    });
    return;
  }
  grade.innerHTML = parceiros.map((p) => cartao(p, tipos, eventosPorId)).join('');
  observeReveal(grade);
}

/* ---- package.json --------------------------------------------------------------------------- */

/** Os parceiros como dependências de um projeto, com o tipo de cada um como "versão". */
function pacote(parceiros, tipos) {
  const dependencias = Object.fromEntries(parceiros.map((p) => [p.id, tipos[p.tipo]?.rotulo ?? p.tipo]));
  return {
    name: 'laes',
    private: true,
    description: 'Liga Acadêmica de Engenharia de Software · UniCatólica',
    dependencies: dependencias,
    peerDependencies: { voce: 'contato.html?assunto=parceria' },
  };
}

function renderPacote(parceiros, tipos) {
  $('[data-package]').innerHTML = highlightJSON(pacote(parceiros, tipos));
}

/* ---- Cabeçalho ------------------------------------------------------------------------------- */

function renderResumo(parceiros, tipos, atualizadoEm) {
  const porTipo = Object.keys(tipos)
    .map((chave) => [tipos[chave].rotulo, parceiros.filter((p) => p.tipo === chave).length])
    .filter(([, n]) => n > 0)
    .map(([rotulo, n]) => `${n} ${rotulo}`)
    .join(' · ');
  $('[data-resumo]').innerHTML = `$ npm ls --depth=0 <span aria-hidden="true">→</span> <strong>${escapeHTML(
    plural(parceiros.length, 'parceiro', 'parceiros'),
  )}</strong>${porTipo ? ` (${escapeHTML(porTipo)})` : ''}`;
  const atualizado = formatShortDate(atualizadoEm);
  $('[data-atualizado]').textContent = atualizado ? `// lista atualizada em ${atualizado}` : '';
}

/* ---- Alternar cartões / package.json ------------------------------------------------------------ */

function ligarVista() {
  const mostrar = (vista) => {
    $$('[data-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === vista)));
    $$('[data-vista-painel]').forEach((painel) => {
      painel.hidden = painel.dataset.vistaPainel !== vista;
    });
    storage.set('parceiros:vista', vista);
  };
  $$('[data-vista]').forEach((botao) => botao.addEventListener('click', () => mostrar(botao.dataset.vista)));
  // Com link direto para um parceiro, os cartões precisam estar visíveis.
  if (storage.get('parceiros:vista') === 'json' && !location.hash.startsWith('#parceiro-')) mostrar('json');
  return mostrar;
}

/** Com #parceiro-x no endereço, rola até o cartão e destaca. */
function mostrarParceiroDoEndereco(mostrarVista) {
  const id = decodeURIComponent(location.hash.slice(1));
  const alvo = id.startsWith('parceiro-') ? document.getElementById(id) : null;
  if (!alvo) return;
  mostrarVista?.('cartoes');
  alvo.classList.add('is-visible', 'is-target');
  alvo.scrollIntoView({ block: 'center' });
  alvo.focus({ preventScroll: true });
  setTimeout(() => alvo.classList.remove('is-target'), 2600);
}

/* ---- Inicialização ------------------------------------------------------------------------------ */

async function iniciar() {
  let dados;
  let eventos = { eventos: [] };
  try {
    dados = await fetchJSON('data/parceiros.json');
  } catch (erro) {
    renderLoadError(grade, erro, iniciar);
    $('[data-package]').innerHTML = '<span class="tok-err">// não foi possível carregar a lista</span>';
    return;
  }
  try {
    eventos = await fetchJSON('data/eventos.json');
  } catch (erro) {
    // Sem a agenda, os cartões aparecem do mesmo jeito, só sem os eventos em comum.
    console.warn('[LAES] Agenda indisponível na página de parceiros:', erro);
  }

  const tipos = dados.tipos ?? {};
  const parceiros = parceirosValidos(dados);
  const eventosPorId = new Map((eventos.eventos ?? []).map((e) => [e.id, e]));

  renderResumo(parceiros, tipos, dados.atualizadoEm);
  renderParceiros(parceiros, tipos, eventosPorId);
  renderPacote(parceiros, tipos);
  const mostrarVista = ligarVista();
  mostrarParceiroDoEndereco(mostrarVista);
  window.addEventListener('hashchange', () => mostrarParceiroDoEndereco(mostrarVista));
}

iniciar();
