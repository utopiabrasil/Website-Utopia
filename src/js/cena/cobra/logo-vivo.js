// O movimento do logo do fim, enquanto ele está à vista (U-013): gira de leve com a rolagem, o mouse e o tempo, uma luz corre
// pela borda e, de vez em quando, as duas meias-luas deslizam uma na outra e se reencaixam. Parada, a pose é a aprovada.
import { limita } from '../regras.js';
import { suave } from './rolo.js';

const VOLTA = Math.PI * 2;
/** Quanto pode girar além da pose aprovada, em radianos. */
export const TETO = { x: 0.16, y: 0.34 };
/** Quanto cada meia-lua anda para dentro, em raios. */
export const DESLIZE = 0.16;
const ENCAIXE_A_CADA_S = 6.5;
const ENCAIXE_DURA_S = 1.5;
const PRIMEIRO_ENCAIXE_S = 1.4;
const LUZ_A_CADA_S = 5.5;
const LUZ_DURA_S = 3.2;
/** O mouse não puxa o logo de uma vez. */
const ATRASO_DO_MOUSE_S = 0.25;

const preso = (v, teto) => Math.max(-teto, Math.min(teto, v));

/** De 0 a 1: entra macio, segura, volta depressa, passa um pouco e encaixa. */
export function encaixe(k) {
  if (k <= 0 || k >= 1) return 0;
  if (k < 0.45) return suave(k / 0.45);
  if (k < 0.6) return 1;
  if (k < 0.86) return 1 - 1.12 * suave((k - 0.6) / 0.26);
  return -0.12 * (1 - suave((k - 0.86) / 0.14));
}

/** `t`: segundos desde que o logo parou. `rola`: quanto ele está fora do meio da tela, em alturas de tela. `mouse`: -1 a 1. */
export function movimentoEm(t, rola, mouse) {
  const r = preso(rola, 0.5);
  const volta = ((t - PRIMEIRO_ENCAIXE_S) % ENCAIXE_A_CADA_S) / ENCAIXE_DURA_S;
  const luz = (t % LUZ_A_CADA_S) / LUZ_DURA_S;
  return {
    x: preso(0.05 * Math.sin((t / 13) * VOLTA) + 0.12 * r + 0.1 * mouse.y, TETO.x),
    y: preso(0.15 * Math.sin((t / 9) * VOLTA) - 0.4 * r + 0.2 * mouse.x, TETO.y),
    desliza: t < PRIMEIRO_ENCAIXE_S ? 0 : DESLIZE * encaixe(volta),
    luzEm: Math.PI - limita(luz) * VOLTA,
    luz: luz < 1 ? Math.sin(luz * Math.PI) : 0,
  };
}

const PARADO = Object.freeze({ x: 0, y: 0, desliza: 0, luzEm: 0, luz: 0 });

/** Devolve a função do quadro. `sinal` desliga a escuta do mouse junto com a cena. */
export function criarLogoVivo(sinal) {
  const alvo = { x: 0, y: 0 };
  const mouse = { x: 0, y: 0 };
  let inicio = null;
  let antes = 0;
  const seguir = (e) => {
    if (e.pointerType !== 'mouse') return;
    alvo.x = (e.clientX / innerWidth) * 2 - 1;
    alvo.y = (e.clientY / innerHeight) * 2 - 1;
  };
  if (sinal) addEventListener('pointermove', seguir, { passive: true, signal: sinal });

  /** O movimento deste quadro. A força acompanha o giro do logo, então nada pula quando ele abre ou fecha. */
  return function mover({ lugar, angulo }, { tempo, pausado, desloca, altura }) {
    const forca = lugar && !pausado ? suave(limita((angulo - 0.7) / 0.3)) : 0;
    const passou = limita((tempo - antes) / 0.05) * 0.05;
    antes = tempo;
    if (forca === 0) {
      inicio = null;
      return PARADO;
    }
    inicio ??= tempo;
    const k = 1 - Math.exp(-passou / ATRASO_DO_MOUSE_S);
    mouse.x += (alvo.x - mouse.x) * k;
    mouse.y += (alvo.y - mouse.y) * k;
    const m = movimentoEm(tempo - inicio, (lugar.cy - desloca - altura / 2) / altura, mouse);
    return {
      x: m.x * forca,
      y: m.y * forca,
      // O encaixe só na peça inteira: espera o giro quase completo.
      desliza: m.desliza * suave(limita((angulo - 0.85) / 0.15)),
      luzEm: m.luzEm,
      luz: m.luz * forca,
    };
  };
}
