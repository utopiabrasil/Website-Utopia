// A cobra da Utopia (U-009): junta caminho, corpo, luz e serviços e diz ao motor o que desenhar em cada quadro.
// Contrato com o motor: ./CONTRATO.md.
import { ehCelular, limita } from './regras.js';
import { cabecaEm } from './cobra/caminho.js';
import { criarCobra } from './cobra/corpo.js';
import { criarLampadas, criarReflexo } from './cobra/estudio.js';
import { criarFundo } from './cobra/fundo.js';
import { criarLuz } from './cobra/luz.js';
import { criarMovimento } from './cobra/movimento.js';
import { assinaturaDaPagina, lerPagina } from './cobra/pagina.js';
import { CABECA, suave } from './cobra/rolo.js';
import { criarObjetosDaAbertura } from './cobra/objetos-cena.js';
import { montarRota } from './cobra/roteiro.js';
import { criarServicos } from './cobra/servicos.js';
import { avancar, comecar, DURA, formada, formaEm } from './cobra/transicao.js';
import { mostrarBaloes } from './entrada.js';
import { esperarPlaca, respirar } from './folga.js';

/** Lente longa: quase sem perspectiva, o rolo fica igual ao logo em qualquer canto da tela. */
export const PALCO = { fov: 12, distancia: 32, perto: 1, longe: 80 };

/** A cabeça persegue a rolagem com atraso curto: rolagem brusca não a faz pular. */
const ATRASO_S = 0.14;
/** A entrada dos textos termina depois da primeira medida. */
const REMEDIR_MS = 1400;
/** Pixels antes do fim do rolo em que a cobra já começa a fechar. */
const FOLGA_DO_FIM = 6;

/** O caminho atual, refeito só quando a largura ou a altura da página muda. */
function criarRota() {
  let assinatura = '';
  let rota = null;
  return {
    atual: () => rota,
    medir() {
      if (assinaturaDaPagina() === assinatura) return;
      rota = montarRota(lerPagina());
      // Depois de ler: a leitura acerta a caixa do logo do fim, e isso pode mudar a altura da página.
      assinatura = assinaturaDaPagina();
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

/** A linha do tempo da entrada e do fecho (cobra/transicao.js), ligada à rolagem. */
function criarTransicao() {
  let estado = null;
  return ({ rota, macio, rolagem, altura, passou, pausado }) => {
    const { heroi, roloFim } = rota;
    estado ??= comecar(rolagem, altura);
    const antes = estado;
    const chegou = macio >= roloFim.S1 - FOLGA_DO_FIM;
    estado = avancar(antes, { dt: Math.min(50, passou) / 1000, rolagem, altura, chegou, pausado });
    // Em pausa a página fica como na imagem parada: com os balões.
    if (pausado || formada(estado, rolagem, altura)) mostrarBaloes();
    return {
      entrada: estado.entrada,
      forma: formaEm(estado, { rolagem, altura, heroi, roloFim }),
      andando: !pausado && (estado.entrada < DURA || (chegou ? estado.fecho < 1 : estado.fecho > 0)),
    };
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
  await respirar();
  const servicos = criarServicos();
  const fundo = criarFundo();
  const objetos = criarObjetosDaAbertura({ medidas, sinal, pedirQuadro });
  // Os programas da placa são preparados com todas as peças já com forma.
  servicos.arrumar(1);
  cena.add(...criarLampadas(), ...fundo.objetos, cobra.grupo, servicos.grupo, objetos.grupo);
  await esperarPlaca(renderer.getContext());
  const reflexo = await criarReflexo(renderer);
  cena.environment = reflexo.texture;
  await respirar();
  const caminho = criarRota();
  const medir = () => {
    if (sinal.aborted) return;
    caminho.medir();
    luz.medir();
  };
  luz.medir();
  await respirar();
  caminho.medir();
  await respirar();
  const relogio = setTimeout(() => { medir(); pedirQuadro(); }, REMEDIR_MS);
  const perseguir = criarPerseguicao(pedirQuadro);
  const mover = criarMovimento(cobra, luz.uniformes);
  const transitar = criarTransicao();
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
        desloca, tempo: quadro.tempo / 1000, pausado, largura, altura, u, celular,
      };
      const { forma, entrada, andando } = transitar({ ...quadro, rota, macio });
      const naTela = mover(rota, pose, forma, claroAVista);
      if (andando && naTela) pedirQuadro();
      const partes = [
        naTela,
        fundo.atualizar({ ...quadro, rota, desloca, macio, entrada }),
        mostrarServicos(quadro),
        objetos.mostrar(quadro),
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
