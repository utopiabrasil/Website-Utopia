// Fase 1 da U-006: o que a home publicada precisa ter (plano, seção 7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { ids, textoDoCorpo } from '../lib/html.mjs';
import { pages, site } from '../../site.config.js';

const dist = new URL('../../dist/', import.meta.url);
const home = readFileSync(new URL('index.html', dist), 'utf8');
const corpo = textoDoCorpo(home).replace(/\s+/g, ' ');
const ZAP = `https://wa.me/5527992630725?text=${encodeURIComponent('Olá! Quero falar sobre um projeto para o meu negócio.')}`;
const ZAP_HEYVEIA = `https://wa.me/5527992630725?text=${encodeURIComponent('Olá! Vi a HeyVeia no site da Utopia e quero saber mais.')}`;

test('título, descrição e prévia são os quatro textos do Copy', () => {
  assert.equal(site.name, 'Utopia');
  const { scriptAntesDePintar, mensagem, mensagens, ...textos } = pages['/index.html'];
  assert.equal(scriptAntesDePintar, true);
  assert.deepEqual(textos, {
    path: '/',
    title: 'Utopia Solutions | Criamos soluções para o seu negócio',
    description: 'Software house com produtos próprios e soluções sob medida: agentes de IA, automação, integração, landing pages, base de conhecimento, SaaS e BI.',
    ogTitle: 'Utopia: criamos soluções para o seu negócio',
    ogDescription: 'Uma software house com produtos próprios, Butequim, Colibri e HeyVeia, e soluções sob medida para a sua empresa.',
  });
  assert.doesNotMatch(home, /noindex|sem3d|parado=/);
});

test('um h1, um main e todo link de WhatsApp já vem pronto no HTML', () => {
  assert.equal(home.match(/<h1[\s>]/g)?.length, 1);
  assert.equal(home.match(/<main[\s>]/g)?.length, 1);
  const zaps = [...home.matchAll(/href="(https:\/\/wa\.me\/[^"]*)"/g)].map((m) => m[1]);
  assert.ok(zaps.length >= 4);
  assert.deepEqual(zaps.filter((zap) => zap !== ZAP), [ZAP_HEYVEIA]);
  const [heyveia] = home.match(/<article class="mundo hv[\s\S]*?<\/article>/) ?? [];
  assert.ok(heyveia?.includes(`class="hv__botao" href="${ZAP_HEYVEIA}"`));
});

test('seções, âncoras antigas e nenhum id repetido', () => {
  const todos = [...home.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(todos.length, new Set(todos).size);
  for (const id of ['produtos', 'results', 'services', 'clientes', 'como', 'about', 'alvo-abertura', 'alvo-maquina']) {
    assert.ok(ids(home).has(id), id);
  }
});

test('a primeira pintura espera o script, que muda a altura da página', () => {
  const [cabeca] = home.split('</head>');
  assert.match(cabeca, /<script type="module" blocking="render" crossorigin src="\/assets\/index-[^"]+\.js"><\/script>/);
});

test('como trabalhamos: sete etapas em ordem', () => {
  const lista = home.match(/<ol class="trilho">[\s\S]*?<\/ol>/)?.[0] ?? '';
  assert.deepEqual([...lista.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]), [
    'Levantamento de requisitos', 'Arquitetura', 'Design', 'Programação', 'Testes', 'Implantação', 'Suporte contínuo',
  ]);
});

test('clientes, produtos e números proibidos', () => {
  const lista = home.match(/<ul class="logos">[\s\S]*?<\/ul>/)?.[0] ?? '';
  const nomes = textoDoCorpo(`<body>${lista}</body>`);
  for (const nome of ['Cristal Graffiti', 'TANNK', 'VivaJui', 'Instituto Jesus é Bom', 'Butequim da Tia Cida']) {
    assert.equal(nomes.split(nome).length - 1, 1, nome);
  }
  assert.ok(corpo.split('Dados de exemplo').length - 1 >= 2);
  assert.doesNotMatch(corpo, /3\s?[x×]\b|80\s?%|90\s?%|73\s?%|em desenvolvimento/i);
});

test('só duas fontes servidas por nós e nada de outro domínio', () => {
  const fontes = readdirSync(new URL('assets/', dist)).filter((n) => n.endsWith('.woff2'));
  assert.equal(fontes.length, 2);
  assert.doesNotMatch(home, /fonts\.(googleapis|gstatic)/);
  assert.match(home, /<link rel="preload"[^>]*inter-latin[^>]*as="font"/);
});

test('logos dos clientes somam até 40 KB', () => {
  const total = readdirSync(new URL('../../assets/home/clientes/', import.meta.url))
    .reduce((soma, n) => soma + readFileSync(new URL(`../../assets/home/clientes/${n}`, import.meta.url)).length, 0);
  assert.ok(total <= 40 * 1024, `${total} bytes`);
});

test('3D: código à parte, até 180 KB, sem pedido adiantado no HTML nem objeto de teste exposto', () => {
  // A cena e tudo o que ela importa: o three fica num pedaço dividido com as páginas de serviço, com outro nome.
  const cena = readdirSync(new URL('assets/', dist)).find((n) => /^cena-.*\.js$/.test(n));
  assert.ok(cena, 'a cena tem arquivo próprio');
  const pedacos = [cena];
  for (const nome of pedacos) {
    for (const [, outro] of readFileSync(new URL(`assets/${nome}`, dist), 'utf8').matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) {
      if (!pedacos.includes(outro)) pedacos.push(outro);
    }
  }
  assert.ok(pedacos.some((n) => n.startsWith('motor')), 'o motor entra na conta');
  const conteudos = pedacos.map((n) => readFileSync(new URL(`assets/${n}`, dist)));
  const total = conteudos.reduce((soma, c) => soma + gzipSync(c).length, 0);
  assert.ok(total <= 180 * 1024, `${total} bytes`);
  assert.doesNotMatch(home, /assets\/(cena|motor|three)/);
  conteudos.forEach((c) => assert.doesNotMatch(c.toString(), /__cobra/));
});
