// A cobra sem navegador: rolo, caminho, roteiro, corpo e peças dos serviços.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cabecaEm, montarCaminho, pontoEm } from '../../src/js/cena/cobra/caminho.js';
import { criarFace } from '../../src/js/cena/cobra/face.js';
import { meiaLargura, moldarCorpo } from '../../src/js/cena/cobra/molda.js';
import { arranjo, PECAS, SERVICOS } from '../../src/js/cena/cobra/pecas.js';
import { GROSSURA, SOBE, rolo, suave } from '../../src/js/cena/cobra/rolo.js';
import { montarRota } from '../../src/js/cena/cobra/roteiro.js';
import { LADOS, SECAO } from '../../src/js/cena/cobra/secao.js';

// Caixas lidas por pagina.js na home de verdade, em seis telas.
const PAGINAS = JSON.parse(readFileSync(new URL('./paginas-da-cobra.json', import.meta.url), 'utf8'));
const pagina = (W, H, trocas = {}) => ({ ...PAGINAS[`${W}x${H}`], ...trocas });
const TELAS = Object.values(PAGINAS).map(({ W, H }) => [W, H]);
const CAMPOS_NUMERICOS = ['x', 'y', 'z', 'fino', 'lx', 'ly', 'nx', 'ny', 'nz'];
const novoDestino = (aneis) => ({
  posicao: new Float32Array(aneis * LADOS * 3), normal: new Float32Array(aneis * LADOS * 3),
  atras: new Float32Array(aneis * LADOS), face: criarFace(aneis * LADOS),
});
const quadroDe = (rota, S, W, H, extra = {}) => ({
  cabeca: cabecaEm(rota.ritmo, S), desloca: rota.desloca(S), tempo: 1, largura: W, altura: H, u: 0.01, nuca: rota.tw * 1.17, ...extra,
});

test('o rolo é contínuo, cabe no logo e termina com a cabeça por cima', () => {
  const pontos = rolo();
  for (let i = 1; i < pontos.length; i += 1) {
    const salto = Math.hypot(pontos[i].x - pontos[i - 1].x, pontos[i].y - pontos[i - 1].y);
    assert.ok(salto < 0.2, `salto de ${salto} no ponto ${i}`);
  }
  assert.ok(pontos.every((p) => Math.abs(p.x) < 1.7 && Math.abs(p.y) < 1.05 + SOBE));
  assert.equal(pontos[0].lado, -1);
  assert.equal(pontos.at(-1).lado, 1);
  assert.ok(pontos.at(-1).z > Math.max(...pontos.slice(0, -40).map((p) => p.z)));
  assert.deepEqual([suave(0), suave(0.5), suave(1)], [0, 0.5, 1]);
});

for (const [W, H] of TELAS) {
  test(`um corpo só, da abertura à chamada, em ${W}x${H}`, () => {
    const p = pagina(W, H);
    const rota = montarRota(p);
    const { trilha: t, ritmo } = rota;
    CAMPOS_NUMERICOS.forEach((campo) => assert.ok(t[campo].every(Number.isFinite), `${campo} tem número inválido`));
    // Nenhum buraco: amostras vizinhas ficam a no máximo um passo.
    for (let i = 1; i < t.n; i += 1) {
      assert.ok(Math.hypot(t.x[i] - t.x[i - 1], t.y[i] - t.y[i - 1]) <= t.passo * 1.05, `buraco na amostra ${i}`);
    }
    // A rolagem avança e a cabeça nunca volta.
    for (let i = 1; i < ritmo.length; i += 1) {
      assert.ok(ritmo[i].S > ritmo[i - 1].S);
      assert.ok(ritmo[i].s >= ritmo[i - 1].s);
    }
    assert.ok(rota.comprimento > 0 && rota.comprimento < t.total);
    assert.ok(Math.abs(rota.tw - rota.R * GROSSURA) < 1e-9);
  });

  test(`o símbolo fecha antes do fim da página em ${W}x${H}`, () => {
    const p = pagina(W, H);
    const rota = montarRota(p);
    const fim = p.pagina - H;
    assert.equal(cabecaEm(rota.ritmo, fim), rota.trilha.total);
    const ponto = pontoEm(rota.trilha, rota.trilha.total, {});
    assert.equal(ponto.rolo, 1);
    // O centro do rolo final está sobre a caixa da chamada, na tela.
    assert.ok(Math.abs(ponto.cy - rota.desloca(fim) - (p.fecha.cy - fim)) < 1);
  });
}

test('a cabeça anda aos poucos: 1 px de rolagem anda no máximo 12 px', () => {
  for (const [W, H] of TELAS) {
    const p = pagina(W, H);
    const { ritmo } = montarRota(p);
    let maior = 0;
    for (let S = 1; S <= p.pagina - H; S += 1) maior = Math.max(maior, cabecaEm(ritmo, S) - cabecaEm(ritmo, S - 1));
    assert.ok(maior <= 12.001, `${W}x${H}: ${maior} px num pixel de rolagem`);
  }
});

test('o corpo nunca dobra sobre si: nenhuma curva à vista é mais fechada que 0,45 grossura', () => {
  for (const [W, H] of TELAS) {
    const { trilha: t, tw } = montarRota(pagina(W, H));
    const v = Math.max(1, Math.round((tw * 0.25) / t.passo));
    const rumo = (a, b) => Math.atan2(t.y[b] - t.y[a], t.x[b] - t.x[a]);
    for (let i = v; i < t.n - v; i += 1) {
      if (t.x[i] < -tw || t.x[i] > W + tw) continue;
      const vira = rumo(i, i + v) - rumo(i - v, i);
      const raio = (v * t.passo) / Math.max(1e-6, Math.abs(Math.atan2(Math.sin(vira), Math.cos(vira))));
      assert.ok(raio > tw * 0.45, `${W}x${H}: raio de ${(raio / tw).toFixed(2)} grossura na amostra ${i} de ${t.n}`);
    }
  }
});

test('ir ao fim e voltar dá a mesma pose: a posição só depende da rolagem', () => {
  const rota = montarRota(pagina(390, 844));
  const [ida, volta] = [novoDestino(40), novoDestino(40)];
  moldarCorpo(ida, 40, rota, quadroDe(rota, 3000, 390, 844));
  moldarCorpo(volta, 40, rota, quadroDe(rota, 11000, 390, 844));
  moldarCorpo(volta, 40, rota, quadroDe(rota, 3000, 390, 844));
  assert.deepEqual(volta, ida);
});

test('bloco preso na tela segura também o caminho', () => {
  const p = pagina(390, 844);
  const { desloca } = montarRota(p);
  const [de, ate] = [p.maquina.y, p.maquina.y + p.maquina.h - p.presoAlto];
  assert.equal(desloca(de), de);
  assert.equal(desloca((de + ate) / 2), de);
  assert.equal(desloca(ate + 100) - desloca(ate), 100);
});

test('sem o palco dos passos o caminho continua inteiro', () => {
  const rota = montarRota(pagina(390, 844, { obra: null }));
  assert.equal(rota.roloObra, null);
  assert.ok(rota.trilha.x.every(Number.isFinite));
  assert.equal(montarRota(pagina(390, 844)).roloObra.rolo, true);
});

test('ponto fora do caminho para na ponta', () => {
  const { trilha } = montarCaminho([{ rolo: true, S1: 0, cx: 100, cy: 100 }, { S: 100, x: 400, y: 100, z: 0 }], 50, 16);
  const [antes, comeco] = [pontoEm(trilha, -50, {}), pontoEm(trilha, 0, {})];
  assert.deepEqual(antes, comeco);
  const fim = pontoEm(trilha, trilha.total + 500, {});
  assert.ok(Math.abs(fim.x - 400) < 1 && Math.abs(fim.y - 100) < 1);
});

test('cabeça entre duas marcas e fora delas', () => {
  const ritmo = [{ S: 10, s: 100 }, { S: 20, s: 200 }];
  assert.deepEqual([0, 10, 15, 20, 99].map((S) => cabecaEm(ritmo, S)), [100, 100, 150, 200, 200]);
});

test('o corpo afina no rabo e no pescoço e respira só no rolo', () => {
  const base = { nuca: 60, comprimento: 4000, tw: 50, tempo: 0, fino: 0, noRolo: 0 };
  const largura = (d, extra) => meiaLargura({ ...base, d, ...extra });
  assert.equal(largura(2000), 25);
  assert.ok(largura(4000) < 3);
  assert.ok(largura(60) < largura(200));
  assert.ok(largura(2000, { fino: 1 }) < 3);
  assert.notEqual(largura(2000, { noRolo: 1, tempo: 0.5 }), largura(2000, { noRolo: 1, tempo: 1 }));
  assert.equal(largura(2000, { tempo: 0.5 }), largura(2000, { tempo: 1 }));
});

test('os anéis saem sem número inválido, com normais de tamanho 1, e avisam se aparecem', () => {
  const [W, H] = [1440, 900];
  const rota = montarRota(pagina(W, H));
  const destino = novoDestino(120);
  assert.equal(moldarCorpo(destino, 120, rota, quadroDe(rota, 0, W, H)), true, 'na abertura aparece');
  Object.entries(destino).forEach(([nome, v]) => assert.ok(v.every(Number.isFinite), nome));
  for (let o = 0; o < 120 * LADOS; o += 37) {
    const m = Math.hypot(...destino.normal.subarray(o * 3, o * 3 + 3));
    assert.ok(Math.abs(m - 1) < 0.02, `normal ${o} mede ${m}`);
  }
  assert.equal(moldarCorpo(destino, 120, rota, quadroDe(rota, 0, W, H, { desloca: -9000 })), false, 'longe da tela não aparece');
});

test('o corte do corpo é fechado e simétrico', () => {
  assert.equal(SECAO.length, LADOS);
  SECAO.forEach(({ x, y, cx, cy }, i) => {
    assert.ok(Math.abs(Math.hypot(cx, cy) - 1) < 1e-9);
    const oposto = SECAO[(i + LADOS / 2) % LADOS];
    assert.ok(Math.abs(x + oposto.x) < 1e-9 && Math.abs(y + oposto.y) < 1e-9);
  });
});

test('cada serviço usa até 12 peças, sem número inválido, e a troca não pula', () => {
  let antes = arranjo(0);
  for (let t = 0; t <= SERVICOS + 0.5; t += 0.01) {
    const agora = arranjo(t);
    assert.equal(agora.length, PECAS);
    agora.forEach((p, i) => {
      assert.ok(Object.values(p).every(Number.isFinite), `peça ${i} em ${t}`);
      assert.ok(p.l >= 0 && p.a >= 0 && p.r >= 0 && p.d >= 0);
    });
    antes = agora;
  }
  // Depois do último serviço nada muda.
  assert.deepEqual(antes, arranjo(SERVICOS + 3));
  assert.ok(arranjo(0).every((p) => p.l === 0), 'antes do primeiro não há peça');
});

test('no meio de cada serviço há peças à vista', () => {
  for (let i = 0; i < SERVICOS; i += 1) assert.ok(arranjo(i + 0.6).filter((p) => p.l > 0.05).length >= 6, `serviço ${i + 1}`);
});
