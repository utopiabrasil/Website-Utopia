import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const SITE = 'https://utopiasolutions.com.br';
const PAGES = ['index.html', ...['agentes-ia', 'automacao', 'integracao', 'landing-pages', 'base-conhecimento', 'saas']
  .map((name) => `pages/${name}.html`)];

const metaContent = (html, key) =>
  html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))?.[1];

test('colunas de Resultados ficam no CSS, para o celular poder mudar', () => {
  const section = read('index.html').match(/<section class="results"[\s\S]*?<\/section>/)[0];
  assert.doesNotMatch(section, /style="[^"]*grid-(template-columns|column)/);
});

test('ícones de Missão, Visão e Valores somam no máximo 60 KB', () => {
  const rows = [...read('index.html').matchAll(/class="mvv-row-icon"><img src="\/([^"]+)"/g)];
  assert.equal(rows.length, 3);
  const bytes = rows.reduce((total, [, file]) => total + statSync(new URL(file, root)).size, 0);
  assert.ok(bytes <= 60 * 1024, `${bytes} bytes`);
});

for (const page of PAGES) {
  test(`prévia de link completa em ${page}`, () => {
    const html = read(page);
    const title = html.match(/<title>([^<]*)<\/title>/)[1];
    const description = metaContent(html, 'description');
    const url = page === 'index.html' ? `${SITE}/` : `${SITE}/${page}`;

    assert.equal(metaContent(html, 'og:title'), title);
    assert.equal(metaContent(html, 'og:description'), description);
    assert.equal(metaContent(html, 'og:url'), url);
    assert.equal(metaContent(html, 'og:image'), `${SITE}/og-utopia.png`);
    assert.equal(metaContent(html, 'twitter:card'), 'summary_large_image');
    assert.equal(metaContent(html, 'twitter:title'), title);
    assert.equal(metaContent(html, 'twitter:description'), description);
    assert.equal(metaContent(html, 'twitter:image'), `${SITE}/og-utopia.png`);
  });
}

test('imagem de prévia é um PNG de 1200x630', () => {
  const png = readFileSync(new URL('public/og-utopia.png', root));
  assert.equal(png.toString('ascii', 1, 4), 'PNG');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});
