// O objeto 3D da página de serviço é um só: fica na caixa de uma tela, encolhe e reaparece na seguinte já como o objeto
// dela. Ele nunca anda entre as duas: no caminho fica o texto da tela seguinte. Contas puras.
import { limita } from '../regras.js';
import { suave } from '../cobra/rolo.js';

/** Trecho do caminho entre duas telas em que acontece a troca: a primeira metade encolhe, a segunda cresce. */
const SAI = 0.3;
const CHEGA = 0.7;
/** Fração da tela em que o avanço de um objeto acontece, terminando quando a caixa chega ao meio. */
const SUBIDA = 0.35;

/** `caixas`: lugares na página, de cima para baixo. Devolve qual objeto desenhar (`obra`), onde (na tela), de que tamanho (`escala`, de 0 a 1) e quanto cada um já andou. */
export function lugarDoAtor(caixas, rolagem, altura) {
  const meio = rolagem + altura / 2;
  const passadas = caixas.filter((c) => c.cy <= meio).length;
  const de = Math.min(caixas.length - 1, Math.max(0, passadas - 1));
  const para = passadas ? Math.min(caixas.length - 1, de + 1) : de;
  const [a, b] = [caixas[de], caixas[para]];
  const f = para === de ? 0 : limita((meio - a.cy) / (b.cy - a.cy));
  const k = limita((f - SAI) / (CHEGA - SAI));
  const chegou = k >= 0.5;
  const c = chegou ? b : a;
  return {
    de, para, k, obra: chegou ? para : de,
    escala: suave(Math.abs(2 * k - 1)),
    cx: c.cx, cy: c.cy - rolagem, w: c.w, h: c.h,
    avancos: caixas.map((c) => limita((meio - c.cy + altura * SUBIDA) / (altura * SUBIDA))),
  };
}
