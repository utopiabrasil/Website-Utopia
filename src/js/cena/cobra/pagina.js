// Lê a página para o roteiro da cobra. Só roda na montagem e quando o tamanho muda, nunca no quadro.
import { MEIA_ALTURA } from './rolo.js';
import { LARGURA } from './roteiro.js';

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

/**
 * O 3D tem um raio só, o do logo da abertura: a caixa do logo do fim acompanha (o CSS dá o teto).
 * Enrolada, a cobra é um pouco mais alta que o logo (MEIA_ALTURA): o palco dos passos e a chamada abrem esse espaço.
 */
function igualarFecho() {
  const R = um('.marca').getBoundingClientRect().width / LARGURA.abre;
  const fecho = um('.chamada__simbolo');
  const teto = `${(R * LARGURA.fecha).toFixed(1)}px`;
  if (fecho.style.getPropertyValue('--teto') !== teto) fecho.style.setProperty('--teto', teto);
  fecho.style.marginBottom = `${Math.round(R * (MEIA_ALTURA - 1))}px`;
  um('#obra').style.minHeight = `max(220px, ${Math.ceil(2 * MEIA_ALTURA * R)}px)`;
}

/** Só as letras contam: a caixa do título vai até o meio da tela. */
function letras(el) {
  const faixa = document.createRange();
  faixa.selectNodeContents(el);
  return caixa(faixa);
}

/** O que a cobra não pode tapar enquanto passeia pela abertura. */
const lerAbertura = () => ({
  textos: [...document.querySelectorAll('.abertura__texto :is(.selo, .linha, .abertura__apoio, .botao)')]
    .map((el) => (el.matches('.botao') ? caixa(el) : letras(el))),
  baloes: [...document.querySelectorAll('.maquininha :is(.balao, .pausa)')].map((el) => caixa(el)),
});

export function lerPagina() {
  igualarFecho();
  const W = document.documentElement.clientWidth;
  const preso = um('.maquina__preso');
  const noPreso = (el) => caixa(el, preso.getBoundingClientRect().top);
  const exemplo = um('.exemplo.on') ?? um('.exemplo');
  return {
    W, H: window.innerHeight, movel: W < 900, pagina: document.documentElement.scrollHeight,
    maquina: caixa(um('.maquina')), presoAlto: preso.offsetHeight, obra: lerObra(),
    msg: noPreso(exemplo.querySelector('.msg')), saida: noPreso(exemplo.querySelector('.saida')), alvo: noPreso(um('#alvo-maquina')),
    ...lerAbertura(), abre: caixa(um('.marca')), fecha: caixa(um('.chamada__simbolo')),
    quem: caixa(um('.quem')), alvoQuem: caixa(um('#alvo-quem')),
    bq: caixa(um('.mundo.bq')), cenas: [...document.querySelectorAll('.cena-bq__tela')].map((el) => caixa(el)),
    conversa: caixa(um('.co__conversa')), clientes: caixa(um('.clientes')),
  };
}
