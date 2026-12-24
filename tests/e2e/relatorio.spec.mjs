import AxeBuilder from '@axe-core/playwright';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { abrir, esperarEntrada, LARGURAS, nome, NOVAS, PAGINAS, pararTrocas } from './comum.mjs';

const KB = 1024;
const LIMITES = { document: 15, stylesheet: 15, script: 20, font: 90, image: 40 };
const PRIMEIRA_CARGA = 180;

// Página antiga: só entra no relatório. Página nova: reprova.
function julgar(pagina, checagem, problemas) {
  if (problemas.length) process.stdout.write(`[relatório] ${pagina}: ${checagem}: ${problemas.join('; ')}\n`);
  if (NOVAS.includes(pagina)) expect(problemas, checagem).toEqual([]);
}

function medirPeso(page) {
  const respostas = [];
  page.on('response', (resposta) => respostas.push(
    resposta.body().then((corpo) => ({
      tipo: resposta.request().resourceType(), bytes: gzipSync(corpo).length, inicio: resposta.request().timing().startTime,
    }))
      // Redirecionamento e resposta sem corpo não têm peso.
      .catch(() => ({ tipo: 'sem-corpo', bytes: 0, inicio: 0 })),
  ));
  // Primeira carga é o que foi pedido antes do evento load; o 3D vem depois e tem limite próprio (cena-peso.spec.mjs).
  return async () => {
    const carregou = await page.evaluate(() => performance.timeOrigin + performance.getEntriesByType('navigation')[0].loadEventStart);
    return (await Promise.all(respostas)).filter(({ inicio }) => inicio < carregou).reduce((soma, { tipo, bytes }) => {
      soma.set(tipo, (soma.get(tipo) ?? 0) + bytes);
      soma.set('total', (soma.get('total') ?? 0) + bytes);
      return soma;
    }, new Map());
  };
}

function excessos(pesos, limiteTotal) {
  const limites = { ...LIMITES, total: limiteTotal };
  return Object.entries(limites)
    .filter(([tipo, limite]) => (pesos.get(tipo) ?? 0) > limite * KB)
    .map(([tipo, limite]) => `${tipo} ${Math.round(pesos.get(tipo) / KB)} KB (limite ${limite})`);
}

for (const pagina of PAGINAS) {
  for (const largura of LARGURAS) {
    test(`axe em ${nome(pagina)} a ${largura}`, async ({ page }) => {
      await abrir(page, pagina, largura);
      await pararTrocas(page);
      await esperarEntrada(page);
      const { violations } = await new AxeBuilder({ page }).analyze();
      julgar(pagina, `axe a ${largura}`, violations.map((v) => `${v.id} (${v.nodes.length})`));
    });

    test(`peso de ${nome(pagina)} a ${largura}`, async ({ page }) => {
      const somar = medirPeso(page);
      await abrir(page, pagina, largura);
      julgar(pagina, `peso da primeira carga a ${largura}`, excessos(await somar(), PRIMEIRA_CARGA));
    });

    test(`movimento reduzido em ${nome(pagina)} a ${largura}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await abrir(page, pagina, largura);
      const animando = await page.evaluate(() => ({
        css: document.getAnimations().filter((a) => a.playState === 'running').length,
        telas: [...document.querySelectorAll('canvas')].filter((c) => c.checkVisibility()).length,
      }));
      julgar(pagina, `movimento reduzido a ${largura}`, Object.entries(animando)
        .filter(([, total]) => total > 0)
        .map(([tipo, total]) => `${total} ${tipo === 'css' ? 'animações rodando' : 'telas animadas'}`));
    });

    test(`sem JavaScript em ${nome(pagina)} a ${largura}`, async ({ browser, baseURL }) => {
      const contexto = await browser.newContext({ javaScriptEnabled: false, baseURL });
      const page = await contexto.newPage();
      await abrir(page, pagina, largura);
      const escondidos = await page.locator('.reveal, .reveal-stagger > *')
        .evaluateAll((nos) => nos.filter((no) => getComputedStyle(no).opacity === '0').length);
      await contexto.close();
      julgar(pagina, `sem JavaScript a ${largura}`, escondidos ? [`${escondidos} blocos invisíveis`] : []);
    });
  }
}
