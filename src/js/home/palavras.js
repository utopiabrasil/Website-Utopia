// A última palavra do título gira, com a palavra gigante do fundo e os dois balões acompanhando.
const TROCA_MS = 4000;
const SUMIR_MS = 250;
const CENAS = [
  { palavra: 'negócio', entra: 'Quanto custa?', sai: 'Respondido e anotado' },
  { palavra: 'bar', entra: 'Mais 2 chopes, mesa 5', sai: 'Pedido no balcão' },
  { palavra: 'consultório', entra: 'Tem horário terça?', sai: 'Agenda: terça, 14:00' },
  { palavra: 'e-commerce', entra: 'Meu pedido já saiu?', sai: 'Status enviado ao cliente' },
  { palavra: 'escritório', entra: 'Me manda o boleto?', sai: 'Cobrança enviada' },
  { palavra: 'site', entra: 'Quero um orçamento', sai: 'Contato novo no painel' },
];
const um = (seletor) => document.querySelector(seletor);

function criarTexto(palavra) {
  const texto = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  texto.setAttribute('x', '424');
  texto.setAttribute('y', '96');
  texto.setAttribute('text-anchor', 'end');
  texto.textContent = palavra;
  return texto;
}

/** Só anda com o botão de pausa à vista e sem pausa. Ao desligar, volta ao texto do HTML. */
export function girarPalavras(estado, sinal) {
  const giro = um('#giro-negocio');
  const [entra, sai, eco] = ['#entra', '#sai', '#eco'].map(um);
  const macios = [um('.balao--entra'), um('.balao--sai'), eco];
  const originais = [giro, entra, sai, eco].map((el) => [el, [...el.childNodes].map((no) => no.cloneNode(true))]);
  const palavras = CENAS.map(({ palavra }, i) => Object.assign(document.createElement('span'), {
    textContent: `${palavra}.`, className: i ? '' : 'on',
  }));
  giro.replaceChildren(...palavras);
  let atual = 0;
  let relogio = 0;
  let sumindo = 0;
  const mostrar = ({ palavra, entra: chega, sai: resposta }) => {
    entra.textContent = chega;
    sai.textContent = resposta;
    eco.replaceChildren(criarTexto(palavra));
    macios.forEach((el) => el.classList.remove('troca-agora'));
  };
  const proxima = () => {
    const anterior = atual;
    atual = (atual + 1) % CENAS.length;
    // O objeto 3D da abertura troca junto (cena/cobra/objetos-cena.js).
    estado.palavra = atual;
    dispatchEvent(new CustomEvent('utopia:palavra', { detail: atual }));
    palavras.forEach((el, i) => {
      el.classList.toggle('on', i === atual);
      el.classList.toggle('saiu', i === anterior);
    });
    macios.forEach((el) => el.classList.add('troca-agora'));
    sumindo = setTimeout(() => mostrar(CENAS[atual]), SUMIR_MS);
  };
  const agendar = () => {
    clearInterval(relogio);
    relogio = !estado.pausado && estado.aVista ? setInterval(proxima, TROCA_MS) : 0;
  };
  addEventListener('utopia:pausa', agendar, { signal: sinal });
  sinal.addEventListener('abort', () => {
    clearInterval(relogio);
    clearTimeout(sumindo);
    estado.palavra = 0;
    macios.forEach((el) => el.classList.remove('troca-agora'));
    originais.forEach(([el, nos]) => el.replaceChildren(...nos));
  }, { once: true });
}
