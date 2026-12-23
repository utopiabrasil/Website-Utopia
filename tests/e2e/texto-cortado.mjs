// Texto que passa da borda da tela ou do próprio cartão, mesmo quando a página não rola.
// Elemento decorativo não tem texto e por isso não entra.
function medir() {
  const TOLERANCIA = 1;
  const ehCartao = (estilo) => estilo.overflowX !== 'visible'
    || Number.parseFloat(estilo.borderRightWidth) > 0
    || estilo.backgroundColor !== 'rgba(0, 0, 0, 0)';
  const soLeitorDeTela = (el) => Boolean(el) && ((el.offsetWidth <= 1 && el.offsetHeight <= 1)
    || soLeitorDeTela(el.parentElement));
  // Todos os ancestrais que cortam: o mais próximo pode ser um selo que já estourou o cartão.
  const cartoesDe = (el) => {
    if (!el || el === document.body) return [];
    const acima = cartoesDe(el.parentElement);
    return ehCartao(getComputedStyle(el)) ? [el, ...acima] : acima;
  };
  const excesso = (no) => {
    const faixa = document.createRange();
    faixa.selectNodeContents(no);
    const tela = { left: 0, right: document.documentElement.clientWidth };
    const limites = [tela, ...cartoesDe(no.parentElement).map((el) => el.getBoundingClientRect())];
    return Math.max(0, ...[...faixa.getClientRects()].flatMap((caixa) => limites
      .map((limite) => Math.max(caixa.right - limite.right, limite.left - caixa.left))));
  };
  const visivel = (el) => !el.closest('script, style, noscript')
    && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !soLeitorDeTela(el);

  const andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const achados = [];
  while (andar.nextNode()) {
    const no = andar.currentNode;
    if (!no.textContent.trim() || !visivel(no.parentElement)) continue;
    const px = excesso(no);
    if (px > TOLERANCIA) achados.push({ trecho: no.textContent.trim().slice(0, 40), px: Math.round(px) });
  }
  return achados;
}

export const textoCortado = (page) => page.evaluate(medir);
