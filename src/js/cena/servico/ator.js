// O objeto 3D da página de serviço é um só: fica na caixa de uma tela, viaja até a seguinte e vira o objeto dela. Contas puras.
import { limita } from '../regras.js';
import { suave } from '../cobra/rolo.js';

const mistura = (a, b, k) => a + (b - a) * k;
/** Trecho do caminho entre duas telas em que ele está viajando; antes e depois acompanha a caixa. */
const SAI = 0.3;
const CHEGA = 0.7;
/** Fração da tela em que o avanço de um objeto acontece, terminando quando a caixa chega ao meio. */
const SUBIDA = 0.35;

/** `caixas`: lugares na página, de cima para baixo. Devolve onde desenhar (na tela), entre quais objetos e quanto cada um já andou. */
export function lugarDoAtor(caixas, rolagem, altura) {
  const meio = rolagem + altura / 2;
  const passadas = caixas.filter((c) => c.cy <= meio).length;
  const de = Math.min(caixas.length - 1, Math.max(0, passadas - 1));
  const para = passadas ? Math.min(caixas.length - 1, de + 1) : de;
  const [a, b] = [caixas[de], caixas[para]];
  const f = para === de ? 0 : limita((meio - a.cy) / (b.cy - a.cy));
  const k = suave(limita((f - SAI) / (CHEGA - SAI)));
  return {
    de, para, k,
    cx: mistura(a.cx, b.cx, k), cy: mistura(a.cy, b.cy, k) - rolagem,
    w: mistura(a.w, b.w, k), h: mistura(a.h, b.h, k),
    avancos: caixas.map((c) => limita((meio - c.cy + altura * SUBIDA) / (altura * SUBIDA))),
  };
}
