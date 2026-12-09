/**
 * toast.js · Mensagens rápidas no canto da tela, no estilo de um console.
 *
 * toast('link copiado')                     -> [ok] link copiado
 * toast('falha ao enviar', { tipo: 'erro' }) -> [erro] falha ao enviar
 */

const PREFIXOS = { sucesso: '[ok]', erro: '[erro]', info: '[info]' };
const CLASSES = { sucesso: '', erro: 'toast--error', info: 'toast--info' };

let regiao;

function obterRegiao() {
  if (!regiao) {
    regiao = document.createElement('div');
    regiao.className = 'toast-region';
    regiao.setAttribute('role', 'status');
    regiao.setAttribute('aria-live', 'polite');
    document.body.append(regiao);
  }
  return regiao;
}

/**
 * Mostra uma mensagem temporária.
 * @param {string} mensagem
 * @param {{tipo?: 'sucesso'|'erro'|'info', duracao?: number}} [opcoes]
 */
export function toast(mensagem, { tipo = 'sucesso', duracao = 4200 } = {}) {
  const item = document.createElement('div');
  item.className = `toast ${CLASSES[tipo] ?? ''}`.trim();

  const prefixo = document.createElement('span');
  prefixo.className = 'toast__prefix';
  prefixo.textContent = PREFIXOS[tipo] ?? PREFIXOS.info;

  const texto = document.createElement('span');
  texto.textContent = mensagem;

  item.append(prefixo, texto);
  obterRegiao().append(item);

  setTimeout(() => {
    item.classList.add('is-leaving');
    setTimeout(() => item.remove(), 300);
  }, duracao);
}
