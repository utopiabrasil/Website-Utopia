// Os botões de pausa: um na abertura e outro junto do logo do fim, com o mesmo estado (U-013).
// Existem só enquanto há movimento. Sem JavaScript ou com movimento reduzido, não aparecem.
const avisar = () => dispatchEvent(new Event('utopia:pausa'));

/** Anota em `estado[campo]` se o elemento está na tela. */
const vigiar = (estado, campo, elemento) => {
  const olho = new IntersectionObserver((entradas) => {
    estado[campo] = entradas.at(-1).isIntersecting;
    avisar();
  });
  olho.observe(elemento);
  return olho;
};

export function criarPausa(estado, { abertura, fim, logoDoFim }, sinal) {
  const criar = (lugar, extra) => {
    const botao = Object.assign(document.createElement('button'), { className: 'pausa', type: 'button', ...extra });
    botao.addEventListener('click', () => {
      estado.pausado = !estado.pausado;
      escrever();
      avisar();
    });
    lugar.append(botao);
    return botao;
  };
  const botoes = [criar(abertura, { id: 'pausa' }), criar(fim, { id: 'pausa-fim', className: 'pausa pausa--fim' })];
  function escrever() {
    botoes.forEach((botao) => { botao.textContent = estado.pausado ? 'Continuar animação' : 'Pausar animação'; });
  }
  escrever();
  const olhos = [vigiar(estado, 'aVista', botoes[0]), vigiar(estado, 'fimAVista', logoDoFim)];
  sinal.addEventListener('abort', () => {
    olhos.forEach((olho) => olho.disconnect());
    botoes.forEach((botao) => botao.remove());
    Object.assign(estado, { pausado: false, aVista: false, fimAVista: false });
  }, { once: true });
}
