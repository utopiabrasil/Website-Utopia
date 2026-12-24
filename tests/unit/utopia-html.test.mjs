import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import utopiaHtml, { pintarDepoisDoScript } from '../../build/utopia-html.js';
import { pages as paginasDoSite, site as siteReal } from '../../site.config.js';

const site = { url: 'https://exemplo.test', name: 'Marca', ogImage: '/og.png' };
const pages = {
  '/index.html': { path: '/', title: 'Início', description: 'Descrição' },
  '/p.html': { path: '/p.html', title: 'A & <B>', description: 'Diz "oi"', ogTitle: 'Prévia', ogDescription: 'Outra' },
};

function montar(t, parciais = {}) {
  const root = mkdtempSync(join(tmpdir(), 'utopia-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'partials'));
  for (const [nome, texto] of Object.entries(parciais)) writeFileSync(join(root, 'partials', nome), texto);
  const plugin = utopiaHtml({ site, pages });
  plugin.configResolved({ root });
  const transformar = (html, path = '/index.html') => plugin.transformIndexHtml.handler(html, { path });
  return { plugin, root, transformar };
}

test('roda antes do processamento do Vite', (t) => {
  assert.equal(montar(t).plugin.transformIndexHtml.order, 'pre');
});

test('sem ogTitle e ogDescription, a prévia usa title e description', (t) => {
  const html = montar(t).transformar('<!-- @head -->');
  assert.match(html, /<title>Início<\/title>/);
  assert.match(html, /property="og:title" content="Início"/);
  assert.match(html, /property="og:description" content="Descrição"/);
  assert.match(html, /name="twitter:title" content="Início"/);
  assert.match(html, /name="twitter:description" content="Descrição"/);
  assert.match(html, /rel="canonical" href="https:\/\/exemplo\.test\/"/);
  assert.match(html, /property="og:image" content="https:\/\/exemplo\.test\/og\.png"/);
});

test('com ogTitle e ogDescription, a prévia usa os dois, com escape', (t) => {
  const html = montar(t).transformar('<!-- @head -->', '/p.html');
  assert.match(html, /<title>A &amp; &lt;B&gt;<\/title>/);
  assert.match(html, /name="description" content="Diz &quot;oi&quot;"/);
  assert.match(html, /property="og:title" content="Prévia"/);
  assert.match(html, /property="og:description" content="Outra"/);
  assert.match(html, /name="twitter:title" content="Prévia"/);
  assert.match(html, /name="twitter:description" content="Outra"/);
});

test('inclui cabeçalho e rodapé de partials/', (t) => {
  const { transformar } = montar(t, { 'header.html': '<header>$& topo</header>', 'footer.html': '<footer></footer>' });
  const html = transformar('<!-- @include header --><main></main><!-- @include footer -->');
  assert.equal(html, '<header>$& topo</header><main></main><footer></footer>');
});

test('falha com página fora de pages, parcial ausente ou marcador desconhecido', (t) => {
  const { transformar } = montar(t);
  assert.throws(() => transformar('<p></p>', '/fora.html'), /fora\.html.*pages/);
  assert.throws(() => transformar('<!-- @include header -->'), /header/);
  assert.throws(() => transformar('<!-- @haed -->'), /marcador/);
});

test('gera sitemap.xml com todas as páginas', (t) => {
  const emitidos = [];
  montar(t).plugin.generateBundle.call({ emitFile: (arquivo) => emitidos.push(arquivo) });
  assert.equal(emitidos[0].fileName, 'sitemap.xml');
  assert.match(emitidos[0].source, /<loc>https:\/\/exemplo\.test\/<\/loc>/);
  assert.match(emitidos[0].source, /<loc>https:\/\/exemplo\.test\/p\.html<\/loc>/);
});

test('no servidor de desenvolvimento, mudança em partials/ recarrega a página', (t) => {
  const { plugin, root } = montar(t);
  const ouvintes = {};
  const enviados = [];
  plugin.configureServer({
    watcher: { add: () => {}, on: (evento, fn) => { ouvintes[evento] = fn; } },
    ws: { send: (mensagem) => enviados.push(mensagem) },
  });
  ouvintes.change(resolve(root, 'style.css'));
  ouvintes.change(resolve(root, 'partials/header.html'));
  assert.deepEqual(enviados, [{ type: 'full-reload' }]);
});

test('site.config usa o domínio sem www e caminhos coerentes com as chaves', () => {
  assert.equal(siteReal.url, 'https://utopiasolutions.com.br');
  for (const [chave, pagina] of Object.entries(paginasDoSite)) {
    assert.equal(pagina.path, chave === '/index.html' ? '/' : chave);
  }
});

test('só a página marcada espera o script antes de pintar, e depois do Vite', () => {
  const { transformIndexHtml } = pintarDepoisDoScript({ pages: { '/index.html': { scriptAntesDePintar: true }, '/p.html': {} } });
  const html = '<script type="module" crossorigin src="/a.js"></script>';
  assert.equal(transformIndexHtml.order, 'post');
  assert.equal(transformIndexHtml.handler(html, { path: '/index.html' }), '<script type="module" blocking="render" crossorigin src="/a.js"></script>');
  assert.equal(transformIndexHtml.handler(html, { path: '/p.html' }), html);
});
