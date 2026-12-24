// Comportamento das páginas de serviço e da não encontrada (U-007). Corte de texto, axe, peso e movimento reduzido: nos outros arquivos.
import { expect, test } from '@playwright/test';
import { NOVAS, nome } from './comum.mjs';

const SERVICOS = NOVAS.filter((pagina) => pagina.startsWith('/pages/'));
const CELULAR = { width: 390, height: 844 };

for (const pagina of SERVICOS) {
  test(`celular em ${nome(pagina)}: botão na primeira tela e depois no topo`, async ({ page }) => {
    await page.setViewportSize(CELULAR);
    await page.goto(pagina);
    await expect(page.locator('#cta-abertura')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.topo__cta')).toBeHidden();
    await page.locator('.fazemos').scrollIntoViewIfNeeded();
    await expect(page.locator('.topo__cta')).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(page.locator('.topo__cta')).toBeHidden();
  });
}

test('perguntas abrem pelo teclado', async ({ page }) => {
  await page.goto(SERVICOS[0]);
  const pergunta = page.locator('details').first();
  await expect(pergunta.locator('p')).toBeHidden();
  await pergunta.locator('summary').press('Enter');
  await expect(pergunta.locator('p')).toBeVisible();
});

test('do menu da página de serviço chega à seção da home', async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await page.goto(SERVICOS[0]);
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.locator('#menu').getByRole('link', { name: 'Clientes' }).click();
  await expect(page).toHaveURL(/\/#clientes$/);
  await expect(page.locator('#clientes')).toBeInViewport();
});

test('entrada das páginas não desloca o conteúdo', async ({ page }) => {
  await page.setViewportSize(CELULAR);
  for (const pagina of SERVICOS) {
    await page.goto(pagina, { waitUntil: 'networkidle' });
    const total = await page.evaluate(() => new Promise((pronto) => {
      let soma = 0;
      new PerformanceObserver((lista) => lista.getEntries().forEach((e) => { soma += e.hadRecentInput ? 0 : e.value; }))
        .observe({ type: 'layout-shift', buffered: true });
      setTimeout(() => pronto(soma), 300);
    }));
    expect(total, pagina).toBeLessThan(0.1);
  }
});

test('página não encontrada leva ao início', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta página não existe.');
  await page.getByRole('link', { name: 'Ir para o início' }).click();
  await expect(page).toHaveURL(/\/$/);
});
