// Lugar e direção da cabeça, balanço de leve quando enrolada e a língua.
import { Matrix4, Vector3 } from 'three';
import { pontoEm } from './caminho.js';
import { OLHO } from './corpo.js';
import { CABECA } from './rolo.js';
import { LINGUA } from './transicao.js';

const LINGUA_A_CADA_S = 3.4;
const LINGUA_DURA_S = 0.55;
const PISCA_A_CADA_S = 4.7;
const PISCA_DURA_S = 0.16;

export function criarPose({ cabeca, lingua, olhos }) {
  const [frente, fora, lado, eixoZ] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(0, 0, 1)];
  const base = new Matrix4();
  const [ponta, nuca] = [{}, {}];
  let tras = 0;
  const marcarTras = (valor) => {
    if (valor === tras) return;
    tras = valor;
    cabeca.children.forEach(({ geometry }) => {
      geometry.attributes.aTras.array.fill(valor);
      geometry.attributes.aTras.needsUpdate = true;
    });
  };
  // A primeira língua é a da entrada; depois, uma a cada tanto.
  const mostrarLingua = (tempo, pausado, olhar) => {
    const k = ((tempo - LINGUA + LINGUA_A_CADA_S) % LINGUA_A_CADA_S) / LINGUA_DURA_S;
    lingua.visible = !pausado && olhar === 1 && k < 1;
    if (lingua.visible) lingua.scale.set(Math.max(0.001, Math.sin(k * Math.PI)), 1 + Math.sin(k * 25) * 0.25, 1);
  };
  // Pisca de vez em quando: um fechar e abrir curto.
  const abrirOlhos = (olhar, tempo) => {
    const k = (tempo % PISCA_A_CADA_S) / PISCA_DURA_S;
    const aberto = Math.max(0.02, olhar * (k < 1 ? 1 - Math.sin(k * Math.PI) : 1));
    olhos.forEach((olho) => olho.scale.set(OLHO[0], OLHO[1] * aberto, OLHO[2] * aberto));
  };
  /** `pronta`: 0 é guardada dentro do logo, 1 é a cabeça inteira. `olhar`: quanto os olhos estão abertos. */
  return function posar({ trilha, tw }, { cabeca: s, desloca, tempo, pausado, largura, altura, u, balanco = 0 }, { pronta, olhar }) {
    cabeca.visible = pronta > 0.02;
    if (!cabeca.visible) return;
    pontoEm(trilha, s, ponta);
    pontoEm(trilha, s - tw * CABECA, nuca);
    frente.set(ponta.x - nuca.x, nuca.y - ponta.y, ponta.z - nuca.z).normalize();
    if (ponta.rolo) frente.applyAxisAngle(eixoZ, Math.sin(tempo * 0.8) * 0.09);
    else if (balanco) frente.applyAxisAngle(eixoZ, Math.sin(tempo * 1.3) * 0.07 * balanco);
    fora.set(-frente.z * frente.x, -frente.z * frente.y, 1 - frente.z * frente.z).normalize();
    lado.crossVectors(fora, frente);
    cabeca.quaternion.setFromRotationMatrix(base.makeBasis(frente, lado, fora));
    const alcance = tw * CABECA;
    cabeca.position.set(
      (nuca.x + frente.x * alcance - largura / 2) * u,
      (altura / 2 - (nuca.y - desloca) + frente.y * alcance) * u,
      (ponta.z + tw * 0.2) * pronta * u,
    );
    cabeca.scale.setScalar(tw * u * (0.72 + 0.28 * pronta));
    abrirOlhos(olhar, tempo);
    mostrarLingua(tempo, pausado, olhar);
    marcarTras(ponta.tras);
  };
}
