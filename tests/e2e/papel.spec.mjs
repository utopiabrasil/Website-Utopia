// A cobra entra no papel do Butequim sem sumir: antes ela apagava na borda e voltava uns 120 px abaixo, num corte reto.
import { expect, test } from '@playwright/test';
import { esperarCena, prepararMedida, rolarPara } from './cena.mjs';

const TELAS = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
/** Faixa conferida, em pixels a partir da borda do papel. */
const ACIMA = 40;
const ABAIXO = 150;

/** Quantos pontos da cobra há em cada linha da faixa: o que muda na foto quando o 3D sai. */
async function cobraPorLinha(page, clip) {
  const com = await page.screenshot({ clip });
  await page.locator('#cena').evaluate((el) => { el.style.visibility = 'hidden'; });
  const sem = await page.screenshot({ clip });
  await page.locator('#cena').evaluate((el) => { el.style.visibility = ''; });
  return page.evaluate(async (fotos) => {
    const [a, b] = await Promise.all(fotos.map(async (dados) => {
      const imagem = new Image();
      imagem.src = `data:image/png;base64,${dados}`;
      await imagem.decode();
      const tela = new OffscreenCanvas(imagem.width, imagem.height).getContext('2d');
      tela.drawImage(imagem, 0, 0);
      return tela.getImageData(0, 0, imagem.width, imagem.height);
    }));
    return Array.from({ length: a.height }, (_, y) => {
      let pontos = 0;
      for (let i = y * a.width * 4; i < (y + 1) * a.width * 4; i += 4) {
        if ([0, 1, 2].some((k) => Math.abs(a.data[i + k] - b.data[i + k]) > 40)) pontos += 1;
      }
      return pontos;
    });
  }, [com, sem].map((foto) => foto.toString('base64')));
}

for (const tela of TELAS) {
  test(`a cobra entra no papel do Butequim inteira, sem sumir no meio, em ${tela.width}`, async ({ page }) => {
    await prepararMedida(page);
    await page.setViewportSize(tela);
    await page.goto('/');
    await esperarCena(page);
    const borda = Math.round(tela.height * 0.3);
    const papel = await page.locator('.mundo.bq').evaluate((el) => el.getBoundingClientRect().top + scrollY);
    await rolarPara(page, papel - borda);
    await page.waitForTimeout(1500);
    const meio = Math.round(tela.width * 0.6);
    const linhas = await cobraPorLinha(page, { x: meio, y: borda - ACIMA, width: tela.width - meio, height: ACIMA + ABAIXO });
    const vazias = linhas.flatMap((pontos, y) => (pontos < 6 ? [y - ACIMA] : []));
    expect(vazias, 'linhas sem cobra, contadas da borda do papel').toEqual([]);
  });
}
