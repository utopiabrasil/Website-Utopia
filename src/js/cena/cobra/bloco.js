// O logo 3D feito com o corpo da cobra (U-011). Cada volta do rolo ocupa um terço da meia-lua; com o corte reto, as três
// voltas se juntam num bloco só. Contas puras, em raios da meia-lua, com y para cima.
import { limita } from '../regras.js';

export const CENTRO = 57.4 / 59.84 / 2;
export const RETO = 5.27 / 59.84 / 2;
/** Meia largura de uma volta, meia fundura do bloco e raio da borda. */
const MEIA_VOLTA = 0.333 / 2;
export const FUNDO = 0.31;
export const CHANFRO = 0.11;
/** De onde o logo parado é visto, em radianos. */
export const ANGULO = { x: 0.24, y: -0.6 };
/** A lateral é mais escura que a face. */
export const TOM_LADO = 0.45;

// Corte reto, na mesma ordem dos 20 pontos do corte redondo: através e fundura.
const ATRAVES = [1, 1, 1, 0.75, 0.4, 0, -0.4, -0.75, -1, -1, -1, -1, -1, -0.75, -0.4, 0, 0.4, 0.75, 1, 1];
const FUNDURA = [0, 0.65, 1, 1, 1, 1, 1, 1, 1, 0.65, 0, -0.65, -1, -1, -1, -1, -1, -1, -1, -0.65];
const NA_LATERAL = ATRAVES.map((_, j) => [0, 1, 9, 10, 11, 19].includes(j));

/** A face é plana, mas a luz a lê um pouco curva: o reflexo corre em faixa em vez de acender a face inteira de uma vez. */
const ABAULADO = 0.3;

/** Inclina a normal `n` pela distância (dx, dy) até o meio da meia-lua. A lateral não muda. */
export function abaular(n, dx, dy) {
  const peso = ABAULADO * Math.abs(n.nz);
  const x = n.nx + dx * peso;
  const y = n.ny + dy * peso;
  const m = Math.hypot(x, y, n.nz) || 1;
  n.nx = x / m;
  n.ny = y / m;
  n.nz /= m;
  return n;
}

/** Clara em cima à esquerda, mais funda embaixo. */
export const tomDaFace = (u, v) => 1 - 0.42 * limita(0.5 + u * 0.3 - v * 0.8);

/** Ponto `j` do anel, preso dentro da meia-lua: nada passa da base reta nem do arco de fora. */
function prenderNaMeiaLua(j, anel, ponto) {
  const { r, ux, uy, metade, sentido, ponta, reto: desvio } = anel;
  const a = ponta ? 0 : ATRAVES[j] * MEIA_VOLTA;
  const lado = -sentido * metade * a;
  let x = metade * (desvio + r * ux) + lado * ux;
  let y = metade * r * uy + lado * uy;
  if (metade * y < 0) y = 0;
  const dx = x + metade * CENTRO;
  let reto = Math.abs(dx) <= RETO ? 0 : dx - Math.sign(dx) * RETO;
  let raio = Math.sqrt(reto * reto + y * y);
  if (raio > 1) {
    x -= reto * (1 - 1 / raio);
    y /= raio;
    reto /= raio;
    raio = 1;
  }
  ponto.x = x;
  ponto.y = y;
  ponto.reto = reto;
  ponto.raio = raio;
}

/**
 * O que vale para o anel inteiro: raio, ângulo e sentido dentro da meia-lua `metade` (1 em cima, -1 embaixo).
 * `alisa`: a borda arredondada da base sai da malha e é pintada ponto a ponto na tela (pele.js). Só na entrada.
 */
export function prepararAnel(anel, { r, angulo, metade, sentido, ponta, alisa = false }) {
  anel.r = r;
  anel.ux = Math.cos(angulo);
  anel.uy = Math.sin(angulo);
  anel.reto = -CENTRO + (angulo <= Math.PI / 2 ? RETO : -RETO);
  anel.metade = metade;
  anel.sentido = sentido;
  anel.ponta = ponta;
  anel.alisa = alisa;
  return anel;
}

/** Ponto `j` do anel no logo 3D: posição, normal, tom e, na face que `alisa`, `base`: a distância até a base reta. `ponta` fecha a volta. */
export function noBloco(j, anel, saida) {
  prenderNaMeiaLua(j, anel, saida);
  const { ux, uy, metade, sentido, ponta, alisa } = anel;
  const { x, y, reto, raio } = saida;
  const fundura = ponta ? 0 : FUNDURA[j];
  const daBase = metade * y;
  const doArco = 1 - raio;
  const d = Math.min(daBase, doArco);
  const naFrente = alisa && fundura > 0;
  const noArco = (naFrente || doArco < daBase) && raio > 1e-4;
  const [ox, oy] = [noArco ? reto / raio : 0, noArco ? y / raio : -metade];
  // A posição é sempre chanfrada, também na base: sem isso aparece um degrau na parede.
  const chanfro = Math.max(0, 1 - d / CHANFRO);
  saida.z = fundura * (FUNDO - CHANFRO + CHANFRO * Math.sqrt(1 - chanfro * chanfro));
  const naLateral = NA_LATERAL[j];
  saida.base = naFrente && !naLateral ? daBase : 1;
  if (naLateral && !ponta && d >= CHANFRO) {
    const lado = -sentido * metade * ATRAVES[j];
    saida.nx = lado * ux;
    saida.ny = lado * uy;
    saida.nz = 0;
  } else if (naLateral || ponta) {
    saida.nx = ox;
    saida.ny = oy;
    saida.nz = 0;
  } else {
    const s = naFrente ? Math.max(0, 1 - doArco / CHANFRO) : chanfro;
    saida.nx = ox * s;
    saida.ny = oy * s;
    saida.nz = Math.sqrt(1 - s * s) * Math.sign(fundura);
  }
  saida.tom = naLateral && d < CHANFRO ? TOM_LADO : tomDaFace(metade * x + CENTRO, metade * y - 0.5);
  return abaular(saida, x + metade * CENTRO, y - metade * 0.5);
}
