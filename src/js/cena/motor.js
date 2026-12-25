// Monta a cena: tela, câmera, objeto, laço e ouvintes. Não sabe que objeto está desenhando.
// O objeto vem de quem chama (cena.js na home, servico/palco-servico.js nas páginas de serviço); o contrato está em ./CONTRATO.md.
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { esperarPlaca, respirar } from './folga.js';
import { criarMedidas } from './medidas.js';
import { criarDesenho, criarLaco } from './laco.js';
import { tetoDeDensidade } from './regras.js';

/** Solta quando o 3D parar. Se ele já parou, solta agora. */
function soltarAoParar(sinal, soltar) {
  if (sinal.aborted) soltar();
  else sinal.addEventListener('abort', soltar, { once: true });
}

function criarPalco({ PALCO }, tela, contexto) {
  const renderer = new WebGLRenderer({ canvas: tela, context: contexto, alpha: true, stencil: true });
  // Pergunta à placa que o three guarda. Feita agora ela está livre; feita no meio do preparo, a página para até ela responder.
  renderer.capabilities.getMaxAnisotropy();
  const cena = new Scene();
  const camera = new PerspectiveCamera(PALCO.fov, 1, PALCO.perto, PALCO.longe);
  camera.position.z = PALCO.distancia;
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

/**
 * Desenha tudo uma vez, num ponto só da tela ainda escondida: cada forma vai para a placa agora.
 * Sem isto, a peça que aparece no meio da animação chega inteira num quadro só e estoura o limite de dados dele.
 */
function enviarFormas({ renderer, cena, camera }) {
  const escondidos = [];
  cena.traverse((o) => { if (!o.visible) escondidos.push(o); });
  escondidos.forEach((o) => { o.visible = true; });
  renderer.setScissor(0, 0, 1, 1);
  renderer.setScissorTest(true);
  renderer.render(cena, camera);
  renderer.setScissorTest(false);
  escondidos.forEach((o) => { o.visible = false; });
}

function ligarOuvintes({ laco, modelo, medidas, sinal }) {
  const opcoes = { signal: sinal, passive: true };
  const remedir = () => {
    if (sinal.aborted) return;
    laco.ajustar();
    medidas.medir();
    modelo.medir();
    laco.redesenhar();
  };
  addEventListener('scroll', laco.acordar, opcoes);
  addEventListener('resize', remedir, opcoes);
  addEventListener('utopia:pausa', laco.acordar, opcoes);
  document.addEventListener('visibilitychange', laco.acordar, opcoes);
  // Fonte que chega, imagem que carrega, texto que muda: tudo o que empurra a página passa por aqui.
  const olho = new ResizeObserver(remedir);
  olho.observe(document.body);
  if (document.fonts.status !== 'loaded') document.fonts.ready.then(remedir);
  sinal.addEventListener('abort', () => olho.disconnect(), { once: true });
}

async function montar(objeto, palco, { contexto, estado, sinal, parar, aoPrimeiroQuadro, aoDescansar, aoVoltar }) {
  palco.ajustar(0);
  await respirar();
  if (sinal.aborted) return;
  const medidas = criarMedidas();
  let laco;
  const modelo = await objeto.criarModelo({
    cena: palco.cena, renderer: palco.renderer, medidas, sinal, pedirQuadro: () => laco?.redesenhar(),
  });
  if (sinal.aborted) {
    modelo.soltar();
    return;
  }
  try {
    // Compila antes de aparecer: o primeiro quadro não trava a rolagem.
    await palco.renderer.compileAsync(palco.cena, palco.camera);
  } finally {
    // Só agora: o three pergunta por cada material até o último compilar, e material solto no meio vira erro na página.
    soltarAoParar(sinal, modelo.soltar);
  }
  await esperarPlaca(contexto);
  if (sinal.aborted) return;
  enviarFormas(palco);
  await esperarPlaca(contexto);
  if (sinal.aborted) return;
  laco = criarLaco({ desenho: criarDesenho({ palco, modelo, medidas, estado }), estado, parar, aoDescansar, aoVoltar });
  sinal.addEventListener('abort', laco.encerrar, { once: true });
  ligarOuvintes({ laco, modelo, medidas, sinal });
  laco.redesenhar();
  requestAnimationFrame(() => { if (!sinal.aborted) aoPrimeiroQuadro(); });
}

export async function ligarCena(objeto, opcoes) {
  const { tela, contexto, sinal } = opcoes;
  await respirar();
  if (sinal.aborted) return;
  const palco = criarPalco(objeto, tela, contexto);
  try {
    await montar(objeto, palco, opcoes);
  } finally {
    // Parar no meio da montagem espera a compilação acabar: antes disso o three ainda usa o que seria solto.
    soltarAoParar(sinal, () => palco.renderer.dispose());
  }
}
