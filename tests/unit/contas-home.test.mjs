// Contas da rolagem da home: o que chega, qual exemplo aparece e onde a lista é lida.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  chegada, exemploDaVez, leitura, linhaDosPassos, linhaDosServicos, passagem,
} from '../../src/js/home/contas.js';

const ALTO = 800;

test('chegada vai de 0 a 1 e nunca passa disso', () => {
  const em = (topo) => chegada({ topo, alto: ALTO, de: 0.9, ate: 0.2, falta: 9000 });
  assert.equal(em(2000), 0);
  assert.equal(em(720), 0);
  assert.equal(em(160), 1);
  assert.equal(em(-500), 1);
  assert.ok(em(500) > 0 && em(500) < em(300));
});

test('bloco perto do fim da página ainda chega inteiro', () => {
  // Faltam 100 px de rolagem e o topo está em 500: ele nunca vai passar de 400.
  assert.equal(chegada({ topo: 400, alto: ALTO, de: 0.95, ate: 0.08, falta: 0 }), 1);
  assert.ok(chegada({ topo: 500, alto: ALTO, de: 0.95, ate: 0.08, falta: 100 }) < 1);
});

test('passagem: 0 entrando por baixo, 1 saindo por cima', () => {
  assert.equal(passagem({ topo: ALTO, altura: 400, alto: ALTO }), 0);
  assert.equal(passagem({ topo: 200, altura: 400, alto: ALTO }), 0.5);
  assert.equal(passagem({ topo: -400, altura: 400, alto: ALTO }), 1);
});

test('os três exemplos dividem a seção presa em partes iguais', () => {
  const em = (rolado) => exemploDaVez({ topo: -rolado, altura: ALTO + 900, alto: ALTO });
  assert.deepEqual([-200, 0, 299, 301, 599, 601, 900, 5000].map(em), [0, 0, 0, 1, 1, 2, 2, 2]);
  assert.equal(exemploDaVez({ topo: 0, altura: ALTO, alto: ALTO }), 0, 'seção sem espaço para prender');
});

test('leitura acha o item sob a linha e a posição corrida', () => {
  const lista = [0, 100, 200].map((topo) => ({ topo: topo + 300, altura: 100 }));
  assert.deepEqual(leitura(lista, 250), { ativa: -1, posicao: 0 });
  assert.deepEqual(leitura(lista, 350), { ativa: 0, posicao: 0.5 });
  assert.deepEqual(leitura(lista, 550), { ativa: 2, posicao: 2.5 });
  assert.deepEqual(leitura(lista, 5000), { ativa: 2, posicao: 3 });
});

test('no celular a lista é lida abaixo do palco preso e dentro da tela', () => {
  const celular = { largura: 390, alto: 844 };
  for (const linha of [linhaDosServicos, linhaDosPassos]) {
    for (const palco of [200, 300, 380]) {
      const y = linha({ ...celular, palco });
      assert.ok(y > palco && y < celular.alto, `${linha.name} com palco de ${palco}: ${y}`);
    }
    assert.ok(linha({ ...celular, palco: 0 }) < celular.alto, 'sem palco');
    assert.ok(linha({ largura: 1440, alto: 900, palco: 600 }) < 900, 'computador');
  }
});
