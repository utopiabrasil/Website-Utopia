import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ids, metadados, referencias, textoDoCorpo } from '../lib/html.mjs';
import { NOME, numerosSemFonte, problemasDoDesfoque, problemasDoNome, veredito } from '../lib/regras.mjs';
import { pages, site } from '../../site.config.js';

const raiz = new URL('../../', import.meta.url);
const dist = new URL('dist/', raiz);
const json = (arquivo) => JSON.parse(readFileSync(new URL(arquivo, raiz), 'utf8'));
const arquivoDe = (endereco) => new URL(`.${endereco === '/' ? '/index.html' : endereco}`, dist);
const ler = (endereco) => readFileSync(arquivoDe(endereco), 'utf8');

const novas = json('tests/paginas-novas.json');
const permitidos = json('tests/numeros-permitidos.json');
const enderecos = json('tests/enderecos-atuais.json');
const antes = json('tests/dist/metadados-antes.json');
const chaves = Object.keys(pages);

const unico = (lista, nome) => {
  assert.equal(lista?.length, 1, `${nome}: esperado 1, achei ${lista?.length ?? 0}`);
  assert.ok(lista[0].trim(), `${nome} vazio`);
  return lista[0];
};

for (const chave of chaves) {
  test(`metadados completos, canonical e prévia em ${chave}`, () => {
    const pagina = pages[chave];
    const { titulos, metas, canonicos } = metadados(ler(chave));
    const url = `${site.url}${pagina.path}`;
    const imagem = `${site.url}${site.ogImage}`;
    const esperado = {
      description: pagina.description,
      'og:type': 'website',
      'og:site_name': site.name,
      'og:locale': 'pt_BR',
      'og:url': url,
      'og:title': pagina.ogTitle ?? pagina.title,
      'og:description': pagina.ogDescription ?? pagina.description,
      'og:image': imagem,
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': site.name,
      'twitter:card': 'summary_large_image',
      'twitter:title': pagina.ogTitle ?? pagina.title,
      'twitter:description': pagina.ogDescription ?? pagina.description,
      'twitter:image': imagem,
      'twitter:image:alt': site.name,
    };
    assert.equal(unico(titulos, 'title'), pagina.title);
    for (const [nome, valor] of Object.entries(esperado)) assert.equal(unico(metas[nome], nome), valor, nome);
    assert.equal(unico(canonicos, 'canonical'), url);
    assert.doesNotMatch(ler(chave), /<!-- @/);
  });
}

test('títulos e descrições não se repetem entre páginas', () => {
  for (const campo of ['title', 'description']) {
    const valores = chaves.map((chave) => pages[chave][campo]);
    assert.equal(new Set(valores).size, valores.length, campo);
  }
});

test('título, descrição e prévia iguais aos de antes', () => {
  for (const [endereco, esperado] of Object.entries(antes)) {
    const { titulos, metas } = metadados(ler(endereco));
    assert.deepEqual({ titulo: titulos[0], metas }, esperado, endereco);
  }
});

test('sitemap lista o endereço canônico de cada página', () => {
  const xml = readFileSync(new URL('sitemap.xml', dist), 'utf8');
  const locais = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locais.sort(), chaves.map((c) => `${site.url}${pages[c].path}`).sort());
});

test('robots.txt libera o site e aponta o sitemap', () => {
  const texto = readFileSync(new URL('robots.txt', dist), 'utf8');
  assert.match(texto, /^User-agent: \*$/m);
  assert.match(texto, /^Allow: \/$/m);
  assert.ok(texto.includes(`Sitemap: ${site.url}/sitemap.xml`));
});

test('endereços e âncoras de enderecos-atuais.json continuam existindo', () => {
  const faltando = enderecos.filter((endereco) => {
    const [caminho, ancora] = endereco.split('#');
    if (!existsSync(arquivoDe(caminho))) return true;
    return Boolean(ancora) && !ids(ler(caminho)).has(ancora);
  });
  assert.deepEqual(faltando, []);
});

test('links internos apontam para algo que existe', () => {
  const quebrados = chaves.flatMap((chave) => referencias(ler(chave))
    .map((ref) => ({ ref, url: new URL(ref, `${site.url}${chave}`) }))
    .filter(({ url }) => url.origin === site.url)
    .filter(({ url }) => !existsSync(arquivoDe(url.pathname))
      || (url.hash.length > 1 && !ids(ler(url.pathname)).has(url.hash.slice(1))))
    .map(({ ref }) => `${chave} -> ${ref}`));
  assert.deepEqual(quebrados, []);
});

const textosDe = (chave) => {
  const { titulos, metas, canonicos } = metadados(ler(chave));
  const lidas = ['description', 'og:title', 'og:description', 'og:site_name', 'og:image:alt',
    'twitter:title', 'twitter:description', 'twitter:image:alt'];
  assert.ok(canonicos.length <= 1);
  return [textoDoCorpo(ler(chave)), ...titulos, ...lidas.flatMap((nome) => metas[nome] ?? [])];
};

for (const chave of chaves) {
  test(`números sem fonte em ${chave}`, (t) => {
    const { falha, relatorio } = veredito(chave, novas, numerosSemFonte(textosDe(chave), permitidos));
    t.diagnostic(`${chave}: números sem fonte: ${relatorio.join(' | ') || 'nenhum'}`);
    assert.equal(falha, false, relatorio.join(' | '));
  });

  test(`nome da empresa em ${chave}`, (t) => {
    const html = ler(chave);
    const corpo = textoDoCorpo(html);
    const descricao = metadados(html).metas.description?.[0] ?? '';
    const usos = corpo.replace(/\s+/g, ' ').split(NOME).length - 1;
    const { falha, relatorio } = veredito(chave, novas, problemasDoNome({ corpo, descricao }));
    t.diagnostic(`${chave}: "${NOME}" no corpo: ${usos}x; na descrição: ${descricao.includes(NOME) ? 'sim' : 'não'}`);
    assert.equal(falha, false, relatorio.join(' | '));
  });
}

test('todo link de WhatsApp leva ao número confirmado', () => {
  for (const chave of chaves) {
    const numeros = [...ler(chave).matchAll(/wa\.me\/(\d+)/g)].map((m) => m[1]);
    assert.ok(numeros.length > 0, `${chave} sem WhatsApp`);
    assert.deepEqual([...new Set(numeros)], ['5527992630725'], chave);
  }
});

test('imagem de prévia é um PNG de 1200x630', () => {
  const png = readFileSync(new URL(`.${site.ogImage}`, dist));
  assert.equal(png.toString('ascii', 1, 4), 'PNG');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});

test('o CSS publicado mantém backdrop-filter sem prefixo', () => {
  const css = readdirSync(new URL('assets/', dist))
    .filter((nome) => nome.endsWith('.css'))
    .map((nome) => readFileSync(new URL(`assets/${nome}`, dist), 'utf8'))
    .join('\n');
  assert.deepEqual(problemasDoDesfoque(css), []);
});
