// Por onde a cobra anda numa página de serviço: enrolada na abertura, um lado de cada vez por baixo de cada objeto e, no fim,
// o logo. Contas puras, em pixels da página.
import { montarCaminho } from '../cobra/caminho.js';
import { GROSSURA } from '../cobra/rolo.js';
import { chamada, criarCaneta, LARGURA } from '../cobra/roteiro.js';

/** Enrolada embaixo do objeto da abertura, e sai pela direita. */
function ninho({ itens, na, H, R, W, tw, fora }, c) {
  itens.push({ rolo: true, S1: H * 0.04, cx: c.cx, cy: c.cy });
  na(H * 0.14, c.cx - R * 1.3, c.cy + R * 0.9, { z: R * 0.45, onda: 0 });
  na(H * 0.24, c.cx, c.cy + R * 1.7, { z: R * 0.2, onda: 0.4 });
  na(H * 0.36, Math.min(W - tw, c.cx + R * 1.4), c.cy + R * 2.2);
  na(H * 0.48, W + fora, c.cy + R * 2.4);
}

/** Entra de um lado, passa pela frente da beirada do objeto, volta por baixo dele e sai do outro lado. */
function passar({ na, ver, W, R, fora }, { palco }, lado) {
  const [deste, doOutro] = lado > 0 ? [W + fora, -fora] : [-fora, W + fora];
  na(ver(palco.y, 0.8), deste, palco.y);
  na(ver(palco.cy, 0.66), palco.cx + lado * palco.w * 0.42, palco.cy - palco.h * 0.1, { z: R * 0.15 });
  na(ver(palco.cy, 0.5), palco.cx, palco.y + palco.h * 1.02, { z: R * 0.3 });
  na(ver(palco.cy, 0.34), palco.cx - lado * palco.w * 0.46, palco.cy + palco.h * 0.3);
  na(ver(palco.cy, 0.16), doOutro, palco.y + palco.h);
}

/** Telas de alturas diferentes podem pedir dois pontos fora de ordem: a rolagem nunca volta. */
function emOrdem(itens, H) {
  let antes = 0;
  for (const item of itens) {
    if (item.rolo) antes = item.S1;
    else {
      item.S = Math.max(item.S, antes + H * 0.02);
      antes = item.S;
    }
  }
}

/**
 * `p`: { W, H, pagina, ninho, telas, fecha }. `telas` são as seções entre a abertura e a chamada, com a caixa `palco`
 * do objeto de cada uma. Devolve o mesmo que o quadro da home espera de um caminho.
 */
export function montarRotaDeServico(p) {
  const R = p.fecha.w / LARGURA.fecha;
  const tw = R * GROSSURA;
  const desloca = (S) => S;
  const caneta = criarCaneta({ W: p.W, H: p.H, R, tw, desloca });
  ninho(caneta, p.ninho);
  // Uma sai pela esquerda, a seguinte entra pela esquerda: ela nunca atravessa a tela só para mudar de lado.
  p.telas.forEach((tela, i) => passar(caneta, tela, i % 2 ? -1 : 1));
  emOrdem(caneta.itens, p.H);
  const roloFim = chamada(caneta, p);
  return { ...montarCaminho(caneta.itens, R, tw), desloca, R, tw, H: p.H, heroi: caneta.itens[0], roloFim, roloObra: null };
}
