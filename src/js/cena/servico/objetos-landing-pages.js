// Os objetos da página de Landing pages: o cartão de anúncio que se abre em uma página inteira, um arranjo por tela.
// `t` é o quanto a tela já avançou (0 a 1) e `tempo`, os segundos, para o que se mexe sozinho.
import { limita } from '../regras.js';
import { linha, peca } from '../cobra/pecas.js';
import { BRANCO, CINZA, GRAFITE, MUSGO, VERDE, bola, completar, cresce, grupo, passo, vira } from './formas.js';

export const QUANTAS = 16;

const mistura = (a, b, k) => a + (b - a) * k;

/** 1. O cartão do anúncio cresce e vira a página: chamada, texto e botão. */
const abre = (t) => {
  const k = passo(t, 0.12, 0.6);
  const alto = mistura(1.75, 3.75, k);
  const topo = mistura(0.85, 1.85, k);
  const desce = (dy) => topo - dy;
  return completar([
    peca(0, topo - alto / 2, -0.1, mistura(2.3, 2.75, k), alto, 0.2, BRANCO, 0.16),
    peca(0, desce(0.6), 0.1, mistura(2, 2.4, k), 0.9, 0.14, VERDE, 0.1),
    linha(-0.3, desce(1.3), 0.12, 1.5, GRAFITE),
    ...[
      linha(-0.1, desce(1.75), 0.12, 1.9), linha(-0.35, desce(2.08), 0.12, 1.4),
      peca(-0.62, desce(2.6), 0.1, 1.05, 0.55, 0.1, CINZA, 0.08), peca(0.62, desce(2.6), 0.1, 1.05, 0.55, 0.1, CINZA, 0.08),
      peca(0, desce(3.28), 0.2, 1.7, 0.46, 0.23, GRAFITE, 0.2),
      linha(0, desce(3.28), 0.34, 0.9, VERDE),
    ].map((p) => cresce(p, k)),
  ], QUANTAS);
};

/** 2. Sobre o verde: o clique custa uma moeda e a pessoa vai embora. */
const saiu = (t) => {
  const toca = passo(t, 0.08, 0.2);
  const sai = passo(t, 0.4, 0.45);
  const x = mistura(0.55, 1.7, sai);
  const some = 1 - limita((sai - 0.6) / 0.4) * 0.45;
  return completar([
    peca(-0.75, 0.1, -0.2, 2.25, 3.2, 0.2, BRANCO, 0.14),
    peca(-0.75, 0.95, 0, 1.8, 0.7, 0.12, CINZA, 0.08),
    linha(-0.95, 0.25, 0, 1.4, GRAFITE), linha(-1.1, -0.1, 0, 1.1, CINZA),
    peca(-0.75, -0.85, 0, 1.5, 0.46, 0.23, GRAFITE, 0.16),
    bola(-0.75, -0.85, 0.18, 0.5 * Math.sin(Math.PI * toca), MUSGO, 0.06),
    cresce(bola(0.7 + 0.5 * toca, 1.25 + 0.5 * toca, 0.2, 0.72, GRAFITE, 0.16), toca),
    cresce(bola(0.7 + 0.5 * toca, 1.25 + 0.5 * toca, 0.34, 0.4, VERDE, 0.08), toca),
    ...[bola(x, -0.35, 0.5, 0.55, GRAFITE, 0.3), peca(x, -0.95, 0.4, 0.9, 0.5, 0.25, GRAFITE, 0.3)].map((p) => cresce(p, some)),
    ...[
      peca(1.25, -1.65, 0.2, 1.15, 0.16, 0.08, GRAFITE, 0.1),
      vira(peca(1.64, -1.5, 0.2, 0.55, 0.16, 0.08, GRAFITE, 0.1), -0.7),
      vira(peca(1.64, -1.8, 0.2, 0.55, 0.16, 0.08, GRAFITE, 0.1), 0.7),
    ].map((p) => cresce(p, sai)),
  ], QUANTAS);
};

/** 3. A página é escrita linha por linha, a partir do que se vende. */
const escreve = (t) => {
  const larguras = [1.55, 2, 1.8, 2.05, 1.3];
  const quanto = larguras.map((_, i) => passo(t, 0.05 + i * 0.16, 0.16));
  const atual = Math.max(0, quanto.findIndex((q) => q < 1) === -1 ? 4 : quanto.findIndex((q) => q < 1));
  const yDe = (i) => 0.72 - i * 0.48;
  const ponta = [-1.3 + larguras[atual] * quanto[atual], yDe(atual)];
  return completar([
    peca(-0.2, -0.15, -0.2, 2.75, 3.5, 0.18, BRANCO, 0.16),
    peca(-0.85, 1.3, 0, 1.05, 0.42, 0.21, VERDE, 0.14),
    bola(-1.14, 1.3, 0.12, 0.14, GRAFITE, 0.04),
    ...larguras.map((l, i) => peca(-1.3 + (l * quanto[i]) / 2, yDe(i), 0.02, l * quanto[i], i ? 0.13 : 0.24, i ? 0.065 : 0.1, i ? CINZA : GRAFITE, 0.06)),
    ...grupo(ponta[0] + 0.55, ponta[1] + 0.55, Math.PI / 4, [
      peca(0, 0, 0.45, 1.25, 0.32, 0.08, VERDE, 0.24),
      peca(-0.72, 0, 0.45, 0.24, 0.2, 0.08, GRAFITE, 0.2),
      peca(0.72, 0, 0.45, 0.24, 0.32, 0.08, MUSGO, 0.24),
    ]),
  ], QUANTAS);
};

/** 4. O desenho largo se arruma na coluna estreita e o dedo alcança o botão. */
const estreita = (t, tempo) => {
  const k = passo(t, 0.15, 0.5);
  const toque = passo(t, 0.72, 0.18);
  const blocos = [[-1.18, VERDE], [0, CINZA], [1.18, CINZA]].map(([x, cor], i) => peca(
    x * (1 - k), mistura(0.05, 0.75 - i * 0.82, k), 0.05, mistura(1.02, 1.6, k), mistura(1.15, 0.66, k), 0.12, cor, 0.1,
  ));
  return completar([
    peca(0, -0.05, -0.2, mistura(3.95, 2.15, k), mistura(2.55, 3.85, k), 0.34, BRANCO, 0.18),
    peca(0, mistura(0.95, 1.45, k), 0.05, mistura(3.4, 1.6, k), 0.2, 0.1, GRAFITE, 0.06),
    ...blocos,
    peca(0, mistura(-0.95, -1.55, k), 0.08, mistura(1.2, 1.6, k), 0.42, 0.21, GRAFITE, 0.14),
    cresce(bola(0.62, -1.68, 0.5, 0.62 - 0.08 * Math.sin(tempo * 4), VERDE, 0.14), toque),
  ], QUANTAS);
};

/** 5. Os cliques caem pelos degraus: dá para ver até onde cada um chega. */
const funil = (t, tempo) => {
  const degraus = [3.5, 2.6, 1.7, 0.9];
  const yDe = (i) => 0.75 - i * 0.75;
  const gotas = Array.from({ length: 8 }, (_, i) => {
    const fim = [3, 0, 1, 3, 2, 1, 0, 2][i];
    const u = ((tempo * 0.3 + i / 8) % 1);
    const y = mistura(1.85, yDe(fim) + 0.27, limita(u / 0.75));
    const some = limita((1 - u) / 0.12) * limita(u / 0.08);
    const meia = degraus[fim] / 2 - 0.2;
    return cresce(bola([-0.62, 0.95, -0.85, 0.1, 0.55, -0.4, 1, -0.15][i] * Math.min(1, meia / 1), y, 0.4, 0.3, VERDE, 0.12), some);
  });
  return completar([
    ...degraus.map((l, i) => cresce(peca(0, yDe(i), 0, l, 0.24, 0.12, i === 3 ? VERDE : CINZA, 0.2), passo(t, i * 0.1, 0.2))),
    ...gotas,
  ], QUANTAS);
};

/** 6. Sobre o branco: o resultado sobe e desce com a oferta, o anúncio e o público. */
const depende = (t, tempo) => {
  const k = passo(t, 0.05, 0.4);
  const nivel = [0, 1, 2].map((i) => 0.5 + 0.38 * k * Math.sin(tempo * (0.9 + i * 0.25) + i * 2.1 + t * 3));
  const media = (nivel[0] + nivel[1] + nivel[2]) / 3;
  const alto = 0.25 + 2.5 * media;
  return completar([
    ...[-1.55, -0.65, 0.25].flatMap((x, i) => [
      peca(x, 0.35, -0.1, 0.14, 2.6, 0.07, GRAFITE, 0.1),
      bola(x, -0.8 + 2.3 * nivel[i], 0.2, 0.52, VERDE, 0.2),
    ]),
    peca(-1.55, -1.5, 0, 0.5, 0.34, 0.17, GRAFITE, 0.14),
    peca(-0.65, -1.5, 0, 0.56, 0.42, 0.08, GRAFITE, 0.14),
    bola(0.25, -1.38, 0, 0.26, GRAFITE, 0.14), peca(0.25, -1.66, 0, 0.5, 0.24, 0.12, GRAFITE, 0.14),
    peca(1.45, -1.55 + alto / 2, 0, 0.72, alto, 0.18, MUSGO, 0.3),
    peca(1.45, -1.72, 0, 1.05, 0.14, 0.07, GRAFITE, 0.2),
  ], QUANTAS);
};

export const CENAS = [abre, saiu, escreve, estreita, funil, depende];
