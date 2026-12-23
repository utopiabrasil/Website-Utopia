import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { abrir, LARGURAS, nome, PAGINAS } from './comum.mjs';

// O site atual não respeita movimento reduzido: o teste para tudo que se mexe.
const PARADO = `
  canvas { visibility: hidden !important; }
  *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
  .reveal, .reveal-stagger > * { opacity: 1 !important; transform: none !important; }
`;

async function esperarContadores(page) {
  for (const contador of await page.locator('[data-count]').all()) {
    await contador.scrollIntoViewIfNeeded();
    await expect.poll(() => contador.evaluate((el) => Number.parseInt(el.textContent, 10) === Number(el.dataset.count)))
      .toBe(true);
  }
}

for (const pagina of PAGINAS) {
  for (const largura of LARGURAS) {
    test(`captura de ${nome(pagina)} em ${largura}`, async ({ page }, info) => {
      const arquivo = `${nome(pagina)}-${largura}.png`;
      const semReferencia = !existsSync(info.snapshotPath(arquivo));
      test.skip(semReferencia && info.config.updateSnapshots !== 'all',
        'sem referência: rode "npm run capturas:base" com o build anterior (ver handoff)');
      await abrir(page, pagina, largura);
      await page.addStyleTag({ content: PARADO });
      await esperarContadores(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(500);
      await expect(page).toHaveScreenshot(arquivo, { fullPage: true, maxDiffPixelRatio: 0.001 });
    });
  }
}
