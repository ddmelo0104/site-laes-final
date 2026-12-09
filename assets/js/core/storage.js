/**
 * storage.js · Guarda preferências no navegador (localStorage) sem quebrar
 * quando o armazenamento está bloqueado (modo anônimo de alguns navegadores).
 */

const PREFIXO = 'laes:';

export const storage = {
  /**
   * Lê um valor salvo.
   * @param {string} chave
   * @param {any} padrao valor devolvido se não houver nada salvo
   */
  get(chave, padrao = null) {
    try {
      const bruto = localStorage.getItem(PREFIXO + chave);
      return bruto === null ? padrao : JSON.parse(bruto);
    } catch {
      return padrao;
    }
  },

  /**
   * Salva um valor (qualquer coisa que vire JSON).
   * @returns {boolean} false se o navegador não permitir salvar
   */
  set(chave, valor) {
    try {
      localStorage.setItem(PREFIXO + chave, JSON.stringify(valor));
      return true;
    } catch {
      return false;
    }
  },

  remove(chave) {
    try {
      localStorage.removeItem(PREFIXO + chave);
    } catch {
      /* armazenamento indisponível: nada a fazer */
    }
  },
};
