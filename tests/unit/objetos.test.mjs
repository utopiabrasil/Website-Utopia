import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arranjoDoObjeto, MEIA_ALTURA, OBJETOS } from '../../src/js/cena/cobra/objetos.js';
import { PECAS } from '../../src/js/cena/cobra/pecas.js';

const visiveis = (lista) => lista.filter((p) => p.l > 0.02 && p.a > 0.02);

test('um objeto por palavra do título, com no máximo 12 peças', () => {
  assert.equal(OBJETOS.length, 6);
  OBJETOS.forEach((pecas, i) => assert.ok(pecas.length >= 10 && pecas.length <= PECAS, `objeto ${i}: ${pecas.length}`));
});

test('cada objeto cabe na vitrine da abertura', () => {
  OBJETOS.flat().forEach((p) => {
    assert.ok(Math.abs(p.x) <= 1.85 && Math.abs(p.y) <= MEIA_ALTURA + 0.1, `peça fora: ${p.x}, ${p.y}`);
  });
});

test('a troca começa num objeto, termina no outro e não some no meio', () => {
  for (let de = 0; de < OBJETOS.length; de += 1) {
    const para = (de + 1) % OBJETOS.length;
    const [ini, meio, fim] = [0, 0.5, 1].map((k) => arranjoDoObjeto(de, para, k));
    assert.equal(ini[0].x, OBJETOS[de][0].x);
    assert.equal(fim[0].l, OBJETOS[para][0].l);
    assert.ok(visiveis(meio).length >= 9, `sem piscar ${de}: ${visiveis(meio).length}`);
    assert.ok(fim.every((p) => Math.abs(p.giro) < 1e-9), 'peça pousada não gira');
  }
});

test('k fora de 0 a 1 fica nas pontas', () => {
  assert.deepEqual(arranjoDoObjeto(0, 1, 7), arranjoDoObjeto(0, 1, 1));
});
