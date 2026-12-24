// A malha da cobra: corpo em anéis, cabeça, olhos, língua e sombra. A forma de cada quadro vem de molda.js.
import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Group, Mesh, MeshBasicMaterial, NotEqualStencilFunc,
  ReplaceStencilOp, SphereGeometry,
} from 'three';
import { criarVerniz, pintar, sombrear } from './pele.js';
import { LADOS, SECAO } from './secao.js';

/** Comprimento da cabeça, em grossuras do corpo. */
export const CABECA = 1.62;
const ANEIS = { celular: 210, computador: 320 };
const VERDE_E_PRETO = [0x00ff41, 0x060807];

/** Tubo de `aneis` anéis ligados por triângulos. */
function criarTubo(aneis) {
  const geometria = new BufferGeometry();
  const vertices = aneis * LADOS;
  [['position', 3], ['normal', 3], ['aCorte', 1], ['aTras', 1]].forEach(([nome, itens]) => {
    geometria.setAttribute(nome, new BufferAttribute(new Float32Array(vertices * itens), itens).setUsage(DynamicDrawUsage));
  });
  const indices = [];
  for (let i = 0; i < aneis - 1; i += 1) {
    for (let j = 0; j < LADOS; j += 1) {
      const a = i * LADOS + j;
      const b = i * LADOS + ((j + 1) % LADOS);
      indices.push(a, b, a + LADOS, b, b + LADOS, a + LADOS);
    }
  }
  return geometria.setIndex(indices);
}

// Cabeça vista de cima: distância da nuca (0) ao focinho (1) e meia largura, em grossuras do corpo.
const PERFIL = [[0, 0.44], [0.14, 0.53], [0.34, 0.66], [0.52, 0.63], [0.7, 0.5], [0.85, 0.39], [0.94, 0.27], [0.985, 0.14], [1, 0.01]];

function criarCranio() {
  const geometria = criarTubo(PERFIL.length);
  const { position, normal } = geometria.attributes;
  PERFIL.forEach(([t, largo], i) => {
    const alto = Math.min(0.34, largo * 0.62);
    const antes = PERFIL[Math.max(0, i - 1)];
    const depois = PERFIL[Math.min(PERFIL.length - 1, i + 1)];
    const inclina = (depois[1] - antes[1]) / ((depois[0] - antes[0]) * CABECA);
    SECAO.forEach((s, j) => {
      const k = i * LADOS + j;
      position.setXYZ(k, (t - 1) * CABECA, s.x * largo, s.y * alto);
      const ny = s.nx / Math.max(0.05, largo);
      const nz = s.ny / Math.max(0.05, alto);
      const plano = Math.hypot(ny, nz) || 1;
      const m = Math.hypot(1, inclina);
      normal.setXYZ(k, -inclina / m, ny / plano / m, nz / plano / m);
    });
  });
  return geometria;
}

/** Peça que nunca é cortada pela base do logo. */
function semCorte(geometria) {
  const n = geometria.attributes.position.count;
  geometria.setAttribute('aCorte', new BufferAttribute(new Float32Array(n).fill(1), 1));
  geometria.setAttribute('aTras', new BufferAttribute(new Float32Array(n), 1));
  return geometria;
}

// Fina e bifurcada: quatro triângulos.
const LINGUA = [
  0, 0.035, 0, 0, -0.035, 0, 0.46, 0.03, 0, 0, -0.035, 0, 0.46, -0.03, 0, 0.46, 0.03, 0,
  0.42, 0.03, 0, 0.46, -0.012, 0, 0.8, 0.22, 0, 0.42, -0.03, 0, 0.8, -0.22, 0, 0.46, 0.012, 0,
];

function criarLingua(uniformes) {
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new BufferAttribute(new Float32Array(LINGUA), 3));
  const material = pintar(new MeshBasicMaterial({ transparent: true, side: DoubleSide }), uniformes, [0xf5f5f5, 0x060807]);
  return new Mesh(semCorte(geometria), material);
}

function criarOlhos(uniformes) {
  const material = pintar(criarVerniz({ roughness: 0.12, clearcoatRoughness: 0.02 }), uniformes, [0x040504, 0x00ff41]);
  const bola = semCorte(new SphereGeometry(1, 16, 12));
  return [1, -1].map((lado) => {
    const olho = new Mesh(bola, material);
    olho.position.set(-0.56 * CABECA + 0.12, lado * 0.36, 0.25);
    olho.scale.set(0.17, 0.1, 0.11);
    olho.rotation.z = -lado * 0.32;
    return olho;
  });
}

function criarSombra(geometria, uniformes) {
  const material = sombrear(new MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false,
    stencilWrite: true, stencilRef: 1, stencilFunc: NotEqualStencilFunc, stencilZPass: ReplaceStencilOp,
  }), uniformes);
  const sombra = new Mesh(geometria, material);
  sombra.renderOrder = -1;
  return sombra;
}

export function criarCobra(uniformes, celular) {
  const aneis = celular ? ANEIS.celular : ANEIS.computador;
  const pele = pintar(criarVerniz({ emissive: 0x00471a }), uniformes, VERDE_E_PRETO);
  const corpo = new Mesh(criarTubo(aneis), pele);
  const sombra = criarSombra(corpo.geometry, uniformes);
  const lingua = criarLingua(uniformes);
  const cabeca = new Group();
  cabeca.add(new Mesh(semCorte(criarCranio()), pele), ...criarOlhos(uniformes), lingua);
  const grupo = new Group();
  grupo.add(sombra, corpo, cabeca);
  // A forma muda a cada quadro: a caixa que o three guardaria para saber se está na tela nunca valeria.
  grupo.traverse((o) => { o.frustumCulled = false; });
  return { grupo, corpo, sombra, cabeca, lingua, aneis };
}
