// Quando desenhar e com que qualidade. As decisões puras estão em regras.js.
import { criarDescanso } from './descanso.js';
import { criarMedidor, ehCelular, proximoNivel, ritmo } from './regras.js';

const MEIO_RITMO_MS = 30;
const PASSO_MAXIMO_MS = 100;

/** O que o modelo recebe a cada quadro. */
function montarQuadro({ estado, medidas, tamanho, rolagem, tempo, passou }) {
  const { largura, altura, unidade } = tamanho;
  return {
    tempo, passou, rolagem, largura, altura, unidade,
    celular: ehCelular(largura),
    servico: estado.servico,
    pausado: estado.pausado,
    caixa: (el) => medidas.naTela(el, rolagem),
    caixaPresa: medidas.aoVivo,
    /** Ponto da tela em pixels para o plano z = 0 da cena. */
    ponto: (x, y) => ({ x: (x - largura / 2) * unidade, y: (altura / 2 - y) * unidade }),
  };
}

/** Desenha um quadro e guarda a qualidade atual. */
export function criarDesenho({ palco, modelo, medidas, estado }) {
  const { renderer, cena, camera, tamanho } = palco;
  let nivel = 0;
  let tempo = 0;
  let visivel = true;
  return {
    visivel: () => visivel,
    celular: () => ehCelular(tamanho.largura),
    ajustar: () => palco.ajustar(nivel),
    /** Desce um degrau. Devolve false quando não há mais o que tirar. */
    baixarQualidade() {
      const proximo = proximoNivel(nivel);
      if (proximo === null) return false;
      nivel = proximo;
      modelo.qualidade(nivel);
      palco.ajustar(nivel);
      return true;
    },
    desenhar(rolagem, passou) {
      if (!estado.pausado) tempo += Math.min(passou, PASSO_MAXIMO_MS);
      const antes = visivel;
      visivel = modelo.atualiza(montarQuadro({ estado, medidas, tamanho, rolagem, tempo, passou }));
      if (visivel) renderer.render(cena, camera);
      else if (antes) renderer.clear();
    },
  };
}

/** `aoDescansar`: ficou lento, entra a imagem parada. `aoVoltar`: aliviou, e o quadro novo já está na tela. */
export function criarLaco({ desenho, estado, parar, aoDescansar, aoVoltar }) {
  const descanso = criarDescanso();
  let medidor = criarMedidor();
  let descansando = false;
  let id = 0;
  let encerrado = false;
  let sujo = true;
  let rolagem = scrollY;
  let ultimaRolagem = performance.now();
  let quadroAnterior = 0;
  let desenhoAnterior = 0;
  let desenhouAntes = false;

  const decidir = (agora) => {
    const rolou = scrollY !== rolagem;
    if (rolou) {
      rolagem = scrollY;
      ultimaRolagem = agora;
    }
    return ritmo({
      oculta: document.hidden, mudou: rolou || sujo, pausado: estado.pausado, foraDaTela: !desenho.visivel(),
      desdeRolagem: agora - ultimaRolagem, emCena: estado.aVista || estado.fimAVista, celular: desenho.celular(),
    });
  };
  const descansar = () => {
    descansando = true;
    quadroAnterior = 0;
    desenhouAntes = false;
    aoDescansar();
    descanso.comecar({
      aoDesistir: () => parar('quadro-lento'),
      aoVoltar() {
        descansando = false;
        medidor = criarMedidor();
        sujo = true;
        acordar();
        requestAnimationFrame(() => { if (!encerrado) aoVoltar(); });
      },
    });
  };
  const quadro = (agora) => {
    const agir = decidir(agora);
    // Só conta o intervalo logo depois de um desenho: é nele que o custo aparece, mesmo a 30 por segundo.
    const lento = desenhouAntes && medidor.registrar(agora - quadroAnterior);
    if (lento && !desenho.baixarQualidade()) return descansar();
    if (agir === 'nenhum') {
      quadroAnterior = 0;
      desenhouAntes = false;
      return;
    }
    const espera = agir === 'metade' && agora - desenhoAnterior < MEIO_RITMO_MS;
    if (!espera) {
      sujo = false;
      desenho.desenhar(rolagem, quadroAnterior ? agora - desenhoAnterior : 0);
      desenhoAnterior = agora;
    }
    desenhouAntes = !espera && desenho.visivel();
    quadroAnterior = agora;
    acordar();
  };
  const protegido = (agora) => {
    id = 0;
    try {
      quadro(agora);
    } catch (erro) {
      parar('erro', erro);
    }
  };
  // Aba escondida não pede quadro: ao voltar, visibilitychange acorda o laço.
  function acordar() {
    if (!id && !encerrado && !descansando && !document.hidden) id = requestAnimationFrame(protegido);
  }
  return {
    acordar,
    redesenhar: () => { sujo = true; acordar(); },
    ajustar: desenho.ajustar,
    encerrar: () => { encerrado = true; cancelAnimationFrame(id); descanso.encerrar(); },
  };
}
