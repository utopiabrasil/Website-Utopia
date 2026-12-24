import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { abrir, LARGURAS, nome, PAGINAS, PARADO } from './comum.mjs';

async function esperarContadores(page) {
  for (const contador of await page.locator('[data-count]').all()) {
    await contador.scrollIntoViewIfNeeded();
    await expect.poll(() => contador.evaluate((el) => Number.parseInt(el.textContent, 10) === Number(el.dataset.count)))
      .toBe(true);
  }
}

/** Imagem adiada só carrega ao rolar: aqui todas entram antes da captura. */
const carregarImagens = (page) => page.evaluate(() => Promise.all([...document.images].map((img) => {
  img.loading = 'eager';
  return img.decode().catch(() => null);
})));

for (const pagina of PAGINAS) {
  for (const largura of LARGURAS) {
    test(`captura de ${nome(pagina)} em ${largura}`, async ({ page }, info) => {
      const arquivo = `${nome(pagina)}-${largura}.png`;
      const semReferencia = !existsSync(info.snapshotPath(arquivo));
      test.skip(semReferencia && info.config.updateSnapshots !== 'all',
        'sem referência: rode "npm run capturas:base" com o build anterior (ver handoff)');
      // Imagem parada no lugar do 3D: a captura não depende da placa de vídeo.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await abrir(page, pagina, largura);
      await page.addStyleTag({ content: PARADO });
      await esperarContadores(page);
      await carregarImagens(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(500);
      await expect(page).toHaveScreenshot(arquivo, { fullPage: true, maxDiffPixelRatio: 0.001 });
    });
  }
}
