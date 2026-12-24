// A sombra das letras (U-015): só liga no texto onde a cobra encosta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarVez, encosta, PASSO_DOS_PONTOS } from '../../src/js/cena/cobra/letras.js';

const TELA = { largura: 1000, altura: 800, u: 0.01 };
/** Pontos da tela em pixels, como o corpo os guarda: unidades da cena, de `PASSO_DOS_PONTOS` em `PASSO_DOS_PONTOS`. */
const corpo = (...pontos) => {
  const posicao = new Float32Array(pontos.length * PASSO_DOS_PONTOS);
  pontos.forEach(([x, y], i) => posicao.set([(x - 500) * 0.01, (400 - y) * 0.01, 0], i * PASSO_DOS_PONTOS));
  return posicao;
};
const TITULO = { esquerda: 100, topo: 300, largura: 400, altura: 100 };

test('encosta: vale dentro do texto e na folga em volta, em todos os lados', () => {
  assert.equal(encosta(TITULO, corpo([300, 350]), TELA, 40), true);
  for (const p of [[61, 350], [539, 350], [300, 261], [300, 439]]) assert.equal(encosta(TITULO, corpo(p), TELA, 40), true, `${p}`);
  for (const p of [[59, 350], [541, 350], [300, 259], [300, 441]]) assert.equal(encosta(TITULO, corpo(p), TELA, 40), false, `${p}`);
  assert.equal(encosta(TITULO, corpo([900, 700], [10, 10], [300, 350]), TELA, 40), true);
  assert.equal(encosta(TITULO, null, TELA, 40), false);
});

test('texto que subiu com a rolagem: vale o lugar de agora, não o de antes', () => {
  const cobra = corpo([300, 350]);
  assert.equal(encosta({ ...TITULO, topo: 140 }, cobra, TELA, 40), false);
  assert.equal(encosta({ ...TITULO, topo: 140 }, corpo([300, 190]), TELA, 40), true);
});

test('vez: lê poucos por quadro e passa por todos', () => {
  const vez = criarVez(2);
  assert.deepEqual([vez(5), vez(5), vez(5)], [[0, 1], [2, 3], [4, 0]]);
  assert.deepEqual(vez(1), [0]);
  assert.deepEqual(vez(0), []);
});
