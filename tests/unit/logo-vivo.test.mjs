import assert from 'node:assert/strict';
import test from 'node:test';
import { criarLogoVivo, DESLIZE, encaixe, movimentoEm, TETO } from '../../src/js/cena/cobra/logo-vivo.js';

const lugar = { cx: 700, cy: 400 };
const quadro = (tempo, extra) => ({ tempo, pausado: false, desloca: 0, altura: 900, ...extra });
const PARADO = { x: 0, y: 0, desliza: 0, luzEm: 0, luz: 0 };

test('o logo do fim só se mexe quando já está virado, e para na pose aprovada', () => {
  const mover = criarLogoVivo();
  assert.deepEqual(mover({ lugar: null, angulo: 0 }, quadro(1)), PARADO);
  assert.deepEqual(mover({ lugar, angulo: 0.5 }, quadro(1.1)), PARADO);
  mover({ lugar, angulo: 1 }, quadro(2));
  assert.notEqual(mover({ lugar, angulo: 1 }, quadro(4)).y, 0);
  assert.deepEqual(mover({ lugar, angulo: 1 }, quadro(4.1, { pausado: true })), PARADO);
});

test('o giro e o deslize ficam dentro do teto, com o mouse e a rolagem nos extremos', () => {
  for (let t = 0; t < 40; t += 0.05) {
    const m = movimentoEm(t, t % 2 ? 3 : -3, { x: t % 3 ? 1 : -1, y: t % 5 ? 1 : -1 });
    assert.ok(Math.abs(m.x) <= TETO.x && Math.abs(m.y) <= TETO.y, `giro em ${t}`);
    assert.ok(Math.abs(m.desliza) <= DESLIZE && m.luz >= 0 && m.luz <= 1, `deslize e luz em ${t}`);
  }
});

test('o encaixe sai do lugar, volta um pouco além e termina encaixado, sem pulo', () => {
  assert.equal(encaixe(0), 0);
  assert.equal(encaixe(1), 0);
  assert.equal(encaixe(0.5), 1);
  assert.ok(encaixe(0.86) < 0);
  for (let k = 0.001; k < 1; k += 0.001) assert.ok(Math.abs(encaixe(k) - encaixe(k - 0.001)) < 0.02, `pulo em ${k}`);
});
