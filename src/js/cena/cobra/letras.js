// A sombra atrás do texto (U-015). Quem a desenha são as próprias letras, em CSS (.cobra-atras em home-movimento.css):
// ela acompanha a palavra da vez, a rolagem e o tamanho da janela sem medir nada. Aqui só se decide em que texto ela liga.
import { LADOS } from './secao.js';

// Grupos com um fundo de uma cor só, a mesma cor da sombra.
const TEXTOS = [
  '.selo', '.abertura__texto h1', '.abertura__apoio', '.maquina__titulo', '.maquina__nota', '.quem__frase', '.quem__texto',
  '.projetos__cabeca > *', '.mundo__texto', '.cena-bq__texto', '.historia__nota', '.co__nota', '.co__telas figcaption',
  '.servicos__cabeca', '.lista a', '.clientes h2', '.logos__nome', '.como__cabeca', '.trilho li', '.chamada > h2', '.chamada > p',
].join(', ');
const CLASSE = 'cobra-atras';
// Em tela estreita estas listas rolam por baixo do palco, onde a cobra fica: ela não passa atrás delas.
const SOB_O_PALCO = '.trilho li, .lista a';
// Preso na tela, este texto passa por cima da meia-lua da seção seguinte: ali a sombra preta apareceria no verde.
const PRESO = '.maquina__nota';
const alturaDaCurva = () => Math.min(160, innerWidth * 0.22);
/** Um anel do corpo a cada quatro: mais perto que a folga. */
export const PASSO_DOS_PONTOS = LADOS * 3 * 4;
const LEITURAS_POR_QUADRO = 2;
/** Folga em pixels, além da cobra: acende antes de ela chegar e apaga um pouco depois. */
const ACENDE = 36;
const APAGA = 70;

/** Algum ponto do corpo está a menos de `folga` do texto? `posicao` vem da malha, em unidades da cena. */
export function encosta({ esquerda, topo, largura: w, altura: h }, posicao, { largura, altura, u }, folga) {
  if (!posicao) return false;
  const [x0, x1] = [esquerda - folga, esquerda + w + folga];
  const [y0, y1] = [topo - folga, topo + h + folga];
  for (let p = 0; p < posicao.length; p += PASSO_DOS_PONTOS) {
    const x = posicao[p] / u + largura / 2;
    const y = altura / 2 - posicao[p + 1] / u;
    if (x > x0 && x < x1 && y > y0 && y < y1) return true;
  }
  return false;
}

/** Um rodízio: quais de `total` ler neste quadro. */
export function criarVez(porQuadro) {
  let proximo = 0;
  return (total) => Array.from({ length: Math.min(total, porQuadro) }, () => {
    const i = proximo % total;
    proximo = i + 1;
    return i;
  });
}

/** `textos`: seletor dos grupos de texto da página; sem ele, os da home. */
export function criarSombraDasLetras(textos = TEXTOS) {
  const elementos = [...document.querySelectorAll(textos)];
  const acesos = new Set();
  const vez = criarVez(LEITURAS_POR_QUADRO);
  let lugares = [];
  const acender = (el, sim) => {
    if (acesos.has(el) === sim) return;
    el.classList.toggle(CLASSE, sim);
    if (sim) acesos.add(el);
    else acesos.delete(el);
  };
  return {
    medir() {
      const meiaLua = document.querySelector('.quem');
      const curva = meiaLua ? meiaLua.getBoundingClientRect().top + scrollY - alturaDaCurva() : Infinity;
      const estreita = matchMedia('(max-width: 899px)').matches;
      lugares = elementos.filter((el) => !(estreita && el.matches(SOB_O_PALCO))).map((el) => {
        const r = el.getBoundingClientRect();
        return { el, esquerda: r.left, topo: r.top + scrollY, largura: r.width, altura: r.height, limite: el.matches(PRESO) ? curva : Infinity };
      });
    },
    /** `posicao`: a malha do corpo, ou null sem cobra na tela. `ler`: leitura ao vivo, porque há texto que anda com a rolagem. */
    atualizar(posicao, { rolagem, ler, tw, ...tela }) {
      const perto = lugares.filter(({ topo, altura }) => topo - rolagem < tela.altura * 1.3 && topo + altura - rolagem > -tela.altura * 0.3);
      if (posicao) vez(perto.length).forEach((i) => {
        const agora = ler(perto[i].el);
        Object.assign(perto[i], agora, { topo: agora.topo + rolagem });
      });
      const ligar = new Set(perto.filter((l) => l.topo + l.altura < l.limite && encosta(
        { ...l, topo: l.topo - rolagem }, posicao, tela, tw + (acesos.has(l.el) ? APAGA : ACENDE),
      )).map(({ el }) => el));
      elementos.forEach((el) => acender(el, ligar.has(el)));
    },
    soltar: () => elementos.forEach((el) => acender(el, false)),
  };
}
