// O caminho da cobra: um só, da abertura à chamada final. Contas puras, em pixels da página, com y para baixo.
// A cabeça avança por ele e o corpo passa exatamente por onde ela passou.
import { limita } from '../regras.js';
import { curvar } from './curva.js';
import { rolo } from './rolo.js';

const mistura = (a, b, k) => a + (b - a) * k;
const distancia = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
/** Distância entre duas amostras do caminho, em pixels. */
const PASSO = 2;

/** Curva que passa por p1 e p2 sem laço nem bico (Catmull-Rom centrípeta). */
function catmull(p0, p1, p2, p3, t) {
  const no = (a, b) => Math.max(1e-3, Math.sqrt(distancia(a, b)));
  const t1 = no(p0, p1);
  const t2 = t1 + no(p1, p2);
  const t3 = t2 + no(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const l = (a, b, ta, tb) => a + (b - a) * ((u - ta) / (tb - ta));
  const eixo = (k) => {
    const a1 = l(p0[k], p1[k], 0, t1);
    const a2 = l(p1[k], p2[k], t1, t2);
    const a3 = l(p2[k], p3[k], t2, t3);
    return l(l(a1, a2, 0, t2), l(a2, a3, t1, t3), t1, t2);
  };
  return { x: eixo('x'), y: eixo('y'), z: l(p1.z, p2.z, t1, t2) };
}

const espelho = (a, b) => ({ x: 2 * a.x - b.x, y: 2 * a.y - b.y });

/** Menor curva para sair do rolo ou entrar nele, em grossuras: abaixo disso o corpo dobra sobre si e a ponta parece cortada. */
const CURVA_DO_ROLO = 1.4;
const rumo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

/** De `a` até `b`, cada um com a sua direção `g`, na forma dos pontos da Catmull-Rom. */
function contornar(a, b, raio) {
  const pontos = curvar(a, b, raio, 6);
  return pontos.map(({ x, y }, i) => ({ x, y, z: mistura(a.z, b.z, (i + 1) / pontos.length) }));
}

/**
 * Liga as chaves por curvas. Devolve os pontos novos (sem repetir o primeiro) e a marca de rolagem de cada chave.
 * `sai` e `entra`: a direção do rolo em cada ponta, quando há rolo ali; `raio` é a menor curva nesses dois lugares.
 */
function ligar(chaves, inicio, { sai, entra, raio }) {
  const pontos = [];
  const marcas = [];
  for (let k = 0; k < chaves.length - 1; k += 1) {
    const [p1, p2] = [chaves[k], chaves[k + 1]];
    const p0 = chaves[k - 1] ?? espelho(p1, p2);
    const p3 = chaves[k + 2] ?? espelho(p2, p1);
    const n = Math.max(2, Math.ceil(distancia(p1, p2) / 6));
    const noRolo = [k === 0 ? sai : null, k === chaves.length - 2 ? entra : null];
    const g = (t) => rumo(catmull(p0, p1, p2, p3, t), catmull(p0, p1, p2, p3, t + 0.01));
    const linha = noRolo.some((v) => v !== null)
      ? contornar({ ...p1, g: noRolo[0] ?? g(0) }, { ...p2, g: noRolo[1] ?? g(0.99) }, raio)
      : Array.from({ length: n }, (_, a) => catmull(p0, p1, p2, p3, (a + 1) / n));
    linha.forEach((ponto, a) => {
      pontos.push({
        ...ponto,
        lado: 0, cy: 0, rolo: 0, fino: 0, br: 0, ba: 0, bs: 0, tras: p2.tras ?? 0, onda: mistura(p1.onda ?? 0, p2.onda ?? 0, (a + 1) / linha.length),
      });
    });
    if (p2.S !== undefined) marcas.push({ S: p2.S, i: inicio + pontos.length - 1 });
  }
  return { pontos, marcas };
}

/** A serpentina: desvio para os lados, que some perto do rolo. */
function serpentear(pontos, tw, { temAntes, temDepois }) {
  let soma = 0;
  const corre = pontos.map((p, k) => {
    if (k) soma += distancia(pontos[k - 1], p);
    return soma;
  });
  return pontos.map((p, k) => {
    const a = pontos[Math.max(0, k - 3)];
    const b = pontos[Math.min(pontos.length - 1, k + 3)];
    const m = distancia(a, b) || 1;
    const s = corre[k];
    const perto = Math.min(temAntes ? limita(s / (tw * 6)) : 1, temDepois ? limita((soma - s) / (tw * 6)) : 1);
    const d = Math.sin((s / (tw * 8)) * Math.PI * 2) * tw * 0.6 * p.onda * perto;
    return { ...p, x: p.x - ((b.y - a.y) / m) * d, y: p.y + ((b.x - a.x) / m) * d };
  });
}

/** Tira os bicos que a serpentina deixa nas curvas fechadas: média com os vizinhos. As pontas, que tocam o rolo, não saem do lugar. */
function abrandar(pontos, janela, vezes = 6) {
  if (vezes === 0) return pontos;
  const media = pontos.map((p, i) => {
    const alcance = Math.min(janela, Math.floor(i / 3), Math.floor((pontos.length - 1 - i) / 3));
    let [x, y] = [0, 0];
    for (let k = i - alcance; k <= i + alcance; k += 1) {
      x += pontos[k].x;
      y += pontos[k].y;
    }
    const n = 2 * alcance + 1;
    return { ...p, x: x / n, y: y / n };
  });
  return abrandar(media, janela, vezes - 1);
}

/** Quantos pixels a cabeça pode andar por pixel de rolagem. */
const TETO_DE_CORRIDA = 12;
const corrida = (a, b) => (b.s - a.s) / (b.S - a.S);

/**
 * Seções curtas deixam marcas coladas, e a cabeça saltaria a tela num pixel de rolagem.
 * Tirar a marca do lado mais calmo espalha o percurso por igual. A primeira e a última ficam.
 */
function amaciar(ritmo) {
  const i = ritmo.findIndex((m, n) => n > 0 && corrida(ritmo[n - 1], m) > TETO_DE_CORRIDA);
  if (i < 0 || ritmo.length < 3) return ritmo;
  const antes = i > 1 ? corrida(ritmo[i - 2], ritmo[i - 1]) : Infinity;
  const depois = i < ritmo.length - 1 ? corrida(ritmo[i], ritmo[i + 1]) : Infinity;
  const sai = antes <= depois ? i - 1 : i;
  return amaciar(ritmo.filter((_, n) => n !== sai));
}

/** A rolagem só avança: cada marca fica depois da anterior, e a cabeça nunca volta. */
function fazerRitmo(marcas, s) {
  const emOrdem = marcas.reduce((ritmo, m) => {
    const antes = ritmo.at(-1);
    return [...ritmo, { S: antes ? Math.max(m.S, antes.S + 1) : m.S, s: antes ? Math.max(s[m.i], antes.s) : s[m.i] }];
  }, []);
  return amaciar(emOrdem);
}

function somar(pontos) {
  const s = new Float64Array(pontos.length);
  for (let k = 1; k < pontos.length; k += 1) s[k] = s[k - 1] + distancia(pontos[k - 1], pontos[k]);
  return s;
}

/** Itens: pontos {S, x, y, z, onda, tras} e rolos {rolo: true, S0, S1, cx, cy}. O primeiro é sempre um rolo. */
export function montarCaminho(itens, R, tw) {
  const voltas = rolo();
  const emPixel = (it) => voltas.map((p) => ({ ...p, x: it.cx + p.x * R, y: it.cy - p.y * R, z: p.z * R, cy: it.cy, rolo: 1, tras: 0 }));
  const pontos = [];
  const marcas = [];
  let fimDoPrimeiro = 0;
  for (let i = 0; i < itens.length;) {
    if (itens[i].rolo) {
      // Na abertura ela já nasce enrolada: só existe a marca do fim.
      if (i > 0) marcas.push({ S: itens[i].S0, i: pontos.length });
      pontos.push(...emPixel(itens[i]));
      marcas.push({ S: itens[i].S1, i: pontos.length - 1 });
      if (i === 0) fimDoPrimeiro = pontos.length - 1;
      i += 1;
    } else {
      const achado = itens.findIndex((it, n) => n > i && it.rolo);
      const j = achado < 0 ? itens.length : achado;
      const proximo = itens[j] ? emPixel(itens[j]) : null;
      const depois = proximo ? [proximo[0]] : [];
      const trecho = ligar([pontos.at(-1), ...itens.slice(i, j), ...depois], pontos.length, {
        sai: rumo(pontos.at(-2), pontos.at(-1)), entra: proximo && rumo(proximo[0], proximo[1]), raio: tw * CURVA_DO_ROLO,
      });
      const onda = serpentear(trecho.pontos, tw, { temAntes: true, temDepois: depois.length > 0 });
      pontos.push(...abrandar(onda, Math.max(1, Math.round(tw / 6))));
      marcas.push(...trecho.marcas);
      i = j;
    }
  }
  const s = somar(pontos);
  return { trilha: amostrar(pontos, s, tw), ritmo: fazerRitmo(marcas, s), comprimento: s[fimDoPrimeiro] };
}

const NO_LOGO = ['br', 'ba', 'bs'];
export const CAMPOS = ['x', 'y', 'z', 'fino', 'lado', 'cy', 'rolo', 'tras', ...NO_LOGO, 'lx', 'ly', 'nx', 'ny', 'nz'];

/** O caminho em passos iguais: no quadro, achar um ponto é uma divisão, sem busca nem raiz quadrada. */
function amostrar(pontos, s, tw) {
  const total = s.at(-1);
  const n = Math.max(2, Math.ceil(total / PASSO) + 1);
  const t = { n, passo: total / (n - 1), total };
  CAMPOS.forEach((campo) => { t[campo] = new Float32Array(n); });
  let a = 0;
  for (let i = 0; i < n; i += 1) {
    const v = i * t.passo;
    while (a < s.length - 2 && s[a + 1] <= v) a += 1;
    const [p, q] = [pontos[a], pontos[a + 1]];
    const k = limita((v - s[a]) / Math.max(1e-6, s[a + 1] - s[a]));
    ['x', 'y', 'z', 'fino'].forEach((campo) => { t[campo][i] = mistura(p[campo], q[campo], k); });
    const dono = k < 0.5 ? p : q;
    ['lado', 'cy', 'rolo', 'tras'].forEach((campo) => { t[campo][i] = dono[campo]; });
    // O lugar no logo 3D só se mistura dentro da mesma meia-lua.
    const junto = p.rolo && q.rolo && p.lado === q.lado;
    NO_LOGO.forEach((campo) => { t[campo][i] = junto ? mistura(p[campo], q[campo], k) : dono[campo]; });
  }
  orientar(t, Math.max(1, Math.round(Math.max(3, tw * 0.12) / t.passo)));
  return t;
}

/** Em cada amostra, a partir de `de`: para o lado (lx, ly) e para fora da tela (nx, ny, nz), já com y para cima. */
export function orientar(t, vizinho, de = 0) {
  for (let i = de; i < t.n; i += 1) {
    const a = Math.max(0, i - vizinho);
    const b = Math.min(t.n - 1, i + vizinho);
    const [dx, dy, dz] = [t.x[b] - t.x[a], t.y[a] - t.y[b], t.z[b] - t.z[a]];
    const plano = Math.hypot(dx, dy);
    const m = Math.hypot(plano, dz);
    const [tx, ty, tz] = plano > 1e-3 ? [dx / m, dy / m, dz / m] : [1, 0, 0];
    const deitado = Math.hypot(tx, ty);
    t.lx[i] = -ty / deitado;
    t.ly[i] = tx / deitado;
    t.nx[i] = (-tz * tx) / deitado;
    t.ny[i] = (-tz * ty) / deitado;
    t.nz[i] = deitado;
  }
}

/** Ponto do caminho à distância s do começo, escrito em `saida`. */
export function pontoEm(t, s, saida) {
  const v = Math.min(t.n - 1, Math.max(0, s / t.passo));
  const a = Math.min(t.n - 2, Math.floor(v));
  const k = v - a;
  const perto = k < 0.5 ? a : a + 1;
  saida.x = t.x[a] + (t.x[a + 1] - t.x[a]) * k;
  saida.y = t.y[a] + (t.y[a + 1] - t.y[a]) * k;
  saida.z = t.z[a] + (t.z[a + 1] - t.z[a]) * k;
  saida.fino = t.fino[perto];
  saida.lado = t.lado[perto];
  saida.cy = t.cy[perto];
  saida.rolo = t.rolo[perto];
  saida.tras = t.tras[perto];
  saida.i = perto;
  return saida;
}

/** Lugar do ponto no logo 3D: raio, ângulo e sentido. Complementa `pontoEm`, só na entrada e no fecho. */
export function lugarNoLogo(t, s, saida) {
  const v = Math.min(t.n - 1, Math.max(0, s / t.passo));
  const a = Math.min(t.n - 2, Math.floor(v));
  const junto = t.rolo[a] && t.rolo[a + 1] && t.lado[a] === t.lado[a + 1];
  const k = junto ? v - a : Math.round(v - a);
  saida.br = mistura(t.br[a], t.br[a + 1], k);
  saida.ba = mistura(t.ba[a], t.ba[a + 1], k);
  saida.bs = mistura(t.bs[a], t.bs[a + 1], k);
  return saida;
}

/** Distância percorrida pela cabeça quando a rolagem está em S. */
export function cabecaEm(ritmo, S) {
  if (S <= ritmo[0].S) return ritmo[0].s;
  const i = ritmo.findIndex((m) => S <= m.S);
  if (i < 0) return ritmo.at(-1).s;
  const [a, b] = [ritmo[i - 1], ritmo[i]];
  return mistura(a.s, b.s, (S - a.S) / (b.S - a.S));
}
