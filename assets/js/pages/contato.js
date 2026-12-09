/**
 * contato.js · Página de contato (contato.html).
 *
 * - Formulário com validação (components/form.js)
 * - Prévia "ao vivo" da requisição HTTP montada enquanto a pessoa digita
 * - Canais de contato e endereços vindos de data/site.json
 * - contato.html?assunto=evento já abre com o assunto escolhido
 *   (chaves: duvida, participar, evento, parceria, imprensa, outro)
 */
import { $, escapeHTML, isPending, pendingBadge } from '../core/dom.js';
import { getSite, renderLoadError } from '../core/data.js';
import { codeLines, linesToHTML } from '../core/syntax.js';
import { icon } from '../core/icons.js';
import { setupForm, sendForm, readForm, formToText, renderNoEndpoint } from '../components/form.js';
import { toast } from '../components/toast.js';

const formulario = $('[data-form-contato]');
const previa = $('[data-preview]');
const resposta = $('[data-resposta]');
const alternativa = $('[data-fallback]');

const ROTULOS = {
  nome: 'Nome',
  email: 'E-mail',
  assunto: 'Assunto',
  mensagem: 'Mensagem',
  consentimento: 'Autoriza o uso dos dados para a resposta',
};

let destino = { host: 'envio-nao-configurado', caminho: '/contato' };

/** Corta textos longos na prévia. */
const resumir = (valor = '', limite = 60) => (valor.length > limite ? `${valor.slice(0, limite - 1)}…` : valor);

/* ---- Prévia da requisição ------------------------------------------------------------ */

function renderPrevia(dados) {
  const corpo = {
    nome: resumir(dados.nome),
    email: resumir(dados.email),
    assunto: dados.assunto,
    mensagem: resumir(dados.mensagem, 72),
    consentimento: dados.consentimento === true,
  };
  const linhas = [
    `<span class="tok-k">POST</span> <span class="tok-f">${escapeHTML(destino.caminho)}</span> <span class="tok-c">HTTP/1.1</span>`,
    `<span class="tok-p">Host</span><span class="tok-o">:</span> ${escapeHTML(destino.host)}`,
    '<span class="tok-p">Content-Type</span><span class="tok-o">:</span> application/json',
    '',
    ...codeLines(corpo, { estilo: 'json' }),
  ];
  previa.innerHTML = linesToHTML(linhas);
}

function mostrarResposta(codigo, classe, mensagem) {
  resposta.innerHTML = `<p><span class="${classe}">&lt; ${escapeHTML(codigo)}</span> ${escapeHTML(mensagem)}</p>`;
}

/* ---- Envio ----------------------------------------------------------------------------- */

function mostrarSucesso(dados) {
  const painel = document.createElement('div');
  painel.className = 'contact-success';
  painel.setAttribute('role', 'status');
  painel.innerHTML = `
    <p class="form-success__cmd">[ok] mensagem enviada para a LAES</p>
    <h2 class="contact-success__title">Obrigado, ${escapeHTML(dados.nome.split(' ')[0])}!</h2>
    <p class="muted">Sua mensagem sobre <strong>${escapeHTML(dados.assunto.toLowerCase())}</strong> foi enviada.
    A resposta chega no e-mail informado. Enquanto isso, acompanhe a Liga no Instagram.</p>
    <div class="cluster">
      <button type="button" class="btn btn--secondary" data-nova-mensagem>${icon('refresh')}Enviar outra mensagem</button>
      <a class="btn btn--ghost" href="eventos.html">Ver eventos</a>
    </div>`;
  formulario.hidden = true;
  formulario.before(painel);
  painel.querySelector('[data-nova-mensagem]').addEventListener('click', () => {
    painel.remove();
    formulario.reset();
    formulario.hidden = false;
    resposta.innerHTML = '';
    $('#contato-nome').focus();
  });
  painel.querySelector('[data-nova-mensagem]').focus();
}

setupForm(formulario, {
  aoMudar: renderPrevia,
  aoEnviar: async (dados, { status }) => {
    const assunto = `[Site LAES] ${dados.assunto}`;
    mostrarResposta('...', 'tok-c', 'enviando');
    const resultado = await sendForm(dados, { assunto });

    if (!resultado.enviado) {
      renderNoEndpoint(alternativa, {
        assunto,
        texto: formToText(dados, ROTULOS),
        email: resultado.email,
        instagram: resultado.instagram,
      });
      alternativa.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      status('info', 'Envio automático indisponível. Use uma das opções acima.');
      mostrarResposta('501', 'tok-warn', 'envio automático ainda não configurado pela LAES');
      return;
    }

    mostrarResposta('200 OK', 'tok-ok', 'mensagem entregue ao serviço de formulários');
    toast('Mensagem enviada para a LAES.');
    alternativa.innerHTML = '';
    mostrarSucesso(dados);
  },
});

formulario.addEventListener('reset', () => {
  alternativa.innerHTML = '';
  resposta.innerHTML = '';
});

/* ---- Canais e endereços ------------------------------------------------------------------- */

function renderCanais(site) {
  $('[data-canais]').innerHTML = site.redes
    .map((rede) => {
      const pendente = !rede.url;
      const usuario = isPending(rede.usuario) ? pendingBadge() : escapeHTML(rede.usuario);
      const miolo = `
        <span class="channel__icon">${icon(rede.icone)}</span>
        <span class="channel__text">
          <span class="channel__name">${escapeHTML(rede.rede)}</span>
          <span class="channel__user">${usuario}</span>
        </span>`;
      return pendente
        ? `<li><div class="channel channel--pending">${miolo}</div></li>`
        : `<li><a class="channel" href="${escapeHTML(rede.url)}" target="_blank" rel="noopener noreferrer">${miolo}${icon('external', { className: 'icon--external' })}</a></li>`;
    })
    .join('');

  $('[data-unidades]').innerHTML = (site.instituicao.unidades ?? [])
    .map(
      (unidade) => `
      <div class="place">
        <p class="place__name">${icon('map-pin')}${escapeHTML(site.instituicao.sigla)} · ${escapeHTML(unidade.nome)}</p>
        <p class="place__address">${escapeHTML(unidade.endereco)}<br>${escapeHTML(unidade.cidade)}</p>
        <a class="place__map" href="${escapeHTML(unidade.mapa)}" target="_blank" rel="noopener noreferrer">Abrir no mapa ${icon('external', { className: 'icon--external' })}</a>
      </div>`,
    )
    .join('');
}

/* ---- Inicialização -------------------------------------------------------------------------- */

function assuntoDoEndereco() {
  const chave = new URLSearchParams(location.search).get('assunto');
  if (!chave) return;
  const opcao = formulario.querySelector(`option[data-chave="${CSS.escape(chave)}"]`);
  if (opcao) formulario.elements.namedItem('assunto').value = opcao.value;
}

async function iniciar() {
  assuntoDoEndereco();
  try {
    const site = await getSite();
    if (site.formulario?.endpoint) {
      try {
        const url = new URL(site.formulario.endpoint);
        destino = { host: url.host, caminho: url.pathname };
      } catch {
        /* endereço inválido: mantém o padrão */
      }
    }
    renderCanais(site);
  } catch (erro) {
    renderLoadError($('[data-canais]'), erro, iniciar);
  }
  renderPrevia(readForm(formulario));
}

iniciar();
