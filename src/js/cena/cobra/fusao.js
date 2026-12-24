// Leva um anel já moldado de volta ao bloco do logo 3D, e vira o conjunto de lado (U-011). Só roda na entrada e no fecho.
import { ANGULO, noBloco, prepararAnel } from './bloco.js';
import { porFace } from './face.js';

/** Pose do logo 3D no quadro: meio, tamanho e giro (Euler x, y). Tudo em unidades da cena. */
export function poseDoLogo({ lugar, angulo, balanco }, { R }, { desloca, largura, altura, u, celular }) {
  const [gx, gy] = [ANGULO.x * angulo + (balanco?.x ?? 0), ANGULO.y * angulo + (balanco?.y ?? 0)];
  const [cx, sx] = [Math.cos(gx), Math.sin(gx)];
  const [cy, sy] = [Math.cos(gy), Math.sin(gy)];
  return {
    x: (lugar.cx - largura / 2) * u,
    y: (altura / 2 - (lugar.cy - desloca)) * u,
    raio: R * u,
    virado: angulo > 0,
    giro: [cy, 0, sy, sx * sy, cx, -sx * cy, -cx * sy, sx, cx * cy],
    // De lado ela ocupa mais: recua e sobe um pouco, para não passar da borda nem encostar no título.
    escala: 1 - 0.09 * angulo,
    desvioX: -(celular ? 0.26 : 0.15) * angulo * R * u,
    desvioY: 0.06 * angulo * R * u,
  };
}

/** Leva o vetor (x, y, z) pelo giro da pose. */
export function girar({ giro: g }, x, y, z, saida) {
  saida.x = g[0] * x + g[1] * y + g[2] * z;
  saida.y = g[3] * x + g[4] * y + g[5] * z;
  saida.z = g[6] * x + g[7] * y + g[8] * z;
  return saida;
}

const anel = {};
const ponto = {};
const girado = {};

function juntarNoBloco({ posicao, normal, face }, o, j, m, pose) {
  const p = o * 3;
  noBloco(j, anel, ponto);
  const n = 1 - m;
  posicao[p] = (pose.x + ponto.x * pose.raio) * n + posicao[p] * m;
  posicao[p + 1] = (pose.y + ponto.y * pose.raio) * n + posicao[p + 1] * m;
  posicao[p + 2] = ponto.z * pose.raio * n + posicao[p + 2] * m;
  const nx = ponto.nx * n + normal[p] * m;
  const ny = ponto.ny * n + normal[p + 1] * m;
  const nz = ponto.nz * n + normal[p + 2] * m;
  const tamanho = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  normal[p] = nx / tamanho;
  normal[p + 1] = ny / tamanho;
  normal[p + 2] = nz / tamanho;
  porFace(face, o, ponto.tom * n + m, anel.metade * (1 - Math.min(1, ponto.base)) * n);
}

function virar({ posicao, normal }, p, pose) {
  girar(pose, posicao[p] - pose.x, posicao[p + 1] - pose.y, posicao[p + 2], girado);
  posicao[p] = pose.x + girado.x * pose.escala + pose.desvioX;
  posicao[p + 1] = pose.y + girado.y * pose.escala + pose.desvioY;
  posicao[p + 2] = girado.z * pose.escala;
  girar(pose, normal[p], normal[p + 1], normal[p + 2], girado);
  normal[p] = girado.x;
  normal[p + 1] = girado.y;
  normal[p + 2] = girado.z;
}

/** Os dois anéis de cada ponta fecham o bloco: um ponto e a seção inteira, no mesmo ângulo. */
function anguloNoLogo(i, aneis, { ba, bs }) {
  if (i <= 1) return bs > 0 ? 0 : Math.PI;
  return i >= aneis - 2 ? Math.PI : ba;
}

/** `m`: quanto o anel `i` já é cobra. `lugar` é o ponto do caminho. */
export function fundirAnel(destino, i, { aneis, lados, m, lugar, pose, alisa }) {
  if (m < 1) {
    prepararAnel(anel, {
      r: lugar.br, angulo: anguloNoLogo(i, aneis, lugar), metade: lugar.lado, sentido: lugar.bs, ponta: i === 0 || i === aneis - 1,
      alisa,
    });
  }
  for (let j = 0; j < lados; j += 1) {
    const o = i * lados + j;
    if (m < 1) juntarNoBloco(destino, o, j, m, pose);
    else porFace(destino.face, o, 1, 0);
    if (pose.virado) virar(destino, o * 3, pose);
  }
}
