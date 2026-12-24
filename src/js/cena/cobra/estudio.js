// Luz da cobra: um estúdio pequeno, desenhado em código, de onde vêm os reflexos do verniz, e as três luzes da cena.
import {
  AmbientLight, BackSide, Color, DirectionalLight, DoubleSide, HalfFloatType, LinearSRGBColorSpace, Mesh,
  MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, WebGLRenderTarget,
} from 'three';
import { esperarPlaca, respirar } from '../folga.js';

const LADO_DO_REFLEXO = 128;
// largura, altura, lugar (x, y, z), cor e força
const PAINEIS = [
  [14, 1.6, [-1, 6, 6], 0xffffff, 3],
  [1.1, 12, [-7, 0, 5], 0xffffff, 2.6],
  [0.5, 12, [4.5, 0, 8], 0xffffff, 1.3],
  [2, 10, [8, -1, 0], 0x8dffa8, 2.4],
  [12, 2, [0, -7, 3], 0x0f5c28, 1.4],
];

/**
 * O gerador do three só compila os programas ao usar, e a página trava esperando (1,1 s num celular simulado).
 * Aqui eles são pedidos antes, sem travar; o gerador depois acha todos prontos.
 * `_setSize` e `_allocateTargets` são internos do three 0.184.0, versão fixa: ao trocar a versão, confira este trecho.
 */
async function prepararProgramas(renderer, forno, sala) {
  forno._setSize(LADO_DO_REFLEXO);
  forno._allocateTargets().dispose();
  const ensaio = new Scene();
  const folha = new PlaneGeometry(1, 1);
  const fundo = new MeshBasicMaterial({ side: BackSide, depthWrite: false, depthTest: false });
  const materiais = [forno._ggxMaterial, forno._blurMaterial, fundo, sala.children[0].material];
  // A geometria decide o programa: a do gerador não tem normais, a da sala tem.
  const semNormais = forno._lodMeshes[0].geometry;
  ensaio.add(...materiais.map((material) => new Mesh(material.isShaderMaterial ? semNormais : folha, material)));
  const alvo = new WebGLRenderTarget(1, 1, { type: HalfFloatType, colorSpace: LinearSRGBColorSpace, depthBuffer: false });
  renderer.setRenderTarget(alvo);
  await respirar();
  const prontos = renderer.compileAsync(ensaio, new PerspectiveCamera());
  renderer.setRenderTarget(null);
  await prontos;
  return () => [alvo, folha, fundo].forEach((o) => o.dispose());
}

/** Devolve o reflexo pronto; quem recebe solta com dispose(). */
export async function criarReflexo(renderer) {
  const sala = new Scene();
  sala.background = new Color(0x050505);
  sala.add(...PAINEIS.map(([largura, altura, lugar, cor, forca]) => {
    const painel = new Mesh(
      new PlaneGeometry(largura, altura),
      new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(forca), side: DoubleSide }),
    );
    painel.position.set(...lugar);
    painel.lookAt(0, 0, 0);
    return painel;
  }));
  const forno = new PMREMGenerator(renderer);
  const soltarEnsaio = await prepararProgramas(renderer, forno, sala);
  await esperarPlaca(renderer.getContext());
  const reflexo = forno.fromScene(sala, 0.015, 0.1, 100, { size: LADO_DO_REFLEXO });
  soltarEnsaio();
  forno.dispose();
  sala.children.forEach((painel) => {
    painel.geometry.dispose();
    painel.material.dispose();
  });
  return reflexo;
}

export function criarLampadas() {
  const principal = new DirectionalLight(0xffffff, 1.5);
  principal.position.set(-4, 5, 6);
  const contra = new DirectionalLight(0xbfffd0, 1.6);
  contra.position.set(6, -2, -3);
  return [new AmbientLight(0xffffff, 0.45), principal, contra];
}
