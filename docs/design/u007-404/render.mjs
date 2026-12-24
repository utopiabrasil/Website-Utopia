// Gera assets/perdida.webp: a nossa cobra 3D enrolada sob a página vazia, fotografada e assentada no preto da página.
// Uso, na raiz do projeto: node docs/design/u007-404/render.mjs
// Mexe em src/ só enquanto roda e devolve tudo como estava.
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import utopiaHtml from '../../../build/utopia-html.js';
import { pages, site } from '../../../site.config.js';

const raiz = resolve(import.meta.dirname, '../../..');
const modelo = resolve(raiz, 'src/js/cena/servico/modelo.js');
const objeto = resolve(raiz, 'src/js/cena/servico/objetos-404.js');
const pagina = resolve(raiz, 'pages/_r404.html');
const original = readFileSync(modelo, 'utf8');
const MARCA = '  automacao: () => import';

let servidor;
let navegador;
try {
  if (!original.includes(MARCA)) throw new Error('modelo.js mudou: a lista de objetos não foi achada');
  copyFileSync(resolve(import.meta.dirname, 'objetos-404.js'), objeto);
  writeFileSync(modelo, original.replace(MARCA, `  404: () => import('./objetos-404.js'),\n${MARCA}`));
  writeFileSync(pagina, readFileSync(resolve(raiz, 'pages/automacao.html'), 'utf8').replace('data-obra="automacao"', 'data-obra="404"'));
  servidor = await createServer({
    root: raiz, configFile: false, appType: 'mpa', logLevel: 'error', server: { port: 4187 },
    plugins: [utopiaHtml({ site, pages: { ...pages, '/pages/_r404.html': pages['/pages/automacao.html'] } })],
  });
  await servidor.listen();
  navegador = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  const p = await navegador.newPage({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 2 });
  await p.goto('http://localhost:4187/pages/_r404.html', { waitUntil: 'load' });
  await p.waitForFunction(() => window.utopia?.cena?.situacao === 'ativa', null, { timeout: 30000 });
  await p.waitForTimeout(2500);
  await p.addStyleTag({ content: 'body, html { background: transparent !important } body > :not(#cena), body::before, body::after { visibility: hidden !important }' });
  await p.waitForTimeout(200);
  const situacao = await p.evaluate(() => window.utopia.cena.situacao);
  if (situacao !== 'ativa') throw new Error(`cena ${situacao}`);
  const cheia = await p.screenshot({ omitBackground: true });
  // recorta no que foi desenhado e grava em WebP, sem dependência nova
  const saida = await p.evaluate(async (dados) => {
    const img = new Image();
    img.src = dados;
    await img.decode();
    const c = new OffscreenCanvas(img.width, img.height);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, img.width, img.height).data;
    let [x0, y0, x1, y1] = [img.width, img.height, 0, 0];
    for (let y = 0; y < img.height; y += 1) {
      for (let x = 0; x < img.width; x += 1) {
        if (d[(y * img.width + x) * 4 + 3] < 8) continue;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
    const [l, a] = [x1 - x0 + 1, y1 - y0 + 1];
    const largura = Math.min(900, l);
    const altura = Math.round((a * largura) / l);
    const menor = document.createElement('canvas');
    menor.width = largura;
    menor.height = altura;
    const m = menor.getContext('2d');
    m.drawImage(img, x0, y0, l, a, 0, 0, largura, altura);
    // o brilho em volta é cortado em alfa 8: tirando esse tanto de todo mundo, a borda some em vez de fazer um retângulo
    const px = m.getImageData(0, 0, largura, altura);
    for (let i = 3; i < px.data.length; i += 4) px.data[i] = Math.max(0, Math.round(((px.data[i] - 9) * 255) / 246));
    m.putImageData(px, 0, 0);
    // a página é preto puro (--preto): assentando no preto, o arquivo cai de 115 KB para menos de 40 KB (o limite por imagem do site)
    m.globalCompositeOperation = 'destination-over';
    m.fillStyle = '#000';
    m.fillRect(0, 0, largura, altura);
    return { dados: menor.toDataURL('image/webp', 0.8), largura, altura, caixa: [x0, y0, x1, y1], tela: [img.width, img.height] };
  }, `data:image/png;base64,${cheia.toString('base64')}`);
  const bytes = Buffer.from(saida.dados.split(',')[1], 'base64');
  writeFileSync(resolve(raiz, 'assets/perdida.webp'), bytes);
  console.log({ largura: saida.largura, altura: saida.altura, bytes: bytes.length, caixa: saida.caixa, tela: saida.tela });
} finally {
  await navegador?.close();
  await servidor?.close();
  writeFileSync(modelo, original);
  rmSync(objeto, { force: true });
  rmSync(pagina, { force: true });
}
