import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import utopiaHtml, { pintarDepoisDoScript } from '../../build/utopia-html.js';
import { pages as paginasDoSite, site as siteReal } from '../../site.config.js';

const site = { url: 'https://exemplo.test', name: 'Marca', ogImage: '/og.png', whatsapp: '5500000000000' };
const pages = {
  '/index.html': { path: '/', title: 'Início', description: 'Descrição', mensagem: 'Olá! Tudo & bem?', mensagens: { produto: 'Vi o "A&B" & quero.' } },
  '/p.html': { path: '/p.html', title: 'A & <B>', description: 'Diz "oi"', ogTitle: 'Prévia', ogDescription: 'Outra' },
  '/404.html': { path: '/404.html', title: 'Não existe', description: 'Volte', mensagem: 'Oi', foraDaBusca: true },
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

test('@zap vira a conversa com a mensagem da página, também dentro do parcial', (t) => {
  const { transformar } = montar(t, { 'header.html': '<a href="@zap">Menu</a>' });
  const link = 'href="https://wa.me/5500000000000?text=Ol%C3%A1!%20Tudo%20%26%20bem%3F"';
  assert.equal(transformar('<!-- @include header --><a href="@zap">Falar</a>'), `<a ${link}>Menu</a><a ${link}>Falar</a>`);
  assert.throws(() => transformar('<a href="@zap">Falar</a>', '/p.html'), /mensagem.*p\.html/);
});

test('@zap:nome usa a mensagem do link e não mexe nos outros', (t) => {
  const { transformar } = montar(t);
  const conversa = (texto) => `href="https://wa.me/5500000000000?text=${texto}"`;
  assert.equal(
    transformar('<a href="@zap">Falar</a><a href="@zap:produto">Produto</a>'),
    `<a ${conversa('Ol%C3%A1!%20Tudo%20%26%20bem%3F')}>Falar</a><a ${conversa('Vi%20o%20%22A%26B%22%20%26%20quero.')}>Produto</a>`,
  );
  for (const [nome, pagina] of [['outro', '/index.html'], ['', '/index.html'], ['toString', '/index.html'], ['produto', '/404.html']]) {
    assert.throws(() => transformar(`<a href="@zap:${nome}">Falar</a>`, pagina), new RegExp(`mensagem.*@zap:${nome}.*${pagina}`));
  }
});

test('página fora da busca: noindex, sem canonical, sem prévia e fora do sitemap', (t) => {
  const { plugin, transformar } = montar(t);
  const html = transformar('<!-- @head -->', '/404.html');
  assert.match(html, /<title>Não existe<\/title>/);
  assert.match(html, /name="robots" content="noindex"/);
  assert.doesNotMatch(html, /canonical|og:|twitter:/);
  const emitidos = [];
  plugin.generateBundle.call({ emitFile: (arquivo) => emitidos.push(arquivo) });
  assert.doesNotMatch(emitidos[0].source, /404/);
});

test('comentário do HTML não vai para o site publicado', (t) => {
  const saida = montar(t).transformar('<p>a</p>\n  <!-- recado\n interno -->\n<p>b</p>');
  assert.equal(saida, '<p>a</p>\n<p>b</p>');
});

test('fim de linha publicado é sempre o mesmo, venha a cópia com CRLF ou LF', (t) => {
  const { transformar } = montar(t);
  assert.equal(transformar('<p>a</p>\r\n<p>b</p>\r\n'), transformar('<p>a</p>\n<p>b</p>\n'));
});

test('falha com página fora de pages, parcial ausente ou marcador desconhecido', (t) => {
  const { transformar } = montar(t);
  assert.throws(() => transformar('<p></p>', '/fora.html'), /fora\.html.*pages/);
  assert.throws(() => transformar('<!-- @include header -->'), /header/);
  assert.throws(() => transformar('<!-- @haed -->'), /marcador/);
});

test('gera sitemap.xml com todas as páginas da busca', (t) => {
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
