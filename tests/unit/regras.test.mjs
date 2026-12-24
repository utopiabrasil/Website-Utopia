import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodificar, ids, metadados, referencias, textoDoCorpo } from '../lib/html.mjs';
import { readFileSync } from 'node:fs';
import {
  excessosDoQuadro, novasDesconhecidas, numerosSemFonte, paginasTestadas, problemasDoDesfoque, problemasDoNome, veredito,
} from '../lib/regras.mjs';
import { pages } from '../../site.config.js';

test('acha número fora da lista, com % e x', () => {
  const textos = ['Ganho de 3x e 80% em 24/7', '© 2026'];
  assert.deepEqual(numerosSemFonte(textos, [{ texto: '2026', origem: 'linha legal' }]), ['3x', '80%', '24/7']);
});

test('acha número com o sinal × e o valor que o contador anima', () => {
  assert.deepEqual(numerosSemFonte(['3× mais'], []), ['3×']);
  assert.match(textoDoCorpo('<body><span data-count="73">0%</span></body>'), /73%/);
});

test('nome completo: uma vez no corpo passa, duas reprova, na descrição reprova', () => {
  assert.deepEqual(problemasDoNome({ corpo: '© Utopia Solutions', descricao: 'Utopia' }), []);
  assert.equal(problemasDoNome({ corpo: 'Utopia Solutions e Utopia\nSolutions', descricao: '' }).length, 1);
  assert.equal(problemasDoNome({ corpo: '', descricao: 'A Utopia Solutions' }).length, 1);
});

test('regra só é obrigatória para página em paginasNovas', () => {
  assert.equal(veredito('/index.html', [], ['x']).falha, false);
  assert.equal(veredito('/index.html', ['/index.html'], ['x']).falha, true);
  assert.equal(veredito('/index.html', ['/index.html'], []).falha, false);
});

test('decodifica entidades conhecidas e numéricas', () => {
  assert.equal(decodificar('a &amp; b &#169; &#x41; &desconhecida;'), 'a & b © A &desconhecida;');
});

test('lê corpo, metadados, ids e referências, ignorando script e comentário', () => {
  const html = `<head><title>T &amp; U</title><meta name="description" content="d" />
    <link rel="canonical" href="https://x/" /></head><body id="topo"><!-- 99 --><script>var a=1</script>
    <img src="/a.png" alt="foto 7"><a href="/b#c" aria-label="ir">texto</a><script src="/m.js"></script></body>`;
  assert.deepEqual(metadados(html), { titulos: ['T & U'], metas: { description: ['d'] }, canonicos: ['https://x/'] });
  assert.doesNotMatch(textoDoCorpo(html), /99|var a/);
  assert.match(textoDoCorpo(html), /texto[\s\S]*foto 7[\s\S]*ir/);
  assert.deepEqual([...ids(html)], ['topo']);
  assert.deepEqual(referencias(html), ['https://x/', '/a.png', '/b#c', '/m.js']);
  assert.equal(textoDoCorpo('<p>sem corpo</p>'), '');
});

test('o navegador testa a união de pages e enderecos-atuais.json', () => {
  const enderecos = ['/', '/index.html', '/antiga.html', '/#about'];
  assert.deepEqual(paginasTestadas(['/index.html', '/nova.html'], enderecos), ['/index.html', '/nova.html', '/antiga.html']);
});

test('item de paginasNovas fora de pages é apontado', () => {
  assert.deepEqual(novasDesconhecidas(['/index.html', '/erro.html'], ['/index.html']), ['/erro.html']);
});

test('paginas-novas.json só tem página que existe em pages', () => {
  const novas = JSON.parse(readFileSync(new URL('../paginas-novas.json', import.meta.url), 'utf8'));
  assert.deepEqual(novasDesconhecidas(novas, Object.keys(pages)), []);
});

test('desfoque: só reprova quando falta a forma padrão ou a com prefixo', () => {
  const par = '-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)';
  assert.deepEqual(problemasDoDesfoque(`a{${par}}b{backdrop-filter:none}`), []);
  assert.equal(problemasDoDesfoque('a{backdrop-filter:blur(2px)}').length, 1);
  assert.deepEqual(problemasDoDesfoque('a{color:red}'), []);
  assert.equal(problemasDoDesfoque('a{-webkit-backdrop-filter:blur(2px)}').length, 1);
});

test('quadro 3D: igual ao limite passa, acima reprova e medida que faltou também', () => {
  assert.deepEqual(excessosDoQuadro({ desenhos: 25, cpuMs: 2 }, { desenhos: 25, cpuMs: 10 }), []);
  assert.deepEqual(excessosDoQuadro({ desenhos: 26 }, { desenhos: 25, cpuMs: 10 }), [
    'desenhos 26 (limite 25)', 'cpuMs sem medida (limite 10)',
  ]);
});
