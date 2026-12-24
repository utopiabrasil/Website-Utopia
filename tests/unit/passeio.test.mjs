// A cobra viva sem navegador (U-012): passeio na abertura, saída na rolagem e volta ao topo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { pontoEm } from '../../src/js/cena/cobra/caminho.js';
import { curvar } from '../../src/js/cena/cobra/curva.js';
import { atePerto, DOBRA } from '../../src/js/cena/cobra/passeio.js';
import { montarRota } from '../../src/js/cena/cobra/roteiro.js';
import { criarViva } from '../../src/js/cena/cobra/viva.js';

const PAGINAS = JSON.parse(readFileSync(new URL('./paginas-da-cobra.json', import.meta.url), 'utf8'));
// Texto e botão da abertura, com folga parecida com a da home.
const TEXTOS = {
  '1440x900': [{ x: 64, y: 250, w: 760, h: 290 }, { x: 64, y: 560, w: 420, h: 150 }],
  '390x844': [{ x: 20, y: 100, w: 350, h: 420 }],
};
const DT = 1 / 60;
const criar = (tela, semente = 7) => {
  const p = { ...PAGINAS[tela], textos: TEXTOS[tela] ?? [], baloes: [] };
  const rota = montarRota(p);
  return { p, rota, viva: criarViva(rota, p, semente) };
};
const cabeca = (viva, estado) => pontoEm(viva.trilha(), estado.cabeca, {});
const passear = (viva, segundos, ver = () => {}) => {
  let estado;
  for (let i = 0; i < segundos / DT; i += 1) {
    estado = viva.atualizar({ macio: 0, dt: DT, pausado: false });
    ver(cabeca(viva, estado), estado);
  }
  return estado;
};

test('a curva sai e chega com a direção pedida e não dobra mais que o raio', () => {
  for (let k = 0; k < 200; k += 1) {
    const de = { x: (k * 37) % 500, y: (k * 91) % 400, g: k * 0.7 };
    const ate = { x: (k * 53) % 700, y: (k * 29) % 300, g: k * 1.9 };
    const pontos = [de, ...curvar(de, ate, 60, 2)];
    const fim = pontos.at(-1);
    assert.ok(Math.hypot(fim.x - ate.x, fim.y - ate.y) < 1e-6, `não chegou em ${k}`);
    assert.ok(Math.abs(Math.cos(fim.g - ate.g) - 1) < 1e-9);
    for (let i = 1; i < pontos.length; i += 1) {
      const andou = Math.hypot(pontos[i].x - pontos[i - 1].x, pontos[i].y - pontos[i - 1].y);
      assert.ok(andou < 4);
      assert.ok(1 - Math.cos(pontos[i].g - pontos[i - 1].g) < 1 - Math.cos((andou / 60) * 1.3 + 0.03) + 1e-9, `bico em ${k}`);
    }
  }
});

for (const tela of ['1440x900', '390x844', '1920x1080', '360x640']) {
  test(`no topo ela passeia sem salto e visita os dois lados em ${tela}`, () => {
    const { p, viva } = criar(tela);
    let antes = null;
    const [xs, paradas] = [[], []];
    passear(viva, 180, (c) => {
      assert.ok(Number.isFinite(c.x + c.y + c.z));
      if (antes) {
        const andou = Math.hypot(c.x - antes.x, c.y - antes.y);
        assert.ok(andou < 6, `salto de ${andou}`);
        paradas.push(andou < 0.05);
      }
      xs.push(c.x);
      antes = c;
    });
    assert.ok(Math.min(...xs) < p.W * 0.25 && Math.max(...xs) > p.W * 0.75);
    const parada = paradas.filter(Boolean).length / paradas.length;
    assert.ok(parada > 0.01 && parada < 0.4, `parada ${parada}`);
  });
}

for (const tela of ['1440x900', '390x844']) {
  test(`o caminho evita texto e botão em ${tela}`, () => {
    const { p, viva } = criar(tela);
    let [sobre, total] = [0, 0];
    passear(viva, 300, (c) => {
      total += 1;
      if (p.textos.some((t) => atePerto(t, c.x, c.y) === 0)) sobre += 1;
    });
    assert.ok(sobre / total < 0.12, `${((sobre / total) * 100).toFixed(1)}% do tempo atrás do texto`);
  });
}

test('na rolagem ela sai de onde está, sem salto nem virada, e entra no caminho de sempre', () => {
  for (const segundos of [4, 11, 23, 37, 64]) {
    const { p, rota, viva } = criar('1440x900');
    const parado = passear(viva, segundos);
    const [antes, atras] = [cabeca(viva, parado), pontoEm(viva.trilha(), parado.cabeca - 30, {})];
    let anterior = antes;
    for (let S = 2.1; S < p.H * 0.75; S += 2) {
      const c = cabeca(viva, viva.atualizar({ macio: S, dt: DT, pausado: false }));
      assert.ok(Math.hypot(c.x - anterior.x, c.y - anterior.y) < 26, `salto em ${S}, saindo de ${segundos}s`);
      anterior = c;
    }
    const saindo = viva.atualizar({ macio: 8, dt: DT, pausado: false });
    const c = cabeca(viva, saindo);
    const [ux, uy] = [antes.x - atras.x, antes.y - atras.y];
    assert.ok(ux * (c.x - antes.x) + uy * (c.y - antes.y) > 0, 'saiu para trás');
    // Depois do encontro, o caminho é o de sempre.
    for (const S of [p.H, p.H * 3, p.pagina * 0.6, p.pagina - p.H]) {
      const fixa = pontoEm(rota.trilha, rotaEm(rota, S), {});
      const agora = cabeca(viva, viva.atualizar({ macio: S, dt: DT, pausado: false }));
      assert.ok(Math.hypot(fixa.x - agora.x, fixa.y - agora.y) < 4, `fora do caminho em ${S}`);
    }
  }
});

test('de volta ao topo ela retoma do mesmo lugar', () => {
  const { viva } = criar('390x844');
  const antes = cabeca(viva, passear(viva, 9));
  viva.atualizar({ macio: 900, dt: DT, pausado: false });
  const volta = cabeca(viva, viva.atualizar({ macio: 0, dt: DT, pausado: false }));
  assert.ok(Math.hypot(volta.x - antes.x, volta.y - antes.y) < 4);
  let ultimo = volta;
  passear(viva, 40, (c) => {
    assert.ok(Math.hypot(c.x - ultimo.x, c.y - ultimo.y) < 4);
    ultimo = c;
  });
  assert.ok(Math.hypot(ultimo.x - volta.x, ultimo.y - volta.y) > 1);
});

test('em pausa ela não anda, e quem chega no meio da página já a encontra no caminho', () => {
  const { p, rota, viva } = criar('1440x900');
  const antes = passear(viva, 5).cabeca;
  assert.equal(viva.atualizar({ macio: 0, dt: DT, pausado: true }).cabeca, antes);
  const outra = criar('1440x900').viva;
  const c = cabeca(outra, outra.atualizar({ macio: 5000, dt: 0, pausado: false }));
  const fixa = pontoEm(rota.trilha, rotaEm(rota, 5000), {});
  assert.ok(Math.hypot(c.x - fixa.x, c.y - fixa.y) < 4 && p.pagina > 5000);
});

test('se só a página cresce embaixo, ela não sai do lugar', () => {
  const { p, viva } = criar('1440x900');
  const estado = passear(viva, 12);
  const antes = cabeca(viva, estado);
  const cresceu = { ...p, pagina: p.pagina + 300, fecha: { ...p.fecha, y: p.fecha.y + 300, cy: p.fecha.cy + 300 } };
  viva.trocarRota(montarRota(cresceu));
  const depois = cabeca(viva, viva.atualizar({ macio: 0, dt: 0, pausado: false }));
  assert.ok(Math.hypot(depois.x - antes.x, depois.y - antes.y) < 1);
  assert.ok(DOBRA > 1);
});

function rotaEm({ ritmo }, S) {
  const i = ritmo.findIndex((m) => S <= m.S);
  if (i <= 0) return i ? ritmo.at(-1).s : ritmo[0].s;
  const [a, b] = [ritmo[i - 1], ritmo[i]];
  return a.s + ((b.s - a.s) * (S - a.S)) / (b.S - a.S);
}
