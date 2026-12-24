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
    await page.locator('main > section').nth(2).scrollIntoViewIfNeeded();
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

// Páginas no padrão da reforma, com 3D.
const COM_CENA = ['/pages/agentes-ia.html', '/pages/automacao.html', '/pages/base-conhecimento.html', '/pages/integracao.html', '/pages/landing-pages.html'];
const MODELO = COM_CENA[0];

for (const pagina of COM_CENA) for (const [width, height] of [[390, 844], [1440, 900]]) {
  test(`cena de ${nome(pagina)} em ${width}: o 3D entra, pausa, e a cobra fecha no logo`, async ({ page }) => {
    const erros = [];
    page.on('pageerror', (e) => erros.push(e.message));
    await page.setViewportSize({ width, height });
    await page.goto(pagina);
    await expect(page.locator('html')).toHaveClass(/tem3d/, { timeout: 20_000 });
    await expect(page.locator('#pausa')).toBeVisible();
    await page.locator('#pausa').click();
    await expect(page.locator('#pausa')).toHaveText('Continuar animação');
    await page.evaluate(() => document.querySelector('.chamada').scrollIntoView({ behavior: 'instant' }));
    await expect(page.locator('#pausa-fim')).toBeInViewport();
    await expect(page.locator('.chamada .botao')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => window.utopia.cena.situacao)).toBe('ativa');
    expect(erros).toEqual([]);
  });
}

test('modelo com movimento reduzido: desenhos parados, sem 3D e sem botão de pausa', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(MODELO);
  await expect(page.locator('.parado').first()).toBeVisible();
  await expect(page.locator('.pausa')).toHaveCount(0);
  await expect(page.locator('#cena')).toHaveCount(0);
});

test('página não encontrada leva ao início', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta página não existe.');
  await page.getByRole('link', { name: 'Ir para o início' }).click();
  await expect(page).toHaveURL(/\/$/);
});
