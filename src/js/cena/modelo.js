// A cobra da Utopia (U-009): junta caminho, corpo, luz e serviços e diz ao motor o que desenhar em cada quadro.
// Contrato com o motor: ./CONTRATO.md.
import { ehCelular, limita } from './regras.js';
import { cabecaEm } from './cobra/caminho.js';
import { criarPose } from './cobra/cabeca.js';
import { CABECA, criarCobra } from './cobra/corpo.js';
import { criarLampadas, criarReflexo } from './cobra/estudio.js';
import { criarFundo } from './cobra/fundo.js';
import { criarLuz } from './cobra/luz.js';
import { moldarCorpo } from './cobra/molda.js';
import { assinaturaDaPagina, lerPagina } from './cobra/pagina.js';
import { suave } from './cobra/rolo.js';
import { montarRota } from './cobra/roteiro.js';
import { criarServicos } from './cobra/servicos.js';

/** Lente longa: quase sem perspectiva, o rolo fica igual ao logo em qualquer canto da tela. */
export const PALCO = { fov: 12, distancia: 32, perto: 1, longe: 80 };

/** A cabeça persegue a rolagem com atraso curto: rolagem brusca não a faz pular. */
const ATRASO_S = 0.14;
/** A entrada dos textos termina depois da primeira medida. */
const REMEDIR_MS = 1400;

const respirar = () => new Promise((ok) => { setTimeout(ok); });

/** O caminho atual, refeito só quando a largura ou a altura da página muda. */
function criarRota() {
  let assinatura = '';
  let rota = null;
  return {
    atual: () => rota,
    medir() {
      const nova = assinaturaDaPagina();
      if (nova === assinatura) return;
      assinatura = nova;
      rota = montarRota(lerPagina());
    },
  };
}

function criarPerseguicao(pedirQuadro) {
  let macio = null;
  return ({ rolagem, passou, pausado }) => {
    if (macio === null || pausado) macio = rolagem;
    macio += (rolagem - macio) * (1 - Math.exp(-Math.min(50, passou) / 1000 / ATRASO_S));
    if (Math.abs(rolagem - macio) > 0.5) pedirQuadro();
    else macio = rolagem;
    return macio;
  };
}

/** Corpo, cabeça e sombra no lugar certo. Devolve se a cobra aparece na tela. */
function criarMovimento(cobra) {
  const { attributes } = cobra.corpo.geometry;
  const { position, normal, aCorte, aTras } = attributes;
  const destino = { posicao: position.array, normal: normal.array, corte: aCorte.array, atras: aTras.array };
  const posar = criarPose(cobra);
  return (rota, quadro, claroAVista) => {
    const aparece = moldarCorpo(destino, cobra.aneis, rota, quadro);
    cobra.grupo.visible = aparece;
    if (!aparece) return false;
    Object.values(attributes).forEach((a) => { a.needsUpdate = true; });
    posar(rota, quadro);
    const { tw } = rota;
    cobra.sombra.visible = claroAVista;
    cobra.sombra.position.set(tw * 0.16 * quadro.u, -tw * 0.34 * quadro.u, -tw * quadro.u);
    return true;
  };
}

/** Os objetos dos serviços na vitrine presa ao lado da lista. */
function criarVitrine(servicos, medidas) {
  const vitrine = document.querySelector('#vitrine');
  const secao = vitrine.parentElement;
  medidas.registrar(secao);
  return ({ servico, altura, unidade: u, ponto, caixa, caixaPresa }) => {
    const { grupo } = servicos;
    const lista = caixa(secao);
    const perto = servico > 0.01 && lista.topo < altura && lista.topo + lista.altura > 0;
    const lugar = perto ? caixaPresa(vitrine) : null;
    grupo.visible = Boolean(lugar?.altura) && lugar.topo < altura && lugar.topo + lugar.altura > 0;
    if (!grupo.visible) return false;
    const { x, y } = ponto(lugar.esquerda + lugar.largura / 2, lugar.topo + lugar.altura / 2);
    const tamanho = Math.min((lugar.largura * u) / 4.2, (lugar.altura * u) / 4) * suave(limita(servico / 0.3));
    grupo.position.set(x, y, 0);
    grupo.rotation.set(0.14, -0.36 + (servico % 1) * 0.16, 0);
    grupo.scale.setScalar(Math.max(0.001, tamanho));
    servicos.arrumar(servico);
    return true;
  };
}

function percorrer(cena, fazer) {
  cena.traverse((o) => o.material && fazer(o));
}

export async function criarModelo({ cena, renderer, medidas, sinal, pedirQuadro }) {
  const luz = criarLuz();
  const cobra = criarCobra(luz.uniformes, ehCelular(innerWidth));
  const servicos = criarServicos();
  const fundo = criarFundo();
  // Os programas da placa são preparados com todas as peças já com forma.
  servicos.arrumar(1);
  cena.add(...criarLampadas(), ...fundo.objetos, cobra.grupo, servicos.grupo);
  await respirar();
  const reflexo = await criarReflexo(renderer);
  cena.environment = reflexo.texture;
  await respirar();
  const caminho = criarRota();
  const medir = () => {
    if (sinal.aborted) return;
    caminho.medir();
    luz.medir();
  };
  medir();
  await respirar();
  const relogio = setTimeout(() => { medir(); pedirQuadro(); }, REMEDIR_MS);
  const perseguir = criarPerseguicao(pedirQuadro);
  const mover = criarMovimento(cobra);
  const mostrarServicos = criarVitrine(servicos, medidas);

  return {
    medir,
    atualiza(quadro) {
      const rota = caminho.atual();
      const { rolagem, largura, altura, celular, unidade: u, pausado } = quadro;
      const macio = perseguir(quadro);
      const desloca = rota.desloca(rolagem);
      const claroAVista = luz.atualizar({
        rolagem, altura, celular, tw: rota.tw, lerPreso: quadro.caixaPresa,
        densidade: renderer.getPixelRatio(), alturaDaTela: renderer.domElement.height,
      });
      const pose = {
        cabeca: cabecaEm(rota.ritmo, macio), nuca: rota.tw * CABECA * 0.72,
        desloca, tempo: quadro.tempo / 1000, pausado, largura, altura, u,
      };
      const partes = [
        mover(rota, pose, claroAVista),
        fundo.atualizar({ ...quadro, rota, desloca, macio }),
        mostrarServicos(quadro),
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
      clearTimeout(relogio);
      percorrer(cena, ({ geometry, material }) => {
        geometry.dispose();
        material.map?.dispose();
        material.dispose();
      });
      reflexo.dispose();
    },
  };
}
