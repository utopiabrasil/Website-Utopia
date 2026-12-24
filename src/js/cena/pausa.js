// Botão de pausa: existe só enquanto há movimento. Sem JavaScript ou com a imagem parada, não aparece.
export function criarPausa(estado, lugar, sinal) {
  const avisar = () => dispatchEvent(new Event('utopia:pausa'));
  const botao = Object.assign(document.createElement('button'), {
    id: 'pausa', className: 'pausa', type: 'button', textContent: 'Pausar',
  });
  botao.addEventListener('click', () => {
    estado.pausado = !estado.pausado;
    botao.textContent = estado.pausado ? 'Continuar' : 'Pausar';
    avisar();
  });
  const olho = new IntersectionObserver((entradas) => {
    estado.aVista = entradas.at(-1).isIntersecting;
    avisar();
  });
  lugar.append(botao);
  olho.observe(botao);
  sinal.addEventListener('abort', () => {
    olho.disconnect();
    botao.remove();
    Object.assign(estado, { pausado: false, aVista: false });
  }, { once: true });
}
