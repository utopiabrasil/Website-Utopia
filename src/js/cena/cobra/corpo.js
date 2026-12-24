// A malha da cobra: corpo em anéis, cabeça, olhos, língua e sombra. A forma de cada quadro vem de molda.js.
import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Group, Mesh, MeshBasicMaterial, NotEqualStencilFunc,
  ReplaceStencilOp, SphereGeometry,
} from 'three';
import { respirar } from '../folga.js';
import { criarCranio } from './cranio.js';
import { criarFace, porFace } from './face.js';
import { pecaInteira } from './peca.js';
import { criarVerniz, pintar, sombrear } from './pele.js';
import { CABECA } from './rolo.js';
import { LADOS } from './secao.js';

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
  [['position', 3], ['normal', 3]].forEach(([nome, itens]) => {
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

/** Onde cada ponto fica na pele: [quanto de escama, quanto do corpo já passou desde o rabo, cosseno e seno em volta]. Não muda. */
function vestir(tubo, aneis) {
  const pele = new Float32Array(aneis * LADOS * 4);
  for (let o = 0; o < aneis * LADOS; o += 1) {
    const angulo = ((o % LADOS) / LADOS) * Math.PI * 2;
    pele.set([1, 1 - Math.floor(o / LADOS) / (aneis - 1), Math.cos(angulo), Math.sin(angulo)], o * 4);
  }
  return tubo.setAttribute('aPele', new BufferAttribute(pele, 4));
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

/** Peça solta (cabeça, olho, língua), com a face do corpo: tem cor cheia. */
function solta(geometria) {
  const n = geometria.attributes.position.count;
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
  return new Mesh(solta(geometria), material);
}

/** Meias medidas do olho, em grossuras do corpo. */
export const OLHO = [0.15, 0.115, 0.11];

/** Olho de cobra: pupila em fenda virada para fora e para cima, e um aro escuro em volta da íris. */
function iris(lado) {
  const bola = solta(new SphereGeometry(1, 20, 14));
  const { position, aFace } = bola.attributes;
  const fora = [0.12, lado * 0.62, 0.77];
  for (let o = 0; o < position.count; o += 1) {
    const [x, y, z] = [position.getX(o), position.getY(o), position.getZ(o)];
    const olhando = x * fora[0] + y * fora[1] + z * fora[2];
    porFace(aFace.array, o, olhando < 0.45 || (olhando > 0.6 && Math.abs(x) < 0.2) ? 0.04 : 1, 0);
  }
  return bola;
}

function criarOlhos(uniformes) {
  const material = pintar(criarVerniz({ roughness: 0.12, clearcoatRoughness: 0.02 }), uniformes, [0x040504, 0x00ff41]);
  return [1, -1].map((lado) => {
    const olho = new Mesh(iris(lado), material);
    olho.position.set(-0.31 * CABECA, lado * 0.305, 0.2);
    olho.scale.set(...OLHO);
    olho.rotation.z = -lado * 0.3;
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

/** Uma peça por vez, com a página livre entre elas: juntas elas prendem a tela de um celular. */
export async function criarCobra(uniformes, celular) {
  const aneis = celular ? ANEIS.celular : ANEIS.computador;
  const pele = pintar(criarVerniz({ emissive: 0x00471a }), uniformes, VERDE_E_PRETO);
  const tubo = vestir(criarTubo(aneis), aneis);
  const { corpo, mostrarAvesso } = criarCorpo(tubo, pele);
  const { ecos, solto } = criarEcos(tubo, aneis);
  await respirar();
  const peca = new Mesh(pecaInteira(), pele);
  await respirar();
  const sombra = criarSombra(tubo, uniformes);
  const olhos = criarOlhos(uniformes);
  const lingua = criarLingua(uniformes);
  const cabeca = new Group();
  cabeca.add(new Mesh(solta(criarCranio()), pele), ...olhos, lingua);
  const grupo = new Group();
  grupo.add(sombra, corpo, peca, ...ecos, cabeca);
  // A forma muda a cada quadro: a caixa que o three guardaria para saber se está na tela nunca valeria.
  grupo.traverse((o) => { o.frustumCulled = false; });
  return { grupo, corpo, mostrarAvesso, peca, ecos, solto, sombra, cabeca, olhos, lingua, aneis };
}
