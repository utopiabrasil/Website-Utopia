// Põe corpo, cabeça, sombra e o logo 3D no lugar a cada quadro, e só envia à placa o que mudou.
import { Matrix4 } from 'three';
import { criarPose } from './cabeca.js';
import { limparFace } from './face.js';
import { girar, poseDoLogo } from './fusao.js';
import { moldarCorpo } from './molda.js';
import { ehPecaInteira } from './transicao.js';

/** Distância entre as cópias escuras do logo, em raios. */
const PASSO_DO_ECO = [0.1, -0.07, -0.85].map((v) => v * 0.72);
const OPACIDADE_DA_SOMBRA = 0.16;

/** Os vetores da malha do corpo e o envio deles. */
function criarMalha(corpo) {
  const { position, normal, aTras, aFace } = corpo.geometry.attributes;
  const destino = {
    posicao: position.array, normal: normal.array, atras: aTras.array, face: aFace.array, trasMudou: false,
  };
  let comLogo = false;
  return {
    destino,
    enviar(forma) {
      // Só cobra: cor cheia e nenhuma borda, escritas uma vez.
      if (comLogo && !forma.lugar) limparFace(destino.face);
      const mudou = [position, normal, ...(destino.trasMudou ? [aTras] : []), ...(comLogo || forma.lugar ? [aFace] : [])];
      mudou.forEach((atributo) => { atributo.needsUpdate = true; });
      destino.trasMudou = false;
      comLogo = forma.lugar !== null;
    },
  };
}

/** A peça inteira e as cópias escuras: só existem enquanto há logo. */
function criarLogo({ peca, ecos, solto }, { uChao }) {
  const giro = new Matrix4();
  const vetor = {};
  const porNaPose = (malha, { x, y, raio, escala, desvioX, desvioY }) => {
    malha.position.set(x + desvioX, y + desvioY, 0);
    malha.quaternion.setFromRotationMatrix(giro);
    malha.scale.setScalar(raio * escala);
  };
  return (pose, forma, inteiro) => {
    peca.visible = inteiro;
    ecos.forEach((eco) => { eco.visible = pose !== null && forma.eco > 0.001; });
    if (!pose) return;
    const g = pose.giro;
    giro.set(g[0], g[1], g[2], 0, g[3], g[4], g[5], 0, g[6], g[7], g[8], 0, 0, 0, 0, 1);
    uChao.value.copy(girar(pose, 0, -1, 0, vetor));
    if (inteiro) porNaPose(peca, pose);
    ecos.filter((eco) => eco.visible).forEach((eco, i) => {
      // A cópia segue quem está na frente: a peça inteira ou o corpo, que já vem girado e no lugar.
      eco.geometry = inteiro ? peca.geometry : solto;
      eco.position.set(0, 0, 0);
      eco.quaternion.identity();
      eco.scale.setScalar(1);
      if (inteiro) porNaPose(eco, pose);
      const longe = (i + 1) * forma.eco * pose.raio * pose.escala;
      const { x, y, z } = girar(pose, PASSO_DO_ECO[0] * longe, PASSO_DO_ECO[1] * longe, PASSO_DO_ECO[2] * longe, vetor);
      eco.position.set(eco.position.x + x, eco.position.y + y, eco.position.z + z);
    });
  };
}

const logoNaTela = ({ lugar }, { R }, { desloca, altura }) => Math.abs(lugar.cy - desloca - altura / 2) < altura / 2 + R * 1.4;

/** Devolve a função do quadro, que diz se a cobra aparece na tela. */
export function criarMovimento(cobra, uniformes) {
  const { grupo, corpo, sombra, aneis, mostrarAvesso } = cobra;
  const { destino, enviar } = criarMalha(corpo);
  const mostrarLogo = criarLogo(cobra, uniformes);
  const posar = criarPose(cobra);
  return (rota, quadro, forma, claroAVista) => {
    const inteiro = ehPecaInteira(forma);
    // Logo parado e nenhum bloco claro para receber sombra: o corpo não aparece, então não se calcula.
    const semCorpo = inteiro && !claroAVista;
    grupo.visible = semCorpo ? logoNaTela(forma, rota, quadro) : moldarCorpo(destino, aneis, rota, quadro, forma);
    if (!grupo.visible) return false;
    if (!semCorpo) enviar(forma);
    // As escamas somem enquanto o corpo vira bloco: o logo é liso.
    uniformes.uPele.value = forma.lugar ? forma.abertura(0.5) ** 2 : 1;
    uniformes.uCorpo.value = rota.comprimento / rota.tw;
    uniformes.uRelevo.value = rota.tw * quadro.u;
    corpo.visible = !inteiro;
    mostrarAvesso(forma.lugar !== null);
    mostrarLogo(forma.lugar && poseDoLogo(forma, rota, quadro), forma, inteiro);
    posar(rota, quadro, forma);
    const { tw } = rota;
    sombra.visible = claroAVista;
    sombra.material.opacity = OPACIDADE_DA_SOMBRA * (1 - forma.eco);
    sombra.position.set(tw * 0.16 * quadro.u, -tw * 0.34 * quadro.u, -tw * quadro.u);
    return true;
  };
}
