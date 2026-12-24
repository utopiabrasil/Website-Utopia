// Decide se a página ganha o 3D, baixa a cena depois do conteúdo e volta à imagem parada em qualquer falha.
import { motivoParaFicarParada } from './regras.js';
import { criarPausa } from './pausa.js';

const ESPERA_MAXIMA_MS = 10000;
const raiz = document.documentElement;
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');

const lerAparelho = () => ({
  reduzido: menosMovimento.matches,
  economia: navigator.connection?.saveData ?? false,
  rede: navigator.connection?.effectiveType,
  memoria: navigator.deviceMemory,
});

/** Testa numa tela descartável e solta o contexto. Sem isto, o visitante baixaria a cena à toa. */
function temWebGL2() {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return Boolean(gl);
}

function criarTela() {
  const tela = document.createElement('canvas');
  tela.id = 'cena';
  tela.setAttribute('aria-hidden', 'true');
  document.body.append(tela);
  return tela;
}

async function abrir(estado) {
  if (!temWebGL2()) {
    estado.cena = { situacao: 'parada', motivo: 'sem-webgl2' };
    return;
  }
  // Um sinal só desmonta tudo: cena, botão, ouvintes e downloads do modelo.
  const controle = new AbortController();
  const { signal: sinal } = controle;
  const tela = criarTela();
  const parar = (motivo, erro) => {
    if (sinal.aborted) return;
    controle.abort();
    raiz.classList.remove('tem3d');
    tela.remove();
    estado.cena = { situacao: 'parada', motivo, erro };
  };
  let relogio;
  // Aba em segundo plano não desenha: lá o tempo não conta como demora.
  const vigiar = () => {
    relogio = setTimeout(() => (document.hidden ? vigiar() : parar('demorou')), ESPERA_MAXIMA_MS);
  };
  vigiar();
  sinal.addEventListener('abort', () => clearTimeout(relogio), { once: true });
  menosMovimento.addEventListener('change', (e) => e.matches && parar('movimento-reduzido'), { signal: sinal });
  const aoPrimeiroQuadro = () => {
    clearTimeout(relogio);
    raiz.classList.add('tem3d');
    criarPausa(estado, document.querySelector('.maquininha'), sinal);
    estado.cena = { situacao: 'ativa' };
    performance.mark('utopia:cena-pronta');
  };

  estado.cena = { situacao: 'carregando' };
  performance.mark('utopia:cena-pedida');
  try {
    const { iniciar } = await import('./cena.js');
    if (!sinal.aborted) await iniciar({ tela, estado, sinal, parar, aoPrimeiroQuadro });
  } catch (erro) {
    parar('erro', erro);
  }
}

/** `estado` é o window.utopia: a página escreve, a cena lê. */
export function prepararCena(estado) {
  const motivo = motivoParaFicarParada(lerAparelho());
  if (motivo) {
    estado.cena = { situacao: 'parada', motivo };
    return;
  }
  const quandoFolgar = () => (window.requestIdleCallback
    ? requestIdleCallback(() => abrir(estado), { timeout: 2000 })
    : setTimeout(() => abrir(estado), 200));
  if (document.readyState === 'complete') quandoFolgar();
  else addEventListener('load', quandoFolgar, { once: true });
}
