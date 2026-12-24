// Diz à pele da cobra onde estão os blocos claros. Mede fora do quadro; no quadro só desconta a rolagem.
import { criarUniformes } from './pele.js';

const CLAROS = ['.quem', '.clientes', '.chamada', '.mundo.bq'];

export function criarLuz() {
  const uniformes = criarUniformes();
  const { uTela, uClaro, uTras } = uniformes;
  const claros = CLAROS.map((s) => document.querySelector(s));
  let lugares = [];

  const naPagina = (el) => {
    const r = el.getBoundingClientRect();
    return { x0: r.left, x1: r.right, y: r.top + scrollY, h: r.height };
  };

  return {
    uniformes,
    medir() { lugares = claros.map(naPagina); },
    /** Devolve se há bloco claro à vista. */
    atualizar({ rolagem, altura, tw, densidade, alturaDaTela }) {
      const aVista = (b) => b.y - rolagem < altura && b.y + b.h - rolagem > 0;
      uTela.value.set(1 / densidade, alturaDaTela);
      lugares.forEach((b, i) => uClaro.value[i].set(b.x0, b.y - rolagem, b.x1, b.y - rolagem + b.h));
      const bq = lugares.at(-1);
      uTras.value.set(bq.x0, bq.y - rolagem - 12, bq.x1, bq.y - rolagem + tw * 2.4);
      return lugares.some(aVista);
    },
  };
}
