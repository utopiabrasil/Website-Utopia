import './site.js';

// Estado que a cena 3D (fase 2) vai ler; o evento utopia:pausa entra com o botão de pausa.
window.utopia = { viagem: 0, passo: 0, pausado: false };

// No celular, o botão do topo aparece quando o da abertura sai da tela.
const topo = document.querySelector('.topo');
new IntersectionObserver(([e]) => topo.classList.toggle('com-cta', !e.isIntersecting && e.boundingClientRect.top < 0))
  .observe(document.querySelector('#cta-abertura'));
