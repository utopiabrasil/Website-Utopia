// Diz à pele da cobra onde estão os blocos claros da página de serviço. Mede fora do quadro; no quadro só desconta a rolagem.
import { criarUniformes } from '../cobra/pele.js';

const CLAROS = '.passo--neon, .passo--claro, .chamada';

export function criarLuz() {
  const uniformes = criarUniformes();
  const { uTela, uClaro } = uniformes;
  const claros = [...document.querySelectorAll(CLAROS)];
  let lugares = [];

  const naPagina = (el) => {
    const r = el.getBoundingClientRect();
    return { x0: r.left, x1: r.right, y: r.top + scrollY, h: r.height };
  };

  return {
    uniformes,
    medir() { lugares = claros.map(naPagina); },
    /** Devolve se há bloco claro à vista. */
    atualizar({ rolagem, altura, densidade, alturaDaTela }) {
      uTela.value.set(1 / densidade, alturaDaTela);
      lugares.forEach((b, i) => uClaro.value[i].set(b.x0, b.y - rolagem, b.x1, b.y - rolagem + b.h));
      return lugares.some((b) => b.y - rolagem < altura && b.y + b.h - rolagem > 0);
    },
  };
}
