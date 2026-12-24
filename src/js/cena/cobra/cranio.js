// A cabeça: focinho arredondado, mandíbula larga, sobrancelhas, narinas e a linha da boca. Em grossuras do corpo,
// com x da nuca (-CABECA) ao focinho (0), y para o lado e z para quem olha.
import { BufferAttribute, BufferGeometry } from 'three';
import { criarFace, porFace } from './face.js';
import { CABECA } from './rolo.js';

export const ANEIS_DA_CABECA = 34;
const LADOS_DA_CABECA = 28;

// Da nuca (0) ao focinho (1): meia largura e altura de cima. A nuca cabe dentro do fim do corpo.
const PERFIL = [
  [0, 0.27, 0.19], [0.14, 0.35, 0.25], [0.3, 0.47, 0.29], [0.45, 0.54, 0.3], [0.58, 0.5, 0.28], [0.7, 0.4, 0.26],
  [0.82, 0.31, 0.21], [0.91, 0.25, 0.17], [0.965, 0.17, 0.125], [0.992, 0.09, 0.07], [1, 0.012, 0.012],
];

const limita = (v) => Math.max(0, Math.min(1, v));
const sino = (v, meio, largo) => Math.exp(-(((v - meio) / largo) ** 2));

/** Largura e altura em `t`, por uma curva que passa pelos pontos do perfil sem quina. */
function perfilEm(t) {
  const i = Math.max(0, PERFIL.findIndex(([v]) => v >= t) - 1);
  const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((d) => PERFIL[Math.max(0, Math.min(PERFIL.length - 1, i + d))]);
  const k = (t - p1[0]) / (p2[0] - p1[0]);
  return [1, 2].map((c) => {
    const [a, b] = [(p2[c] - p0[c]) / 2, (p3[c] - p1[c]) / 2];
    const [k2, k3] = [k * k, k * k * k];
    return Math.max(0.01, (2 * k3 - 3 * k2 + 1) * p1[c] + (k3 - 2 * k2 + k) * a + (-2 * k3 + 3 * k2) * p2[c] + (k3 - k2) * b);
  });
}

/** Ponto do lado `j` no anel `t`, com o tom: a boca e as narinas são mais escuras e um pouco fundas. */
function ponto(t, j) {
  const angulo = (j / LADOS_DA_CABECA) * Math.PI * 2;
  const [c, s] = [Math.cos(angulo), Math.sin(angulo)];
  const [largo, alto] = perfilEm(t);
  const potencia = (v) => Math.sign(v) * Math.abs(v) ** 0.92;
  const boca = sino(s, -0.16, 0.13) * limita((t - 0.3) / 0.12) * limita((0.985 - t) / 0.05);
  const sobrancelha = sino(t, 0.68, 0.09) * sino(Math.abs(c), 0.74, 0.17) * limita(s * 3);
  const narina = sino(t, 0.935, 0.022) * sino(Math.abs(c), 0.62, 0.13) * limita(s * 3);
  const fundo = 1 - 0.07 * boca - 0.1 * narina;
  return {
    x: (t - 1) * CABECA,
    y: potencia(c) * largo * fundo * (1 + 0.04 * sobrancelha),
    z: potencia(s) * alto * (s < 0 ? 0.72 : 1) * fundo + 0.045 * sobrancelha,
    tom: limita(1 - 0.92 * boca - 0.9 * narina),
    pele: [0.7, -t * CABECA, c, s],
  };
}

export function criarCranio() {
  // Mais anéis perto do focinho, onde a curva é mais fechada.
  const pontos = Array.from({ length: ANEIS_DA_CABECA }, (_, i) => {
    const k = i / (ANEIS_DA_CABECA - 1);
    const t = k * 0.6 + Math.sin((k * Math.PI) / 2) * 0.4;
    return Array.from({ length: LADOS_DA_CABECA }, (__, j) => ponto(t, j));
  }).flat();
  const lista = (valores, itens) => new BufferAttribute(new Float32Array(valores), itens);
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', lista(pontos.flatMap(({ x, y, z }) => [x, y, z]), 3));
  geometria.setIndex(Array.from({ length: ANEIS_DA_CABECA - 1 }, (_, i) => Array.from({ length: LADOS_DA_CABECA }, (__, j) => {
    const [a, b] = [i * LADOS_DA_CABECA + j, i * LADOS_DA_CABECA + ((j + 1) % LADOS_DA_CABECA)];
    const [c, d] = [a + LADOS_DA_CABECA, b + LADOS_DA_CABECA];
    return [a, b, c, b, d, c];
  }).flat()).flat());
  geometria.computeVertexNormals();
  const face = criarFace(pontos.length);
  pontos.forEach(({ tom }, o) => porFace(face, o, tom, 0));
  geometria.setAttribute('aFace', new BufferAttribute(face, 2, true));
  geometria.setAttribute('aTras', lista(pontos.map(() => 0), 1));
  geometria.setAttribute('aPele', lista(pontos.flatMap(({ pele }) => pele), 4));
  return geometria;
}
