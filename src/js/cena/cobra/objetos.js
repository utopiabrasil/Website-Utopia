// Os seis objetos da abertura (U-012), um por palavra do título: arranjos das mesmas peças dos serviços. Contas puras.
import { limita } from '../regras.js';
import { linha, peca, PECAS, trocar } from './pecas.js';

/** Unidades do desenho: cabe em ±1,7 na largura e ±1,55 na altura. */
export const MEIA_ALTURA = 1.5;
const [VERDE, BRANCO, GRAFITE, CINZA, MUSGO] = [0, 1, 2, 3, 4];
const DE_PE = Math.PI / 2;

/** Cilindro em pé: a peça redonda deitada de lado. `d` passa a ser a altura dele. */
const cilindro = (x, y, z, diametro, altura, cor) => ({
  ...peca(x, y, z, diametro, diametro, diametro / 2, cor, altura), rx: DE_PE,
});
const bola = (x, y, z, diametro, cor, d = 0.14) => peca(x, y, z, diametro, diametro, diametro / 2, cor, d);
const vira = (p, rz, rx = p.rx) => ({ ...p, rz, rx });

// A ordem importa: a peça 0 é sempre o corpo, para um objeto virar o outro sem se desmanchar.

/** negócio: fachada com toldo. */
const loja = () => [
  peca(0, -0.32, -0.3, 2.7, 2.15, 0.08, GRAFITE, 0.7),
  peca(0, 1.04, 0.16, 2.78, 0.56, 0.14, BRANCO, 0.34),
  ...[-2, -1, 0, 1, 2].map((i) => vira(peca(i * 0.545, 0.48, 0.4, 0.545, 0.86, 0.24, i % 2 ? BRANCO : VERDE, 0.1), 0, -0.6)),
  peca(-0.66, -0.74, 0.1, 0.72, 1.22, 0.08, VERDE, 0.12),
  peca(0.52, -0.62, 0.1, 1.24, 0.82, 0.08, BRANCO, 0.1),
  peca(0.52, -0.62, 0.18, 0.09, 0.82, 0.02, GRAFITE, 0.04),
  peca(0, -1.44, 0.05, 3.05, 0.17, 0.06, CINZA, 1),
  peca(0, 1.08, 0.36, 1.5, 0.15, 0.075, GRAFITE, 0.06),
];

/** bar: caneca de chope. */
const caneca = () => [
  cilindro(-0.22, -0.34, 0, 1.7, 1.9, VERDE),
  cilindro(-0.22, 0.72, 0, 1.8, 0.3, BRANCO),
  cilindro(-0.22, -1.36, 0, 1.84, 0.2, BRANCO),
  bola(-0.7, 0.98, 0.42, 0.66, BRANCO, 0.45), bola(-0.14, 1.12, 0.12, 0.88, BRANCO, 0.6),
  bola(0.42, 0.96, 0.4, 0.6, BRANCO, 0.4),
  peca(0.86, 0.22, 0, 0.66, 0.25, 0.12, BRANCO, 0.3), peca(1.13, -0.33, 0, 0.25, 1.35, 0.125, BRANCO, 0.3),
  peca(0.86, -0.88, 0, 0.66, 0.25, 0.12, BRANCO, 0.3),
  peca(-0.74, 0.5, 0.72, 0.22, 0.58, 0.11, BRANCO, 0.22),
  peca(-0.5, -0.42, 0.8, 0.13, 1.35, 0.065, BRANCO, 0.05), peca(-0.2, -0.42, 0.86, 0.13, 1.35, 0.065, BRANCO, 0.05),
];

/** consultório: agenda com um horário marcado. */
const agenda = () => [
  peca(0, -0.05, -0.18, 2.6, 2.75, 0.2, VERDE, 0.22),
  peca(0, -0.14, 0.02, 2.36, 2.4, 0.12, BRANCO, 0.14),
  peca(0, 0.76, 0.14, 2.36, 0.56, 0.1, GRAFITE, 0.08),
  ...[-0.7, 0, 0.7].map((x) => peca(x, 1.32, 0.14, 0.18, 0.56, 0.09, CINZA, 0.3)),
  linha(0, 0.24, 0.12, 1.9), linha(0, -0.62, 0.12, 1.9), linha(-0.24, -1.02, 0.12, 1.42),
  peca(0.06, -0.19, 0.38, 2.2, 0.5, 0.16, VERDE, 0.22),
  bola(-0.74, -0.19, 0.54, 0.24, GRAFITE, 0.06),
  peca(0.18, -0.19, 0.53, 1.2, 0.14, 0.07, GRAFITE, 0.05),
];

/** e-commerce: caixa de entrega fechada, com o aviso de enviado. */
const caixa = () => [
  peca(-0.05, -0.38, 0, 2.2, 1.75, 0.08, BRANCO, 1.7),
  peca(-0.05, 0.64, 0, 2.34, 0.34, 0.07, BRANCO, 1.84),
  peca(-0.05, 0.83, 0, 0.46, 0.05, 0.02, VERDE, 1.86),
  peca(-0.05, 0.64, 0.93, 0.46, 0.34, 0.02, VERDE, 0.04),
  peca(-0.05, 0.14, 0.86, 0.46, 0.68, 0.02, VERDE, 0.04),
  peca(-0.6, -0.8, 0.87, 0.84, 0.6, 0.06, GRAFITE, 0.05),
  linha(-0.64, -0.68, 0.92, 0.54, BRANCO), linha(-0.71, -0.91, 0.92, 0.4, BRANCO),
  bola(1.05, 0.92, 0.98, 0.82, VERDE, 0.2),
  vira(peca(0.89, 0.86, 1.14, 0.12, 0.31, 0.06, GRAFITE, 0.08), 0.78),
  vira(peca(1.14, 0.93, 1.14, 0.12, 0.52, 0.06, GRAFITE, 0.08), -0.68),
];

/** escritório: pasta com documentos. */
const pasta = () => [
  peca(0, -0.22, -0.34, 2.85, 2.05, 0.16, MUSGO, 0.14),
  peca(-0.82, 0.88, -0.34, 1.15, 0.5, 0.14, MUSGO, 0.14),
  vira(peca(0.26, 0.38, -0.16, 2.2, 1.85, 0.07, CINZA, 0.06), -0.09),
  vira(peca(-0.04, 0.34, 0.02, 2.3, 1.9, 0.07, BRANCO, 0.06), 0.05),
  vira(linha(-0.4, 0.96, 0.09, 1.25, GRAFITE), 0.05), vira(linha(-0.2, 0.68, 0.09, 1.65, CINZA), 0.05),
  vira(peca(0, -0.6, 0.34, 2.88, 1.45, 0.16, VERDE, 0.16), 0, -0.2),
  vira(peca(-0.5, -0.46, 0.48, 1.3, 0.46, 0.1, BRANCO, 0.06), 0, -0.2),
  vira(linha(-0.55, -0.46, 0.54, 0.85, GRAFITE), 0, -0.2),
  peca(0.86, 1.12, 0.1, 0.18, 0.66, 0.09, BRANCO, 0.22),
  vira(linha(-0.3, 0.42, 0.09, 1.4, CINZA), 0.05),
  bola(0.92, -0.9, 0.62, 0.42, GRAFITE, 0.1),
];

/** site: janela de navegador. */
const janela = () => [
  peca(0, 0, -0.18, 3.25, 2.55, 0.18, GRAFITE, 0.22),
  peca(0, 0.98, 0.02, 3.03, 0.36, 0.1, CINZA, 0.08),
  bola(-1.3, 0.98, 0.12, 0.16, VERDE, 0.06), bola(-1.07, 0.98, 0.12, 0.16, BRANCO, 0.06),
  bola(-0.84, 0.98, 0.12, 0.16, GRAFITE, 0.06),
  peca(0.38, 0.98, 0.1, 1.85, 0.2, 0.1, GRAFITE, 0.06),
  peca(0, 0.28, 0.04, 2.9, 0.86, 0.1, BRANCO, 0.1),
  peca(-0.42, 0.46, 0.14, 1.65, 0.19, 0.095, GRAFITE, 0.05),
  peca(-0.74, -0.66, 0.04, 1.4, 0.72, 0.1, CINZA, 0.1), peca(0.74, -0.66, 0.04, 1.4, 0.72, 0.1, CINZA, 0.1),
  peca(-0.67, 0.02, 0.36, 1.15, 0.36, 0.18, VERDE, 0.2),
  linha(0.62, 0.06, 0.13, 1.1, CINZA),
];

/** Na ordem das palavras do título (src/js/home/palavras.js). */
export const OBJETOS = [loja, caneca, agenda, caixa, pasta, janela].map((criar) => criar());

/** As 12 peças entre o objeto `de` e o objeto `para`, com `k` de 0 a 1. */
export const arranjoDoObjeto = (de, para, k) => trocar(OBJETOS[de], OBJETOS[para], limita(k), PECAS);
