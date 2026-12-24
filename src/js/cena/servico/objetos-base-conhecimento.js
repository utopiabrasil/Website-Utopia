// Os objetos da página de Base de conhecimento: a pilha de documentos de onde sai a folha com a resposta, um arranjo
// por tela. `t` é o quanto a tela já avançou (0 a 1) e `tempo`, os segundos, para o que se mexe sozinho.
import { linha, peca } from '../cobra/pecas.js';
import { BRANCO, CINZA, GRAFITE, MUSGO, VERDE, bola, completar, cresce, grupo, passo, vira } from './formas.js';

export const QUANTAS = 16;

/** A lupa: aro, lente e cabo, com a lente na cor do que aparece através dela. */
const lupa = (x, y, aro, lente) => [
  vira(peca(x + 0.52, y - 0.52, 0.7, 0.66, 0.22, 0.11, aro, 0.16), -Math.PI / 4),
  bola(x, y, 0.72, 1.1, aro, 0.16),
  bola(x, y, 0.86, 0.76, lente, 0.1),
];

/** 1. A pilha: uma folha sai dela, com a linha da resposta marcada. */
const pilha = (t) => {
  const sai = passo(t, 0.1, 0.6);
  return completar([
    peca(-0.8, -0.6, -0.4, 1.9, 2.4, 0.14, GRAFITE, 0.12),
    peca(-0.66, -0.46, -0.25, 1.9, 2.4, 0.14, CINZA, 0.12),
    peca(-0.52, -0.32, -0.1, 1.9, 2.4, 0.14, BRANCO, 0.12),
    ...grupo(-0.4 + 0.95 * sai, -0.2 + 0.6 * sai, -0.09 * sai, [
      peca(0, 0, 0.3, 1.9, 2.4, 0.14, BRANCO, 0.14),
      peca(-0.3, 0.78, 0.45, 0.95, 0.2, 0.1, GRAFITE, 0.06),
      linha(0, 0.38, 0.45, 1.5), linha(-0.15, -0.66, 0.45, 1.2),
      peca(0, -0.16, 0.45, 1.66, 0.4 * sai + 0.02, 0.1, VERDE, 0.08),
      linha(-0.1, -0.16, 0.55, 1.3, GRAFITE),
    ]),
  ], QUANTAS);
};

/** 2. Sobre o verde: as folhas espalhadas e a lupa procurando entre elas. */
const procura = (t, tempo) => {
  const vai = passo(t, 0.05, 0.85);
  const folha = (x, y, giro) => grupo(x, y, giro, [peca(0, 0, 0, 1.1, 1.42, 0.12, BRANCO, 0.12), linha(-0.08, 0.3, 0.14, 0.66, GRAFITE)]);
  return completar([
    ...folha(-1.3, 0.95, 0.24), ...folha(1.15, 1.05, -0.3), ...folha(-0.95, -0.95, -0.16), ...folha(1.2, -0.8, 0.2),
    ...lupa(-0.85 + 1.5 * vai, 0.55 * Math.sin(vai * Math.PI * 2) + 0.06 * Math.sin(tempo * 2), GRAFITE, VERDE),
  ], QUANTAS);
};

/** 3. A pasta: manuais, regras e procedimentos caem dentro dela. */
const pasta = (t) => {
  const folhas = [-1.05, 0, 1.05].flatMap((x, i) => {
    const cai = passo(t, 0.05 + i * 0.2, 0.42);
    return grupo(x * (1 - 0.3 * cai), 1.3 - 1.4 * cai, (1 - cai) * [0.3, -0.06, -0.3][i], [
      peca(0, 0, i * 0.1, 0.95, 1.25, 0.1, BRANCO, 0.08), linha(0, 0.3, i * 0.1 + 0.08, 0.6, GRAFITE),
    ]);
  });
  return completar([
    peca(-0.95, 0.12, -0.3, 1.15, 0.6, 0.16, CINZA, 0.12),
    peca(0, -0.7, -0.25, 3.3, 1.75, 0.2, CINZA, 0.14),
    ...folhas,
    peca(0, -1.02, 0.55, 3.45, 1.45, 0.2, VERDE, 0.2),
    peca(0, -0.92, 0.72, 1.3, 0.24, 0.12, GRAFITE, 0.08),
  ], QUANTAS);
};

/** 4. A pergunta liga na linha do documento de onde veio a resposta. */
const origem = (t) => {
  const liga = passo(t, 0.15, 0.45);
  const acende = passo(t, 0.55, 0.25);
  return completar([
    peca(-0.9, 1.15, 0.1, 2, 1.1, 0.36, BRANCO, 0.16),
    vira(peca(-1.5, 0.64, 0.1, 0.34, 0.34, 0.05, BRANCO, 0.15), Math.PI / 4),
    linha(-0.95, 1.32, 0.24, 1.35, GRAFITE), linha(-1.15, 0.98, 0.24, 0.95, GRAFITE),
    peca(-1.15, 0.58 - 0.65 * liga, -0.05, 0.14, 1.3 * liga, 0.07, VERDE, 0.1),
    peca(-1.15 + 0.5 * liga, -0.7, -0.05, liga, 0.14, 0.07, VERDE, 0.1),
    peca(0.75, -0.55, 0, 1.85, 2.4, 0.14, BRANCO, 0.14),
    linha(0.6, 0.3, 0.14, 1.2, GRAFITE), linha(0.75, -0.12, 0.14, 1.5),
    peca(0.75, -0.7, 0.14, 1.62, 0.36, 0.1, acende > 0.5 ? VERDE : CINZA, 0.1),
    linha(0.75, -1.18, 0.14, 1.5), linha(0.55, -1.52, 0.14, 1.1),
  ], QUANTAS);
};

/** 5. Cada pessoa chega no que é dela; o que não é fica fechado. */
const acesso = (t) => {
  const liga = passo(t, 0.15, 0.55);
  const cartao = (x, cor) => [peca(x, 0.8, 0, 1.12, 1.5, 0.14, cor, 0.14)];
  const pessoa = (x, cor) => [bola(x, -0.95, 0.2, 0.62, cor, 0.3), peca(x, -1.58, 0.1, 1.1, 0.52, 0.26, cor, 0.3)];
  const elo = (x) => peca(x, -0.62 + 0.34 * liga, -0.1, 0.14, 0.68 * liga, 0.07, VERDE, 0.1);
  return completar([
    ...cartao(-1.38, VERDE), ...cartao(0, GRAFITE), ...cartao(1.38, BRANCO),
    bola(0, 1.04, 0.14, 0.46, CINZA, 0.08), peca(0, 0.7, 0.3, 0.64, 0.52, 0.12, BRANCO, 0.16),
    linha(-1.38, 1.1, 0.16, 0.7, GRAFITE), linha(1.38, 1.1, 0.16, 0.7, GRAFITE),
    elo(-1.38), elo(1.38),
    ...pessoa(-1.38, VERDE), ...pessoa(1.38, BRANCO),
  ], QUANTAS);
};

/** 6. Sobre o branco: a folha não tem a resposta e a tela diz isso. */
const naoAchou = (t) => {
  const desce = passo(t, 0.08, 0.5);
  const diz = passo(t, 0.62, 0.22);
  return completar([
    peca(-0.35, -0.3, -0.1, 2.35, 2.95, 0.18, GRAFITE, 0.14),
    ...[0.6, 0.05, -0.5, -1.05].flatMap((y) => [-1.05, -0.45].map((x) => peca(x, y, 0.05, 0.38, 0.13, 0.065, CINZA, 0.06))),
    ...lupa(0.2, 0.5 - 1.25 * desce, MUSGO, CINZA),
    ...[
      peca(1.3, 1.35, 0.9, 1.35, 1.05, 0.34, VERDE, 0.2),
      vira(peca(1.3, 1.35, 1.05, 0.66, 0.15, 0.07, GRAFITE, 0.08), 0.72),
      vira(peca(1.3, 1.35, 1.05, 0.66, 0.15, 0.07, GRAFITE, 0.08), -0.72),
    ].map((p) => cresce(p, diz)),
  ], QUANTAS);
};

export const CENAS = [pilha, procura, pasta, origem, acesso, naoAchou];
