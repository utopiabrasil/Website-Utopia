// Os objetos da página de Automação: a fila de tarefas que anda sozinha, um arranjo por tela. `t` é o quanto a tela já
// avançou (0 a 1) e `tempo`, os segundos, para o que se mexe sozinho.
import { limita } from '../regras.js';
import { linha, peca } from '../cobra/pecas.js';
import { BRANCO, CINZA, GRAFITE, MUSGO, VERDE, bola, certo, completar, cresce, grupo, passo, vira } from './formas.js';

export const QUANTAS = 18;

/** 1. A esteira: as tarefas passam pela estação e saem feitas, sem ninguém empurrar. */
const esteira = (t, tempo) => {
  const cartoes = [0, 1, 2].flatMap((i) => {
    const x = -1.65 + ((tempo * 0.42 + i * 1.1 + 0.3) % 3.3);
    const borda = limita(Math.min(x + 1.65, 1.65 - x) / 0.35);
    return [
      peca(x, -0.22, 0.1, 0.86, 1.15, 0.14, BRANCO, 0.18),
      linha(x, 0.08, 0.26, 0.54, CINZA),
      bola(x, -0.42, 0.28, 0.4, x > 0 ? VERDE : CINZA, 0.08),
    ].map((p) => cresce(p, borda));
  });
  return completar([
    peca(0, -1.08, -0.2, 3.95, 0.46, 0.23, GRAFITE, 0.5),
    bola(-1.72, -1.08, 0.12, 0.3, CINZA, 0.12), bola(1.72, -1.08, 0.12, 0.3, CINZA, 0.12),
    ...cartoes,
    peca(0, 1.42, 0.05, 1.5, 0.78, 0.3, VERDE, 0.4),
    peca(0, 0.82, 0.05, 0.16, 0.5, 0.08, CINZA, 0.16),
    ...certo(0, 1.42, 0.34, 0.66, GRAFITE),
  ], QUANTAS);
};

/** 2. Sobre o verde: o lembrete se solta do alfinete e as tarefas se empilham embaixo. */
const lembrete = (t) => {
  const cai = passo(t, 0.15, 0.65);
  return completar([
    ...grupo(0.1 + 0.25 * cai, 0.62 - 0.75 * cai, -0.06 - 0.38 * cai, [
      peca(0, 0, 0.1, 2.1, 1.95, 0.14, BRANCO, 0.12),
      linha(-0.2, 0.22, 0.24, 1.3, GRAFITE), linha(-0.35, -0.16, 0.24, 1, CINZA), linha(-0.1, -0.54, 0.24, 1.5, CINZA),
    ]),
    bola(0.1, 1.5, 0.5, 0.42, GRAFITE, 0.24),
    ...[0, 1, 2].flatMap((i) => {
      const k = passo(t, i * 0.26, 0.24);
      const [x, y, giro] = [[-0.3, -1.72, 0.03], [0.14, -1.22, -0.07], [-0.2, -0.72, 0.08]][i];
      return grupo(x, y, giro, [peca(0, 0, 0.3 + i * 0.14, 2.3, 0.5, 0.16, GRAFITE, 0.14), linha(-0.3, 0, 0.45 + i * 0.14, 1.2, BRANCO)])
        .map((p) => cresce(p, i ? k : 1));
    }),
  ], QUANTAS);
};

/** 3. Cobrança: um aviso sai antes do vencimento e outro depois. */
const aviso = (t) => {
  const envelope = (x, k) => grupo(x - (1 - k) * 0.5, 0.05, 0, [
    peca(0, 0, 0.1, 1.38, 0.98, 0.12, BRANCO, 0.14),
    vira(peca(-0.3, 0.14, 0.24, 0.82, 0.1, 0.05, CINZA, 0.06), -0.55),
    vira(peca(0.3, 0.14, 0.24, 0.82, 0.1, 0.05, CINZA, 0.06), 0.55),
  ]).map((p) => cresce(p, k));
  const antes = passo(t, 0.05, 0.3);
  const depois = passo(t, 0.55, 0.3);
  return completar([
    peca(0, -1.1, -0.1, 3.95, 0.14, 0.07, CINZA, 0.12),
    peca(0, 0.05, -0.15, 0.12, 2.6, 0.06, CINZA, 0.12),
    peca(0.44, 1.14, -0.1, 0.82, 0.52, 0.08, VERDE, 0.14),
    vira(peca(0, -1.1, 0.1, 0.46, 0.46, 0.08, VERDE, 0.2), Math.PI / 4),
    ...envelope(-1.15, antes), ...envelope(1.15, depois),
    cresce(bola(-1.15, -1.1, 0.1, 0.38, BRANCO, 0.14), antes), cresce(bola(1.15, -1.1, 0.1, 0.38, BRANCO, 0.14), depois),
  ], QUANTAS);
};

/** 4. Boas-vindas: o pagamento confirma e dele saem a mensagem e os documentos. */
const boasVindas = (t) => {
  const abre = passo(t, 0.2, 0.55);
  const de = (x, y) => [x * abre, -1.3 + (y + 1.3) * abre];
  const documento = (x, y, giro) => grupo(...de(x, y), giro * abre, [
    peca(0, 0, 0, 1.12, 1.5, 0.12, BRANCO, 0.12),
    linha(-0.08, 0.3, 0.14, 0.68, GRAFITE), linha(-0.14, -0.02, 0.14, 0.56, CINZA),
  ]).map((p) => cresce(p, abre));
  return completar([
    bola(0, -1.35, 0.3, 1.06, VERDE, 0.24),
    ...certo(0, -1.35, 0.52, 0.66, GRAFITE),
    ...documento(-1.2, 0.2, 0.28), ...documento(1.2, 0.2, -0.28),
    ...grupo(...de(0, 0.92), 0, [
      peca(0, 0, 0.45, 1.62, 1, 0.34, VERDE, 0.2),
      vira(peca(-0.4, -0.46, 0.45, 0.34, 0.34, 0.05, VERDE, 0.19), Math.PI / 4),
      linha(-0.05, 0.14, 0.62, 1, GRAFITE), linha(-0.2, -0.2, 0.62, 0.7, GRAFITE),
    ]).map((p) => cresce(p, abre)),
  ], QUANTAS);
};

/** 5. Relatório: os números sobem na folha e o carimbo do dia combinado bate. */
const relatorio = (t) => {
  const carimbo = passo(t, 0.66, 0.2);
  return completar([
    peca(0, -0.05, -0.2, 2.9, 3.75, 0.2, BRANCO, 0.16),
    peca(-0.45, 1.35, 0, 1.45, 0.3, 0.1, GRAFITE, 0.08),
    ...[0.75, 1.2, 0.95, 1.65].map((alto, i) => {
      const h = 0.1 + alto * passo(t, 0.05 + i * 0.13, 0.28);
      return peca(-0.87 + i * 0.58, -0.7 + h / 2, 0.04, 0.4, h, 0.09, i === 3 ? VERDE : CINZA, 0.24);
    }),
    linha(0, -0.86, 0.02, 2.3, GRAFITE),
    linha(-0.3, -1.25, 0.02, 1.7), linha(-0.5, -1.58, 0.02, 1.3),
    ...[bola(1.2, 1.55, 0.35 + (1 - carimbo) * 0.6, 1.02, VERDE, 0.2), ...certo(1.2, 1.55, 0.55 + (1 - carimbo) * 0.6, 0.62, GRAFITE)]
      .map((p) => cresce(p, carimbo)),
  ], QUANTAS);
};

/** 6. Sobre o branco: uma parte para e o aviso acende em cima dela. */
const falha = (t, tempo) => {
  const para = passo(t, 0.2, 0.3);
  const acende = passo(t, 0.5, 0.3);
  const pulsa = acende * (1 + 0.12 * Math.sin(tempo * 4));
  return completar([
    peca(-0.72, -0.75, -0.1, 0.6, 0.16, 0.08, CINZA, 0.1), peca(0.72, -0.75, -0.1, 0.6, 0.16, 0.08, CINZA, 0.1),
    ...[-1.45, 0, 1.45].flatMap((x, i) => {
      const parado = i === 1 && para > 0.5;
      return grupo(x, -0.75 - (i === 1 ? 0.22 * para : 0), i === 1 ? 0.22 * para : 0, [
        peca(0, 0, 0, 1.04, 1.04, 0.24, parado ? CINZA : GRAFITE, 0.3),
        bola(0, 0, 0.24, 0.4, parado ? MUSGO : VERDE, 0.1),
      ]);
    }),
    peca(0, 0.56, 0.2, 1.05, 0.26, 0.1, GRAFITE, 0.3),
    bola(0, 1.02, 0.15, 0.82, acende > 0.5 ? VERDE : CINZA, 0.5),
    ...[
      vira(peca(-0.82, 1.42, 0.2, 0.52, 0.14, 0.07, VERDE, 0.1), -0.55),
      peca(0, 1.78, 0.2, 0.14, 0.5, 0.07, VERDE, 0.1),
      vira(peca(0.82, 1.42, 0.2, 0.52, 0.14, 0.07, VERDE, 0.1), 0.55),
    ].map((p) => cresce(p, pulsa)),
  ], QUANTAS);
};

export const CENAS = [esteira, lembrete, aviso, boasVindas, relatorio, falha];
