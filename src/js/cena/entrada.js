// Como o 3D aparece e some na página (U-011). O movimento do logo até a cobra está em cobra/transicao.js.
const raiz = document.documentElement;

/** Chamada uma vez, com tudo baixado e preparado e o primeiro quadro já desenhado: nada pesado começa depois disto. */
export function entrar() {
  raiz.classList.add('tem3d');
  // O primeiro quadro é igual à foto parada: ela só sai depois que ele está na tela, e ninguém vê a troca.
  requestAnimationFrame(() => {
    if (raiz.classList.contains('tem3d')) raiz.classList.add('entrou');
  });
}

/** A cobra está formada: os balões podem entrar. Antes disso eles cobririam o logo. */
export function mostrarBaloes() {
  raiz.classList.add('cobra-pronta');
}

/** Qualquer parada: volta a imagem parada na hora. */
export function sair() {
  raiz.classList.remove('tem3d', 'entrou');
  mostrarBaloes();
}
