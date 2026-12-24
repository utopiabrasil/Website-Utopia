import './site.js';
import { prepararCena } from './cena/carregar.js';
import { montarEmPartes } from './home/montagem.js';
import { ligarMovimento, soltarPalcos } from './home/movimento.js';

// Estado que a página escreve e a cena 3D lê. `cena` diz se o 3D está ativo ou por que ficou a imagem parada.
window.utopia = { servico: 0, pausado: false, aVista: false, cena: null };

// No celular, o botão do topo aparece quando o da abertura sai da tela.
const topo = document.querySelector('.topo');
new IntersectionObserver(([e]) => topo.classList.toggle('com-cta', !e.isIntersecting && e.boundingClientRect.top < 0))
  .observe(document.querySelector('#cta-abertura'));

const montada = montarEmPartes();
prepararCena(window.utopia, { montada, aoParar: soltarPalcos });
ligarMovimento(window.utopia, { montada, vaiTentar3d: window.utopia.cena?.situacao !== 'parada' });
