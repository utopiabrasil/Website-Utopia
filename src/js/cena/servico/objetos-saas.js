// Os objetos da página de SaaS e BI: os blocos soltos de planilha que se encaixam em um painel, um arranjo por tela.
// `t` é o quanto a tela já avançou (0 a 1) e `tempo`, os segundos, para o que se mexe sozinho.
import { linha, peca } from '../cobra/pecas.js';
import { BRANCO, CINZA, GRAFITE, MUSGO, VERDE, bola, completar, cresce, grupo, passo, vira } from './formas.js';

export const QUANTAS = 18;

const mistura = (a, b, k) => a + (b - a) * k;

/** 1. As células soltas da planilha entram cada uma no seu lugar do painel. */
const encaixa = (t) => {
  // [x, y, largura, altura, cor] no painel, e [x, y, giro] soltas
  const blocos = [
    [-1.08, 0.82, 0.98, 0.7, BRANCO, -1.45, 1.7, 0.6], [0, 0.82, 0.98, 0.7, BRANCO, 0.25, 1.75, -0.4], [1.08, 0.82, 0.98, 0.7, VERDE, 1.5, 1.45, 0.3],
    [-1.3, -0.72, 0.34, 0.8, CINZA, -1.7, 0.35, -0.7], [-0.82, -0.57, 0.34, 1.1, CINZA, -0.6, -1.75, 0.9], [-0.34, -0.42, 0.34, 1.4, VERDE, -1.6, -1.3, 0.35],
    [0.92, -0.14, 1.3, 0.28, BRANCO, 1.55, 0.3, -0.5], [0.92, -0.6, 1.3, 0.28, CINZA, 1.4, -0.9, 0.55], [0.92, -1.06, 1.3, 0.28, CINZA, 0.6, -1.7, -0.3],
  ];
  return completar([
    cresce(peca(0, -0.02, -0.25, 3.55, 2.85, 0.22, GRAFITE, 0.16), passo(t, 0.05, 0.3)),
    ...blocos.map(([x, y, l, a, cor, sx, sy, giro], i) => {
      const k = passo(t, 0.12 + i * 0.05, 0.3);
      return vira(peca(mistura(sx, x, k), mistura(sy, y, k), 0.05, l, a, 0.09, cor, 0.14), giro * (1 - k));
    }),
    ...[-1.08, 0, 1.08].map((x) => cresce(linha(x, 0.82, 0.2, 0.55, GRAFITE), passo(t, 0.65, 0.2))),
  ], QUANTAS);
};

/** 2. Sobre o verde: três cópias do mesmo arquivo, cada uma diferente, cada uma com uma pessoa. */
const copias = (t) => {
  const afasta = passo(t, 0.1, 0.6);
  return completar([-1, 0, 1].flatMap((s, i) => {
    const x = s * mistura(0.45, 1.4, afasta);
    const giro = -s * 0.16 * afasta;
    return [
      ...grupo(x, 0.55 - Math.abs(s) * 0.2 * afasta, giro, [
        peca(0, 0, i * 0.2 - 0.2, 1.22, 1.75, 0.12, BRANCO, 0.12),
        peca(0, 0.56, i * 0.2 - 0.06, 0.94, 0.26, 0.06, GRAFITE, 0.06),
        linha(0, 0.1, i * 0.2 - 0.06, 0.94), linha(0, -0.56, i * 0.2 - 0.06, 0.94),
        peca([-0.24, 0.22, -0.02][i], [-0.22, -0.22, 0.32][i] - 0.01, i * 0.2 - 0.04, 0.42, 0.24, 0.06, MUSGO, 0.08),
      ]),
      cresce(bola(x, -1.35, 0.2, 0.66, GRAFITE, 0.24), afasta),
    ];
  }), QUANTAS);
};

/** 3. As telas seguem as etapas: o cartão anda da primeira coluna à última. */
const etapas = (t) => {
  const anda = passo(t, 0.1, 0.75);
  const x = mistura(-1.32, 1.32, anda);
  return completar([
    ...[-1.32, 0, 1.32].flatMap((cx, i) => [
      peca(cx, -0.1, -0.3, 1.18, 3.5, 0.2, GRAFITE, 0.14),
      linha(cx - 0.12, 1.3, -0.14, 0.62, [BRANCO, BRANCO, VERDE][i]),
    ]),
    peca(-1.32, -0.15, 0, 0.94, 0.62, 0.12, CINZA, 0.12), peca(-1.32, -0.92, 0, 0.94, 0.62, 0.12, CINZA, 0.12),
    peca(0, -0.92, 0, 0.94, 0.62, 0.12, CINZA, 0.12),
    peca(1.32, -0.92, 0, 0.94, 0.62, 0.12, CINZA, 0.12),
    peca(x, 0.62 + 0.3 * Math.sin(anda * Math.PI), 0.3, 1.04, 0.7, 0.14, VERDE, 0.2),
    linha(x - 0.08, 0.62 + 0.3 * Math.sin(anda * Math.PI), 0.46, 0.6, GRAFITE),
  ], QUANTAS);
};

/** 4. Vendas e pendências saem de lugares diferentes e caem no mesmo painel. */
const junta = (t, tempo) => {
  const chega = passo(t, 0.1, 0.45);
  const conta = passo(t, 0.45, 0.35);
  const fontes = [-1.35, 0, 1.35];
  return completar([
    ...fontes.map((x) => bola(x, 1.55, 0.1, 0.62, x ? BRANCO : VERDE, 0.2)),
    ...fontes.map((x, i) => {
      const u = (tempo * 0.6 + i / 3) % 1;
      return cresce(bola(x * (1 - u * 0.6), mistura(1.1, 0.25, u), 0.2, 0.24, VERDE, 0.1), chega * Math.sin(Math.PI * u));
    }),
    peca(0, -0.85, -0.2, 3.55, 2, 0.22, GRAFITE, 0.16),
    linha(-0.85, -0.2, 0, 1.3, BRANCO),
    peca(-1.5 + 1.25 * conta, -0.82, 0.02, 2.5 * conta, 0.42, 0.14, VERDE, 0.1),
    peca(1.04 + 0.27 * conta, -0.82, 0.02, 0.5 * conta, 0.42, 0.14, BRANCO, 0.1),
    ...[-1.05, 0, 1.05].map((x) => peca(x, -1.45, 0.02, 0.85, 0.32, 0.09, CINZA, 0.08)),
  ], QUANTAS);
};

/** 5. Primeiro o desenho em cinza, depois a mesma tela programada. */
const desenhaDepois = (t) => {
  const linhaX = mistura(-1.95, 1.95, passo(t, 0.15, 0.7));
  const tela = (x, y, z, l, a, r, pronta, d = 0.12) => peca(x, y, z, l, a, r, x < linhaX ? pronta : CINZA, d);
  return completar([
    peca(0, 0, -0.25, 3.6, 3.15, 0.24, GRAFITE, 0.16),
    tela(-0.75, 1.12, 0, 1.6, 0.26, 0.12, BRANCO, 0.08), tela(1.25, 1.12, 0, 0.5, 0.26, 0.12, VERDE, 0.08),
    tela(-0.82, 0.25, 0, 1.46, 0.98, 0.14, BRANCO), tela(0.82, 0.25, 0, 1.46, 0.98, 0.14, BRANCO),
    tela(-0.55, -0.62, 0, 2, 0.14, 0.07, BRANCO, 0.06), tela(-0.82, -0.95, 0, 1.46, 0.14, 0.07, BRANCO, 0.06),
    tela(0.82, -1.08, 0.05, 1.46, 0.46, 0.23, VERDE),
    peca(linhaX, 0, 0.3, 0.09, 3.55, 0.045, VERDE, 0.08),
  ], QUANTAS);
};

/** 6. Sobre o branco: o contrato é assinado e a chave do código tem dono. */
const contrato = (t) => {
  const assina = passo(t, 0.2, 0.35);
  const chave = passo(t, 0.58, 0.25);
  return completar([
    peca(-0.45, 0, -0.2, 2.55, 3.55, 0.18, GRAFITE, 0.16),
    vira(peca(-1.02, 1.3, 0, 0.36, 0.11, 0.055, VERDE, 0.08), 0.7), vira(peca(-1.02, 1.08, 0, 0.36, 0.11, 0.055, VERDE, 0.08), -0.7),
    vira(peca(-0.45, 1.19, 0, 0.56, 0.11, 0.055, VERDE, 0.08), 1.15),
    vira(peca(0.12, 1.3, 0, 0.36, 0.11, 0.055, VERDE, 0.08), -0.7), vira(peca(0.12, 1.08, 0, 0.36, 0.11, 0.055, VERDE, 0.08), 0.7),
    linha(-0.45, 0.5, 0, 1.85, BRANCO), linha(-0.65, 0.14, 0, 1.45), linha(-0.5, -0.22, 0, 1.75),
    linha(-0.45, -1.32, 0, 1.85),
    ...[[-1.02, -1.02, 0.9], [-0.66, -1.06, -0.8], [-0.24, -1.02, 0.45]].map(([x, y, giro], i) => (
      cresce(vira(peca(x, y, 0.04, 0.52, 0.11, 0.055, BRANCO, 0.06), giro), passo(assina, i * 0.3, 0.4))
    )),
    ...grupo(1.25 + 0.5 * (1 - chave), -0.55, -0.55, [
      bola(0, 0.55, 0.45, 0.95, VERDE, 0.2), bola(0, 0.55, 0.6, 0.36, GRAFITE, 0.06),
      peca(0, -0.35, 0.45, 0.26, 1.15, 0.1, VERDE, 0.2),
      peca(0.25, -0.62, 0.45, 0.36, 0.18, 0.06, VERDE, 0.2),
    ]).map((p) => cresce(p, chave)),
  ], QUANTAS);
};

export const CENAS = [encaixa, copias, etapas, junta, desenhaDepois, contrato];
