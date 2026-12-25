// Decide se a página ganha o 3D, baixa a cena depois do conteúdo e volta à imagem parada em qualquer falha.
import { melhorResposta, motivoParaFicarParada } from './regras.js';
import { entrar, sair } from './entrada.js';

const ESPERA_MAXIMA_MS = 10000;
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');

const lerAparelho = () => ({
  reduzido: menosMovimento.matches,
  economia: navigator.connection?.saveData ?? false,
  rede: navigator.connection?.effectiveType,
  respostaMs: melhorResposta([...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]),
  memoria: navigator.deviceMemory,
});

// A cena usa este mesmo contexto: ligar a placa custa caro num celular, então é uma vez só.
const CONTEXTO = { alpha: true, antialias: true, stencil: true, powerPreference: 'low-power' };

/** Devolve a tela já com contexto, ou null sem WebGL 2: aí ninguém baixa a cena à toa. */
function criarTela() {
  const tela = document.createElement('canvas');
  const contexto = tela.getContext('webgl2', CONTEXTO);
  if (!contexto) return null;
  tela.id = 'cena';
  tela.setAttribute('aria-hidden', 'true');
  document.body.append(tela);
  return { tela, contexto };
}

async function abrir(estado, carregarCena, aoParar) {
  const palco = criarTela();
  if (!palco) {
    estado.cena = { situacao: 'parada', motivo: 'sem-webgl2' };
    sair();
    aoParar();
    return;
  }
  // Um sinal só desmonta tudo: cena, ouvintes e downloads do modelo.
  const controle = new AbortController();
  const { signal: sinal } = controle;
  const { tela, contexto } = palco;
  const parar = (motivo, erro) => {
    if (sinal.aborted) return;
    controle.abort();
    contexto.getExtension('WEBGL_lose_context')?.loseContext();
    sair();
    tela.remove();
    estado.cena = { situacao: 'parada', motivo, erro };
    aoParar();
  };
  let relogio;
  // Aba em segundo plano não desenha: lá o tempo não conta como demora.
  const vigiar = () => {
    relogio = setTimeout(() => (document.hidden ? vigiar() : parar('demorou')), ESPERA_MAXIMA_MS);
  };
  vigiar();
  sinal.addEventListener('abort', () => clearTimeout(relogio), { once: true });
  // Desde já, não só com a cena pronta: a placa pode cair no meio da montagem.
  tela.addEventListener('webglcontextlost', () => parar('contexto-perdido'), { signal: sinal });
  menosMovimento.addEventListener('change', (e) => e.matches && parar('movimento-reduzido'), { signal: sinal });
  const mostrar = () => {
    entrar();
    estado.cena = { situacao: 'ativa' };
  };
  const aoDescansar = () => {
    sair();
    estado.cena = { situacao: 'descansando', motivo: 'quadro-lento' };
  };
  const aoPrimeiroQuadro = () => {
    clearTimeout(relogio);
    mostrar();
    performance.mark('utopia:cena-pronta');
  };

  estado.cena = { situacao: 'carregando' };
  performance.mark('utopia:cena-pedida');
  try {
    const { iniciar } = await carregarCena();
    if (!sinal.aborted) await iniciar({ tela, contexto, estado, sinal, parar, aoPrimeiroQuadro, aoDescansar, aoVoltar: mostrar });
  } catch (erro) {
    parar('erro', erro);
  }
}

/** `estado` é o window.utopia: a página escreve, a cena lê. `carregarCena` baixa a cena desta página. `montada`: a página inteira. `aoParar` avisa que o 3D não veio ou parou. */
export function prepararCena(estado, { carregarCena, montada, aoParar }) {
  const motivo = motivoParaFicarParada(lerAparelho());
  if (motivo) {
    estado.cena = { situacao: 'parada', motivo };
    return;
  }
  const quandoFolgar = () => (window.requestIdleCallback
    ? requestIdleCallback(() => abrir(estado, carregarCena, aoParar), { timeout: 2000 })
    : setTimeout(() => abrir(estado, carregarCena, aoParar), 200));
  const carregada = new Promise((ok) => {
    if (document.readyState === 'complete') ok();
    else addEventListener('load', ok, { once: true });
  });
  Promise.all([carregada, montada]).then(quandoFolgar);
}
