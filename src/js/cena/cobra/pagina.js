// Lê a página para o roteiro da cobra. Só roda na montagem e quando o tamanho muda, nunca no quadro.
const um = (seletor) => document.querySelector(seletor);

const caixa = (el, topoDe = -window.scrollY) => {
  const r = el.getBoundingClientRect();
  const y = r.top - topoDe;
  return { x: r.left, y, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: y + r.height / 2 };
};

/** Muda só com largura ou altura da página: a barra do celular abrindo não refaz o caminho. */
export const assinaturaDaPagina = () => `${document.documentElement.clientWidth}|${document.body.scrollHeight}`;

/** O palco preso dos passos do projeto, e de onde até onde ele fica preso. */
function lerObra() {
  const el = um('#obra');
  if (!el.offsetHeight) return null;
  const topo = Number.parseFloat(getComputedStyle(el).top) || 0;
  const como = caixa(um('.como'));
  const respiro = Number.parseFloat(getComputedStyle(um('.como')).paddingBottom) || 0;
  el.style.position = 'static';
  const solta = caixa(el);
  el.style.position = '';
  const de = solta.y - topo;
  const ate = Math.max(de + 1, como.y + como.h - respiro - solta.h - topo);
  return { x: solta.cx, y: topo + solta.h / 2, w: solta.w, h: solta.h, de, ate };
}

export function lerPagina() {
  const W = document.documentElement.clientWidth;
  const preso = um('.maquina__preso');
  const noPreso = (el) => caixa(el, preso.getBoundingClientRect().top);
  const exemplo = um('.exemplo.on') ?? um('.exemplo');
  return {
    W, H: window.innerHeight, movel: W < 900, pagina: document.documentElement.scrollHeight,
    maquina: caixa(um('.maquina')), presoAlto: preso.offsetHeight, obra: lerObra(),
    msg: noPreso(exemplo.querySelector('.msg')), saida: noPreso(exemplo.querySelector('.saida')), alvo: noPreso(um('#alvo-maquina')),
    abre: caixa(um('#alvo-abertura')), fecha: caixa(um('.chamada__simbolo')),
    quem: caixa(um('.quem')), alvoQuem: caixa(um('#alvo-quem')),
    bq: caixa(um('.mundo.bq')), cenas: [...document.querySelectorAll('.cena-bq__tela')].map((el) => caixa(el)),
    conversa: caixa(um('.co__conversa')), clientes: caixa(um('.clientes')),
  };
}
