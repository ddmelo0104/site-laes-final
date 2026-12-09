/**
 * data.js · Carregamento do conteúdo que fica nos arquivos da pasta data/.
 *
 * O conteúdo que muda com frequência (eventos, projetos, diretoria, notícias...)
 * fica em JSON, separado do HTML. As páginas buscam esses arquivos com fetch().
 * Para a Liga atualizar o site basta editar o JSON (ver README).
 */
import { escapeHTML } from './dom.js';
import { icon } from './icons.js';

const cache = new Map();

/**
 * Busca um arquivo JSON e devolve o objeto já convertido.
 * Cada arquivo é baixado uma única vez por página (fica em cache).
 * @param {string} caminho caminho relativo, por exemplo "data/eventos.json"
 * @returns {Promise<any>}
 */
export function fetchJSON(caminho) {
  if (cache.has(caminho)) return cache.get(caminho);

  const promessa = fetch(caminho, {
    // "no-cache" pergunta ao servidor se o arquivo mudou; assim uma edição
    // feita pela Liga aparece na hora, sem esperar o cache do navegador.
    cache: 'no-cache',
    headers: { Accept: 'application/json' },
  }).then((resposta) => {
    if (!resposta.ok) {
      throw new Error(`HTTP ${resposta.status} ao carregar ${caminho}`);
    }
    return resposta.json();
  });

  cache.set(caminho, promessa);
  // Se falhar, tira do cache para permitir tentar de novo.
  promessa.catch(() => cache.delete(caminho));
  return promessa;
}

/** Informações gerais da Liga (nome, redes, formulário...). */
export const getSite = () => fetchJSON('data/site.json');

/**
 * Mostra um estado de "carregando", "vazio" ou "erro" dentro de um container.
 * @param {Element} container
 * @param {{tipo?: 'carregando'|'vazio'|'erro', titulo?: string, codigo?: string, acao?: {rotulo: string, onClick: Function}}} opcoes
 */
export function renderState(container, { tipo = 'carregando', titulo = '', codigo = '', acao } = {}) {
  if (!container) return;

  if (tipo === 'carregando') {
    container.innerHTML = `<p class="loading" role="status">${escapeHTML(titulo || 'carregando')}</p>`;
    return;
  }

  const classe = tipo === 'erro' ? 'state state--error' : 'state';
  const codigoPadrao = tipo === 'erro' ? 'catch (erro) { ... }' : 'return [];';
  container.innerHTML = `
    <div class="${classe}" role="${tipo === 'erro' ? 'alert' : 'status'}">
      <span class="state__code">${escapeHTML(codigo || codigoPadrao)}</span>
      <p>${escapeHTML(titulo)}</p>
      ${acao ? `<button type="button" class="btn btn--secondary btn--sm" data-state-action>${icon('refresh')}${escapeHTML(acao.rotulo)}</button>` : ''}
    </div>`;

  if (acao) {
    container.querySelector('[data-state-action]').addEventListener('click', acao.onClick);
  }
}

/**
 * Mensagem padrão para falha de carregamento, com botão de tentar de novo.
 * @param {Element} container
 * @param {Error} erro
 * @param {Function} tentarDeNovo
 */
export function renderLoadError(container, erro, tentarDeNovo) {
  console.warn('[LAES] Falha ao carregar dados:', erro);
  renderState(container, {
    tipo: 'erro',
    titulo: 'Não foi possível carregar este conteúdo agora. Verifique a conexão e tente de novo.',
    codigo: 'fetch() falhou',
    acao: tentarDeNovo ? { rotulo: 'Tentar de novo', onClick: tentarDeNovo } : undefined,
  });
}
