// Por onde a cobra passeia na abertura enquanto ninguém rola (U-012): sorteia o próximo lugar e fica com o caminho que menos
// passa por texto e botão. Contas puras, em pixels da página, com y para baixo.
import { limita } from '../regras.js';
import { curvar } from './curva.js';
import { suave } from './rolo.js';

/** A dobra mais fechada do passeio, em grossuras do corpo. */
export const DOBRA = 2.3;
const TENTATIVAS = 32;
/** Onde acaba a barra do topo (--topo em base.css, até 72) e uma folga: tests/e2e/topo.spec.mjs confere. */
export const TOPO_FIXO = 76;
/** Um ponto a cada tantos entra na conta do caminho: a conta é só para comparar. */
const SALTO = 6;
/** Quanto ela olha além do fim do caminho, em grossuras: não para de cara para o texto nem para a beira. */
const ADIANTE = 5;
/** Quanto pesa cada pixel do caminho sobre cada coisa. */
const PESO = { texto: 9, balao: 1.2, objeto: 0.25, fora: 1.2, beira: 4 };

/** Sorteio que se repete com a mesma semente: o passeio pode ser testado. */
export function criarSorteio(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Distância de um ponto à caixa { x, y, w, h }; 0 dentro dela. */
export const atePerto = (c, x, y) => Math.hypot(Math.max(c.x - x, x - c.x - c.w, 0), Math.max(c.y - y, y - c.y - c.h, 0));

/** Atrás do objeto 3D ela recua, e volta para a frente aos poucos. */
export const recuo = ({ abre, R }, x, y) => -1.35 * R * suave(1 - limita((atePerto(abre, x, y) - R * 0.1) / (R * 1.1)));

/** `lugar`: { W, H, R, tw, movel, abre, textos, baloes }. */
export function criarPlano(lugar, sorteio) {
  const { W, H, tw, movel, abre, textos = [], baloes = [] } = lugar;
  const entre = (a, b) => a + (b - a) * sorteio();
  // No celular o texto ocupa a largura toda: ela fica na parte de baixo, em volta do objeto.
  const teto = movel ? Math.max(...textos.map((t) => t.y + t.h), abre.y - tw * 2) + tw : TOPO_FIXO + tw * 0.8;
  const chao = Math.max(H, movel ? abre.y + abre.h + tw : 0) - tw * 0.8;
  const custo = (pontos) => {
    let soma = 0;
    for (let i = 0; i < pontos.length; i += SALTO) {
      const { x, y } = pontos[i];
      if (textos.some((c) => atePerto(c, x, y) < tw * 0.75)) soma += PESO.texto;
      if (baloes.some((c) => atePerto(c, x, y) < tw * 0.5)) soma += PESO.balao;
      if (atePerto(abre, x, y) === 0) soma += PESO.objeto;
      if (x < 0 || x > W) soma += PESO.fora;
      if (y < teto || y > chao) soma += PESO.beira;
    }
    return soma * SALTO + pontos.length * 0.35;
  };
  const reta = ({ x, y, g }, passo) => Array.from({ length: Math.round((tw * ADIANTE) / passo) }, (_, i) => (
    { x: x + Math.cos(g) * i * passo, y: y + Math.sin(g) * i * passo }
  ));
  /** Ela troca de lado mais vezes do que fica. O lado vale para todas as tentativas: senão ganha sempre o mais barato. */
  const escolherLado = ({ x }) => sorteio() < (x < W / 2 ? 0.8 : 0.2);
  const sortear = (paraDireita) => {
    const g = (paraDireita ? 0 : Math.PI) + entre(-0.9, 0.9);
    return { x: paraDireita ? entre(W * 0.58, W + tw * 2) : entre(-tw * 2, W * 0.32), y: entre(teto, chao), g };
  };
  return {
    teto, chao,
    /** Começa fora da tela, à direita, e entra deslizando. */
    comeco: () => ({ x: W + tw * 2.5, y: Math.min(chao, abre.y + abre.h * 0.9), g: Math.PI }),
    proximo(de, passo) {
      const paraDireita = escolherLado(de);
      let melhor = null;
      for (let i = 0; i < TENTATIVAS; i += 1) {
        const pontos = curvar(de, sortear(paraDireita), tw * DOBRA, passo);
        const valor = custo(pontos) + custo(reta(pontos.at(-1), passo));
        if (!melhor || valor < melhor.valor) melhor = { pontos, valor };
      }
      const { x, y } = melhor.pontos.at(-1);
      // Só descansa à vista e longe do texto.
      const aVista = x > tw && x < W - tw && textos.every((c) => atePerto(c, x, y) > tw);
      return { pontos: melhor.pontos, pausa: aVista && sorteio() < 0.6 ? entre(0.9, 2.4) : 0 };
    },
  };
}
