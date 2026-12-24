// Decisões da cena 3D que não dependem do navegador (limites da U-008 e da U-009).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  criarMedidor, criarVoltas, ehCelular, limita, melhorResposta, motivoParaFicarParada, proximoNivel, ritmo, tetoDeDensidade,
} from '../../src/js/cena/regras.js';
import { criarMedidas } from '../../src/js/cena/medidas.js';

const APARELHO = { reduzido: false, economia: false, rede: '4g', memoria: 8 };

test('aparelho comum carrega; cada restrição conhecida diz o motivo', () => {
  assert.equal(motivoParaFicarParada(APARELHO), null);
  // Safari e Firefox não informam rede nem memória: não informar não é motivo.
  assert.equal(motivoParaFicarParada({ reduzido: false, economia: false }), null);
  assert.equal(motivoParaFicarParada({ ...APARELHO, reduzido: true }), 'movimento-reduzido');
  assert.equal(motivoParaFicarParada({ ...APARELHO, economia: true }), 'economia-de-dados');
  assert.equal(motivoParaFicarParada({ ...APARELHO, memoria: 2 }), 'pouca-memoria');
  assert.equal(motivoParaFicarParada({ ...APARELHO, memoria: 4 }), null);
});

test('rede: o palpite do navegador não basta, a página também precisa ter demorado', () => {
  const motivo = (rede, respostaMs) => motivoParaFicarParada({ ...APARELHO, rede, respostaMs });
  for (const rede of ['slow-2g', '2g']) {
    assert.equal(motivo(rede, 600), 'rede-lenta');
    // Computador ocupado: o navegador chuta 2g, mas a página respondeu logo.
    assert.equal(motivo(rede, 599), null);
    assert.equal(motivo(rede, null), null);
    assert.equal(motivo(rede), null);
  }
  assert.equal(motivo('3g', 5000), null);
  assert.equal(motivo('4g', 5000), null);
  assert.equal(motivoParaFicarParada({ ...APARELHO, rede: '4g', economia: true, respostaMs: 5 }), 'economia-de-dados');
});

test('melhor resposta: a mais rápida entre as que vieram mesmo da rede', () => {
  const pedido = (requestStart, responseStart, transferSize = 900) => ({ requestStart, responseStart, transferSize });
  assert.equal(melhorResposta([pedido(10, 900), pedido(20, 60), pedido(5, 700)]), 40);
  // Guardado no navegador ou de outro endereço sem permissão: não diz nada da rede.
  assert.equal(melhorResposta([pedido(10, 11, 0), pedido(0, 0), pedido(20, 820)]), 800);
  assert.equal(melhorResposta([pedido(10, 11, 0)]), null);
  assert.equal(melhorResposta([]), null);
});

test('voltas: espera cada vez mais, volta no máximo duas vezes e depois desiste', () => {
  const semAlivio = criarVoltas();
  const esperas = [];
  for (let e = semAlivio.espera(); e !== null; e = semAlivio.espera()) esperas.push(e);
  assert.deepEqual(esperas, [4000, 8000, 16000, 32000, 32000, 32000, 32000, 32000]);

  const comAlivio = criarVoltas();
  assert.equal(comAlivio.espera(), 4000);
  assert.equal(comAlivio.aliviou(1000, 60), true);
  assert.equal(comAlivio.espera(), 8000);
  // 20 quadros em um segundo sem desenhar nada: o computador segue ocupado, e isso não gasta uma volta.
  assert.equal(comAlivio.aliviou(1000, 20), false);
  assert.equal(comAlivio.espera(), 16000);
  // Pouca energia do iPhone: 30 por segundo é o normal dele.
  assert.equal(comAlivio.aliviou(1000, 30), true);
  assert.equal(comAlivio.espera(), null);
});

test('teto de pixels: 1,2 milhão no celular, 3 no computador, 800 mil no nível reduzido', () => {
  const pixels = (tela) => tela.largura * tela.altura * tetoDeDensidade(tela) ** 2;
  assert.equal(ehCelular(899), true);
  assert.equal(ehCelular(900), false);
  assert.equal(tetoDeDensidade({ largura: 390, altura: 844, dpr: 3, nivel: 0 }), 1.5);
  assert.equal(tetoDeDensidade({ largura: 1440, altura: 900, dpr: 1, nivel: 0 }), 1);
  assert.ok(pixels({ largura: 820, altura: 1180, dpr: 2, nivel: 0 }) <= 1.2e6 + 1);
  assert.ok(pixels({ largura: 2560, altura: 1440, dpr: 2, nivel: 0 }) <= 3e6 + 1);
  for (const [largura, altura] of [[390, 844], [820, 1180], [1440, 900], [2560, 1440]]) {
    assert.ok(pixels({ largura, altura, dpr: 3, nivel: 1 }) <= 8e5 + 1, `${largura}x${altura}`);
  }
});

test('quadro lento: média acima de 40 ms em 2 s, sem contar o primeiro segundo', () => {
  const rodar = (medidor, ms, total) => {
    for (let t = 0; t < total; t += ms) if (medidor.registrar(ms)) return t + ms;
    return null;
  };
  assert.equal(rodar(criarMedidor(), 1000 / 60, 20000), null);
  // Modo de pouca energia do iPhone: 30 quadros por segundo não é lentidão.
  assert.equal(rodar(criarMedidor(), 1000 / 30, 20000), null);
  assert.equal(rodar(criarMedidor(), 50, 20000), 3000);
  // Um tranco isolado no meio de quadros bons não troca nada.
  const medidor = criarMedidor();
  rodar(medidor, 16, 1100);
  assert.equal(medidor.registrar(900), false);
  assert.equal(rodar(medidor, 16, 5000), null);
});

test('depois de reduzir, a medição recomeça do zero', () => {
  const medidor = criarMedidor();
  const lentos = [];
  for (let t = 50; t <= 6000; t += 50) if (medidor.registrar(50)) lentos.push(t);
  assert.deepEqual(lentos, [3000, 6000]);
});

test('desce um degrau por vez e depois fica a imagem parada', () => {
  assert.equal(proximoNivel(0), 1);
  assert.equal(proximoNivel(1), null);
});

test('ritmo: quando desenhar (U-009, seção 3)', () => {
  const base = { oculta: false, pausado: false, mudou: false, foraDaTela: false, desdeRolagem: 9999, emCena: false, celular: true };
  const r = (extra) => ritmo({ ...base, ...extra });
  assert.equal(r({ mudou: true }), 'todos');
  assert.equal(r({ desdeRolagem: 3999 }), 'todos');
  assert.equal(r({ desdeRolagem: 4000 }), 'nenhum');
  assert.equal(r({ emCena: true }), 'metade');
  assert.equal(r({ emCena: true, celular: false }), 'todos');
  assert.equal(r({ emCena: true, pausado: true }), 'nenhum');
  assert.equal(r({ desdeRolagem: 10, pausado: true }), 'nenhum');
  // Pausada, só acompanha a página quando ela se move.
  assert.equal(r({ mudou: true, pausado: true }), 'todos');
  assert.equal(r({ emCena: true, foraDaTela: true }), 'nenhum');
  // Fora da tela, rolar chama a conta de novo: é assim que o objeto volta.
  assert.equal(r({ mudou: true, foraDaTela: true }), 'todos');
  assert.equal(r({ mudou: true, oculta: true }), 'nenhum');
});

test('limita prende entre 0 e 1', () => {
  assert.deepEqual([-1, 0.4, 7].map(limita), [0, 0.4, 1]);
});

test('medidas: lê a posição ao medir e, no quadro, só desconta a rolagem', () => {
  let leituras = 0;
  let topo = 300;
  const el = { getBoundingClientRect: () => { leituras += 1; return { left: 10, top: topo, width: 100, height: 50 }; } };
  const medidas = criarMedidas(() => 200);
  medidas.registrar(el);
  assert.deepEqual(medidas.naTela(el, 450), { esquerda: 10, topo: 50, largura: 100, altura: 50 });
  assert.equal(medidas.naTela(el, 0).topo, 500);
  assert.equal(leituras, 1);
  topo = 340;
  medidas.medir();
  assert.equal(medidas.naTela(el, 200).topo, 340);
  assert.equal(leituras, 2);
  assert.throws(() => medidas.naTela({}, 0), /não registrado/);
  // Bloco preso na tela: leitura na hora, contada no limite de 6 por quadro.
  assert.equal(medidas.aoVivo(el).topo, 340);
  assert.equal(leituras, 3);
});
