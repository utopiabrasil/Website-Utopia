// Os objetos da página de Integração: duas caixas ligadas por um trilho, com uma ficha passando, um arranjo por tela.
// `t` é o quanto a tela já avançou (0 a 1) e `tempo`, os segundos, para o que se mexe sozinho.
import { limita } from '../regras.js';
import { linha, peca } from '../cobra/pecas.js';
import { BRANCO, CINZA, GRAFITE, MUSGO, VERDE, bola, certo, completar, cresce, passo, vira } from './formas.js';

export const QUANTAS = 18;

const mistura = (a, b, k) => a + (b - a) * k;

/** 1. O trilho em S: a ficha vai de um programa ao outro, e volta. */
const trilho = (t, tempo) => {
  const u = (0.5 - 0.5 * Math.cos(tempo * 1.3 + Math.PI / 2)) * 3.4;
  const [x, y] = u < 0.7 ? [-0.7 + u, 0.95] : u < 2.7 ? [0, 0.95 - (u - 0.7) * 0.95] : [u - 2.7, -0.95];
  const caixa = (cx, cy, topo) => [
    peca(cx, cy, 0, 1.45, 1.5, 0.22, GRAFITE, 0.3),
    peca(cx, cy + 0.45, 0.2, 1.05, 0.2, 0.1, topo, 0.06),
    linha(cx, cy + 0.02, 0.2, 0.95), linha(cx - 0.14, cy - 0.34, 0.2, 0.67),
  ];
  return completar([
    peca(-0.35, 0.95, -0.15, 0.84, 0.14, 0.07, CINZA, 0.1),
    peca(0, 0, -0.15, 0.14, 2.04, 0.07, CINZA, 0.1),
    peca(0.35, -0.95, -0.15, 0.84, 0.14, 0.07, CINZA, 0.1),
    ...caixa(-1.4, 0.95, BRANCO), ...caixa(1.4, -0.95, VERDE),
    peca(x, y, 0.45, 0.5, 0.5, 0.16, VERDE, 0.24),
  ], QUANTAS);
};

/** 2. Sobre o verde: o mesmo cliente é digitado em um cadastro e depois no outro. */
const digita = (t, tempo) => {
  const tecla = Math.floor(tempo * 6) % 8;
  const cadastro = (x, k) => [
    peca(x, 0.75, 0, 1.75, 1.9, 0.18, BRANCO, 0.14),
    cresce(bola(x, 1.22, 0.14, 0.5, GRAFITE, 0.08), k),
    cresce(linha(x, 0.64, 0.14, 1.25, GRAFITE), k), cresce(linha(x - 0.18, 0.28, 0.14, 0.9, CINZA), k),
  ];
  return completar([
    ...cadastro(-1.05, passo(t, 0.05, 0.3)), ...cadastro(1.05, passo(t, 0.5, 0.3)),
    peca(0, -1.2, -0.1, 3.35, 1.3, 0.26, GRAFITE, 0.2),
    ...Array.from({ length: 8 }, (_, i) => peca(
      -1.14 + (i % 4) * 0.76, i < 4 ? -0.93 : -1.47, i === tecla ? 0.06 : 0.16, 0.6, 0.38, 0.1, i === tecla ? VERDE : BRANCO, 0.14,
    )),
  ], QUANTAS);
};

/** 3. No meio a ligação; em volta, vendas, pagamento, estoque, financeiro e mensagens. */
const roda = (t) => {
  const pontos = [90, 18, -54, -126, 162].map((g) => [Math.cos((g * Math.PI) / 180) * 1.6, Math.sin((g * Math.PI) / 180) * 1.5 - 0.1, g]);
  const icones = [
    (x, y) => [peca(x, y - 0.05, 0.25, 0.46, 0.38, 0.08, BRANCO, 0.08)],
    (x, y) => [peca(x, y, 0.25, 0.58, 0.38, 0.07, BRANCO, 0.08)],
    (x, y) => [peca(x, y, 0.25, 0.42, 0.42, 0.05, BRANCO, 0.08)],
    (x, y) => [bola(x, y, 0.25, 0.46, BRANCO, 0.08)],
    (x, y) => [peca(x, y, 0.25, 0.56, 0.42, 0.18, BRANCO, 0.08)],
  ];
  return completar([
    ...pontos.flatMap(([x, y], i) => {
      const k = passo(t, i * 0.13, 0.3);
      const [dx, dy] = [x, y + 0.1];
      return [
        vira(peca((dx * k) / 2, (dy * k) / 2 - 0.1, -0.2, Math.hypot(dx, dy) * k, 0.13, 0.065, VERDE, 0.08), Math.atan2(dy, dx)),
        cresce(peca(x, y, 0, 0.98, 0.98, 0.24, GRAFITE, 0.24), k),
        ...icones[i](x, y).map((p) => cresce(p, k)),
      ];
    }),
    bola(0, -0.1, 0.15, 1.05, VERDE, 0.24),
    ...certo(0, -0.1, 0.4, 0.62, GRAFITE),
  ], QUANTAS);
};

/** 4. A ficha redonda passa pelo ajuste e chega no formato do encaixe. */
const formato = (t) => {
  const vai = passo(t, 0.05, 0.8);
  const x = mistura(-1.65, 1.42, vai);
  const vira4 = limita((x + 0.35) / 0.7);
  return completar([
    peca(-0.1, 0, -0.35, 3.5, 0.12, 0.06, CINZA, 0.1),
    peca(1.42, 0, -0.2, 1.3, 1.3, 0.2, CINZA, 0.12),
    peca(1.42, 0, -0.1, 0.96, 0.96, 0.14, GRAFITE, 0.08),
    peca(x, 0, 0.05, 0.78, 0.78, mistura(0.39, 0.1, vira4), VERDE, 0.2),
    peca(-0.1, 0, 0.35, 0.95, 2.05, 0.3, GRAFITE, 0.3),
    bola(-0.1, 0.55, 0.55, 0.3, BRANCO, 0.08),
    peca(-0.1, -0.55, 0.55, 0.3, 0.3, 0.05, BRANCO, 0.08),
  ], QUANTAS);
};

/** 5. O envio para na barreira e o sino avisa. */
const aviso = (t, tempo) => {
  const vai = passo(t, 0.05, 0.4);
  const toca = passo(t, 0.5, 0.2);
  const balanca = toca * 0.14 * Math.sin(tempo * 9);
  const bate = vai >= 1 ? 0.06 * Math.abs(Math.sin(tempo * 5)) : 0;
  return completar([
    peca(0, -1.15, -0.2, 3.9, 0.14, 0.07, CINZA, 0.1),
    peca(0.7, -1.15, 0.15, 0.24, 1.35, 0.12, BRANCO, 0.24),
    peca(mistura(-1.65, 0.24, vai) - bate, -1.15, 0.1, 0.56, 0.56, 0.16, toca > 0.5 ? MUSGO : VERDE, 0.24),
    vira(peca(balanca * 0.4, 0.75, 0.1, 1.2, 1.25, 0.56, VERDE, 0.34), balanca),
    vira(peca(balanca * -0.2, 0.18, 0.2, 1.7, 0.28, 0.14, VERDE, 0.36), balanca),
    bola(balanca * -1.4, -0.12, 0.15, 0.36, BRANCO, 0.2),
    bola(0, 1.52, 0, 0.34, VERDE, 0.12),
    ...[[-1.25, 1.05, 1], [1.25, 1.05, -1]].map(([x, y, s]) => cresce(vira(peca(x, y, 0.1, 0.52, 0.14, 0.07, BRANCO, 0.08), -0.6 * s), toca)),
    ...[[-1.35, 0.45], [1.35, 0.45]].map(([x, y]) => cresce(peca(x, y, 0.1, 0.55, 0.14, 0.07, BRANCO, 0.08), toca)),
  ], QUANTAS);
};

/** 6. Sobre o branco: nem todo plugue entra; cada sistema é conferido, um a um. */
const confere = (t) => {
  const chega = passo(t, 0.05, 0.3) - 0.35 * passo(t, 0.4, 0.15);
  const x = mistura(-1.5, -0.62, chega);
  return completar([
    peca(x - 0.2, 0.95, 0, 0.95, 1.15, 0.26, GRAFITE, 0.3),
    peca(x + 0.42, 1.18, -0.1, 0.45, 0.16, 0.08, CINZA, 0.1), peca(x + 0.42, 0.72, -0.1, 0.45, 0.16, 0.08, CINZA, 0.1),
    peca(1.05, 0.95, 0, 1.25, 1.35, 0.26, GRAFITE, 0.3),
    ...[[1.05, 1.28], [0.72, 0.72], [1.38, 0.72]].map(([bx, by]) => bola(bx, by, 0.22, 0.26, MUSGO, 0.06)),
    ...[-1.3, 0, 1.3].flatMap((sx, i) => {
      const k = passo(t, 0.4 + i * 0.18, 0.18);
      const marca = i === 2
        ? [peca(sx, -1.1, 0.3, 0.5, 0.14, 0.07, CINZA, 0.08)]
        : certo(sx, -1.1, 0.3, 0.66, VERDE);
      return [peca(sx, -1.1, 0, 1.08, 1.08, 0.24, GRAFITE, 0.24), ...marca.map((p) => cresce(p, k))];
    }),
  ], QUANTAS);
};

export const CENAS = [trilho, digita, roda, formato, aviso, confere];
