// O tempo da entrada e do fecho (U-011): o logo 3D vira a cobra na abertura, e a cobra volta a ser o logo no fim.
// Contas puras: aqui se decide quanto de cada coisa; quem move os pontos é fusao.js.
import { limita } from '../regras.js';
import { suave } from './rolo.js';

/** A entrada inteira, a primeira língua e o momento em que ela já é cobra, em segundos. */
export const DURA = 1.9;
export const LINGUA = 1.55;
const FORMADA = 1.45;
const FECHA_EM = 1.5;
const REABRE_EM = 0.45;

const passo = (v, de, dura) => suave(limita((v - de) / dura));

/**
 * `lugar`: o rolo que está virando logo, ou null quando ela é só cobra. `abertura(p)`: 0 é bloco, 1 é corpo redondo, do
 * rabo (p = 0) à cabeça (p = 1). `angulo`: quanto está virado de lado. `eco`: cópias escuras.  `pronta`, `olhar`: cabeça e olhos.
 * `alisa`: a borda da base é pintada na tela (74ab0f7); o fecho ficou como foi aprovado, na malha.
 */
export const SO_COBRA = Object.freeze({ lugar: null, alisa: false, angulo: 0, eco: 0, abertura: () => 1, pronta: 1, olhar: 1 });

/** Quem chega com a página já rolada não vê a entrada. */
export const comecar = (rolagem, altura) => ({ entrada: rolagem > altura * 0.04 ? DURA : 0, fecho: 0 });

/** `dt` em segundos; `chegou`: a cabeça alcançou o fim da página. */
export function avancar({ entrada, fecho }, { dt, rolagem, altura, chegou, pausado }) {
  // Na pausa nada anda, mas quem rola até o fim acha o logo pronto, e quem sobe acha a cobra inteira.
  if (pausado) return { entrada, fecho: chegou ? fecho || 1 : 0 };
  // Quem rola no meio da entrada não espera: ela se completa bem mais depressa.
  const pressa = 1 + 6 * limita(rolagem / (altura * 0.1));
  return {
    entrada: Math.min(DURA, entrada + dt * pressa),
    fecho: limita(fecho + (chegou ? dt / FECHA_EM : -dt / REABRE_EM)),
  };
}

export const formada = ({ entrada }, rolagem, altura) => entrada >= FORMADA || rolagem > altura * 0.01;

/** A cabeça entra, os sulcos fecham dela até o rabo, e o bloco vira de lado. */
const fechando = (f, lugar) => ({
  lugar,
  alisa: false,
  angulo: passo(f, 0.42, 0.58),
  eco: 0,
  abertura: (p) => 1 - passo(f, 0.16 + 0.3 * (1 - p), 0.36),
  pronta: 1 - passo(f, 0, 0.25),
  olhar: 1 - limita(f / 0.15),
});

/** `k`: quanto a página já andou. Ela precisa ser cobra quando sair do lugar. */
const entrando = (e, k, lugar) => ({
  lugar,
  alisa: true,
  angulo: (1 - passo(e, 0.12, 1)) * (1 - k),
  eco: (1 - passo(e, 0.1, 0.55)) * (1 - k),
  abertura: (p) => Math.max(k, passo(e, 0.45 + 0.45 * p, 0.55)),
  pronta: Math.max(k, passo(e, 1.25, 0.4)),
  olhar: Math.max(k, limita((e - 1.45) / 0.14)),
});

export function formaEm({ entrada, fecho }, { rolagem, altura, heroi, roloFim }) {
  if (fecho > 0) return fechando(fecho, roloFim);
  const k = limita(rolagem / (altura * 0.05));
  return entrada >= DURA || k === 1 ? SO_COBRA : entrando(entrada, k, heroi);
}

/** Nenhum sulco abriu: quem aparece é a peça inteira. */
export const ehPecaInteira = ({ lugar, abertura }) => lugar !== null && abertura(0) === 0 && abertura(1) === 0;
