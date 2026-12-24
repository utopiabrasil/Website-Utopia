// A página de serviço com cena (U-007): caminho da cobra, objetos de cada tela e o objeto que viaja entre elas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lugarDoAtor } from '../../src/js/cena/servico/ator.js';
import { readdirSync, readFileSync } from 'node:fs';
import { montarRotaDeServico } from '../../src/js/cena/servico/rota.js';
import { cabecaEm } from '../../src/js/cena/cobra/caminho.js';

const caixa = (x, y, w, h) => ({ x, y, w, h, cx: x + w / 2, cy: y + h / 2 });

function paginaDeTeste(W, H) {
  const telas = Array.from({ length: 6 }, (_, i) => ({ ...caixa(0, H * (i + 1), W, H), palco: caixa(W * 0.1, H * (i + 1) + H * 0.4, W * 0.8, H * 0.45) }));
  const fecha = caixa(W / 2 - 150, H * 7 + 80, 300, 200);
  return { W, H, pagina: H * 8 + 500, ninho: caixa(W * 0.3, H * 0.6, 290, 220), telas, fecha };
}

for (const [W, H] of [[390, 844], [1440, 900]]) {
  test(`a cobra começa enrolada e termina enrolada no logo do fim (${W})`, () => {
    const p = paginaDeTeste(W, H);
    const rota = montarRotaDeServico(p);
    assert.equal(rota.heroi.rolo, true);
    assert.ok(rota.roloFim.S1 <= p.pagina - p.H);
    assert.ok(rota.roloFim.S1 > rota.roloFim.S0);
    let antes = -1;
    for (let S = 0; S <= p.pagina - p.H; S += 97) {
      const s = cabecaEm(rota.ritmo, S);
      assert.ok(s >= antes, `a cabeça voltou em S=${S}`);
      antes = s;
    }
    assert.ok(Number.isFinite(rota.comprimento) && rota.comprimento > 0);
  });
}

const PASTA = new URL('../../src/js/cena/servico/', import.meta.url);
/** Um conjunto de objetos por página de serviço: `objetos-<página>.js`. */
const CONJUNTOS = readdirSync(PASTA).filter((nome) => nome.startsWith('objetos-'));

for (const arquivo of CONJUNTOS) {
  test(`${arquivo}: um objeto por tela, todos com o mesmo número de peças e dentro do quadro`, async () => {
    const { CENAS, QUANTAS } = await import(new URL(arquivo, PASTA));
    assert.equal(CENAS.length, 6);
    for (const cena of CENAS) {
      for (const [t, tempo] of [[0, 0], [0.14, 1.3], [0.5, 3.7], [1, 6.9], [1, 0]]) {
        const pecas = cena(t, tempo);
        assert.equal(pecas.length, QUANTAS);
        for (const p of pecas.filter((q) => q.l > 0.02)) {
          assert.ok(Object.values(p).every(Number.isFinite), `peça com conta inválida em t=${t}`);
          assert.ok(Math.abs(p.x) <= 2.2 && Math.abs(p.y) <= 2.1, `peça fora do quadro: ${p.x},${p.y}`);
        }
      }
    }
  });
}

test('cada página com cena carrega os próprios objetos', () => {
  const modelo = readFileSync(new URL('modelo.js', PASTA), 'utf8');
  for (const arquivo of CONJUNTOS) {
    const pagina = arquivo.replace(/^objetos-|\.js$/g, '').replace('agentes', 'agentes-ia');
    const html = readFileSync(new URL(`../../pages/${pagina}.html`, import.meta.url), 'utf8');
    assert.match(html, new RegExp(`data-obra="${pagina}"`), pagina);
    assert.ok(modelo.includes(`import('./${arquivo}')`), arquivo);
  }
});

test('o objeto fica na primeira tela, passa para a seguinte e fica na última', () => {
  const caixas = [caixa(800, 100, 400, 500), caixa(100, 1200, 500, 500), caixa(600, 2200, 400, 400)];
  const H = 900;
  const noTopo = lugarDoAtor(caixas, 0, H);
  assert.deepEqual([noTopo.de, noTopo.k, noTopo.cx, noTopo.cy], [0, 0, 1000, 350]);
  const noMeio = lugarDoAtor(caixas, (350 + 1450) / 2 - H / 2, H);
  assert.equal(noMeio.de, 0);
  assert.equal(noMeio.para, 1);
  assert.ok(noMeio.k > 0.45 && noMeio.k < 0.55);
  assert.ok(noMeio.escala < 0.05, 'no meio da troca ele some');
  const noFim = lugarDoAtor(caixas, 3000, H);
  assert.deepEqual([noFim.de, noFim.para, noFim.cx], [2, 2, 800]);
});

test('na troca, o objeto não passa por cima do texto: só aparece dentro da caixa de uma tela', () => {
  // Como no celular (texto em cima, objeto embaixo) e no computador (lados alternados).
  const paginas = [
    { H: 844, caixas: [0, 1, 2, 3].map((i) => caixa(16, 844 * i + 450, 358, 340)) },
    { H: 900, caixas: [0, 1, 2, 3].map((i) => caixa(i % 2 ? 110 : 750, 900 * i + 150, 580, 600)) },
  ];
  for (const { H, caixas } of paginas) {
    let antes = null;
    for (let y = 0; y <= H * 4; y += 4) {
      const l = lugarDoAtor(caixas, y, H);
      const dona = caixas[l.obra];
      assert.deepEqual([l.cx, l.cy, l.w, l.h], [dona.cx, dona.cy - y, dona.w, dona.h], `fora da caixa em y=${y}`);
      assert.ok(l.escala >= 0 && l.escala <= 1);
      // A troca de lugar e de objeto só acontece quando ele não está à vista.
      if (antes && antes.obra !== l.obra) assert.ok(antes.escala < 0.08 && l.escala < 0.08, `pulou à vista em y=${y}`);
      antes = l;
    }
    assert.equal(antes.escala, 1);
  }
});

test('o avanço de cada objeto vai de 0 a 1 enquanto a caixa dele sobe até o meio', () => {
  const caixas = [caixa(0, 100, 100, 100), caixa(0, 1500, 100, 100)];
  assert.equal(lugarDoAtor(caixas, 0, 800).avancos[1], 0);
  assert.equal(lugarDoAtor(caixas, 1550 - 400, 800).avancos[1], 1);
});
