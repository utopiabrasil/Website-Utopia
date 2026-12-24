// A entrada e o fecho sem navegador (U-011): linha do tempo, bloco do logo e a passagem de um para o outro.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ANGULO, CENTRO, FUNDO, noBloco, prepararAnel, RETO } from '../../src/js/cena/cobra/bloco.js';
import { cabecaEm } from '../../src/js/cena/cobra/caminho.js';
import { criarFace, limparFace, porFace } from '../../src/js/cena/cobra/face.js';
import { girar, poseDoLogo } from '../../src/js/cena/cobra/fusao.js';
import { moldarCorpo } from '../../src/js/cena/cobra/molda.js';
import { pecaInteira } from '../../src/js/cena/cobra/peca.js';
import { CABECA } from '../../src/js/cena/cobra/rolo.js';
import { montarRota } from '../../src/js/cena/cobra/roteiro.js';
import { LADOS } from '../../src/js/cena/cobra/secao.js';
import { avancar, comecar, DURA, ehPecaInteira, formada, formaEm, rolagemDaCabeca, SO_COBRA } from '../../src/js/cena/cobra/transicao.js';

const PAGINAS = JSON.parse(readFileSync(new URL('./paginas-da-cobra.json', import.meta.url), 'utf8'));
const ANEIS = 210;
const heroi = { nome: 'abertura' };
const roloFim = { nome: 'chamada' };
const cena = { rolagem: 0, altura: 800, heroi, roloFim };
const andar = { dt: 0.05, rolagem: 0, altura: 800, chegou: false, pausado: false };
const perto = (a, b, folga = 1e-6) => assert.ok(Math.abs(a - b) <= folga, `${a} longe de ${b}`);

const novoDestino = () => ({
  posicao: new Float32Array(ANEIS * LADOS * 3), normal: new Float32Array(ANEIS * LADOS * 3),
  face: criarFace(ANEIS * LADOS),
});

/** Molda o corpo na abertura (ou no fim da página) com a forma dada. */
function moldar(forma, { W = 390, H = 844, S = 0 } = {}) {
  const rota = montarRota(PAGINAS[`${W}x${H}`]);
  const quadro = {
    cabeca: cabecaEm(rota.ritmo, S), desloca: rota.desloca(S), tempo: 0, largura: W, altura: H, u: 0.01, nuca: rota.tw * CABECA * 0.72, celular: W < 900,
  };
  const destino = novoDestino();
  const completa = forma.lugar ? { ...forma, lugar: rota[forma.lugar] } : forma;
  moldarCorpo(destino, ANEIS, rota, quadro, completa);
  return { destino, rota, quadro, forma: completa };
}

test('a entrada começa no logo parado, igual à foto, e termina só cobra', () => {
  const inicio = formaEm(comecar(0, 800), cena);
  assert.equal(inicio.lugar, heroi);
  assert.deepEqual([inicio.angulo, inicio.eco, inicio.pronta, inicio.olhar], [1, 1, 0, 0]);
  assert.equal(ehPecaInteira(inicio), true);
  assert.equal(formaEm({ entrada: DURA, fecho: 0 }, cena), SO_COBRA);
  assert.equal(ehPecaInteira(SO_COBRA), false);
  assert.deepEqual([SO_COBRA.abertura(0), SO_COBRA.abertura(1)], [1, 1]);
});

test('os sulcos abrem do rabo à cabeça e fecham da cabeça ao rabo', () => {
  const abrindo = formaEm({ entrada: 0.9, fecho: 0 }, cena);
  assert.ok(abrindo.abertura(0) > abrindo.abertura(0.5) && abrindo.abertura(0.5) > abrindo.abertura(1));
  assert.equal(ehPecaInteira(abrindo), false);
  const fechando = formaEm({ entrada: DURA, fecho: 0.45 }, cena);
  assert.equal(fechando.lugar, roloFim);
  assert.ok(fechando.abertura(1) < fechando.abertura(0));
  const fim = formaEm({ entrada: DURA, fecho: 1 }, cena);
  assert.deepEqual([fim.angulo, fim.eco, fim.pronta, fim.olhar], [1, 0, 0, 0]);
  assert.equal(ehPecaInteira(fim), true);
});

test('nada pula: passos de 1/60 s mudam pouco cada valor', () => {
  let antes = formaEm({ entrada: 0, fecho: 0 }, cena);
  for (let e = 0; e <= DURA; e += 1 / 60) {
    const agora = formaEm({ entrada: e, fecho: 0 }, cena);
    ['angulo', 'eco', 'pronta', 'olhar'].forEach((k) => assert.ok(Math.abs(agora[k] - antes[k]) < 0.13, `${k} pula em ${e}`));
    antes = agora;
  }
});

test('o relógio: entra em 1,9 s, rolar apressa, pausa segura, fecha em 2,3 s e reabre em 0,9 s', () => {
  const passos = (estado, extra) => {
    let [n, e] = [0, estado];
    while (n < 200) {
      const novo = avancar(e, { ...andar, ...extra });
      if (novo.entrada === e.entrada && novo.fecho === e.fecho) return n;
      e = novo;
      n += 1;
    }
    return n;
  };
  perto(passos({ entrada: 0, fecho: 0 }), 38, 1);
  assert.ok(passos({ entrada: 0, fecho: 0 }, { rolagem: 80 }) <= 6);
  assert.equal(passos({ entrada: 0.5, fecho: 0.5 }, { pausado: true, chegou: true }), 0);
  perto(passos({ entrada: DURA, fecho: 0 }, { chegou: true }), 46, 1);
  perto(passos({ entrada: DURA, fecho: 1 }), 18, 1);
});

test('pausada, o fim da página já mostra o logo pronto, e subir devolve a cobra inteira', () => {
  const pausada = { ...andar, pausado: true };
  assert.equal(avancar({ entrada: DURA, fecho: 0 }, { ...pausada, chegou: true }).fecho, 1);
  assert.equal(avancar({ entrada: DURA, fecho: 1 }, pausada).fecho, 0);
});

test('ao subir, a cabeça espera no fim do rolo até o logo voltar a ser cobra', () => {
  assert.equal(rolagemDaCabeca({ fecho: 0.4 }, { rolagem: 500, fim: 900 }), 900);
  assert.equal(rolagemDaCabeca({ fecho: 0 }, { rolagem: 500, fim: 900 }), 500);
  assert.equal(rolagemDaCabeca({ fecho: 1 }, { rolagem: 950, fim: 900 }), 950);
  // Com o logo já fora da tela ninguém vê a reabertura: ela não segura a cabeça.
  assert.equal(avancar({ entrada: DURA, fecho: 1 }, { ...andar, longe: 1 }).fecho, 0);
  assert.ok(avancar({ entrada: DURA, fecho: 1 }, { ...andar, longe: 0.5 }).fecho > 0.9);
});

test('no fecho, a cabeça só some depois que o pescoço já entrou no bloco', () => {
  for (let fecho = 0; fecho <= 1; fecho += 0.01) {
    const { pronta, abertura } = formaEm({ entrada: DURA, fecho }, cena);
    if (pronta <= 0.02) assert.ok(abertura(1) < 0.1, `pescoço aberto em ${fecho}`);
  }
});

test('quem chega já rolado, ou rola logo, não espera a entrada', () => {
  assert.deepEqual(comecar(100, 800), { entrada: DURA, fecho: 0 });
  assert.deepEqual(comecar(20, 800), { entrada: 0, fecho: 0 });
  assert.equal(formaEm({ entrada: 0.2, fecho: 0 }, { ...cena, rolagem: 40 }), SO_COBRA);
  assert.deepEqual([formada({ entrada: 0 }, 0, 800), formada({ entrada: 0 }, 9, 800), formada({ entrada: 1.45 }, 0, 800)], [false, true, true]);
});

test('ponto do bloco nunca sai da meia-lua e a normal tem tamanho 1', () => {
  const [anel, saida] = [{}, {}];
  for (const metade of [1, -1]) {
    for (let a = 0; a <= Math.PI; a += 0.1) {
      for (const [r, sentido, ponta] of [[0.84, 1, false], [0.51, -1, false], [0.18, 0, false], [0.18, 1, true]]) {
        prepararAnel(anel, { r, angulo: a, metade, sentido, ponta });
        for (let j = 0; j < LADOS; j += 1) {
          noBloco(j, anel, saida);
          assert.ok(metade * saida.y >= -1e-9 && Math.abs(saida.y) <= 1 + 1e-9);
          assert.ok(Math.abs(saida.x + metade * CENTRO) <= 1 + RETO + 1e-9 && Math.abs(saida.z) <= FUNDO + 1e-9);
          assert.ok(saida.tom > 0 && saida.tom <= 1);
        }
      }
    }
  }
});

test('fechado, o corpo inteiro cabe na peça do logo; aberto, é o mesmo corpo de sempre', () => {
  const logo = { lugar: 'heroi', angulo: 0, eco: 0, abertura: () => 0, pronta: 0, olhar: 0 };
  const { destino, rota, quadro, forma } = moldar(logo);
  const pose = poseDoLogo(forma, rota, quadro);
  Object.entries(destino).forEach(([nome, v]) => assert.ok(v.every(Number.isFinite), nome));
  for (let o = 0; o < ANEIS * LADOS; o += 1) {
    const [x, y, z] = destino.posicao.subarray(o * 3, o * 3 + 3);
    assert.ok(Math.abs(x - pose.x) <= pose.raio * (1 + RETO + CENTRO) + 1e-3, `x no ponto ${o}`);
    assert.ok(Math.abs(y - pose.y) <= pose.raio + 1e-3 && Math.abs(z) <= pose.raio * FUNDO + 1e-3, `y ou z no ponto ${o}`);
    assert.ok(Math.hypot(...destino.normal.subarray(o * 3, o * 3 + 3)) < 1.001);
  }
  const aberto = moldar({ ...logo, abertura: () => 1 }).destino;
  assert.deepEqual(aberto, moldar(SO_COBRA).destino);
});

test('de lado, o logo gira em volta do meio e recua para dentro da tela', () => {
  const de = (angulo) => moldar({ lugar: 'heroi', angulo, eco: 0, abertura: () => 0, pronta: 0, olhar: 0 });
  const [frente, lado] = [de(0), de(1)];
  const pose = poseDoLogo(lado.forma, lado.rota, lado.quadro);
  perto(pose.escala, 0.91);
  const p = frente.destino.posicao;
  const o = 3 * (100 * LADOS + 5);
  const g = girar(pose, p[o] - pose.x, p[o + 1] - pose.y, p[o + 2], {});
  perto(lado.destino.posicao[o], pose.x + g.x * 0.91 + pose.desvioX, 1e-3);
  perto(lado.destino.posicao[o + 1], pose.y + g.y * 0.91 + pose.desvioY, 1e-3);
  // Gira sem deformar.
  perto(Math.hypot(g.x, g.y, g.z), Math.hypot(p[o] - pose.x, p[o + 1] - pose.y, p[o + 2]), 1e-4);
  perto(girar(pose, 0, 0, 1, {}).x, Math.sin(ANGULO.y));
});

test('no fim da página o corpo fecha no lugar da chamada', () => {
  const [W, H] = [1440, 900];
  const S = PAGINAS[`${W}x${H}`].pagina - H;
  const { destino, rota, quadro, forma } = moldar({ lugar: 'roloFim', angulo: 0, eco: 0, abertura: () => 0, pronta: 0, olhar: 0 }, { W, H, S });
  const pose = poseDoLogo(forma, rota, quadro);
  for (let o = 0; o < ANEIS * LADOS; o += 1) assert.ok(Math.abs(destino.posicao[o * 3 + 1] - pose.y) <= pose.raio + 1e-3);
});

test('a peça inteira tem as medidas do logo e as faces para fora', () => {
  const g = pecaInteira();
  const { position, normal, aFace } = g.attributes;
  assert.deepEqual(Object.keys(g.attributes).sort(), ['aFace', 'aPele', 'normal', 'position']);
  g.computeBoundingBox();
  perto(g.boundingBox.max.x, CENTRO + 1 + RETO, 1e-3);
  perto(g.boundingBox.max.y, 1, 1e-3);
  perto(g.boundingBox.max.z, FUNDO, 1e-6);
  assert.ok(g.index.count / 3 < 8000);
  assert.ok(aFace.count === position.count && aFace.normalized);
  for (let i = 0; i < position.count; i += 1) assert.ok(normal.getZ(i) * position.getZ(i) >= -1e-6, `normal para dentro em ${i}`);
});

test('tom e borda cabem em quatro bytes por ponto e voltam ao corpo liso', () => {
  const face = criarFace(3);
  assert.equal(face.byteLength, 3 * 4);
  porFace(face, 1, 0.42, -0.731);
  perto(face[2] / 32767, 0.42, 2e-5);
  perto(face[3] / 32767, -0.731, 2e-5);
  assert.deepEqual([...limparFace(face)], [32767, 0, 32767, 0, 32767, 0]);
});
