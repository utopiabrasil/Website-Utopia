// O rolo: três voltas em cada meia-lua, na forma do logo. Tudo em raios da meia-lua.
import { limita } from '../regras.js';

export const suave = (k) => k * k * (3 - 2 * k);

const CENTRO = 57.4 / 59.84 / 2;
const RETO = 5.27 / 59.84 / 2;
/** Enrolada, ela é desenhada menor, para ficar do tamanho do logo: na troca de um pelo outro nada cresce. */
export const ESCALA = 0.84;
/** Largura do corpo no desenho do rolo, antes da escala. */
const CORPO = 0.315;
/** Largura do corpo, em raios do logo. */
export const GROSSURA = CORPO * ESCALA;
/** Comprimento da cabeça, em grossuras do corpo. */
export const CABECA = 1.62;
/** A meia-lua de cima sobe e a de baixo desce para as curvas caberem inteiras, sem cruzar as da outra. No logo 3D elas se juntam. */
export const SOBE = 0.33;
/** Meia altura do rolo na tela, em raios do logo (a do logo é 1). */
export const MEIA_ALTURA = (1 + SOBE) * ESCALA;
const [FORA, MEIO, DENTRO] = [0, 0.333, 0.666].map((recuo) => 1 - CORPO / 2 - recuo);
const JUNTOS = 0.008;

const esquerda = (r) => -CENTRO - RETO - r;
const direita = (r) => -CENTRO + RETO + r;

/** Volta da meia-lua de cima, da direita para a esquerda, com o trecho reto no topo. */
const arco = (r, n = 48, ate = Math.PI) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (i / n) * ate;
  return [-CENTRO + (a <= Math.PI / 2 ? RETO : -RETO) + r * Math.cos(a), r * Math.sin(a)];
});
/** Curva em U entre uma volta e a seguinte: meio círculo abaixo da base, sem corte. No logo 3D ela vira a base reta. */
const dobra = (de, para) => Array.from({ length: 17 }, (_, i) => {
  const a = (i / 16) * Math.PI;
  return [de + ((para - de) * (1 - Math.cos(a))) / 2, (-Math.sin(a) * Math.abs(para - de)) / 2];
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
const erguer = (pontos, h) => pontos.map(([x, y]) => [x, y + h]);

const nada = () => 0;
const sempre = (v) => () => v;
/** A passagem vai por trás das curvas. A descida começa já no fim da volta de fora, para não fazer degrau. */
const FUNDA = 0.26;
const DESCIDA = 0.22;
/** Parte e chega sem quina nenhuma: com `suave` o reflexo quebrava onde a descida começava. */
const macio = (k) => k * k * k * (k * (k * 6 - 15) + 10);
const descida = (k) => -macio(limita(k)) * DESCIDA;

// Onde cada ponto fica no logo 3D (U-011): [raio, ângulo, sentido]. Cada volta é um terço cheio da meia-lua; as dobras viram a base reta.
const volta = (r, sentido, ate = Math.PI) => (k) => [r, sentido > 0 ? ate * k : ate * (1 - k), sentido];
const naBase = (de, para, angulo, sentido) => (k) => [de + ((para - de) * (1 - Math.cos(k * Math.PI))) / 2, angulo, sentido * (1 - 2 * k)];

/** O pescoço completa a volta do miolo; o trecho final fica dentro da cabeça. */
function pescocoNoLogo(pontos) {
  const andado = pontos.reduce((t, [x, y], i) => [...t, i ? t[i - 1] + Math.hypot(x - pontos[i - 1][0], y - pontos[i - 1][1]) : 0], []);
  const coberto = andado.at(-1) - CORPO * CABECA * 0.72;
  return (k) => [DENTRO, (Math.PI / 2) * (1 + Math.min(1, andado[Math.round(k * (pontos.length - 1))] / coberto)), 1];
}

/** Trechos do rabo (miolo de baixo) à cabeça (miolo de cima): pontos, meia-lua, altura, quanto afina e o lugar no logo 3D. */
function trechos() {
  const embaixo = [
    [inverte(arco(DENTRO)), volta(DENTRO, -1)],
    [dobra(direita(DENTRO), direita(MEIO)), naBase(DENTRO, MEIO, 0, -1)],
    [arco(MEIO), volta(MEIO, 1)],
    [dobra(esquerda(MEIO), esquerda(FORA)), naBase(MEIO, FORA, Math.PI, 1)],
    [inverte(arco(FORA)), volta(FORA, -1), (t) => descida((t - 0.15) / 0.85)],
  ].map(([pontos, noLogo, z]) => ({ pontos: erguer(gira(pontos), -SOBE), lado: sempre(-1), noLogo, z }));
  // Passa de uma meia-lua para a outra por baixo das curvas, e afina de leve, sem degrau, depois que a cabeça já passou.
  const [a, b] = [-direita(FORA), direita(FORA)];
  const passagem = {
    pontos: curva([[a, -SOBE], [a, 0.12], [b, -0.12], [b, SOBE]]),
    lado: (t) => (t < 0.5 ? -1 : 1),
    noLogo: (t) => [FORA, 0, t < 0.5 ? -1 : 1],
    z: (t) => -DESCIDA - suave(limita(Math.sin(t * Math.PI))) * (FUNDA - DESCIDA),
    fino: (t) => suave(limita(Math.sin(t * Math.PI))) * 0.12,
  };
  const miolo = arco(DENTRO, 24, Math.PI / 2);
  const emCima = [
    [arco(FORA), volta(FORA, 1), (t) => descida((0.85 - t) / 0.85)],
    [dobra(esquerda(FORA), esquerda(MEIO)), naBase(FORA, MEIO, Math.PI, 1)],
    [inverte(arco(MEIO)), volta(MEIO, -1)],
    [dobra(direita(MEIO), direita(DENTRO)), naBase(MEIO, DENTRO, 0, -1)],
    [miolo, volta(DENTRO, 1, Math.PI / 2)],
  ].map(([pontos, noLogo, z]) => ({ pontos: erguer(pontos, SOBE), lado: sempre(1), noLogo, z }));
  // O pescoço sobe por cima das voltas e a cabeça deita na do meio. A curva é aberta: a cabeça é reta e sairia dobrada do pescoço.
  const subida = curva(erguer([miolo.at(-1), [-0.7, DENTRO], [-0.88, 0.2], [-1.03, 0.32]], SOBE));
  const pescoco = {
    pontos: subida,
    lado: sempre(1),
    noLogo: pescocoNoLogo(subida),
    z: (t) => suave(Math.min(1, t * 1.6)) * 0.3,
  };
  return [...embaixo, passagem, ...emCima, pescoco];
}

/** Cada ponto: x, y para cima, z para quem olha, de que meia-lua é (para o logo 3D), quanto pode afinar e o lugar no logo 3D (br, ba, bs). */
export function rolo() {
  const saida = [];
  trechos().forEach(({ pontos, lado, noLogo, z = nada, fino = nada }, camada) => {
    pontos.forEach(([x, y], i) => {
      const k = i / (pontos.length - 1);
      const ultimo = saida.at(-1);
      if (ultimo && Math.hypot(ultimo.x / ESCALA - x, ultimo.y / ESCALA - y) < JUNTOS) return;
      const [br, ba, bs] = noLogo(k);
      saida.push({ x: x * ESCALA, y: y * ESCALA, z: ((camada + 1) * 0.004 + z(k)) * ESCALA, lado: lado(k), fino: fino(k), br, ba, bs });
    });
  });
  return saida;
}
