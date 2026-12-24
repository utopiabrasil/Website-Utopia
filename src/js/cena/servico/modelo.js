// A cena de uma página de serviço: a mesma cobra da home e um objeto só, que vira o de cada tela.
// Contrato com o motor: ../CONTRATO.md.
import { ehCelular } from '../regras.js';
import { cabecaEm } from '../cobra/caminho.js';
import { criarCobra } from '../cobra/corpo.js';
import { criarLampadas, criarReflexo } from '../cobra/estudio.js';
import { criarFundo } from '../cobra/fundo.js';
import { criarSombraDasLetras } from '../cobra/letras.js';
import { criarLogoVivo } from '../cobra/logo-vivo.js';
import { criarMovimento } from '../cobra/movimento.js';
import { trocar } from '../cobra/pecas.js';
import { CABECA, MEIA_ALTURA } from '../cobra/rolo.js';
import { criarPerseguicao, criarTransicao } from '../cobra/rolagem.js';
import { LARGURA } from '../cobra/roteiro.js';
import { criarPecas } from '../cobra/servicos.js';
import { esperarPlaca, respirar } from '../folga.js';
import { lugarDoAtor } from './ator.js';
import { criarLuz } from './luz.js';
import { montarRotaDeServico } from './rota.js';

/** Os objetos de cada página (`<main data-obra>`): cada uma baixa só os seus. */
const OBJETOS = {
  'agentes-ia': () => import('./objetos-agentes.js'),
  automacao: () => import('./objetos-automacao.js'),
  'base-conhecimento': () => import('./objetos-base-conhecimento.js'),
  integracao: () => import('./objetos-integracao.js'),
  'landing-pages': () => import('./objetos-landing-pages.js'),
  saas: () => import('./objetos-saas.js'),
};
/** O objeto cabe nesta largura e altura, em unidades do desenho. */
const CABE = { l: 3.8, a: 4.6 };
/** O objeto é achatado e fica atrás do corpo da cobra: com fundura inteira, a cabeça atravessava as peças. */
const FUNDURA = 0.45;
/** Segundos de cada volta do objeto da abertura: monta, fica e desmonta. */
const VOLTA_DA_ABERTURA_S = 7;
/** Onde a sombra das letras pode ligar. A conversa de exemplo fica de fora: os balões já têm fundo. */
const TEXTOS = '.selo, .abertura h1, .abertura__apoio, .passo h2, .passo__texto > p, .perguntas h2, .perguntas summary, .chamada > h2, .chamada > p';

const caixaNaPagina = (el) => {
  const r = el.getBoundingClientRect();
  const y = r.top + window.scrollY;
  return { x: r.left, y, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: y + r.height / 2 };
};

/** Enrolada, a cobra é um pouco mais alta que o logo: a chamada abre esse espaço. */
function lerPagina() {
  const um = (seletor) => document.querySelector(seletor);
  const logo = um('.chamada__simbolo');
  const R = logo.getBoundingClientRect().width / LARGURA.fecha;
  logo.style.marginBlock = `${Math.round(R * (MEIA_ALTURA - 1))}px`;
  return {
    W: document.documentElement.clientWidth, H: window.innerHeight, pagina: document.documentElement.scrollHeight,
    ninho: caixaNaPagina(um('.ninho')), fecha: caixaNaPagina(logo),
    telas: [...document.querySelectorAll('[data-passa]')]
      .map((el) => ({ ...caixaNaPagina(el), palco: caixaNaPagina(el.querySelector('[data-cena]') ?? el) })),
  };
}

/** O caminho atual, refeito só quando a largura ou a altura da página muda. */
function criarRota() {
  const assinar = () => `${document.documentElement.clientWidth}|${document.body.scrollHeight}`;
  let assinatura = '';
  let rota = null;
  return {
    atual: () => rota,
    medir() {
      if (assinar() === assinatura) return;
      rota = montarRotaDeServico(lerPagina());
      // Depois de ler: a leitura acerta a margem do logo do fim, e isso pode mudar a altura da página.
      assinatura = assinar();
    },
  };
}

/** O avanço do objeto da abertura anda com o tempo, não com a rolagem. */
function voltaDaAbertura(segundos) {
  const fase = (segundos % VOLTA_DA_ABERTURA_S) / VOLTA_DA_ABERTURA_S;
  return Math.max(0.14, fase < 0.85 ? Math.min(1, fase / 0.6) : 1 - (fase - 0.85) / 0.15);
}

function criarAtor({ CENAS, QUANTAS }, ator, medidas) {
  const palcos = [...document.querySelectorAll('[data-cena]')];
  palcos.forEach(medidas.registrar);
  return ({ rolagem, altura, tempo, unidade: u, ponto, caixa }, tw) => {
    const caixas = palcos.map((el) => {
      const { esquerda, topo, largura, altura: a } = caixa(el);
      return { cx: esquerda + largura / 2, cy: topo + rolagem + a / 2, w: largura, h: a };
    });
    const l = lugarDoAtor(caixas, rolagem, altura);
    const { grupo } = ator;
    grupo.visible = l.escala > 0.01 && l.cy + l.h / 2 > 0 && l.cy - l.h / 2 < altura;
    if (!grupo.visible) return false;
    const segundos = tempo / 1000;
    const desenhar = (i) => CENAS[i](i ? l.avancos[i] : voltaDaAbertura(segundos), segundos);
    const obra = desenhar(l.obra);
    ator.aplicar(trocar(obra, obra, 0, QUANTAS));
    const { x, y } = ponto(l.cx, l.cy);
    const s = Math.min((l.w * u) / CABE.l, (l.h * u) / CABE.a) * l.escala;
    // Atrás: onde os dois se cruzam, a cobra passa na frente.
    grupo.position.set(x, y, -tw * u - s * 0.5);
    // Encolhendo e crescendo ele gira: lê como um objeto virando o outro.
    grupo.rotation.set(0.1, -0.3 + 0.12 * Math.sin(segundos * 0.6) + (1 - l.escala) * 1.8, 0);
    grupo.scale.set(s, s, s * FUNDURA);
    return true;
  };
}

function percorrer(cena, fazer) {
  cena.traverse((o) => o.material && fazer(o));
}

export async function criarModelo({ cena, renderer, medidas, sinal, pedirQuadro }) {
  const objetos = await OBJETOS[document.querySelector('main').dataset.obra]();
  const { CENAS, QUANTAS } = objetos;
  const luz = criarLuz();
  const cobra = await criarCobra(luz.uniformes, ehCelular(innerWidth));
  await respirar();
  const letras = criarSombraDasLetras(TEXTOS);
  const ator = criarPecas(QUANTAS);
  const fundo = criarFundo();
  // Os programas da placa são preparados com todas as peças já com forma.
  ator.aplicar(trocar(CENAS[0](1), CENAS[0](1), 0, QUANTAS));
  cena.add(...criarLampadas(), ...fundo.objetos, cobra.grupo, ator.grupo);
  await esperarPlaca(renderer.getContext());
  const reflexo = await criarReflexo(renderer);
  cena.environment = reflexo.texture;
  await respirar();
  const caminho = criarRota();
  const mostrarAtor = criarAtor(objetos, ator, medidas);
  const medir = () => {
    if (sinal.aborted) return;
    caminho.medir();
    luz.medir();
    letras.medir();
  };
  medir();
  const perseguir = criarPerseguicao(pedirQuadro);
  const mover = criarMovimento(cobra, luz.uniformes, criarLogoVivo(sinal));
  const transicao = criarTransicao();

  return {
    medir,
    atualiza(quadro) {
      const rota = caminho.atual();
      const { rolagem, largura, altura, celular, unidade: u, pausado } = quadro;
      const macio = perseguir(quadro, transicao.alvoDaCabeca(rota, quadro));
      const desloca = rota.desloca(rolagem);
      const claroAVista = luz.atualizar({
        rolagem, altura, densidade: renderer.getPixelRatio(), alturaDaTela: renderer.domElement.height,
      });
      const pose = {
        cabeca: cabecaEm(rota.ritmo, macio), nuca: rota.tw * CABECA * 0.72,
        desloca, tempo: quadro.tempo / 1000, pausado, largura, altura, u, celular,
      };
      const { forma, fechando, reabrindo } = transicao.avancar({ ...quadro, rota, macio });
      const naTela = mover(rota, pose, forma, claroAVista);
      letras.atualizar(naTela && cobra.corpo.visible ? cobra.corpo.geometry.attributes.position.array : null, {
        rolagem, largura, altura, u, tw: rota.tw, ler: quadro.caixaPresa,
      });
      if (reabrindo || (fechando && naTela)) pedirQuadro();
      const partes = [
        naTela,
        fundo.atualizar({ ...quadro, rota, desloca, macio, entrada: quadro.tempo / 1000 }),
        mostrarAtor(quadro, rota.tw),
      ];
      return partes.includes(true);
    },
    qualidade(nivel) {
      percorrer(cena, ({ material }) => {
        if (material.clearcoat === undefined) return;
        material.clearcoat = nivel > 0 ? 0 : 1;
        material.needsUpdate = true;
      });
    },
    soltar() {
      letras.soltar();
      percorrer(cena, ({ geometry, material }) => {
        geometry.dispose();
        material.map?.dispose();
        material.dispose();
      });
      reflexo.dispose();
    },
  };
}
