// Lugar e direção da cabeça, balanço de leve quando enrolada e a língua.
import { Matrix4, Vector3 } from 'three';
import { pontoEm } from './caminho.js';
import { CABECA } from './corpo.js';

const LINGUA_A_CADA_S = 3.4;
const LINGUA_DURA_S = 0.55;

export function criarPose({ cabeca, lingua }) {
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
  const mostrarLingua = (tempo, pausado) => {
    const k = (tempo % LINGUA_A_CADA_S) / LINGUA_DURA_S;
    lingua.visible = !pausado && k < 1;
    if (lingua.visible) lingua.scale.set(Math.max(0.001, Math.sin(k * Math.PI)), 1 + Math.sin(k * 25) * 0.25, 1);
  };
  return function posar({ trilha, tw }, { cabeca: s, desloca, tempo, pausado, largura, altura, u }) {
    pontoEm(trilha, s, ponta);
    pontoEm(trilha, s - tw * CABECA, nuca);
    frente.set(ponta.x - nuca.x, nuca.y - ponta.y, ponta.z - nuca.z).normalize();
    if (ponta.rolo) frente.applyAxisAngle(eixoZ, Math.sin(tempo * 0.8) * 0.09);
    fora.set(-frente.z * frente.x, -frente.z * frente.y, 1 - frente.z * frente.z).normalize();
    lado.crossVectors(fora, frente);
    cabeca.quaternion.setFromRotationMatrix(base.makeBasis(frente, lado, fora));
    const alcance = tw * CABECA;
    cabeca.position.set(
      (nuca.x + frente.x * alcance - largura / 2) * u,
      (altura / 2 - (nuca.y - desloca) + frente.y * alcance) * u,
      (ponta.z + tw * 0.2) * u,
    );
    cabeca.scale.setScalar(tw * u);
    mostrarLingua(tempo, pausado);
    marcarTras(ponta.tras);
  };
}
