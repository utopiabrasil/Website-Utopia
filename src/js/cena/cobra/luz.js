// Diz à pele da cobra onde estão os blocos claros e os textos. Mede fora do quadro; no quadro só desconta a rolagem.
import { criarUniformes, MAX_TEXTOS } from './pele.js';

/** Altura do topo fixo com folga: texto embaixo dele não conta. */
const TOPO_FIXO = 76;
const CLAROS = ['.quem', '.clientes', '.chamada', '.mundo.bq'];
const TEXTOS = [
  '.abertura__texto .linha', '.abertura__apoio', '.selo', '.maquina__titulo', '.maquina__nota', '.quem__frase', '.quem__texto',
  '.projetos__cabeca > *', '.mundo__texto > *', '.cena-bq__texto', '.servicos__cabeca > *', '.lista h3', '.lista p',
  '.como__cabeca h2', '.trilho h3', '.trilho p', '.chamada > h2', '.chamada > p', '.co__nota', '.clientes h2',
].join(', ');

export function criarLuz() {
  const uniformes = criarUniformes();
  const { uTela, uClaro, uTexto, uTras } = uniformes;
  const claros = CLAROS.map((s) => document.querySelector(s));
  const preso = document.querySelector('.maquina__preso');
  const maquina = document.querySelector('.maquina');
  const como = document.querySelector('.como');
  const obra = document.querySelector('#obra');
  const elementos = [...document.querySelectorAll(TEXTOS)];
  const faixa = document.createRange();
  let lugares = { claros: [], textos: [] };

  const naPagina = (el) => {
    const r = el.getBoundingClientRect();
    return { x0: r.left, x1: r.right, y: r.top + scrollY, h: r.height };
  };
  const medirTexto = (el, topoPreso) => {
    faixa.selectNodeContents(el);
    const r = faixa.getBoundingClientRect();
    const fixo = preso.contains(el);
    return { x0: r.left, x1: r.right, y: r.top - (fixo ? topoPreso : -scrollY), h: r.height, fixo, trilho: el.closest('.trilho') !== null };
  };
  const escreverTextos = (rolagem, altura, topoPreso, presoAte) => {
    let n = 0;
    for (const t of lugares.textos) {
      if (n === MAX_TEXTOS) return;
      if (t.fixo && topoPreso === null) continue;
      const topo = t.fixo ? topoPreso + t.y : t.y - rolagem;
      const teto = t.trilho ? Math.max(TOPO_FIXO, presoAte) : TOPO_FIXO;
      if (topo + t.h > teto && topo < altura) uTexto.value[n++].set(t.x0, Math.max(topo, teto), t.x1, topo + t.h);
    }
    while (n < MAX_TEXTOS) uTexto.value[n++].set(0, 0, 0, 0);
  };

  return {
    uniformes,
    medir() {
      const topoPreso = preso.getBoundingClientRect().top;
      lugares = {
        claros: claros.map(naPagina),
        maquina: naPagina(maquina),
        como: naPagina(como),
        textos: elementos.map((el) => medirTexto(el, topoPreso)).filter((t) => t.x1 > t.x0),
      };
    },
    /** `lerPreso` lê ao vivo só o que fica preso na tela. Devolve se há bloco claro à vista. */
    atualizar({ rolagem, altura, celular, tw, densidade, alturaDaTela, lerPreso }) {
      const aVista = (b) => b.y - rolagem < altura && b.y + b.h - rolagem > 0;
      uTela.value.set(1 / densidade, alturaDaTela);
      lugares.claros.forEach((b, i) => uClaro.value[i].set(b.x0, b.y - rolagem, b.x1, b.y - rolagem + b.h));
      const bq = lugares.claros.at(-1);
      uTras.value.set(bq.x0, bq.y - rolagem - 12, bq.x1, bq.y - rolagem + tw * 2.4);
      const topoPreso = aVista(lugares.maquina) ? lerPreso(preso).topo : null;
      const obraPresa = celular && aVista(lugares.como) && lugares.como.y < rolagem ? lerPreso(obra) : null;
      escreverTextos(rolagem, altura, topoPreso, obraPresa ? obraPresa.topo + obraPresa.altura : 0);
      return lugares.claros.some(aVista);
    },
  };
}
