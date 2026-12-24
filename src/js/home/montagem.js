// Monta a home em partes: primeiro a abertura, depois uma seção por quadro. De uma vez só, um celular lento fica meio segundo preso.
// `.espera` (home-movimento.css) só adia o que está fora da tela; se o script parar no meio, o navegador mostra a seção ao chegar nela.
import { depoisDePintar } from '../cena/folga.js';

const PARTES = '.maquina, .quem, .projetos__cabeca, .mundo, .servicos, .clientes, .como, .chamada, .rodape';

/**
 * Quem volta, recarrega ou chega por uma âncora precisa da página na altura certa desde o começo.
 * Não pergunta a rolagem: isso obrigaria o navegador a montar a página toda antes da resposta.
 */
const chegouPeloTopo = () => !location.hash && performance.getEntriesByType('navigation')[0]?.type === 'navigate';

/** Resolve com a página inteira montada. */
export async function montarEmPartes() {
  if (!chegouPeloTopo()) return;
  const partes = [...document.querySelectorAll(PARTES)];
  partes.forEach((el) => el.classList.add('espera'));
  await depoisDePintar();
  for (const el of partes) {
    el.classList.remove('espera');
    await depoisDePintar();
  }
}
