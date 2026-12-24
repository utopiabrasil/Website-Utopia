// Peças e movimentos que os objetos das páginas de serviço dividem. Contas puras, em unidades do desenho (cabe em ±2).
import { limita } from '../regras.js';
import { peca } from '../cobra/pecas.js';
import { suave } from '../cobra/rolo.js';

export const [VERDE, BRANCO, GRAFITE, CINZA, MUSGO] = [0, 1, 2, 3, 4];
export const bola = (x, y, z, diametro, cor, d = 0.14) => peca(x, y, z, diametro, diametro, diametro / 2, cor, d);
export const vira = (p, rz) => ({ ...p, rz });
/** A peça nasce crescendo do próprio centro. */
export const cresce = (p, k) => ({ ...p, l: p.l * k, a: p.a * k, r: p.r * k, d: p.d * k });
/** Sobe de 0 a 1 quando `t` passa de `de` até `de + dura`. */
export const passo = (t, de, dura = 0.2) => suave(limita((t - de) / dura));
/** Completa a lista com peças vazias: todo objeto de uma página tem o mesmo número de peças. */
export const completar = (lista, quantas) => [...lista, ...Array.from({ length: quantas - lista.length }, () => peca(0, 0, 0, 0, 0, 0, 1, 0))];
/** Várias peças presas a um mesmo cartão: giram e andam juntas em volta do centro (`cx`, `cy`). */
export const grupo = (cx, cy, rz, lista) => lista.map((p) => ({
  ...p,
  x: cx + p.x * Math.cos(rz) - p.y * Math.sin(rz),
  y: cy + p.x * Math.sin(rz) + p.y * Math.cos(rz),
  rz: (p.rz ?? 0) + rz,
}));
/** Um "certo": dois traços. */
export const certo = (x, y, z, tamanho, cor) => [
  vira(peca(x - tamanho * 0.22, y - tamanho * 0.08, z, tamanho * 0.42, tamanho * 0.15, tamanho * 0.07, cor, 0.08), -0.8),
  vira(peca(x + tamanho * 0.13, y + tamanho * 0.02, z, tamanho * 0.7, tamanho * 0.15, tamanho * 0.07, cor, 0.08), 0.8),
];
