// Objeto do desenho parado da página não encontrada: uma página que só tem o contorno, com um "errado" no meio.
// Não vai para o site: render.mjs copia para src/js/cena/servico/ só enquanto gera a imagem.
import { peca } from '../cobra/pecas.js';
import { BRANCO, CINZA, GRAFITE, VERDE, bola, completar, vira } from './formas.js';

export const QUANTAS = 22;

const L = 2.7;
const A = 3.3;
const deitado = (x, y, cor = BRANCO) => peca(x, y, 0, 0.46, 0.15, 0.075, cor, 0.14);
const emPe = (x, y, cor = BRANCO) => peca(x, y, 0, 0.15, 0.42, 0.075, cor, 0.14);

const paginaVazia = () => completar([
  ...[-0.99, -0.33, 0.33].map((x) => deitado(x, A / 2)),
  // o último traço de cima se soltou
  vira(deitado(1.16, A / 2 + 0.22, CINZA), 0.55),
  ...[-0.99, -0.33, 0.33, 0.99].map((x) => deitado(x, -A / 2)),
  ...[-1.24, -0.62, 0, 0.62, 1.24].flatMap((y) => [emPe(-L / 2, y), emPe(L / 2, y)]),
  bola(0, 0, 0.1, 1.45, VERDE, 0.3),
  vira(peca(0, 0, 0.4, 0.86, 0.17, 0.085, GRAFITE, 0.1), Math.PI / 4),
  vira(peca(0, 0, 0.4, 0.86, 0.17, 0.085, GRAFITE, 0.1), -Math.PI / 4),
], QUANTAS);

export const CENAS = Array.from({ length: 6 }, () => paginaVazia);
