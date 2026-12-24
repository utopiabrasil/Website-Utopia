// Diz à pele da cobra onde estão os blocos claros e os textos da página de serviço. Mede fora do quadro; no quadro só
// desconta a rolagem.
import { criarUniformes, MAX_TEXTOS } from '../cobra/pele.js';

/** Altura do topo fixo com folga: texto embaixo dele não conta. */
const TOPO_FIXO = 76;
const CLAROS = '.problema, .pessoa, .chamada';
const TEXTOS = [
  '.selo', '.abertura h1', '.abertura__apoio', '.passo h2', '.passo > div > p', '.conversa li', '.perguntas h2',
  '.perguntas summary', '.chamada h2', '.chamada p',
].join(', ');

export function criarLuz() {
  const uniformes = criarUniformes();
  const { uTela, uClaro, uTexto } = uniformes;
  const claros = [...document.querySelectorAll(CLAROS)];
  const elementos = [...document.querySelectorAll(TEXTOS)];
  const faixa = document.createRange();
  let lugares = { claros: [], textos: [] };

  const naPagina = (r) => ({ x0: r.left, x1: r.right, y: r.top + scrollY, h: r.height });
  const medirTexto = (el) => {
    faixa.selectNodeContents(el);
    return naPagina(faixa.getBoundingClientRect());
  };

  return {
    uniformes,
    medir() {
      lugares = {
        claros: claros.map((el) => naPagina(el.getBoundingClientRect())),
        textos: elementos.map(medirTexto).filter((t) => t.x1 > t.x0),
      };
    },
    /** Devolve se há bloco claro à vista. */
    atualizar({ rolagem, altura, densidade, alturaDaTela }) {
      uTela.value.set(1 / densidade, alturaDaTela);
      lugares.claros.forEach((b, i) => uClaro.value[i].set(b.x0, b.y - rolagem, b.x1, b.y - rolagem + b.h));
      let n = 0;
      for (const t of lugares.textos) {
        const topo = t.y - rolagem;
        if (n < MAX_TEXTOS && topo + t.h > TOPO_FIXO && topo < altura) {
          uTexto.value[n++].set(t.x0, Math.max(topo, TOPO_FIXO), t.x1, topo + t.h);
        }
      }
      while (n < MAX_TEXTOS) uTexto.value[n++].set(0, 0, 0, 0);
      return lugares.claros.some((b) => b.y - rolagem < altura && b.y + b.h - rolagem > 0);
    },
  };
}
