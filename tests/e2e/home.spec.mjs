// Fase 1 da U-006: o que só o navegador mostra.
import { expect, test } from '@playwright/test';
import { textoCortado } from './texto-cortado.mjs';

const TELAS = [[360, 640], [390, 844], [1440, 900]];

for (const [width, height] of TELAS) {
  test(`maior elemento é texto da abertura em ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'networkidle' });
    const alvo = await page.evaluate(() => new Promise((ok) => {
      new PerformanceObserver((lista) => {
        const el = lista.getEntries().at(-1).element;
        ok(el?.closest('h1') ? 'titulo' : el?.closest('.abertura__apoio') ? 'apoio' : el?.outerHTML.slice(0, 80));
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    }));
    expect(['titulo', 'apoio']).toContain(alvo);
  });
}

for (const [width, height] of TELAS.slice(0, 2)) {
  test(`botão principal visível sem rolar em ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('#cta-abertura')).toBeInViewport({ ratio: 1 });
  });
}

test('nada vem de outro domínio e só duas fontes são baixadas', async ({ page, baseURL }) => {
  const pedidos = [];
  page.on('request', (r) => pedidos.push({ url: r.url(), tipo: r.resourceType() }));
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.locator('#produtos').scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  expect(pedidos.filter((p) => !p.url.startsWith(baseURL) && !p.url.startsWith('data:'))).toEqual([]);
  expect(pedidos.filter((p) => p.tipo === 'font').length).toBeLessThanOrEqual(2);
});

for (const width of [360, 1440]) {
  test(`alvos de toque de 44 px em ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const pequenos = await page.locator('a[href], button').evaluateAll((nos) => nos
      .filter((n) => n.checkVisibility() && !n.classList.contains('pular'))
      .map((n) => ({ nome: n.textContent.trim().slice(0, 30), h: n.getBoundingClientRect().height, w: n.getBoundingClientRect().width }))
      .filter((c) => c.h < 44 || c.w < 44));
    expect(pequenos).toEqual([]);
  });
}

test('sem JavaScript: conteúdo inteiro e âncoras antigas funcionam', async ({ browser, baseURL }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false, baseURL, reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  const page = await contexto.newPage();
  for (const [ancora, titulo] of [['services', 'O que fazemos para a sua empresa'], ['results', 'Produtos da Utopia'], ['about', 'Somos uma software house.']]) {
    await page.goto(`/#${ancora}`);
    await expect(page.getByRole('heading', { name: titulo })).toBeInViewport();
  }
  await expect(page.locator('#cta-abertura')).toHaveAttribute('href', /wa\.me\/5527988930629\?text=/);
  await expect(page.locator('#giro-negocio')).toHaveText('negócio.');
  await expect(page.locator('#pausa')).toHaveCount(0);
  await contexto.close();
});

test('menu do celular abre e fecha ao escolher uma seção', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.locator('#menu').getByRole('link', { name: 'Clientes' }).click();
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Clientes da Utopia' })).toBeInViewport();
});

test('texto largo demais de propósito é acusado mesmo sob overflow escondido', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  expect(await textoCortado(page)).toEqual([]);
  await page.evaluate(() => {
    document.body.style.overflowX = 'hidden';
    document.querySelector('#como').insertAdjacentHTML('beforeend', '<p style="white-space:nowrap">texto de prova largo demais para a tela do celular, posto de propósito</p>');
  });
  expect((await textoCortado(page)).length).toBeGreaterThan(0);
});

test('tirar um cliente não quebra a seção', async ({ page }) => {
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.locator('.logos li').nth(1).evaluate((li) => li.remove());
    expect(await textoCortado(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
