/**
 * circuit-bg.js · Fundo animado com trilhas de circuito.
 *
 * Inspirado no logotipo da LAES (as linhas que terminam em círculos no
 * escudo). As trilhas são geradas em uma grade, com curvas de 45 graus, e
 * "pulsos de corrente" percorrem as linhas. Perto do mouse, os terminais
 * acendem e novos pulsos são disparados.
 *
 * Desempenho: as trilhas são desenhadas uma vez em uma tela auxiliar e só
 * os pulsos são redesenhados a cada quadro. A animação pausa quando o fundo
 * sai da tela ou a aba fica oculta, e não roda para quem prefere menos movimento.
 */
import { prefersReducedMotion } from '../core/dom.js';

// As 8 direções possíveis, em passos de 45 graus (sentido horário).
const DIRECOES = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const RAIO_TERMINAL = 3.6;

const aleatorio = (n) => Math.floor(Math.random() * n);

/** Converte "#rrggbb" ou "rgba(r,g,b,a)" em rgba com a transparência pedida. */
function comAlfa(cor, alfa) {
  const valor = cor.trim();
  if (valor.startsWith('#')) {
    const hex = valor.length === 4 ? valor.slice(1).replace(/./g, (c) => c + c) : valor.slice(1, 7);
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return `rgba(${r}, ${g}, ${b}, ${alfa})`;
  }
  const numeros = valor.match(/[\d.]+/g);
  if (numeros && numeros.length >= 3) return `rgba(${numeros[0]}, ${numeros[1]}, ${numeros[2]}, ${alfa})`;
  return valor;
}

/**
 * Liga o fundo animado a um <canvas> posicionado sobre a seção.
 * @param {HTMLCanvasElement} canvas
 * @param {{celula?: number, densidade?: number, pulsosMax?: number}} [opcoes]
 * @returns {{destruir: Function} | null}
 */
export function createCircuitBackground(canvas, { celula = 32, densidade = 1, pulsosMax = 14 } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const camada = document.createElement('canvas');
  const ctxCamada = camada.getContext('2d');
  const area = canvas.parentElement;
  const reduzido = prefersReducedMotion();

  let largura = 0;
  let altura = 0;
  let dpr = 1;
  let trilhas = [];
  let pulsos = [];
  let flashes = [];
  let cores = lerCores();
  const ponteiro = { x: -9999, y: -9999, ativo: false };
  let animando = false;
  let visivel = true;
  let ultimoTempo = 0;
  let ultimoDisparo = 0;

  // As cores vêm de variáveis CSS lidas no próprio canvas: uma seção pode
  // redefinir --circuit-* (ex.: faixa escura da página inicial).
  function lerCores() {
    const estilo = getComputedStyle(canvas);
    return {
      linha: estilo.getPropertyValue('--circuit-line').trim() || 'rgba(33,23,83,.13)',
      no: estilo.getPropertyValue('--circuit-node').trim() || 'rgba(33,23,83,.28)',
      pulso: estilo.getPropertyValue('--circuit-pulse').trim() || '#4536a6',
      brilho: estilo.getPropertyValue('--circuit-glow').trim() || 'rgba(69,54,166,.35)',
    };
  }

  /** Gera trilhas aleatórias em uma grade, sem sobreposição. */
  function gerarTrilhas() {
    const colunas = Math.ceil(largura / celula) + 1;
    const linhas = Math.ceil(altura / celula) + 1;
    const ocupado = new Uint8Array(colunas * linhas);
    const diagonais = new Set();
    const tentativas = Math.round(colunas * linhas * 0.09 * densidade);
    trilhas = [];

    for (let t = 0; t < tentativas; t += 1) {
      let c = aleatorio(colunas);
      let l = aleatorio(linhas);
      if (ocupado[l * colunas + c]) continue;

      let direcao = aleatorio(4) * 2; // começa sempre na horizontal ou vertical
      const pontos = [[c, l]];
      ocupado[l * colunas + c] = 1;
      const passos = 3 + aleatorio(9);
      let semCurva = 0;

      for (let p = 0; p < passos; p += 1) {
        if (semCurva > 1 && Math.random() < 0.3) {
          direcao = (direcao + (Math.random() < 0.5 ? 1 : 7)) % 8; // gira 45 graus
          semCurva = 0;
        }
        const [dx, dy] = DIRECOES[direcao];
        const nc = c + dx;
        const nl = l + dy;
        if (nc < 0 || nl < 0 || nc >= colunas || nl >= linhas || ocupado[nl * colunas + nc]) break;
        if (dx !== 0 && dy !== 0) {
          // Evita que duas diagonais se cruzem no mesmo quadrado da grade.
          const chave = `${Math.min(c, nc)},${Math.min(l, nl)}`;
          if (diagonais.has(chave)) break;
          diagonais.add(chave);
        }
        c = nc;
        l = nl;
        ocupado[l * colunas + c] = 1;
        pontos.push([c, l]);
        semCurva += 1;
      }
      if (pontos.length < 4) continue;

      // Mantém só os pontos onde a trilha faz curva.
      const vertices = [pontos[0]];
      for (let i = 1; i < pontos.length - 1; i += 1) {
        const [ax, ay] = pontos[i - 1];
        const [bx, by] = pontos[i];
        const [cx, cy] = pontos[i + 1];
        if (bx - ax !== cx - bx || by - ay !== cy - by) vertices.push(pontos[i]);
      }
      vertices.push(pontos[pontos.length - 1]);

      const emPixels = vertices.map(([x, y]) => [x * celula + 0.5, y * celula + 0.5]);
      const acumulado = [0];
      for (let i = 1; i < emPixels.length; i += 1) {
        const [x0, y0] = emPixels[i - 1];
        const [x1, y1] = emPixels[i];
        acumulado.push(acumulado[i - 1] + Math.hypot(x1 - x0, y1 - y0));
      }
      trilhas.push({ pontos: emPixels, acumulado, total: acumulado[acumulado.length - 1] });
    }
  }

  /** Ponto da trilha a uma certa distância do início. */
  function pontoEm(trilha, distancia) {
    const { pontos, acumulado } = trilha;
    let i = 1;
    while (i < acumulado.length && acumulado[i] < distancia) i += 1;
    if (i >= acumulado.length) return pontos[pontos.length - 1];
    const [ax, ay] = pontos[i - 1];
    const [bx, by] = pontos[i];
    const trecho = acumulado[i] - acumulado[i - 1];
    const k = trecho ? (distancia - acumulado[i - 1]) / trecho : 0;
    return [ax + (bx - ax) * k, ay + (by - ay) * k];
  }

  /** Caminho de uma trilha, parando na borda do círculo final. */
  function tracarTrilha(contexto, trilha) {
    const { pontos } = trilha;
    contexto.beginPath();
    contexto.moveTo(pontos[0][0], pontos[0][1]);
    for (let i = 1; i < pontos.length - 1; i += 1) contexto.lineTo(pontos[i][0], pontos[i][1]);
    const [ax, ay] = pontos[pontos.length - 2];
    const [bx, by] = pontos[pontos.length - 1];
    const tamanho = Math.hypot(bx - ax, by - ay) || 1;
    contexto.lineTo(bx - ((bx - ax) / tamanho) * RAIO_TERMINAL, by - ((by - ay) / tamanho) * RAIO_TERMINAL);
  }

  /** Desenha as trilhas fixas na tela auxiliar (uma vez por tamanho/tema). */
  function desenharCamada() {
    camada.width = canvas.width;
    camada.height = canvas.height;
    ctxCamada.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxCamada.clearRect(0, 0, largura, altura);
    ctxCamada.lineWidth = 1.3;
    ctxCamada.lineCap = 'round';
    ctxCamada.lineJoin = 'round';

    ctxCamada.strokeStyle = cores.linha;
    for (const trilha of trilhas) {
      tracarTrilha(ctxCamada, trilha);
      ctxCamada.stroke();
    }

    ctxCamada.strokeStyle = cores.no;
    ctxCamada.fillStyle = cores.no;
    for (const { pontos } of trilhas) {
      const [fx, fy] = pontos[pontos.length - 1];
      ctxCamada.beginPath();
      ctxCamada.arc(fx, fy, RAIO_TERMINAL, 0, Math.PI * 2);
      ctxCamada.stroke();
      const [ix, iy] = pontos[0];
      ctxCamada.beginPath();
      ctxCamada.arc(ix, iy, 1.6, 0, Math.PI * 2);
      ctxCamada.fill();
    }
  }

  function novoPulso(trilha = trilhas[aleatorio(trilhas.length)], atraso = true) {
    return {
      trilha,
      pos: atraso ? -Math.random() * 400 : 0,
      vel: 70 + Math.random() * 90,
      cauda: 36 + Math.random() * 50,
      chegou: false,
    };
  }

  function desenharPulso(pulso) {
    const { trilha } = pulso;
    const fim = Math.min(trilha.total, pulso.pos);
    const inicio = Math.max(0, pulso.pos - pulso.cauda);
    if (fim <= 0 || inicio >= trilha.total) return;

    const pontos = [pontoEm(trilha, inicio)];
    trilha.acumulado.forEach((d, i) => {
      if (d > inicio && d < fim) pontos.push(trilha.pontos[i]);
    });
    const cabeca = pontoEm(trilha, fim);
    pontos.push(cabeca);

    const gradiente = ctx.createLinearGradient(pontos[0][0], pontos[0][1], cabeca[0], cabeca[1]);
    gradiente.addColorStop(0, comAlfa(cores.pulso, 0));
    gradiente.addColorStop(1, comAlfa(cores.pulso, 0.95));
    ctx.strokeStyle = gradiente;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(pontos[0][0], pontos[0][1]);
    for (const [x, y] of pontos.slice(1)) ctx.lineTo(x, y);
    ctx.stroke();

    if (pulso.pos <= trilha.total) {
      const brilho = ctx.createRadialGradient(cabeca[0], cabeca[1], 0, cabeca[0], cabeca[1], 10);
      brilho.addColorStop(0, cores.brilho);
      brilho.addColorStop(1, comAlfa(cores.brilho, 0));
      ctx.fillStyle = brilho;
      ctx.beginPath();
      ctx.arc(cabeca[0], cabeca[1], 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** Acende trilhas e terminais perto do mouse. */
  function desenharProximidade() {
    for (const trilha of trilhas) {
      const [fx, fy] = trilha.pontos[trilha.pontos.length - 1];
      const distancia = Math.hypot(fx - ponteiro.x, fy - ponteiro.y);
      if (distancia > 170) continue;
      const forca = 1 - distancia / 170;
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = comAlfa(cores.pulso, forca * 0.35);
      tracarTrilha(ctx, trilha);
      ctx.stroke();
      ctx.strokeStyle = comAlfa(cores.pulso, 0.25 + forca * 0.65);
      ctx.beginPath();
      ctx.arc(fx, fy, RAIO_TERMINAL + forca * 1.6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function desenharQuadro(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, largura, altura);
    ctx.drawImage(camada, 0, 0, largura, altura);
    if (reduzido) return;

    if (ponteiro.ativo) desenharProximidade();

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const pulso of pulsos) {
      pulso.pos += pulso.vel * dt;
      desenharPulso(pulso);
      if (!pulso.chegou && pulso.pos >= pulso.trilha.total) {
        pulso.chegou = true;
        const [x, y] = pulso.trilha.pontos[pulso.trilha.pontos.length - 1];
        flashes.push({ x, y, vida: 1 });
      }
    }
    pulsos = pulsos.filter((p) => p.pos - p.cauda < p.trilha.total);
    const alvo = Math.min(pulsosMax, Math.ceil(trilhas.length / 3));
    while (trilhas.length && pulsos.length < alvo) pulsos.push(novoPulso());

    for (const flash of flashes) {
      flash.vida -= dt * 1.8;
      ctx.strokeStyle = comAlfa(cores.pulso, Math.max(flash.vida, 0) * 0.9);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(flash.x, flash.y, RAIO_TERMINAL + (1 - flash.vida) * 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    flashes = flashes.filter((f) => f.vida > 0);
  }

  function loop(agora) {
    if (!animando) return;
    const dt = Math.min((agora - ultimoTempo) / 1000 || 0, 0.05);
    ultimoTempo = agora;
    desenharQuadro(dt);
    requestAnimationFrame(loop);
  }

  function iniciar() {
    if (animando || reduzido || !visivel || document.hidden) return;
    animando = true;
    ultimoTempo = performance.now();
    requestAnimationFrame(loop);
  }

  function parar() {
    animando = false;
  }

  function redimensionar() {
    const novaLargura = area.clientWidth;
    const novaAltura = area.clientHeight;
    if (!novaLargura || !novaAltura) return;
    if (novaLargura === largura && novaAltura === altura) return;
    largura = novaLargura;
    altura = novaAltura;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(altura * dpr);
    gerarTrilhas();
    desenharCamada();
    pulsos = [];
    flashes = [];
    desenharQuadro(0);
  }

  // Eventos -----------------------------------------------------------------
  const observadorTamanho = new ResizeObserver(() => redimensionar());
  observadorTamanho.observe(area);

  const observadorVisivel = new IntersectionObserver((entradas) => {
    visivel = entradas.some((e) => e.isIntersecting);
    if (visivel) iniciar();
    else parar();
  });
  observadorVisivel.observe(canvas);

  const aoMudarAba = () => (document.hidden ? parar() : iniciar());
  document.addEventListener('visibilitychange', aoMudarAba);

  const aoMudarTema = () => {
    cores = lerCores();
    desenharCamada();
    desenharQuadro(0);
  };
  window.addEventListener('laes:tema', aoMudarTema);

  const aoMoverPonteiro = (evento) => {
    const caixa = canvas.getBoundingClientRect();
    ponteiro.x = evento.clientX - caixa.left;
    ponteiro.y = evento.clientY - caixa.top;
    ponteiro.ativo = true;

    const agora = performance.now();
    if (agora - ultimoDisparo < 140 || pulsos.length > pulsosMax * 1.6) return;
    let maisProxima = null;
    let menorDistancia = 130;
    for (const trilha of trilhas) {
      const [ix, iy] = trilha.pontos[0];
      const d = Math.hypot(ix - ponteiro.x, iy - ponteiro.y);
      if (d < menorDistancia) {
        menorDistancia = d;
        maisProxima = trilha;
      }
    }
    if (maisProxima) {
      pulsos.push(novoPulso(maisProxima, false));
      ultimoDisparo = agora;
    }
  };
  const aoSairPonteiro = () => {
    ponteiro.ativo = false;
  };

  if (!reduzido && window.matchMedia('(hover: hover)').matches) {
    area.addEventListener('pointermove', aoMoverPonteiro, { passive: true });
    area.addEventListener('pointerleave', aoSairPonteiro);
  }

  redimensionar();
  iniciar();

  return {
    destruir() {
      parar();
      observadorTamanho.disconnect();
      observadorVisivel.disconnect();
      document.removeEventListener('visibilitychange', aoMudarAba);
      window.removeEventListener('laes:tema', aoMudarTema);
      area.removeEventListener('pointermove', aoMoverPonteiro);
      area.removeEventListener('pointerleave', aoSairPonteiro);
    },
  };
}
