// A malha da cobra: corpo em anéis, cabeça, olhos, língua e sombra. A forma de cada quadro vem de molda.js.
import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Group, Mesh, MeshBasicMaterial, NotEqualStencilFunc,
  ReplaceStencilOp, SphereGeometry,
} from 'three';
import { criarFace } from './face.js';
import { pecaInteira } from './peca.js';
import { criarVerniz, pintar, sombrear } from './pele.js';
import { CABECA } from './rolo.js';
import { LADOS, SECAO } from './secao.js';

const ANEIS = { celular: 210, computador: 320 };
const VERDE_E_PRETO = [0x00ff41, 0x060807];
/** As cópias escuras atrás do logo 3D, da mais perto à mais longe. */
const ECOS = [0x0a4218, 0x051f0c];

/** Triângulos que ligam cada anel da lista ao seguinte. */
const ligar = (aneis) => aneis.slice(1).flatMap((anel, i) => Array.from({ length: LADOS }, (_, j) => {
  const [a, b] = [aneis[i] * LADOS + j, aneis[i] * LADOS + ((j + 1) % LADOS)];
  const [c, d] = [anel * LADOS + j, anel * LADOS + ((j + 1) % LADOS)];
  return [a, b, c, b, d, c];
}).flat());
const todos = (aneis) => Array.from({ length: aneis }, (_, i) => i);

/** Tubo de `aneis` anéis ligados por triângulos. */
function criarTubo(aneis) {
  const geometria = new BufferGeometry();
  const vertices = aneis * LADOS;
  [['position', 3], ['normal', 3], ['aCorte', 1], ['aTras', 1]].forEach(([nome, itens]) => {
    geometria.setAttribute(nome, new BufferAttribute(new Float32Array(vertices * itens), itens).setUsage(DynamicDrawUsage));
  });
  geometria.setAttribute('aFace', new BufferAttribute(criarFace(vertices), 2, true).setUsage(DynamicDrawUsage));
  return geometria.setIndex(ligar(todos(aneis)));
}

/** Outra lista de triângulos sobre os mesmos pontos: nada é enviado de novo para a placa. */
function comOsMesmosPontos(geometria, indices) {
  const outra = new BufferGeometry();
  Object.entries(geometria.attributes).forEach(([nome, atributo]) => outra.setAttribute(nome, atributo));
  return outra.setIndex(indices);
}

/** O corpo com as faces também do avesso: dobrado em bloco ele mostra o lado de dentro. Solto, desenha só `frente`. */
function criarCorpo(tubo, pele) {
  const frente = Array.from(tubo.index.array);
  const avesso = frente.flatMap((_, i) => (i % 3 ? [] : [frente[i], frente[i + 2], frente[i + 1]]));
  const corpo = new Mesh(comOsMesmosPontos(tubo, [...frente, ...avesso]), pele);
  const mostrarAvesso = (sim) => corpo.geometry.setDrawRange(0, sim ? Infinity : frente.length);
  mostrarAvesso(false);
  return { corpo, mostrarAvesso };
}

/** Cópias escuras: um anel sim, outro não, porque só o contorno delas aparece. */
function criarEcos(tubo, aneis) {
  const alternados = [...todos(aneis - 1).filter((i) => i % 2 === 0), aneis - 1];
  const solto = comOsMesmosPontos(tubo, ligar(alternados));
  // Quando chegam perto do corpo, perdem para ele: sem isto a lateral do logo aparece listrada.
  const atras = { polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 12 };
  const ecos = ECOS.map((color) => new Mesh(solto, new MeshBasicMaterial({ color, side: DoubleSide, ...atras })));
  return { ecos, solto };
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
  geometria.setAttribute('aFace', new BufferAttribute(criarFace(n), 2, true));
  return geometria;
}

// Fina e bifurcada: quatro triângulos.
const LINGUA = [
  0, 0.035, 0, 0, -0.035, 0, 0.46, 0.03, 0, 0, -0.035, 0, 0.46, -0.03, 0, 0.46, 0.03, 0,
  0.42, 0.03, 0, 0.46, -0.012, 0, 0.74, 0.11, 0, 0.42, -0.03, 0, 0.74, -0.11, 0, 0.46, 0.012, 0,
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
  const tubo = criarTubo(aneis);
  const { corpo, mostrarAvesso } = criarCorpo(tubo, pele);
  const { ecos, solto } = criarEcos(tubo, aneis);
  const peca = new Mesh(pecaInteira(), pele);
  const sombra = criarSombra(tubo, uniformes);
  const olhos = criarOlhos(uniformes);
  const lingua = criarLingua(uniformes);
  const cabeca = new Group();
  cabeca.add(new Mesh(semCorte(criarCranio()), pele), ...olhos, lingua);
  const grupo = new Group();
  grupo.add(sombra, corpo, peca, ...ecos, cabeca);
  // A forma muda a cada quadro: a caixa que o three guardaria para saber se está na tela nunca valeria.
  grupo.traverse((o) => { o.frustumCulled = false; });
  return { grupo, corpo, mostrarAvesso, peca, ecos, solto, sombra, cabeca, olhos, lingua, aneis };
}
