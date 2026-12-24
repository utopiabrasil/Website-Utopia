// Os objetos da página Agentes de IA, um por tela: arranjos das mesmas peças da home. `t` é o quanto a tela já avançou
// (0 a 1) e `tempo`, os segundos, para o que se mexe sozinho. Contas puras, em unidades do desenho (cabe em ±2).
import { limita } from '../regras.js';
import { linha, peca } from '../cobra/pecas.js';
import { suave } from '../cobra/rolo.js';

export const QUANTAS = 14;
const [VERDE, BRANCO, GRAFITE, CINZA, MUSGO] = [0, 1, 2, 3, 4];
const bola = (x, y, z, diametro, cor, d = 0.14) => peca(x, y, z, diametro, diametro, diametro / 2, cor, d);
const vira = (p, rz) => ({ ...p, rz });
/** A peça nasce crescendo do próprio centro. */
const cresce = (p, k) => ({ ...p, l: p.l * k, a: p.a * k, r: p.r * k, d: p.d * k });
/** Sobe de 0 a 1 quando `t` passa de `de` até `de + dura`. */
const passo = (t, de, dura = 0.2) => suave(limita((t - de) / dura));
/** Completa a lista com peças vazias: todo objeto tem o mesmo número, para um virar o outro. */
const completar = (lista) => [...lista, ...Array.from({ length: QUANTAS - lista.length }, () => peca(0, 0, 0, 0, 0, 0, 1, 0))];

/** Balão de conversa saindo da tela do celular, com um risco de texto. */
const balao = (x, y, l, cor, risco, k) => [
  cresce(peca(x, y, 0.52, l, 0.5, 0.2, cor, 0.16), k),
  cresce(linha(x - l * 0.04, y, 0.66, l * 0.62, risco), k),
];

/** 1. Celular: as mensagens chegam e são respondidas. */
const fone = (t) => completar([
  peca(0, 0, -0.1, 2.15, 3.9, 0.34, CINZA, 0.3),
  peca(0, 0, 0.09, 1.95, 3.68, 0.26, GRAFITE, 0.1),
  peca(0, 1.66, 0.17, 0.62, 0.13, 0.065, CINZA, 0.05),
  bola(-0.68, 1.34, 0.18, 0.32, VERDE),
  linha(-0.05, 1.34, 0.18, 0.72, CINZA),
  ...balao(-0.52, 0.66, 1.55, BRANCO, GRAFITE, passo(t, 0, 0.14)),
  ...balao(0.54, -0.02, 1.7, VERDE, GRAFITE, passo(t, 0.24, 0.14)),
  ...balao(-0.66, -0.7, 1.15, BRANCO, GRAFITE, passo(t, 0.52, 0.14)),
  ...balao(0.6, -1.38, 1.5, VERDE, GRAFITE, passo(t, 0.72, 0.14)),
]);

/** 2. Sobre o verde: as mensagens se acumulam sem resposta enquanto o relógio anda. */
const pilha = (t, tempo) => {
  const baloes = [[-0.55, -1.3, -0.04], [-0.35, -0.68, 0.06], [-0.62, -0.06, -0.08], [-0.3, 0.56, 0.05], [-0.55, 1.18, -0.05]];
  const ponteiro = (comprimento, giro) => vira(peca(1.25 - Math.sin(giro) * comprimento * 0.4, 1.05 + Math.cos(giro) * comprimento * 0.4, 0.78, 0.11, comprimento, 0.055, GRAFITE, 0.06), giro);
  return completar([
    ...baloes.flatMap(([x, y, giro], i) => {
      const k = i ? passo(t, i * 0.17, 0.2) : 1;
      return [
        cresce(vira(peca(x, y, i * 0.09, 2.15, 0.56, 0.2, i % 2 ? BRANCO : GRAFITE, 0.2), giro), k),
        cresce(vira(linha(x - 0.15, y, 0.12 + i * 0.09, 1.3, i % 2 ? GRAFITE : BRANCO), giro), k),
      ];
    }),
    bola(1.25, 1.05, 0.5, 1.3, BRANCO, 0.34),
    ponteiro(0.42, -t * Math.PI * 2 - tempo * 0.12),
    ponteiro(0.56, -t * Math.PI * 9 - tempo * 1.4),
    bola(1.25, 1.05, 0.86, 0.16, VERDE, 0.08),
  ]);
};

/** 3. O que você ensinar: serviços, horários e endereço, um cartão de cada vez. */
const cartoes = (t) => {
  const chega = [passo(t, 0, 0.3), passo(t, 0.14, 0.3), passo(t, 0.28, 0.3)];
  const de = (k, x, y) => [x + (1 - k) * 0.6, y];
  const [ax, ay] = de(chega[0], -1.02, 0.66);
  const [bx, by] = de(chega[1], 0.16, -0.02);
  const [cx, cy] = de(chega[2], 1.1, -0.72);
  const cartao = (x, y, z, k) => cresce(peca(x, y, z, 1.55, 1.85, 0.18, BRANCO, 0.14), k);
  return completar([
    cartao(ax, ay, -0.2, chega[0]), cartao(bx, by, 0.12, chega[1]), cartao(cx, cy, 0.44, chega[2]),
    // serviços: uma lista
    cresce(linha(ax, ay + 0.4, -0.09, 1, GRAFITE), chega[0]), cresce(linha(ax - 0.12, ay + 0.08, -0.09, 0.76, CINZA), chega[0]),
    cresce(linha(ax - 0.05, ay - 0.24, -0.09, 0.9, CINZA), chega[0]),
    // horários: um relógio
    cresce(bola(bx, by, 0.24, 0.96, VERDE, 0.1), chega[1]),
    cresce(peca(bx, by + 0.14, 0.34, 0.1, 0.34, 0.05, GRAFITE, 0.05), chega[1]),
    cresce(peca(bx + 0.13, by, 0.34, 0.34, 0.1, 0.05, GRAFITE, 0.05), chega[1]),
    // endereço: um alfinete de mapa
    cresce(vira(peca(cx, cy - 0.05, 0.58, 0.52, 0.52, 0.07, VERDE, 0.14), Math.PI / 4), chega[2]),
    cresce(bola(cx, cy + 0.26, 0.66, 0.8, VERDE, 0.16), chega[2]),
    cresce(bola(cx, cy + 0.26, 0.78, 0.3, BRANCO, 0.06), chega[2]),
    cresce(linha(cx, cy - 0.66, 0.56, 0.85, GRAFITE), chega[2]),
  ]);
};

/** 4. Primeiras perguntas: a ficha do cliente se preenche. */
const ficha = (t) => {
  const linhas = [0.62, -0.28, -1.18];
  return completar([
    peca(0, -0.05, -0.2, 3.1, 3.55, 0.24, CINZA, 0.18),
    peca(0, 1.36, 0.02, 2.66, 0.34, 0.17, GRAFITE, 0.1),
    ...linhas.flatMap((y, i) => {
      const k = passo(t, 0.12 + i * 0.28, 0.2);
      return [
        peca(0, y, 0.02 + k * 0.22, 2.66, 0.66, 0.2, BRANCO, 0.14),
        linha(0.02 - 0.32 * (1 - k), y, 0.14 + k * 0.22, 0.6 + 0.85 * k, GRAFITE),
        bola(-0.98, y, 0.16 + k * 0.22, 0.36, k > 0.5 ? VERDE : CINZA, 0.08),
      ];
    }),
  ]);
};

/** 5. Marca o horário: a agenda recebe o horário das 15:00. */
const agenda = (t) => {
  const k = passo(t, 0.45, 0.4);
  return completar([
    peca(0, -0.05, -0.18, 3, 3.15, 0.24, VERDE, 0.24),
    peca(0, -0.16, 0.02, 2.74, 2.78, 0.14, BRANCO, 0.14),
    peca(0, 0.9, 0.14, 2.74, 0.62, 0.1, GRAFITE, 0.08),
    ...[-0.82, 0, 0.82].map((x) => peca(x, 1.54, 0.14, 0.2, 0.62, 0.1, CINZA, 0.34)),
    linha(0, 0.3, 0.12, 2.2), linha(0, -0.78, 0.12, 2.2), linha(-0.28, -1.22, 0.12, 1.64),
    cresce(peca(0.04, -0.23, 0.2 + 0.34 * k, 2.55, 0.58, 0.18, VERDE, 0.24), k),
    cresce(bola(-0.88, -0.23, 0.38 + 0.34 * k, 0.28, GRAFITE, 0.06), k),
    cresce(peca(0.2, -0.23, 0.37 + 0.34 * k, 1.4, 0.16, 0.08, GRAFITE, 0.05), k),
  ]);
};

/** 6. Sobre o branco: a conversa chega até uma pessoa da equipe, de fone. */
const pessoa = (t) => {
  const k = passo(t, 0.25, 0.55);
  const x = -1.45 + 0.45 * k;
  return completar([
    peca(0.45, -1.28, 0, 2.3, 1.5, 0.74, GRAFITE, 0.6),
    // a base reta fecha os ombros: sem ela o tronco parece uma cápsula solta
    peca(0.45, -1.72, 0, 2.3, 0.62, 0.12, GRAFITE, 0.59),
    bola(0.45, 0.28, 0.05, 1.45, CINZA, 0.62),
    peca(0.45, 1.06, 0.1, 1.24, 0.18, 0.09, GRAFITE, 0.2),
    vira(peca(-0.12, 0.86, 0.1, 0.18, 0.56, 0.09, GRAFITE, 0.2), -0.7),
    vira(peca(1.02, 0.86, 0.1, 0.18, 0.56, 0.09, GRAFITE, 0.2), 0.7),
    peca(-0.27, 0.3, 0.24, 0.36, 0.66, 0.18, VERDE, 0.36),
    peca(1.17, 0.3, 0.24, 0.36, 0.66, 0.18, VERDE, 0.36),
    vira(peca(-0.06, -0.14, 0.62, 0.12, 0.6, 0.06, GRAFITE, 0.1), 0.85),
    bola(0.18, -0.32, 0.7, 0.24, VERDE, 0.14),
    peca(x, 0.95 + 0.1 * Math.sin(k * Math.PI), 0.7, 1.35, 0.72, 0.26, VERDE, 0.18),
    linha(x - 0.04, 1.08 + 0.1 * Math.sin(k * Math.PI), 0.86, 0.85, GRAFITE),
    linha(x - 0.17, 0.84 + 0.1 * Math.sin(k * Math.PI), 0.86, 0.6, GRAFITE),
  ]);
};

export const CENAS = [fone, pilha, cartoes, ficha, agenda, pessoa];
