// Liga e desliga o movimento da home. Sem ele, a página é o estado parado de home.css, inteiro.
import { criarPausa } from './pausa.js';
import { girarPalavras } from './palavras.js';
import { ligarRolagem } from './rolagem.js';

const raiz = document.documentElement;
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * `vaiTentar3d`: reserva desde já o lugar dos palcos presos, para a página não pular quando o 3D entrar.
 * `montada`: promessa da página inteira; a rolagem mede todas as seções, então espera por ela.
 */
export function ligarMovimento(estado, { montada, vaiTentar3d }) {
  if (menosMovimento.matches) return;
  const controle = new AbortController();
  const { signal: sinal } = controle;
  raiz.classList.add('anima');
  raiz.classList.toggle('com-obra', vaiTentar3d);
  menosMovimento.addEventListener('change', () => {
    controle.abort();
    raiz.classList.remove('anima', 'com-obra');
  }, { signal: sinal });
  girarPalavras(estado, sinal);
  montada.then(() => { if (!sinal.aborted) ligarRolagem(estado, sinal); });
  const [abertura, fim, logoDoFim] = ['.maquininha', '.chamada', '.chamada__simbolo'].map((s) => document.querySelector(s));
  criarPausa(estado, { abertura, fim, logoDoFim }, sinal);
}

/** O 3D não veio ou parou. Quem já passou dos palcos fica com eles e a cobra enrolada: tirá-los faria a página pular. */
export function soltarPalcos() {
  const aindaNaoViu = document.querySelector('.servicos').getBoundingClientRect().top > innerHeight;
  if (aindaNaoViu) raiz.classList.remove('com-obra');
}
