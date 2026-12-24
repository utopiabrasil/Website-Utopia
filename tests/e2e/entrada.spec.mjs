// A entrada e o fecho (U-011): a foto do logo 3D, o logo que vira cobra e a cobra que volta a ser o logo.
import { expect, test } from '@playwright/test';
import { contarQuadros, esperarCena, esperarParada, ouvirErros, prepararMedida, rolarPara } from './cena.mjs';

const TELAS = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];

const fotoCarregada = (foto) => foto.locator('img').evaluate((img) => img.complete && img.naturalWidth > 0);

/** Leva o logo da chamada ao meio da tela e devolve a rolagem. */
const irAoFecho = async (page) => {
  const topo = await page.locator('.chamada__simbolo').evaluate((el) => {
    const { top, height } = el.getBoundingClientRect();
    return Math.round(scrollY + top + height / 2 - innerHeight * 0.4);
  });
  await rolarPara(page, topo);
  return topo;
};

for (const tela of TELAS) {
  test(`a foto só sai com o 3D já na tela, e os balões não esperam por ela, em ${tela.width}`, async ({ page }) => {
    const erros = ouvirErros(page);
    await page.addInitScript(() => {
      window.ordem = [];
      const anotar = () => ['tem3d', 'entrou', 'cobra-pronta']
        .filter((c) => document.documentElement?.classList.contains(c) && !window.ordem.some((o) => o.nome === c))
        .forEach((nome) => window.ordem.push({ nome, em: performance.now() }));
      new MutationObserver(anotar).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
    });
    await page.setViewportSize(tela);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const foto = page.locator('#alvo-abertura .marca');
    await expect.poll(() => fotoCarregada(foto)).toBe(true);
    await esperarCena(page);
    await expect(page.locator('.balao--entra')).toHaveCSS('opacity', '1', { timeout: 10000 });
    await expect(foto).toHaveCSS('opacity', '0');
    const ordem = await page.evaluate(() => window.ordem);
    const em = Object.fromEntries(ordem.map((o) => [o.nome, o.em]));
    expect(Object.keys(em).sort()).toEqual(['cobra-pronta', 'entrou', 'tem3d']);
    expect(em.entrou, 'a foto saiu antes de o 3D estar na tela').toBeGreaterThan(em.tem3d);
    // Desde a U-012 a cobra já nasce formada: nada na abertura segura os balões.
    expect(em['cobra-pronta'], 'os balões esperaram a cobra').toBeLessThanOrEqual(em.entrou);
    expect(erros).toEqual([]);
  });

  test(`no fim ela volta a ser o logo e se mexe até a pausa; subindo, vira cobra de novo, em ${tela.width}`, async ({ page }) => {
    const erros = ouvirErros(page);
    await prepararMedida(page);
    await page.setViewportSize(tela);
    await page.goto('/');
    await esperarCena(page);
    const topo = await irAoFecho(page);
    await expect(page.locator('#pausa')).not.toBeInViewport();
    // Fechada, a logo segue com movimento próprio enquanto está à vista (U-013): só a pausa junto dela para os quadros.
    await page.waitForTimeout(6000);
    expect((await contarQuadros(page, 500)).desenhados, 'a logo se mexe').toBeGreaterThan(5);
    await expect(page.locator('#pausa-fim')).toBeVisible();
    await page.locator('#pausa-fim').press('Enter');
    await expect(page.locator('#pausa')).toHaveText('Continuar animação');
    await expect.poll(async () => (await contarQuadros(page, 200)).quadros, { timeout: 3000 }).toBe(0);
    await expect(page.locator('.chamada__simbolo')).toHaveCSS('opacity', '0');
    const logo = await page.evaluate(() => window.medida3d.quadros.filter((q) => q.desenhos > 0).at(-1).triangulos);
    await rolarPara(page, topo - tela.height * 1.5);
    await page.waitForTimeout(1500);
    const solta = await page.evaluate(() => window.medida3d.quadros.filter((q) => q.desenhos > 0).at(-1).triangulos);
    expect(logo, 'no fim quem aparece é a peça inteira').not.toBe(solta);
    expect(erros).toEqual([]);
  });

  test(`pausada desde a abertura, a chamada mostra o logo pronto e parado, em ${tela.width}`, async ({ page }) => {
    await prepararMedida(page);
    await page.setViewportSize(tela);
    await page.goto('/');
    await esperarCena(page);
    await page.locator('#pausa').press('Enter');
    await irAoFecho(page);
    await expect.poll(async () => (await contarQuadros(page, 200)).quadros, { timeout: 3000 }).toBe(0);
    const ultimo = () => page.evaluate(() => window.medida3d.quadros.filter((q) => q.desenhos > 0).at(-1).triangulos);
    const pausado = await ultimo();
    await page.locator('#pausa-fim').press('Enter');
    await page.waitForTimeout(4000);
    expect(pausado, 'a mesma peça que fica depois de fechar').toBe(await ultimo());
  });

  test(`movimento reduzido: fotos do logo na abertura e no fim, em ${tela.width}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize(tela);
    await page.goto('/');
    await esperarParada(page, 'movimento-reduzido');
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator('.pausa')).toHaveCount(0);
    for (const nome of ['#alvo-abertura .marca', '.chamada__simbolo']) {
      const foto = page.locator(nome);
      await foto.scrollIntoViewIfNeeded();
      await expect(foto).toHaveCSS('opacity', '1');
      await expect.poll(() => fotoCarregada(foto)).toBe(true);
    }
    await expect(page.locator('.balao--entra')).toHaveCSS('opacity', '1');
  });
}

test('a caixa do logo do fim tem o tamanho do logo 3D, também nas larguras do meio', async ({ page }) => {
  const raios = () => page.evaluate(() => {
    const largura = (nome) => document.querySelector(nome).getBoundingClientRect().width;
    return Math.abs(largura('.chamada__simbolo') / 3.1 / (largura('.marca') / 2.9592) - 1);
  });
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/');
  await esperarCena(page);
  for (const [width, height] of [[768, 1024], [600, 900], [899, 900], [900, 800], [1024, 768], [390, 844], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(raios, { message: `${width}x${height}` }).toBeLessThan(0.02);
  }
});

test('pausar no meio da entrada mostra os balões e para de desenhar', async ({ page }) => {
  await prepararMedida(page);
  await page.goto('/');
  await esperarCena(page);
  await page.locator('#pausa').press('Enter');
  await expect(page.locator('#pausa')).toHaveText('Continuar animação');
  await expect(page.locator('html')).toHaveClass(/cobra-pronta/);
  await expect.poll(async () => (await contarQuadros(page, 200)).quadros, { timeout: 3000 }).toBe(0);
});

test('quem rola no meio da entrada não espera: ela já é cobra', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.classList.contains('tem3d'));
  await rolarPara(page, 400);
  await expect(page.locator('html')).toHaveClass(/cobra-pronta/, { timeout: 900 });
});

test('quem chega por uma âncora cai no lugar certo e não vê a entrada', async ({ page }) => {
  const erros = ouvirErros(page);
  const ancora = '#clientes';
  await page.goto(`/${ancora}`);
  await esperarCena(page);
  await expect.poll(() => page.locator(ancora).evaluate((el) => Math.abs(el.getBoundingClientRect().top) < 140)).toBe(true);
  await expect(page.locator('html')).toHaveClass(/cobra-pronta/, { timeout: 900 });
  expect(erros).toEqual([]);
});
