// Os seis serviços: o símbolo se abre em 12 peças e cada serviço é um arranjo delas. Contas puras, ligadas à rolagem.
import { limita } from '../regras.js';
import { suave } from './rolo.js';

export const PECAS = 12;
const mistura = (a, b, k) => a + (b - a) * k;

/** Peça: lugar (x, y, z), largura, altura, raio do canto, cor (0 a 3) e espessura. */
export const peca = (x, y, z, l, a, r, cor, d = 0.14) => ({ x, y, z, l, a, r, cor, d });
export const linha = (x, y, z, l, cor = 3) => peca(x, y, z, l, 0.13, 0.065, cor, 0.06);
/** A peça nasce crescendo do próprio centro. */
const cresce = (p, k) => ({ ...p, l: p.l * k, a: p.a * k, r: p.r * k, d: p.d * k });

const conversa = (t) => {
  const responde = suave(limita(t * 3 + 0.7));
  const marca = suave(limita(t * 3 - 0.3));
  return [
    peca(-0.55, 0.98, 0, 2.3, 0.8, 0.32, 1), linha(-0.65, 1.11, 0.14, 1.6), linha(-0.9, 0.87, 0.14, 1.1),
    cresce(peca(0.5, -0.04, 0.25, 2.6, 0.95, 0.34, 0, 0.2), responde),
    cresce(linha(0.35, 0.11, 0.42, 1.8, 2), responde), cresce(linha(0.15, -0.19, 0.42, 1.4, 2), responde),
    cresce(peca(-0.45, -1.14, 0.1, 2.1, 0.72, 0.2, 1), marca),
    cresce(peca(-1.17, -1.14, 0.26, 0.36, 0.36, 0.18, 0), marca),
    cresce(linha(-0.2, -1.14, 0.24, 1.15), marca),
  ];
};

const ciclo = (t) => [
  peca(0, 0, 0, 1.15, 1.15, 0.575, 0, 0.3),
  peca(0, 0.19, 0.22, 0.11, 0.44, 0.055, 2, 0.08), peca(0.16, 0, 0.22, 0.38, 0.11, 0.055, 2, 0.08),
  ...[0, 1, 2].flatMap((i) => {
    const a = Math.PI / 2 + ((i - suave(t)) / 3) * Math.PI * 2;
    const [x, y] = [Math.cos(a) * 1.5, Math.sin(a) * 1.3];
    return [
      peca(x, y, 0, 1.2, 0.84, 0.18, 1), linha(x - 0.08, y + 0.14, 0.14, 0.74), peca(x + 0.34, y - 0.18, 0.16, 0.24, 0.24, 0.12, 0),
    ];
  }),
];

const ligacao = (t) => {
  const vai = (t * 2) % 1;
  return [
    peca(-1.36, 0, 0, 1.36, 1.85, 0.16, 2, 0.2), peca(1.36, 0, 0, 1.36, 1.85, 0.16, 2, 0.2),
    peca(-1.36, 0.68, 0.16, 1.1, 0.18, 0.09, 1, 0.06), peca(1.36, 0.68, 0.16, 1.1, 0.18, 0.09, 1, 0.06),
    linha(-1.36, 0.2, 0.15, 0.95), linha(-1.36, -0.2, 0.15, 0.95),
    linha(1.36, 0.2, 0.15, 0.95), linha(1.36, -0.2, 0.15, 0.95, t > 0.45 ? 0 : 3),
    peca(0, 0.34, -0.05, 1.4, 0.09, 0.045, 3, 0.08), peca(0, -0.42, -0.05, 1.4, 0.09, 0.045, 3, 0.08),
    peca(mistura(-0.62, 0.62, vai), 0.34, 0.22, 0.4, 0.4, 0.12, 0, 0.24),
    peca(mistura(0.62, -0.62, vai), -0.42, 0.22, 0.4, 0.4, 0.12, 0, 0.24),
  ];
};

const pagina = (t) => {
  const chama = suave(limita(t * 1.8 - 0.2));
  return [
    peca(0, 0, -0.1, 2.7, 3.15, 0.16, 1, 0.16),
    peca(0, 1.34, 0.06, 2.45, 0.16, 0.08, 3, 0.04),
    peca(-0.25, 0.86, 0.08, 1.85, 0.28, 0.08, 2, 0.06),
    linha(-0.5, 0.48, 0.08, 1.35),
    peca(0, -0.2, 0.08, 2.25, 0.92, 0.12, 3, 0.06),
    peca(0, -1.12, 0.08 + 0.55 * chama, 1.5 + 0.2 * chama, 0.44, 0.22, 0, 0.2),
    peca(mistura(1.7, 0.55, chama), mistura(-1.9, -1.34, chama), 0.95, 0.28, 0.28, 0.14, 2, 0.12),
  ];
};

const documentos = (t) => {
  const acha = suave(limita(t * 2 - 0.2));
  return [
    ...[3, 2, 1, 0].map((i) => peca(-0.6 + i * 0.36, 0.2 + i * 0.2, -i * 0.42, 1.75, 2.3, 0.14, i ? 3 : 1, 0.1)),
    linha(-0.68, 0.92, 0.09, 1.2), linha(-0.68, 0.55, 0.09, 1.2),
    peca(-0.6, 0.17, 0.1 + 0.4 * acha, 1.45, 0.2, 0.08, 0, 0.08),
    linha(-0.78, -0.2, 0.09, 1),
    cresce(peca(0.82, -1.02, 0.65, 2, 0.78, 0.28, 0, 0.18), acha),
    cresce(linha(0.68, -0.9, 0.82, 1.4, 2), acha),
    cresce(peca(0.5, -1.18, 0.82, 0.8, 0.22, 0.11, 2, 0.06), acha),
  ];
};

const painel = (t) => [
  peca(0, 0, -0.18, 3.6, 2.6, 0.18, 2, 0.16),
  peca(-0.98, 0.93, 0.02, 1.15, 0.38, 0.1, 1, 0.08), peca(0.24, 0.93, 0.02, 0.9, 0.38, 0.1, 3, 0.08),
  peca(0, -1.07, 0.02, 3.05, 0.06, 0.03, 3, 0.06),
  ...[0.55, 0.85, 0.72, 1.2, 1.65].map((alto, i) => {
    const h = 0.12 + alto * suave(limita(t * 2.2 + 0.25 - i * 0.14));
    return peca(-1.2 + i * 0.6, -1.02 + h / 2, 0.14, 0.4, h, 0.07, i === 4 ? 0 : 1, 0.3);
  }),
];

const CENAS = [conversa, ciclo, ligacao, pagina, documentos, painel];
export const SERVICOS = CENAS.length;
const VAZIA = peca(0, 0, 0, 0, 0, 0, 0, 0);

/**
 * As 12 peças no ponto `t` da lista: de 0 (antes do primeiro serviço) a 6 (fim do último).
 * Cada peça: lugar, tamanho, giro e a mistura `k` entre a cor `corDe` e a cor `corPara`.
 */
export function arranjo(t) {
  const i = Math.min(SERVICOS - 1, Math.max(0, Math.floor(t)));
  const f = limita(t - i);
  const de = i ? CENAS[i - 1](1) : [];
  const para = CENAS[i](limita((f - 0.1) / 0.8));
  return trocar(de, para, limita(f / 0.34));
}

/** De um arranjo ao outro, `troca` de 0 a 1. `rx` e `rz` (giro da peça) são opcionais. */
export function trocar(de, para, troca, quantas = PECAS) {
  return Array.from({ length: quantas }, (_, n) => {
    const [a, b] = [de[n] ?? VAZIA, para[n] ?? VAZIA];
    // Cada peça sai um pouco depois da anterior: o rearranjo se lê.
    const k = suave(limita(troca * 1.45 - (n / quantas) * 0.45));
    const salto = Math.sin(k * Math.PI);
    return {
      x: mistura(a.x, b.x, k), y: mistura(a.y, b.y, k), z: mistura(a.z, b.z, k) + salto * 0.7, giro: salto * 0.9,
      rx: mistura(a.rx ?? 0, b.rx ?? 0, k), rz: mistura(a.rz ?? 0, b.rz ?? 0, k),
      l: mistura(a.l, b.l, k), a: mistura(a.a, b.a, k), r: mistura(a.r, b.r, k), d: mistura(a.d, b.d, k),
      // Peça que ainda não existia já nasce na cor nova; a que sobra some na cor antiga.
      corDe: a.l ? a.cor : b.cor, corPara: b.l ? b.cor : a.cor, k,
    };
  });
}
