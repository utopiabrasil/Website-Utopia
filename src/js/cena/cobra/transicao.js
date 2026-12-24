// O tempo da entrada e do fecho (U-011): o logo 3D vira a cobra na abertura, e a cobra volta a ser o logo no fim.
// Contas puras: aqui se decide quanto de cada coisa; quem move os pontos é fusao.js.
import { limita } from '../regras.js';
import { suave } from './rolo.js';

/** A entrada inteira, a primeira língua e o momento em que ela já é cobra, em segundos. */
export const DURA = 1.9;
export const LINGUA = 1.55;
const FORMADA = 1.45;
const FECHA_EM = 2.3;
const REABRE_EM = 0.9;

const passo = (v, de, dura) => suave(limita((v - de) / dura));

/**
 * `lugar`: o rolo que está virando logo, ou null quando ela é só cobra. `abertura(p)`: 0 é bloco, 1 é corpo redondo, do
 * rabo (p = 0) à cabeça (p = 1). `angulo`: quanto está virado de lado. `eco`: cópias escuras.  `pronta`, `olhar`: cabeça e olhos.
 * `alisa`: a borda da base é pintada na tela (74ab0f7); o fecho ficou como foi aprovado, na malha.
 */
export const SO_COBRA = Object.freeze({ lugar: null, alisa: false, angulo: 0, eco: 0, abertura: () => 1, pronta: 1, olhar: 1 });

/** Quem chega com a página já rolada não vê a entrada. */
export const comecar = (rolagem, altura) => ({ entrada: rolagem > altura * 0.04 ? DURA : 0, fecho: 0 });

/** Telas acima do fim em que o logo já saiu de vista: não há o que mostrar reabrindo. */
const FORA_DE_VISTA = 0.9;

/** Até onde a cabeça vai: enquanto há logo ela espera no fim do rolo (`fim`), senão ele se desmancharia antes de reabrir. */
export const rolagemDaCabeca = ({ fecho }, { rolagem, fim }) => (fecho > 0 ? Math.max(rolagem, fim) : rolagem);

/** `dt` em segundos; `chegou`: a cabeça alcançou o fim da página; `longe`: telas entre a página e esse fim. */
export function avancar({ entrada, fecho }, { dt, rolagem, altura, chegou, longe = 0, pausado }) {
  // Na pausa nada anda, mas quem rola até o fim acha o logo pronto, e quem sobe acha a cobra inteira.
  if (pausado) return { entrada, fecho: chegou ? fecho || 1 : 0 };
  // Quem rola no meio da entrada não espera: ela se completa bem mais depressa.
  const pressa = 1 + 6 * limita(rolagem / (altura * 0.1));
  return {
    entrada: Math.min(DURA, entrada + dt * pressa),
    fecho: longe > FORA_DE_VISTA ? 0 : limita(fecho + (chegou ? dt / FECHA_EM : -dt / REABRE_EM)),
  };
}

export const formada = ({ entrada }, rolagem, altura) => entrada >= FORMADA || rolagem > altura * 0.01;

/** Os sulcos fecham da cabeça ao rabo, ela afunda no bloco junto com o pescoço (antes, ele ficaria de ponta aberta), e o bloco vira de lado. */
const fechando = (f, lugar) => ({
  lugar,
  alisa: false,
  angulo: passo(f, 0.5, 0.5),
  eco: 0,
  abertura: (p) => 1 - passo(f, 0.06 + 0.06 * (1 - p), 0.5 + 0.08 * (1 - p)),
  pronta: 1 - passo(f, 0.1, 0.42),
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
