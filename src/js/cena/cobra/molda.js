// Põe os anéis do corpo no caminho, quadro a quadro. Sem criar objeto e sem raiz quadrada: é a conta mais cara da cena.
import { limita } from '../regras.js';
import { lugarNoLogo, pontoEm } from './caminho.js';
import { fundirAnel, poseDoLogo } from './fusao.js';
import { suave } from './rolo.js';
import { ACHATA, LADOS, SECAO } from './secao.js';
import { SO_COBRA } from './transicao.js';

const SX = Float32Array.from(SECAO, (s) => s.x);
const SY = Float32Array.from(SECAO, (s) => s.y);
const CX = Float32Array.from(SECAO, (s) => s.cx);
const CY = Float32Array.from(SECAO, (s) => s.cy);
/** O corte reto da base passa um fio da linha, para as duas meias-luas não mostrarem fresta. */
const FOLGA_DO_CORTE = 0.012;

/** Meia largura do anel a `d` da ponta do focinho: rabo fino, pescoço fino, respiro no rolo. */
export function meiaLargura({ d, nuca, comprimento, tw, tempo, fino, noRolo }) {
  const k = (d / comprimento - 0.88) / 0.12;
  const rabo = k > 0 ? 1 - 0.9 * Math.min(1, k) ** 1.3 : 1;
  const pescoco = 0.72 + 0.28 * suave(limita((d - nuca) / (tw * 3)));
  const respiro = noRolo ? 1 + 0.014 * Math.sin(tempo * 1.7 + d / tw) : 1;
  const passagem = 1 - 0.9 * fino * limita((d - tw * 5) / (tw * 5));
  return (tw / 2) * rabo * pescoco * respiro * passagem;
}

function escreverAnel(destino, i, { x, y, z, meia, lado, base, R, u, tras }, trilha, t) {
  const { posicao, normal, corte, atras } = destino;
  const [lx, ly] = [trilha.lx[t], trilha.ly[t]];
  const [nx, ny, nz] = [trilha.nx[t], trilha.ny[t], trilha.nz[t]];
  const fundo = meia * ACHATA;
  for (let j = 0; j < LADOS; j += 1) {
    const o = i * LADOS + j;
    const p = o * 3;
    const a = SX[j] * meia;
    const b = SY[j] * fundo;
    const sobe = ly * a + ny * b;
    posicao[p] = (x + lx * a + nx * b) * u;
    posicao[p + 1] = (y + sobe) * u;
    posicao[p + 2] = (z + nz * b) * u;
    normal[p] = lx * CX[j] + nx * CY[j];
    normal[p + 1] = ly * CX[j] + ny * CY[j];
    normal[p + 2] = nz * CY[j];
    corte[o] = lado ? (lado * (y + sobe - base)) / R + FOLGA_DO_CORTE : 1;
    if (atras[o] !== tras) {
      atras[o] = tras;
      destino.trasMudou = true;
    }
  }
}

/**
 * `destino` são os vetores da malha; o anel 0 é o rabo e o último fica dentro da cabeça.
 * `quadro`: cabeca (distância no caminho), fase (o que já saiu do começo dele), sobe (quanto cada parte passa por cima da de trás), desloca, tempo em segundos, largura, altura, u (unidade por pixel), nuca.
 * `forma` (transicao.js) diz quanto dela é o logo 3D. Devolve se algum anel está na tela.
 */
export function moldarCorpo(destino, aneis, rota, quadro, forma = SO_COBRA) {
  const { trilha, comprimento, tw, R } = rota;
  const { cabeca, desloca, tempo, largura, altura, u, nuca, fase = 0, sobe = 0 } = quadro;
  const anel = { R, u };
  const ponto = {};
  const pose = forma.lugar && poseDoLogo(forma, rota, quadro);
  let aparece = false;
  for (let i = 0; i < aneis; i += 1) {
    const d = nuca + (1 - i / (aneis - 1)) * (comprimento - nuca);
    const s = cabeca - d;
    pontoEm(trilha, s, ponto);
    const t = ponto.i;
    // Parada, a onda ainda corre de leve pelo corpo; no rolo ela fica quieta.
    const onda = ponto.rolo ? 0 : Math.sin((s + fase) / (tw * 1.3) - tempo * 3) * tw * 0.07 * limita(d / (tw * 5));
    const px = ponto.x + trilha.lx[t] * onda;
    const py = ponto.y - desloca - trilha.ly[t] * onda;
    anel.x = px - largura / 2;
    anel.y = altura / 2 - py;
    anel.z = ponto.z - (d - nuca) * sobe;
    anel.meia = s < 0 ? 0 : meiaLargura({ d, nuca, comprimento, tw, tempo, fino: ponto.fino, noRolo: ponto.rolo });
    anel.lado = ponto.lado;
    anel.base = altura / 2 - (ponto.cy - desloca);
    anel.tras = ponto.tras;
    escreverAnel(destino, i, anel, trilha, t);
    if (pose) {
      const m = ponto.lado ? forma.abertura(i / (aneis - 1)) : 1;
      fundirAnel(destino, i, { aneis, lados: LADOS, m, lugar: lugarNoLogo(trilha, s, ponto), pose, folga: FOLGA_DO_CORTE, alisa: forma.alisa });
    }
    if (!aparece) aparece = anel.meia > 0 && px > -tw && px < largura + tw && py > -tw && py < altura + tw;
  }
  return aparece;
}
