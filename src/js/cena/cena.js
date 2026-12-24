// Monta a cena: tela, câmera, objeto, laço e ouvintes. Não sabe que objeto está desenhando.
// O objeto vem de ./modelo.js; o contrato está em ./CONTRATO.md.
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { criarModelo } from './modelo.js';
import { criarMedidas } from './medidas.js';
import { criarDesenho, criarLaco } from './laco.js';
import { tetoDeDensidade } from './regras.js';

function criarPalco(tela, sinal) {
  const renderer = new WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'low-power' });
  const cena = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 80);
  camera.position.z = 14;
  sinal.addEventListener('abort', () => {
    renderer.dispose();
    renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext();
  }, { once: true });
  const tamanho = { largura: 0, altura: 0, nivel: 0, unidade: 1 };
  /** Só mexe na tela se o tamanho dela mudou: a barra do celular abrindo não redimensiona nada. */
  const ajustar = (nivel) => {
    const { clientWidth: largura, clientHeight: altura } = tela;
    if (!largura || !altura) return;
    if (largura === tamanho.largura && altura === tamanho.altura && nivel === tamanho.nivel) return;
    renderer.setPixelRatio(tetoDeDensidade({ largura, altura, dpr: devicePixelRatio, nivel }));
    renderer.setSize(largura, altura, false);
    camera.aspect = largura / altura;
    camera.updateProjectionMatrix();
    const unidade = (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z) / altura;
    Object.assign(tamanho, { largura, altura, nivel, unidade });
  };
  return { renderer, cena, camera, tamanho, ajustar };
}

function ligarOuvintes({ laco, medidas, tela, sinal, parar }) {
  const opcoes = { signal: sinal, passive: true };
  const remedir = () => {
    if (sinal.aborted) return;
    laco.ajustar();
    medidas.medir();
    laco.redesenhar();
  };
  addEventListener('scroll', laco.acordar, opcoes);
  addEventListener('resize', remedir, opcoes);
  addEventListener('utopia:pausa', laco.acordar, opcoes);
  document.addEventListener('visibilitychange', laco.acordar, opcoes);
  tela.addEventListener('webglcontextlost', () => parar('contexto-perdido'), opcoes);
  // Fonte que chega, imagem que carrega, texto que muda: tudo o que empurra a página passa por aqui.
  const olho = new ResizeObserver(remedir);
  olho.observe(document.body);
  document.fonts.ready.then(remedir);
  sinal.addEventListener('abort', () => olho.disconnect(), { once: true });
}

/** Devolve a vez ao navegador entre as partes da montagem: toque e rolagem não esperam tudo de uma vez. */
const respirar = () => new Promise((ok) => { setTimeout(ok); });

export async function iniciar({ tela, estado, sinal, parar, aoPrimeiroQuadro }) {
  await respirar();
  if (sinal.aborted) return;
  const palco = criarPalco(tela, sinal);
  palco.ajustar(0);
  await respirar();
  if (sinal.aborted) return;
  const medidas = criarMedidas();
  medidas.registrar(document.querySelector('#maquina'));
  let laco;
  const modelo = await criarModelo({
    cena: palco.cena, renderer: palco.renderer, medidas, sinal, pedirQuadro: () => laco?.redesenhar(),
  });
  if (sinal.aborted) {
    modelo.soltar();
    return;
  }
  sinal.addEventListener('abort', modelo.soltar, { once: true });
  // Compila antes de aparecer: o primeiro quadro não trava a rolagem.
  await palco.renderer.compileAsync(palco.cena, palco.camera);
  await respirar();
  if (sinal.aborted) return;
  laco = criarLaco({ desenho: criarDesenho({ palco, modelo, medidas, estado }), estado, parar });
  sinal.addEventListener('abort', laco.encerrar, { once: true });
  ligarOuvintes({ laco, medidas, tela, sinal, parar });
  laco.redesenhar();
  requestAnimationFrame(() => { if (!sinal.aborted) aoPrimeiroQuadro(); });
}
