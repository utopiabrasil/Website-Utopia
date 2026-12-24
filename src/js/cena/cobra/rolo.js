// O rolo: três voltas em cada meia-lua, na forma do logo. Tudo em raios da meia-lua.
import { limita } from '../regras.js';

export const suave = (k) => k * k * (3 - 2 * k);

const CENTRO = 57.4 / 59.84 / 2;
const RETO = 5.27 / 59.84 / 2;
/** Largura do corpo, em raios do logo. */
export const GROSSURA = 0.315;
/** Comprimento da cabeça, em grossuras do corpo. */
export const CABECA = 1.62;
const [FORA, MEIO, DENTRO] = [0, 0.333, 0.666].map((recuo) => 1 - GROSSURA / 2 - recuo);
const JUNTOS = 0.008;

const esquerda = (r) => -CENTRO - RETO - r;
const direita = (r) => -CENTRO + RETO + r;

/** Volta da meia-lua de cima, da direita para a esquerda, com o trecho reto no topo. */
const arco = (r, n = 48, ate = Math.PI) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (i / n) * ate;
  return [-CENTRO + (a <= Math.PI / 2 ? RETO : -RETO) + r * Math.cos(a), r * Math.sin(a)];
});
/** Dobra na base, entre uma volta e a seguinte: passa um pouco da linha e o corte acerta. */
const dobra = (de, para) => Array.from({ length: 13 }, (_, i) => {
  const a = (i / 12) * Math.PI;
  return [de + ((para - de) * (1 - Math.cos(a))) / 2, -Math.sin(a) * 0.07];
});
/** Curva de quatro pontos, para as passagens. */
const curva = (q) => Array.from({ length: 33 }, (_, i) => {
  const t = i / 32;
  const u = 1 - t;
  const pesos = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1].map((eixo) => q.reduce((soma, p, j) => soma + p[eixo] * pesos[j], 0));
});
const inverte = (pontos) => [...pontos].reverse();
const gira = (pontos) => pontos.map(([x, y]) => [-x, -y]);

const nada = () => 0;
const sempre = (v) => () => v;

// Onde cada ponto fica no logo 3D (U-011): [raio, ângulo, sentido]. Cada volta é um terço cheio da meia-lua; as dobras viram a base reta.
const volta = (r, sentido, ate = Math.PI) => (k) => [r, sentido > 0 ? ate * k : ate * (1 - k), sentido];
const naBase = (de, para, angulo, sentido) => (k) => [de + ((para - de) * (1 - Math.cos(k * Math.PI))) / 2, angulo, sentido * (1 - 2 * k)];

/** O pescoço completa a volta do miolo; o trecho final fica dentro da cabeça. */
function pescocoNoLogo(pontos) {
  const andado = pontos.reduce((t, [x, y], i) => [...t, i ? t[i - 1] + Math.hypot(x - pontos[i - 1][0], y - pontos[i - 1][1]) : 0], []);
  const coberto = andado.at(-1) - GROSSURA * CABECA * 0.72;
  return (k) => [DENTRO, (Math.PI / 2) * (1 + Math.min(1, andado[Math.round(k * (pontos.length - 1))] / coberto)), 1];
}

/** Trechos do rabo (miolo de baixo) à cabeça (miolo de cima): pontos, meia-lua, altura, quanto afina e o lugar no logo 3D. */
function trechos() {
  const embaixo = [
    [inverte(arco(DENTRO)), volta(DENTRO, -1)],
    [dobra(direita(DENTRO), direita(MEIO)), naBase(DENTRO, MEIO, 0, -1)],
    [arco(MEIO), volta(MEIO, 1)],
    [dobra(esquerda(MEIO), esquerda(FORA)), naBase(MEIO, FORA, Math.PI, 1)],
    [inverte(arco(FORA)), volta(FORA, -1)],
  ].map(([pontos, noLogo]) => ({ pontos: gira(pontos), lado: sempre(-1), noLogo }));
  // Passa de uma meia-lua para a outra por baixo das voltas, e afina depois que a cabeça já passou.
  const [a, b] = [-direita(FORA), direita(FORA)];
  const passagem = {
    pontos: curva([[a, 0], [a, 0.24], [b, -0.24], [b, 0]]),
    lado: (t) => (t < 0.5 ? -1 : 1),
    noLogo: (t) => [FORA, 0, t < 0.5 ? -1 : 1],
    z: (t) => -(Math.max(0, Math.sin(t * Math.PI)) ** 0.3) * 0.26,
    fino: (t) => limita(Math.sin(t * Math.PI) * 4),
  };
  const miolo = arco(DENTRO, 24, Math.PI / 2);
  const emCima = [
    [arco(FORA), volta(FORA, 1)],
    [dobra(esquerda(FORA), esquerda(MEIO)), naBase(FORA, MEIO, Math.PI, 1)],
    [inverte(arco(MEIO)), volta(MEIO, -1)],
    [dobra(direita(MEIO), direita(DENTRO)), naBase(MEIO, DENTRO, 0, -1)],
    [miolo, volta(DENTRO, 1, Math.PI / 2)],
  ].map(([pontos, noLogo]) => ({ pontos, lado: sempre(1), noLogo }));
  // O pescoço sobe por cima das voltas e a cabeça descansa dentro da meia-lua.
  const subida = curva([miolo.at(-1), [-0.72, DENTRO], [-0.9, 0.2], [-0.92, 0.52]]);
  const pescoco = {
    pontos: subida,
    lado: sempre(1),
    noLogo: pescocoNoLogo(subida),
    z: (t) => suave(Math.min(1, t * 1.6)) * 0.3,
  };
  return [...embaixo, passagem, ...emCima, pescoco];
}

/** Cada ponto: x, y para cima, z para quem olha, de que meia-lua é (para o corte reto da base), quanto pode afinar e o lugar no logo 3D (br, ba, bs). */
export function rolo() {
  const saida = [];
  trechos().forEach(({ pontos, lado, noLogo, z = nada, fino = nada }, camada) => {
    pontos.forEach(([x, y], i) => {
      const k = i / (pontos.length - 1);
      const ultimo = saida.at(-1);
      if (ultimo && Math.hypot(ultimo.x - x, ultimo.y - y) < JUNTOS) return;
      const [br, ba, bs] = noLogo(k);
      saida.push({ x, y, z: (camada + 1) * 0.004 + z(k), lado: lado(k), fino: fino(k), br, ba, bs });
    });
  });
  return saida;
}
