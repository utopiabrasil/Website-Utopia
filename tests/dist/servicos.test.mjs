// U-007: o que as seis páginas de serviço e a página não encontrada precisam ter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { metadados, textoDoCorpo } from '../lib/html.mjs';
import { pages, site } from '../../site.config.js';

const dist = new URL('../../dist/', import.meta.url);
const ler = (chave) => readFileSync(new URL(`.${chave}`, dist), 'utf8');
const servicos = Object.keys(pages).filter((chave) => chave.startsWith('/pages/'));
const contar = (html, trecho) => html.split(trecho).length - 1;
const conversas = (html) => [...new Set([...html.matchAll(/href="(https:\/\/wa\.me\/[^"]*)"/g)].map((m) => m[1]))];
const esperada = (chave) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(pages[chave].mensagem)}`;

/** Páginas no padrão da reforma (uma ideia por tela, com cena 3D) e a ordem das telas de cada uma. */
const NO_PADRAO = {
  '/pages/agentes-ia.html': ['problema passo--neon', 'ensina passo--inverso', 'pergunta passo--centro', 'marca-hora', 'pessoa passo--claro passo--inverso'],
  '/pages/automacao.html': ['problema passo--neon', 'cobranca passo--inverso', 'boas-vindas passo--centro', 'relatorio', 'falha passo--claro passo--inverso'],
  '/pages/base-conhecimento.html': ['problema passo--neon', 'documentos passo--inverso', 'pergunta passo--centro', 'acesso', 'nao-achou passo--claro passo--inverso'],
  '/pages/integracao.html': ['problema passo--neon', 'ligamos passo--inverso', 'formato passo--centro', 'falha', 'limite passo--claro passo--inverso'],
  '/pages/landing-pages.html': ['problema passo--neon', 'escrita passo--inverso', 'celular passo--centro', 'cliques', 'garantia passo--claro passo--inverso'],
};

// Promessas das páginas antigas que o Copy bloqueou (d6e6c08, "Claims bloqueados").
const BLOQUEADAS = /24\/7|100\s?%|PageSpeed|alucinação zero|segurança militar|LGPD|tempo real|diagnóstico gratuito|sem custo|dias úteis|milissegundos|em 1 segundo/i;

test('são seis páginas de serviço, cada uma com a sua mensagem', () => {
  assert.equal(servicos.length, 6);
  assert.equal(new Set(servicos.map((chave) => pages[chave].mensagem)).size, 6);
});

for (const [chave, telas] of Object.entries(NO_PADRAO)) {
  test(`uma ideia por tela em ${chave}`, () => {
    const html = ler(chave);
    assert.deepEqual([...html.matchAll(/<section class="([^"]+)"/g)].map((m) => m[1]),
      ['abertura', ...telas.map((tela) => `passo ${tela}`), 'perguntas', 'chamada']);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1);
    assert.equal(contar(html, '<svg class="parado"'), 6, 'sem o 3D, cada tela tem o seu desenho');
    assert.equal(contar(html, '<details>'), 2);
    assert.equal(contar(html, 'Exemplo com dados inventados'), 1);
    assert.equal(contar(html, 'id="cta-abertura"'), 1);
  });
}

for (const chave of servicos) {
  if (!NO_PADRAO[chave]) test(`mesma ordem de partes em ${chave}`, () => {
    const html = ler(chave);
    assert.deepEqual([...html.matchAll(/<section class="([^"]+)"/g)].map((m) => m[1]),
      ['abertura', 'problema', 'fazemos', 'perguntas', 'chamada']);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1);
    assert.equal(contar(html, '<li><h3>'), 3);
    assert.equal(contar(html, '<details>'), 3);
    assert.equal(contar(html, 'Exemplo com dados inventados'), 1);
    assert.equal(contar(html, 'id="cta-abertura"'), 1);
  });

  test(`sem emoji nem promessa bloqueada em ${chave}`, () => {
    const texto = `${textoDoCorpo(ler(chave))} ${pages[chave].title} ${pages[chave].description}`;
    assert.doesNotMatch(texto, BLOQUEADAS);
    assert.doesNotMatch(texto, /(?!©)[\p{Extended_Pictographic}✓]/u);
  });
}

for (const chave of [...servicos, '/404.html']) {
  test(`cabeçalho e rodapé da home, e a conversa certa, em ${chave}`, () => {
    const html = ler(chave);
    assert.deepEqual(conversas(html), [esperada(chave)]);
    assert.equal(contar(html, '<header class="topo">'), 1);
    assert.equal(contar(html, '<footer class="rodape">'), 1);
    assert.equal(contar(html, 'href="/#produtos">Produtos<'), 3);
    assert.doesNotMatch(html, /#results|fonts\.(googleapis|gstatic)|assets\/(cena|motor|three|palco)/);
  });
}

test('página não encontrada: fora da busca e com volta ao início', () => {
  const html = ler('/404.html');
  const { metas, canonicos } = metadados(html);
  assert.deepEqual(metas.robots, ['noindex']);
  assert.deepEqual(canonicos, []);
  assert.match(html, /href="\/">Ir para o início</);
});

test('só a página não encontrada fica fora da busca', () => {
  for (const chave of ['/index.html', ...servicos]) assert.equal(metadados(ler(chave)).metas.robots, undefined, chave);
});

test('o código do site antigo saiu', () => {
  for (const nome of ['style.css', 'main.js', 'glsl-hills.js', 'tunnel-hero.js']) {
    assert.equal(existsSync(new URL(`../../${nome}`, import.meta.url)), false, nome);
  }
});
