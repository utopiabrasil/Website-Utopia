// Comum às páginas novas. Sem este arquivo a página continua inteira.
const menu = document.querySelector('#menu');
const botao = document.querySelector('.topo__menu');

// Navegador sem Popover: o mesmo botão liga e desliga uma classe.
function menuSemPopover() {
  menu.removeAttribute('popover');
  botao.removeAttribute('popovertarget');
  const mostrar = (aberto) => {
    menu.classList.toggle('aberto', aberto);
    botao.setAttribute('aria-expanded', String(aberto));
  };
  mostrar(false);
  botao.addEventListener('click', () => mostrar(!menu.classList.contains('aberto')));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.classList.contains('aberto')) return;
    mostrar(false);
    botao.focus();
  });
  return () => mostrar(false);
}

if (menu && botao) {
  const fechar = 'popover' in HTMLElement.prototype ? () => menu.hidePopover() : menuSemPopover();
  menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => fechar()));
  // Tab para fora fecha, para o foco não andar na página atrás do menu aberto.
  menu.addEventListener('focusout', (e) => {
    const para = e.relatedTarget;
    if (para && para !== botao && !menu.contains(para)) fechar();
  });
}

// No celular, o botão do topo aparece quando o da abertura sai da tela. A página não encontrada não tem esse botão.
const topo = document.querySelector('.topo');
const ctaAbertura = document.querySelector('#cta-abertura');
if (topo && ctaAbertura) {
  new IntersectionObserver(([e]) => topo.classList.toggle('com-cta', !e.isIntersecting && e.boundingClientRect.top < 0))
    .observe(ctaAbertura);
}
