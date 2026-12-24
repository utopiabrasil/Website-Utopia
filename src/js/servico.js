// Página de serviço com cena (U-007): pede o 3D, e cria os botões de pausa só quando há movimento.
import './site.js';
import { prepararCena } from './cena/carregar.js';
import { criarPausa } from './home/pausa.js';

// Mesmo contrato da home: a página escreve, a cena lê.
window.utopia = { servico: 0, pausado: false, aVista: false, fimAVista: false, cena: null };

const raiz = document.documentElement;
const movimento = new AbortController();

/** O 3D não veio ou parou: ficam os desenhos parados e não há o que pausar. */
function parar() {
  raiz.classList.remove('com-obra');
  movimento.abort();
}

prepararCena(window.utopia, {
  carregarCena: () => import('./cena/servico/palco-servico.js'), montada: Promise.resolve(), aoParar: parar,
});

if (window.utopia.cena?.situacao !== 'parada') {
  raiz.classList.add('com-obra');
  const um = (seletor) => document.querySelector(seletor);
  criarPausa(window.utopia, { abertura: um('.abertura__palco'), fim: um('.chamada'), logoDoFim: um('.chamada__simbolo') }, movimento.signal);
}
