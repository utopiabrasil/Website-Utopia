// A cobra da Utopia (U-009): junta caminho, corpo, luz e serviços e diz ao motor o que desenhar em cada quadro.
// Contrato com o motor: ./CONTRATO.md.
import { ehCelular, limita } from './regras.js';
import { criarCobra } from './cobra/corpo.js';
import { criarLampadas, criarReflexo } from './cobra/estudio.js';
import { criarFundo } from './cobra/fundo.js';
import { criarSombraDasLetras } from './cobra/letras.js';
import { criarLuz } from './cobra/luz.js';
import { criarMovimento } from './cobra/movimento.js';
import { criarLogoVivo } from './cobra/logo-vivo.js';
import { assinaturaDaPagina, lerPagina } from './cobra/pagina.js';
import { CABECA, suave } from './cobra/rolo.js';
import { criarObjetosDaAbertura } from './cobra/objetos-cena.js';
import { montarRota } from './cobra/roteiro.js';
import { criarServicos } from './cobra/servicos.js';
import { avancar, DURA, formaEm, rolagemDaCabeca } from './cobra/transicao.js';
import { criarViva } from './cobra/viva.js';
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
  let viva = null;
  let lugar = '';
  /** Só recomeça o passeio se a abertura mudou; se a página cresceu embaixo, ela continua onde está. */
  const acordarCobra = (p) => {
    const agora = [p.W, p.abre.x, p.abre.y, p.abre.w, rota.tw].map(Math.round).join('|');
    if (agora === lugar) return viva.trocarRota(rota);
    lugar = agora;
    viva = criarViva(rota, p, Math.floor(Math.random() * 1e9));
  };
  return {
    atual: () => rota,
    viva: () => viva,
    medir() {
      if (assinaturaDaPagina() === assinatura) return;
      const p = lerPagina();
      rota = montarRota(p);
      acordarCobra(p);
      // Depois de ler: a leitura acerta a caixa do logo do fim, e isso pode mudar a altura da página.
      assinatura = assinaturaDaPagina();
    },
  };
}

function criarPerseguicao(pedirQuadro) {
  let macio = null;
  return ({ passou, pausado }, rolagem) => {
    if (macio === null || pausado) macio = rolagem;
    macio += (rolagem - macio) * (1 - Math.exp(-Math.min(50, passou) / 1000 / ATRASO_S));
    if (Math.abs(rolagem - macio) > 0.5) pedirQuadro();
    else macio = rolagem;
    return macio;
  };
}

/** A linha do tempo do fecho (cobra/transicao.js), ligada à rolagem. A entrada do logo saiu da abertura (U-012). */
function criarTransicao() {
  let estado = { entrada: DURA, fecho: 0 };
  return {
    alvoDaCabeca: ({ roloFim }, { rolagem, pausado }) => (pausado ? rolagem : rolagemDaCabeca(estado, { rolagem, fim: roloFim.S1 })),
    avancar({ rota, macio, rolagem, altura, passou, pausado }) {
      const { heroi, roloFim } = rota;
      const antes = estado;
      const chegou = Math.min(macio, rolagem) >= roloFim.S1 - FOLGA_DO_FIM;
      const longe = (roloFim.S1 - rolagem) / altura;
      estado = avancar(antes, { dt: Math.min(50, passou) / 1000, rolagem, altura, chegou, longe, pausado });
      mostrarBaloes();
      return {
        forma: formaEm(estado, { rolagem, altura, heroi, roloFim }),
        fechando: !pausado && chegou && estado.fecho < 1,
        // Também no quadro em que acaba de reabrir: a cabeça ainda precisa sair do rolo.
        reabrindo: !pausado && !chegou && antes.fecho > 0,
      };
    },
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
  const letras = criarSombraDasLetras();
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
    letras.medir();
  };
  luz.medir();
  letras.medir();
  await respirar();
  caminho.medir();
  await respirar();
  const relogio = setTimeout(() => { medir(); pedirQuadro(); }, REMEDIR_MS);
  const perseguir = criarPerseguicao(pedirQuadro);
  const mover = criarMovimento(cobra, luz.uniformes, criarLogoVivo(sinal));
  const transicao = criarTransicao();
  const mostrarServicos = criarVitrine(servicos, medidas);

  return {
    medir,
    atualiza(quadro) {
      const rota = caminho.atual();
      const { rolagem, largura, altura, celular, unidade: u, pausado } = quadro;
      const macio = perseguir(quadro, transicao.alvoDaCabeca(rota, quadro));
      const desloca = rota.desloca(rolagem);
      const claroAVista = luz.atualizar({
        rolagem, altura, tw: rota.tw,
        densidade: renderer.getPixelRatio(), alturaDaTela: renderer.domElement.height,
      });
      const viva = caminho.viva();
      const { comprimento, ...cobraViva } = viva.atualizar({ macio, dt: Math.min(50, quadro.passou) / 1000, pausado });
      const pose = {
        ...cobraViva, nuca: rota.tw * CABECA * 0.72,
        desloca, tempo: quadro.tempo / 1000, pausado, largura, altura, u, celular,
      };
      const { forma, fechando, reabrindo } = transicao.avancar({ ...quadro, rota, macio });
      const naTela = mover({ ...rota, trilha: viva.trilha(), comprimento }, pose, forma, claroAVista);
      letras.atualizar(naTela && cobra.corpo.visible ? cobra.corpo.geometry.attributes.position.array : null, {
        rolagem, largura, altura, u, tw: rota.tw, ler: quadro.caixaPresa,
      });
      if (reabrindo || (fechando && naTela)) pedirQuadro();
      const partes = [
        naTela,
        fundo.atualizar({ ...quadro, rota, desloca, macio, entrada: quadro.tempo / 1000 }),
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
