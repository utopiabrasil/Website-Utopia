// A sombra atrás do texto (U-015): é das letras, e só existe onde a cobra passa. O corpo dela fica com a cor cheia.
import { expect, test } from '@playwright/test';
import { esperarCena, prepararMedida, rolarPara } from './cena.mjs';

const TITULO = '.co .mundo__texto h3';
const TELAS = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];

/** Põe o título do Colibri, por onde a cobra sempre passa, nesta altura da tela. */
async function porTitulo(page, topo) {
  const y = await page.locator(TITULO).evaluate((el) => el.getBoundingClientRect().top + scrollY);
  await rolarPara(page, y - topo);
  await page.waitForTimeout(1500);
}

/** Pontos da cobra na faixa do título: `cheios` têm o verde da pele, `apagados` são o mesmo verde escurecido. */
async function verdes(page) {
  const { x, y, width, height } = await page.locator(TITULO).boundingBox();
  const foto = await page.screenshot({ clip: { x, y: Math.max(y, 70), width, height } });
  return page.evaluate(async (dados) => {
    const imagem = new Image();
    imagem.src = `data:image/png;base64,${dados}`;
    await imagem.decode();
    const tela = new OffscreenCanvas(imagem.width, imagem.height).getContext('2d');
    tela.drawImage(imagem, 0, 0);
    const { data } = tela.getImageData(0, 0, imagem.width, imagem.height);
    let cheios = 0;
    let apagados = 0;
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = data.subarray(i, i + 3);
      if (g < 24 || g < r * 1.25 || g < b * 1.25) continue;
      if (g > 90) cheios += 1;
      else apagados += 1;
    }
    return { cheios, apagados };
  }, foto.toString('base64'));
}

for (const tela of TELAS) {
  test(`sem letra à vista a cobra tem a cor cheia, e a sombra só liga onde ela passa, em ${tela.width}`, async ({ page }) => {
    await prepararMedida(page);
    await page.setViewportSize(tela);
    await page.goto('/');
    await esperarCena(page);
    await porTitulo(page, 120);
    // Texto invisível não faz sombra: com a caixa antiga, a cobra continuava apagada aqui.
    await page.addStyleTag({ content: `.sem-letra :is(${TITULO}) { visibility: hidden !important; }` });
    await page.evaluate(() => document.documentElement.classList.add('sem-letra'));
    const { cheios, apagados } = await verdes(page);
    expect(cheios + apagados, 'a cobra não passou pelo título').toBeGreaterThan(400);
    expect(cheios / (cheios + apagados), 'a cobra está apagada longe das letras').toBeGreaterThan(0.6);
    await page.evaluate(() => document.documentElement.classList.remove('sem-letra'));

    const grupo = page.locator('.co .mundo__texto');
    await expect(grupo).toHaveCSS('filter', /drop-shadow/);
    // Longe da cobra não sobra nada: nem a classe, nem o filtro.
    await rolarPara(page, 0);
    await expect(grupo).toHaveCSS('filter', 'none');
    await expect(grupo).not.toHaveClass(/cobra-atras/);
  });
}

test('parar a cena solta a sombra de todos os textos', async ({ page }) => {
  await prepararMedida(page);
  await page.setViewportSize(TELAS[0]);
  await page.goto('/');
  await esperarCena(page);
  await porTitulo(page, 120);
  await expect(page.locator('.cobra-atras').first()).toBeAttached();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.cobra-atras')).toHaveCount(0);
});
