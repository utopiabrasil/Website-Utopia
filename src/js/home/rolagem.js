// Liga a rolagem aos efeitos da home. Mede fora da rolagem; no quadro, só desconta a posição e escreve o que mudou.
import { criarMedidas } from '../cena/medidas.js';
import { limita } from '../cena/regras.js';
import { chegada, exemploDaVez, leitura, linhaDosPassos, linhaDosServicos, passagem } from './contas.js';

const um = (seletor) => document.querySelector(seletor);
const todos = (seletor) => [...document.querySelectorAll(seletor)];
/** A palavra gigante some quando a viagem até a máquina passa disto. */
const ECO_SOME = 0.15;
const BLOCOS = [['.quem', 0.9, 0.2], ['.co__telas', 1, 0.3], ['.clientes', 1, 0.3], ['.chamada', 0.95, 0.08]];

/** Escreve propriedades de CSS só quando o valor muda, e apaga todas no fim. */
function criarEscrita(sinal) {
  const escritas = new Map();
  sinal.addEventListener('abort', () => {
    escritas.forEach((valores, el) => valores.forEach((_, nome) => el.style.removeProperty(nome)));
  }, { once: true });
  return (el, nome, numero) => {
    const valor = numero.toFixed(3);
    const valores = escritas.get(el) ?? escritas.set(el, new Map()).get(el);
    if (valores.get(nome) === valor) return;
    valores.set(nome, valor);
    el.style.setProperty(nome, valor);
  };
}

function criarEfeitos(estado, sinal) {
  const medidas = criarMedidas();
  const escrever = criarEscrita(sinal);
  const blocos = BLOCOS.map(([seletor, de, ate]) => ({ el: um(seletor), de, ate }));
  const [palco, maquina, eco, trilho] = ['.palco', '#maquina', '#eco', '.trilho'].map(um);
  const [exemplos, linhas, paradas] = ['#maquina [data-passo]', '.lista li', '.trilho li'].map(todos);
  [maquina, trilho, ...blocos.map(({ el }) => el), ...linhas, ...paradas].forEach(medidas.registrar);
  const tela = {};
  let marcado = 0;

  const abertura = (rolagem) => {
    const { alto } = tela;
    escrever(palco, '--s', limita(rolagem / alto));
    eco.classList.toggle('fora', rolagem / Math.max(1, medidas.naTela(maquina, 0).topo) > ECO_SOME);
    const passo = exemploDaVez({ ...medidas.naTela(maquina, rolagem), alto });
    if (passo === marcado) return;
    marcado = passo;
    exemplos.forEach((el) => el.classList.toggle('on', Number(el.dataset.passo) === passo));
  };
  const chegadas = (rolagem) => blocos.forEach(({ el, de, ate }) => {
    const { alto, pagina } = tela;
    const { topo, altura } = medidas.naTela(el, rolagem);
    escrever(el, '--p', chegada({ topo, alto, de, ate, falta: pagina - alto - rolagem }));
    escrever(el, '--q', passagem({ topo, altura, alto }));
  });
  const servicos = (rolagem) => {
    const { ativa, posicao } = leitura(linhas.map((el) => medidas.naTela(el, rolagem)), linhaDosServicos({ ...tela, palco: tela.vitrine }));
    estado.servico = posicao;
    linhas.forEach((li, i) => li.classList.toggle('foco', i === ativa));
  };
  const passos = (rolagem) => {
    const linha = linhaDosPassos({ ...tela, palco: tela.obra });
    paradas.forEach((li) => li.classList.toggle('chegou', medidas.naTela(li, rolagem).topo < linha));
    const { topo, altura } = medidas.naTela(trilho, rolagem);
    escrever(trilho, '--p', limita((linha - topo) / altura));
  };
  return {
    medir() {
      medidas.medir();
      Object.assign(tela, {
        largura: innerWidth, alto: innerHeight, pagina: document.documentElement.scrollHeight,
        vitrine: um('#vitrine').offsetHeight, obra: um('#obra').offsetHeight,
      });
    },
    aplicar() {
      // Uma leitura só, antes de escrever: ler a rolagem entre um efeito e outro refaria os estilos a cada vez.
      const rolagem = scrollY;
      [abertura, chegadas, servicos, passos].forEach((efeito) => efeito(rolagem));
    },
  };
}

export function ligarRolagem(estado, sinal) {
  const opcoes = { signal: sinal, passive: true };
  let pedido = 0;
  // A primeira medida espera o navegador montar a página: medir antes o obrigaria a montar duas vezes.
  let efeitos = null;
  const remedir = () => {
    if (sinal.aborted) return;
    efeitos ??= criarEfeitos(estado, sinal);
    efeitos.medir();
    efeitos.aplicar();
  };
  addEventListener('scroll', () => {
    pedido ||= requestAnimationFrame(() => {
      pedido = 0;
      efeitos?.aplicar();
    });
  }, opcoes);
  addEventListener('resize', remedir, opcoes);
  // Fonte, imagem ou palco que muda a altura da página.
  const olho = new ResizeObserver(remedir);
  olho.observe(document.body);
  sinal.addEventListener('abort', () => {
    olho.disconnect();
    cancelAnimationFrame(pedido);
  }, { once: true });
}
