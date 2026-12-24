// A cobra viva (U-012): passeia pela abertura e, quando a página rola, sai de onde está e entra no caminho de sempre.
// Uma trilha só: o que ela já andou, a ponte até o caminho fixo e o caminho fixo. A cabeça nunca muda de lugar de repente.
import { limita } from '../regras.js';
import { cabecaEm, CAMPOS, orientar } from './caminho.js';
import { curvar } from './curva.js';
import { criarPlano, criarSorteio, DOBRA, recuo } from './passeio.js';
import { suave } from './rolo.js';

const PASSO = 2;
/** Até aqui a página conta como parada no topo. */
export const NO_TOPO = 2;
/** Fração da tela rolada em que ela encontra o caminho fixo: ali ele já saiu pela direita. */
const ENCONTRO = 0.75;
/** Tamanho dela no passeio, em partes do corpo inteiro. */
const CURTA = { celular: 0.5, computador: 0.62 };
const FREIO = 130;
const mistura = (a, b, k) => a + (b - a) * k;

const criarTrilha = (n) => Object.assign(
  { n: 0, passo: PASSO, total: 0 }, Object.fromEntries(CAMPOS.map((campo) => [campo, new Float32Array(n)])),
);

/** `p`: as caixas de pagina.js. `semente` muda o passeio. */
export function criarViva(rotaInicial, p, semente = 1) {
  const { R, tw, comprimento } = rotaInicial;
  const lugar = { ...p, R, tw };
  const sorteio = criarSorteio(semente);
  const plano = criarPlano(lugar, sorteio);
  const vizinho = Math.max(1, Math.round(Math.max(3, tw * 0.12) / PASSO));
  const historia = Math.ceil((comprimento * 1.05) / PASSO);
  const trecho = Math.ceil((1.6 * (p.W + p.H) + 14 * DOBRA * tw) / PASSO);
  const viva = historia + 4 * trecho;
  const ritmoDeAndar = p.movel ? 58 : Math.min(150, 45 + p.W * 0.06);
  let rota = rotaInicial;
  let t = criarTrilha(viva + rota.trilha.n);
  let s = 0;
  let fase = 0;
  let velocidade = 0;
  let relogio = 0;
  let paradas = [];
  let espera = 0;
  let centro = null;
  let corrido = 0;
  let saida = null;

  const cortar = (n) => { t.n = n; t.total = (n - 1) * PASSO; };
  /** Escreve a linha do meio com o balanço da serpentina. `solta`: a ponta não volta para a linha. */
  const escrever = (pontos, { solta = true } = {}) => {
    const de = t.n;
    const fim = pontos.length * PASSO;
    pontos.forEach(({ x, y, g }, i) => {
      const v = corrido + (i + 1) * PASSO;
      const borda = Math.min(limita(v / (tw * 6)), solta ? 1 : limita((fim - (i + 1) * PASSO) / (tw * 6)));
      const d = Math.sin((v / (tw * 8)) * Math.PI * 2) * tw * 0.42 * suave(borda);
      const o = de + i;
      t.x[o] = x - Math.sin(g) * d;
      t.y[o] = y + Math.cos(g) * d;
      t.z[o] = recuo(lugar, t.x[o], t.y[o]);
      ['fino', 'lado', 'rolo', 'tras'].forEach((campo) => { t[campo][o] = 0; });
    });
    corrido += fim;
    cortar(de + pontos.length);
    orientar(t, vizinho, Math.max(0, de - vizinho));
  };
  const naAmostra = (i) => ({ x: t.x[i], y: t.y[i], g: Math.atan2(t.lx[i], t.ly[i]) });
  /** Apaga o que ainda não foi andado e recomeça do ponto e da direção da cabeça. */
  const recomecar = (i) => {
    cortar(i + 1);
    paradas = [];
    corrido = 0;
    centro = naAmostra(i);
  };
  const planejar = () => {
    while (t.total - s < tw * 12) {
      const { pontos, pausa } = plano.proximo(centro, PASSO);
      escrever(pontos);
      centro = pontos.at(-1);
      if (pausa) paradas.push({ em: t.total, pausa });
    }
  };
  /** Descarta o começo da trilha, que o corpo já deixou para trás. */
  const encurtar = () => {
    if (t.n < viva - 2 * trecho) return;
    const fora = Math.floor(s / PASSO) - historia;
    CAMPOS.forEach((campo) => t[campo].copyWithin(0, fora, t.n));
    cortar(t.n - fora);
    s -= fora * PASSO;
    fase += fora * PASSO;
    paradas = paradas.map((parada) => ({ ...parada, em: parada.em - fora * PASSO }));
  };
  const andar = (dt) => {
    if (espera > 0) {
      espera -= dt;
      velocidade = 0;
      return;
    }
    relogio += dt;
    const falta = paradas.length ? paradas[0].em - s : Infinity;
    const cheia = ritmoDeAndar * (1 + 0.22 * Math.sin(relogio * 0.9) + 0.12 * Math.sin(relogio * 2.3));
    const alvo = Math.min(cheia, Math.sqrt(2 * FREIO * Math.max(0, falta)) + 6);
    velocidade += (alvo - velocidade) * (1 - Math.exp(-dt / 0.35));
    if (alvo < velocidade) velocidade = alvo;
    s += Math.min(velocidade * dt, falta);
    if (falta - velocidade * dt <= 1) espera = paradas.shift().pausa;
    encurtar();
    planejar();
  };
  /** Do ponto `i` da trilha, com a página em `S`, até o caminho fixo. */
  const ligar = (i, S) => {
    const { trilha, ritmo, H } = rota;
    const encontro = Math.max(S + 1, H * ENCONTRO);
    const j = Math.round(cabecaEm(ritmo, encontro) / trilha.passo);
    recomecar(i);
    const chegada = { x: trilha.x[j], y: trilha.y[j], g: Math.atan2(trilha.lx[j], trilha.ly[j]) };
    escrever(curvar(centro, chegada, tw * DOBRA, PASSO), { solta: false });
    const de = t.n;
    CAMPOS.forEach((campo) => t[campo].set(trilha[campo].subarray(j + 1), de));
    cortar(de + trilha.n - j - 1);
    const naViva = (v) => (de - 1) * PASSO + (v / trilha.passo - j) * PASSO;
    saida = {
      i, S,
      ritmo: [{ S, s: i * PASSO }, { S: encontro, s: (de - 1) * PASSO }, ...ritmo.filter((m) => m.S > encontro + 1).map((m) => ({ S: m.S, s: naViva(m.s) }))],
    };
  };

  const inicio = plano.comeco();
  escrever(Array.from({ length: historia }, (_, i) => ({ ...inicio, x: inicio.x + (historia - 1 - i) * PASSO })));
  recomecar(historia - 1);
  s = t.total;
  planejar();

  return {
    trilha: () => t,
    /** Só o caminho fixo mudou (a página cresceu lá embaixo): ela continua onde está. */
    trocarRota(nova) {
      rota = nova;
      if (viva + rota.trilha.n > t.x.length) {
        const maior = criarTrilha(viva + rota.trilha.n);
        CAMPOS.forEach((campo) => maior[campo].set(t[campo].subarray(0, t.n)));
        t = Object.assign(maior, { n: t.n, total: t.total });
      }
      if (saida) ligar(saida.i, saida.S);
    },
    /** `macio` é a rolagem perseguida pela cabeça. Devolve o que o quadro precisa saber da cobra. */
    atualizar({ macio, dt, pausado }) {
      if (macio > NO_TOPO && !saida) ligar(Math.min(t.n - 1, Math.ceil(s / PASSO)), NO_TOPO);
      if (saida) {
        s = cabecaEm(saida.ritmo, macio);
        if (macio <= NO_TOPO) {
          recomecar(saida.i);
          [saida, espera, velocidade] = [null, 0, 0];
          planejar();
        }
      } else if (!pausado) andar(dt);
      const solta = suave(limita((macio / rota.H - 0.15) / 1.1));
      return {
        cabeca: s, fase, comprimento: comprimento * mistura(p.movel ? CURTA.celular : CURTA.computador, 1, solta),
        // No passeio ela passa por cima dela mesma; no caminho fixo as alturas já vêm prontas.
        sobe: 0.05 * (1 - solta), balanco: 1 - solta,
      };
    },
  };
}
