// A barra solta do topo (U-016): nada para embaixo dela, e a cobra da abertura conta com o tamanho real.
import { expect, test } from '@playwright/test';
import { TOPO_FIXO } from '../../src/js/cena/cobra/passeio.js';
import { esperarCena, prepararMedida } from './cena.mjs';

const TITULOS = { produtos: '#produtos-titulo', services: '#servicos-titulo', clientes: '#clientes-titulo', como: '#como-titulo' };
const TELAS = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];

const fimDaBarra = (page) => page.locator('.topo').evaluate((el) => el.getBoundingClientRect().bottom);

/** Espera a rolagem suave parar e devolve onde o título ficou. */
async function tituloParado(page, seletor) {
  let antes = NaN;
  await expect.poll(async () => {
    const agora = await page.evaluate(() => Math.round(scrollY));
    const parou = agora === antes && agora > 0;
    antes = agora;
    return parou;
  }, { intervals: [250], timeout: 8000 }).toBe(true);
  return page.locator(seletor).evaluate((el) => el.getBoundingClientRect().top);
}

for (const tela of TELAS) {
  test(`cada link do topo para com o título à vista, abaixo da barra, em ${tela.width}`, async ({ page }) => {
    await prepararMedida(page);
    await page.setViewportSize(tela);
    await page.goto('/');
    await esperarCena(page);
    for (const [ancora, titulo] of Object.entries(TITULOS)) {
      const celular = tela.width < 1024;
      if (celular) await page.locator('.topo__menu').click();
      await page.locator(`${celular ? '.menu' : '.topo__nav'} a[href="/#${ancora}"]`).click();
      const topo = await tituloParado(page, titulo);
      expect(topo, `${ancora}: título embaixo da barra`).toBeGreaterThanOrEqual(await fimDaBarra(page));
      expect(topo, `${ancora}: título fora da tela`).toBeLessThan(tela.height * 0.6);
    }
  });

  test(`abrir a página direto numa âncora também mostra o título, em ${tela.width}`, async ({ page }) => {
    await page.setViewportSize(tela);
    await page.goto('/#services');
    const topo = await tituloParado(page, TITULOS.services);
    expect(topo).toBeGreaterThanOrEqual(await fimDaBarra(page));
    expect(topo).toBeLessThan(tela.height * 0.6);
  });
}

test('a cobra da abertura conta com a altura real da barra', async ({ page }) => {
  await page.setViewportSize(TELAS[1]);
  await page.goto('/');
  const fim = await fimDaBarra(page);
  expect(TOPO_FIXO).toBeGreaterThanOrEqual(fim);
  expect(TOPO_FIXO - fim, 'a folga cresceu: a barra mudou?').toBeLessThanOrEqual(12);
});
