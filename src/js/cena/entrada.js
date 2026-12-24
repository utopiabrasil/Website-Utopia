// Como o 3D aparece e some. A transição da U-011 troca só este arquivo.
const raiz = document.documentElement;

/** Chamada uma vez, com tudo baixado e preparado e o primeiro quadro já desenhado: nada pesado começa depois disto. */
export function entrar() {
  raiz.classList.add('tem3d');
}

/** Qualquer parada: volta a imagem parada na hora. */
export function sair() {
  raiz.classList.remove('tem3d');
}
