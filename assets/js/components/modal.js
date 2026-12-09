/**
 * modal.js · Janela modal acessível usando o elemento nativo <dialog>.
 *
 * O <dialog> com showModal() já prende o foco, escurece o fundo e fecha com
 * Esc. Este módulo cuida do resto: título, botão de fechar, clique fora e
 * devolver o foco para quem abriu a janela.
 */
import { icon } from '../core/icons.js';
import { escapeHTML } from '../core/dom.js';

let contador = 0;

/**
 * Abre uma janela modal.
 * @param {Object} opcoes
 * @param {string} opcoes.titulo            título visível (vira o nome acessível)
 * @param {string|Node} opcoes.conteudo     HTML (gerado pelo site) ou elemento
 * @param {string|Node} [opcoes.rodape]     botões do rodapé
 * @param {string} [opcoes.subtitulo]
 * @param {boolean} [opcoes.larga]          versão mais larga
 * @param {string} [opcoes.focoInicial]     seletor do elemento que recebe o foco
 * @param {Function} [opcoes.aoFechar]
 * @returns {{dialogo: HTMLDialogElement, corpo: HTMLElement, fechar: Function}}
 */
export function openModal({ titulo, conteudo, rodape, subtitulo = '', larga = false, focoInicial, aoFechar }) {
  contador += 1;
  const idTitulo = `modal-titulo-${contador}`;
  const quemAbriu = document.activeElement;

  const dialogo = document.createElement('dialog');
  dialogo.className = `modal${larga ? ' modal--wide' : ''}`;
  dialogo.setAttribute('aria-labelledby', idTitulo);
  dialogo.innerHTML = `
    <div class="modal__head">
      <div>
        ${subtitulo ? `<p class="eyebrow">${escapeHTML(subtitulo)}</p>` : ''}
        <h2 class="modal__title" id="${idTitulo}">${escapeHTML(titulo)}</h2>
      </div>
      <button type="button" class="icon-btn" data-modal-close aria-label="Fechar janela">${icon('close')}</button>
    </div>
    <div class="modal__body"></div>
    ${rodape ? '<div class="modal__foot"></div>' : ''}`;

  const corpo = dialogo.querySelector('.modal__body');
  if (typeof conteudo === 'string') corpo.innerHTML = conteudo;
  else if (conteudo) corpo.append(conteudo);

  if (rodape) {
    const pe = dialogo.querySelector('.modal__foot');
    if (typeof rodape === 'string') pe.innerHTML = rodape;
    else pe.append(rodape);
  }

  const fechar = () => {
    if (dialogo.open) dialogo.close();
  };

  dialogo.addEventListener('close', () => {
    dialogo.remove();
    if (quemAbriu instanceof HTMLElement && document.contains(quemAbriu)) quemAbriu.focus();
    aoFechar?.();
  });

  dialogo.addEventListener('click', (evento) => {
    if (evento.target.closest('[data-modal-close]')) {
      fechar();
      return;
    }
    // Clique no fundo escurecido (fora da caixa) fecha a janela.
    if (evento.target === dialogo) {
      const caixa = dialogo.getBoundingClientRect();
      const fora =
        evento.clientX < caixa.left || evento.clientX > caixa.right ||
        evento.clientY < caixa.top || evento.clientY > caixa.bottom;
      if (fora) fechar();
    }
  });

  document.body.append(dialogo);
  dialogo.showModal();

  const alvoFoco = focoInicial ? dialogo.querySelector(focoInicial) : null;
  (alvoFoco || dialogo.querySelector('[data-modal-close]')).focus();

  return { dialogo, corpo, fechar };
}
