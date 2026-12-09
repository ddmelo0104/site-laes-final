/**
 * form.js · Validação e envio dos formulários do site.
 *
 * Usado pela inscrição em eventos, pelo contato e pelo processo seletivo.
 *
 *   import { setupForm, sendForm } from '../components/form.js';
 *
 *   setupForm(formulario, {
 *     aoEnviar: async (dados, { status }) => {
 *       const resultado = await sendForm(dados, { assunto: 'Contato pelo site' });
 *       if (resultado.enviado) status('sucesso', 'Mensagem enviada!');
 *     },
 *   });
 *
 * Estrutura de cada campo no HTML:
 *
 *   <div class="field">
 *     <label class="label" for="nome">Nome <span class="label__req" aria-hidden="true">*</span></label>
 *     <input class="input" id="nome" name="nome" required minlength="3">
 *     <p class="field__error"></p>
 *   </div>
 *
 * O envio usa o serviço configurado em data/site.json, no campo
 * formulario.endpoint (Formspree, FormSubmit ou Web3Forms; ver README).
 * Sem endpoint, sendForm() devolve { enviado: false, motivo: 'sem-endpoint' }
 * e a página oferece outro caminho (e-mail ou Instagram). O site nunca finge
 * que enviou uma mensagem.
 */
import { $, escapeHTML, copyToClipboard } from '../core/dom.js';
import { getSite } from '../core/data.js';
import { plural } from '../core/format.js';
import { icon } from '../core/icons.js';
import { toast } from './toast.js';

/** Nome do campo-armadilha para robôs (o Formspree também reconhece este nome). */
export const HONEYPOT = '_gotcha';

const ehCampo = (el) =>
  el instanceof HTMLElement &&
  ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) &&
  el.name &&
  el.name !== HONEYPOT &&
  !['hidden', 'submit', 'button'].includes(el.type);

/**
 * Mensagem de erro de um campo, em português (texto vazio se estiver válido).
 * @param {HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement} campo
 */
export function validateField(campo) {
  if (campo.disabled) return '';
  if (campo.type === 'checkbox') {
    return campo.required && !campo.checked ? 'Marque esta opção para continuar.' : '';
  }

  const valor = campo.value.trim();
  if (!valor) return campo.required ? 'Campo obrigatório.' : '';

  // minlength/maxlength checados à mão: o navegador só confere o que foi digitado.
  if (campo.minLength > 0 && valor.length < campo.minLength) return `Use pelo menos ${campo.minLength} caracteres.`;
  if (campo.maxLength > 0 && valor.length > campo.maxLength) return `Use no máximo ${campo.maxLength} caracteres.`;

  // O navegador aceita "ana@exemplo"; aqui exigimos um domínio com ponto.
  if (campo.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor)) {
    return 'Digite um e-mail válido, como nome@exemplo.com.';
  }

  const validade = campo.validity;
  if (validade.typeMismatch) {
    return campo.type === 'email'
      ? 'Digite um e-mail válido, como nome@exemplo.com.'
      : 'Digite um endereço completo, começando com https://.';
  }
  if (validade.patternMismatch) return campo.dataset.patternMessage || campo.title || 'Formato inválido.';
  if (!validade.valid) return campo.validationMessage || 'Valor inválido.';
  return '';
}

/** Liga o campo à sua mensagem de erro (aria-describedby) e devolve o elemento da mensagem. */
function elementoDeErro(campo) {
  const erro = campo.closest('.field')?.querySelector('.field__error');
  if (!erro) return null;
  if (!erro.id) erro.id = `${campo.id || campo.name}-erro`;
  const ids = new Set((campo.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
  if (!ids.has(erro.id)) {
    ids.add(erro.id);
    campo.setAttribute('aria-describedby', [...ids].join(' '));
  }
  return erro;
}

/**
 * Mostra (ou limpa, com mensagem vazia) o erro de um campo.
 * @param {HTMLElement} campo
 * @param {string} mensagem
 */
export function showFieldError(campo, mensagem) {
  const erro = elementoDeErro(campo);
  if (mensagem) campo.setAttribute('aria-invalid', 'true');
  else campo.removeAttribute('aria-invalid');
  if (erro) erro.innerHTML = mensagem ? `${icon('alert')}<span>${escapeHTML(mensagem)}</span>` : '';
}

/**
 * Lê os campos do formulário como objeto (a armadilha para robôs fica de fora).
 * Caixas de seleção com o mesmo nome viram uma lista.
 * @param {HTMLFormElement} formulario
 * @returns {Record<string, string|string[]|boolean>}
 */
export function readForm(formulario) {
  const dados = {};
  for (const campo of formulario.elements) {
    if (!ehCampo(campo)) continue;
    if (campo.type === 'checkbox') {
      const grupo = formulario.querySelectorAll(`input[type="checkbox"][name="${CSS.escape(campo.name)}"]`);
      if (grupo.length > 1) {
        dados[campo.name] ??= [];
        if (campo.checked) dados[campo.name].push(campo.value);
      } else {
        dados[campo.name] = campo.checked;
      }
    } else if (campo.type === 'radio') {
      if (campo.checked) dados[campo.name] = campo.value;
      else dados[campo.name] ??= '';
    } else {
      dados[campo.name] = campo.value.trim();
    }
  }
  return dados;
}

/** Atualiza o contador "120/1000" de um campo com maxlength. */
function atualizarContador(formulario, campo) {
  const contador = formulario.querySelector(`[data-counter-for="${CSS.escape(campo.id)}"]`);
  if (!contador || !campo.maxLength || campo.maxLength < 0) return;
  contador.textContent = `${campo.value.length}/${campo.maxLength}`;
}

/**
 * Mostra a mensagem geral do formulário (elemento .form-status).
 * @param {HTMLFormElement} formulario
 * @param {'sucesso'|'erro'|'info'|''} tipo
 * @param {string} mensagem
 */
export function setFormStatus(formulario, tipo, mensagem) {
  const status = formulario.querySelector('.form-status');
  if (!status) return;
  const prefixo = { sucesso: '[ok]', erro: '[erro]', info: '[info]' }[tipo] ?? '';
  status.dataset.tipo = tipo;
  status.textContent = mensagem ? `${prefixo} ${mensagem}`.trim() : '';
}

/**
 * Liga validação, contadores e envio a um formulário.
 * @param {HTMLFormElement} formulario
 * @param {{
 *   aoEnviar: (dados: object, ctx: {formulario: HTMLFormElement, status: Function}) => Promise<void>|void,
 *   aoMudar?: (dados: object) => void,
 * }} opcoes
 */
export function setupForm(formulario, { aoEnviar, aoMudar } = {}) {
  formulario.noValidate = true;
  const campos = () => [...formulario.elements].filter(ehCampo);
  const botao = formulario.querySelector('[type="submit"]');
  const status = (tipo, mensagem) => setFormStatus(formulario, tipo, mensagem);
  let tentouEnviar = false;
  let enviando = false;

  campos().forEach((campo) => {
    elementoDeErro(campo);
    atualizarContador(formulario, campo);
  });

  // Valida ao sair de um campo já preenchido; depois de um erro, valida enquanto a pessoa digita.
  formulario.addEventListener('focusout', (evento) => {
    const campo = evento.target;
    if (!ehCampo(campo) || campo.type === 'checkbox') return;
    if (campo.value.trim() || tentouEnviar) showFieldError(campo, validateField(campo));
  });

  const aoAlterar = (evento) => {
    const campo = evento.target;
    if (!ehCampo(campo)) return;
    atualizarContador(formulario, campo);
    if (campo.getAttribute('aria-invalid') === 'true' || (tentouEnviar && campo.type === 'checkbox')) {
      showFieldError(campo, validateField(campo));
    }
    aoMudar?.(readForm(formulario));
  };
  formulario.addEventListener('input', aoAlterar);
  formulario.addEventListener('change', aoAlterar);

  formulario.addEventListener('reset', () => {
    tentouEnviar = false;
    setTimeout(() => {
      campos().forEach((campo) => {
        showFieldError(campo, '');
        atualizarContador(formulario, campo);
      });
      status('', '');
      aoMudar?.(readForm(formulario));
    });
  });

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (enviando) return;
    tentouEnviar = true;

    // Robôs costumam preencher todos os campos, inclusive o invisível.
    const armadilha = formulario.elements.namedItem(HONEYPOT);
    if (armadilha && 'value' in armadilha && armadilha.value) {
      formulario.reset();
      return;
    }

    const invalidos = campos().filter((campo) => {
      const mensagem = validateField(campo);
      showFieldError(campo, mensagem);
      return Boolean(mensagem);
    });
    if (invalidos.length) {
      status('erro', `${plural(invalidos.length, 'campo precisa', 'campos precisam')} de atenção.`);
      invalidos[0].focus();
      return;
    }

    enviando = true;
    botao?.setAttribute('aria-disabled', 'true');
    formulario.setAttribute('aria-busy', 'true');
    status('info', 'enviando...');
    try {
      await aoEnviar(readForm(formulario), { formulario, status });
    } catch (erro) {
      console.warn('[LAES] Falha no envio do formulário:', erro);
      status('erro', 'Não foi possível enviar agora. Verifique a conexão e tente de novo.');
    } finally {
      enviando = false;
      botao?.removeAttribute('aria-disabled');
      formulario.removeAttribute('aria-busy');
    }
  });
}

/**
 * Envia os dados para o serviço de formulários configurado em data/site.json.
 * @param {object} dados
 * @param {{assunto?: string}} [opcoes]
 * @returns {Promise<{enviado: true} | {enviado: false, motivo: 'sem-endpoint', email: string, instagram: string}>}
 */
export async function sendForm(dados, { assunto = 'Mensagem pelo site da LAES' } = {}) {
  const site = await getSite();
  const config = site.formulario ?? {};
  const instagram = site.redes?.find((rede) => rede.rede === 'Instagram')?.url ?? '';

  if (!config.endpoint) {
    return { enviado: false, motivo: 'sem-endpoint', email: config.emailDestino || '', instagram };
  }

  const corpo = { ...dados, ...(config.camposExtras ?? {}) };
  if (config.campoAssunto) corpo[config.campoAssunto] = assunto;

  const resposta = await fetch(config.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(corpo),
  });
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status} ao enviar o formulário`);
  return { enviado: true };
}

/**
 * Texto simples com os dados ("Nome: Ana"), para e-mail ou cópia.
 * @param {object} dados
 * @param {Record<string, string>} rotulos nome do campo -> rótulo legível
 */
export function formToText(dados, rotulos = {}) {
  return Object.entries(dados)
    .filter(([chave, valor]) => rotulos[chave] && valor !== '' && valor !== false)
    .map(([chave, valor]) => {
      const texto = Array.isArray(valor) ? valor.join(', ') : valor === true ? 'sim' : valor;
      return `${rotulos[chave]}: ${texto}`;
    })
    .join('\n');
}

/**
 * Mostra as alternativas quando o envio automático não está configurado:
 * enviar por e-mail (se houver), copiar a mensagem e abrir o Instagram.
 * @param {HTMLElement} container
 * @param {{assunto: string, texto: string, email?: string, instagram?: string}} opcoes
 */
export function renderNoEndpoint(container, { assunto, texto, email = '', instagram = '' }) {
  const mailto = email
    ? `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(texto)}`
    : '';
  container.innerHTML = `
    <div class="form-fallback" role="status">
      <p class="form-fallback__title">${icon('info')}<span>O envio automático ainda não foi ativado pela LAES.</span></p>
      <p class="form-fallback__text">Sua mensagem não foi enviada. Copie o texto abaixo e mande para a Liga
      ${email ? 'por e-mail ou ' : ''}pelo Instagram.</p>
      <pre class="form-fallback__preview">${escapeHTML(texto)}</pre>
      <div class="cluster">
        <button type="button" class="btn btn--secondary btn--sm" data-copiar-mensagem>${icon('copy')}Copiar mensagem</button>
        ${mailto ? `<a class="btn btn--secondary btn--sm" href="${escapeHTML(mailto)}">${icon('mail')}Enviar por e-mail</a>` : ''}
        ${instagram ? `<a class="btn btn--secondary btn--sm" href="${escapeHTML(instagram)}" target="_blank" rel="noopener noreferrer">${icon('instagram')}Abrir o Instagram</a>` : ''}
      </div>
    </div>`;

  $('[data-copiar-mensagem]', container)?.addEventListener('click', async () => {
    const ok = await copyToClipboard(`${assunto}\n\n${texto}`);
    toast(ok ? 'Mensagem copiada.' : 'Não foi possível copiar. Selecione o texto e copie manualmente.', {
      tipo: ok ? 'sucesso' : 'erro',
    });
  });
}

