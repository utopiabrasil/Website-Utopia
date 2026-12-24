// O objeto da palavra da vez no lugar do logo da abertura (U-012). Lê a caixa de .marca; a palavra chega por evento.
import { limita } from '../regras.js';
import { arranjoDoObjeto, MEIA_ALTURA, OBJETOS } from './objetos.js';
import { suave } from './rolo.js';
import { criarPecas } from './servicos.js';

/** Quanto dura um objeto virando o outro. */
const TROCA_S = 0.9;
/** A caixa de .marca tem 2 raios de altura; o objeto passa um pouco dela. */
const RAIOS_DE_MEIA_ALTURA = 1.18;
/** No celular os balões e o botão de pausa ocupam os cantos: o objeto é um pouco menor. */
const RAIOS_NO_CELULAR = 1.06;
const LARGURA_DA_MARCA_EM_RAIOS = 2.9592;
/** Vista de três quartos e o balanço lento, em radianos. */
const INCLINA = 0.16;
const DE_LADO = -0.38;
const BALANCO = 0.09;

export function criarObjetosDaAbertura({ medidas, sinal, pedirQuadro }) {
  const marca = document.querySelector('.marca');
  medidas.registrar(marca);
  const { grupo, aplicar } = criarPecas();
  // O primeiro quadro é igual à imagem parada: o objeto 0, sem balanço.
  let de = 0;
  let para = 0;
  let k = 1;
  let relogio = 0;
  let pedido = window.utopia?.palavra ?? 0;
  addEventListener('utopia:palavra', ({ detail }) => {
    pedido = detail % OBJETOS.length;
    pedirQuadro();
  }, { signal: sinal });
  aplicar(arranjoDoObjeto(0, 0, 1));

  return {
    grupo,
    mostrar({ altura, passou, pausado, celular, unidade: u, ponto, caixa }) {
      const lugar = caixa(marca);
      const raio = lugar.largura / LARGURA_DA_MARCA_EM_RAIOS;
      grupo.visible = raio > 0 && lugar.topo < altura + raio && lugar.topo + lugar.altura > -raio;
      if (!grupo.visible) return false;
      const dt = Math.min(50, passou) / 1000;
      if (pedido !== para) [de, para, k] = [para, pedido, 0];
      // Em pausa, ou com o laço parado (passou = 0), a troca termina na hora: o objeto fica igual à palavra.
      // Sem pedir quadro a cada passo: o laço já roda com a abertura à vista, a 30 por segundo no celular.
      k = pausado || (!passou && k === 0) ? 1 : limita(k + dt / TROCA_S);
      if (!pausado) relogio += dt;
      const { x, y } = ponto(lugar.esquerda + lugar.largura / 2, lugar.topo + lugar.altura / 2);
      const giro = Math.sin(suave(k) * Math.PI) * 0.3;
      grupo.position.set(x, y, 0);
      grupo.rotation.set(INCLINA, DE_LADO + Math.sin(relogio * 0.55) * BALANCO + giro, 0);
      grupo.scale.setScalar((raio * u * (celular ? RAIOS_NO_CELULAR : RAIOS_DE_MEIA_ALTURA)) / MEIA_ALTURA);
      aplicar(arranjoDoObjeto(de, para, k));
      return true;
    },
  };
}
