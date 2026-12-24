// Quadro lento não encerra o 3D na hora: fica a imagem parada, e de tempos em tempos um segundo de quadros vazios
// mostra se o computador aliviou. As contas estão em regras.js.
import { criarVoltas } from './regras.js';

const SONDA_MS = 1000;

/** `comecar({ aoVoltar, aoDesistir })` chama um dos dois, uma vez. */
export function criarDescanso() {
  const voltas = criarVoltas();
  let relogio = 0;
  let id = 0;

  const sondar = (seguir) => {
    let inicio = 0;
    let quadros = 0;
    const contar = (agora) => {
      if (!inicio) inicio = agora;
      else quadros += 1;
      if (agora - inicio < SONDA_MS) id = requestAnimationFrame(contar);
      else seguir(voltas.aliviou(agora - inicio, quadros));
    };
    id = requestAnimationFrame(contar);
  };
  function comecar({ aoVoltar, aoDesistir }) {
    const espera = voltas.espera();
    if (espera === null) {
      aoDesistir();
      return;
    }
    const tentar = () => {
      // Aba escondida não tem quadros: espera ela voltar sem gastar a tentativa.
      if (document.hidden) relogio = setTimeout(tentar, espera);
      else sondar((aliviou) => (aliviou ? aoVoltar() : comecar({ aoVoltar, aoDesistir })));
    };
    relogio = setTimeout(tentar, espera);
  }
  return {
    comecar,
    encerrar() {
      clearTimeout(relogio);
      cancelAnimationFrame(id);
    },
  };
}
