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

const FRASE = '.bq .cena-bq:first-child .cena-bq__texto p';

/**
 * Menor contraste da frase com o que está a até 3 px das letras, na foto da tela.
 * O desenho das letras sai de duas fotos sem a cobra, uma com cada cor: onde elas diferem, é letra.
 */
async function contrasteDaFrase(page) {
  const { x, y, width, height } = await page.locator(FRASE).boundingBox();
  const clip = { x: x - 4, y: y - 4, width: width + 8, height: height + 8 };
  const fotografar = async (classes) => {
    await page.evaluate((c) => { document.documentElement.dataset.molde = c; }, classes);
    return (await page.screenshot({ clip })).toString('base64');
  };
  const fotos = [await fotografar('rosa'), await fotografar('ciano'), await fotografar('')];
  const cor = await page.locator(FRASE).evaluate((el) => getComputedStyle(el).color.match(/[\d.]+/g).map(Number));
  return page.evaluate(async ({ fotos: dados, cor: tinta }) => {
    const [rosa, ciano, real] = await Promise.all(dados.map(async (foto) => {
      const imagem = new Image();
      imagem.src = `data:image/png;base64,${foto}`;
      await imagem.decode();
      const tela = new OffscreenCanvas(imagem.width, imagem.height).getContext('2d');
      tela.drawImage(imagem, 0, 0);
      return tela.getImageData(0, 0, imagem.width, imagem.height);
    }));
    const { width: w, height: h } = real;
    const linear = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    const luz = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    const letra = new Uint8Array(w * h).map((_, i) => Number(
      Math.abs(rosa.data[i * 4] - ciano.data[i * 4]) + Math.abs(rosa.data[i * 4 + 1] - ciano.data[i * 4 + 1]) > 6,
    ));
    const pertoDeLetra = (px, py) => {
      for (let j = Math.max(0, py - 3); j <= Math.min(h - 1, py + 3); j += 1) {
        for (let i = Math.max(0, px - 3); i <= Math.min(w - 1, px + 3); i += 1) if (letra[j * w + i]) return true;
      }
      return false;
    };
    const daTinta = luz(tinta);
    let menor = 21;
    let pontos = 0;
    for (let i = 0; i < letra.length; i += 1) {
      if (letra[i] || !pertoDeLetra(i % w, Math.floor(i / w))) continue;
      const fundo = luz(real.data.subarray(i * 4, i * 4 + 3));
      pontos += 1;
      menor = Math.min(menor, (Math.max(fundo, daTinta) + 0.05) / (Math.min(fundo, daTinta) + 0.05));
    }
    return { menor, pontos };
  }, { fotos, cor });
}

// U-020: na largura de tablet a cobra cruza por trás desta frase, e o verde encostava nas letras.
for (const width of [700, 768, 899]) {
  test(`a frase do cardápio mantém 4,5:1 com a cobra atrás, em ${width}`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await esperarCena(page);
    await page.waitForTimeout(2500);
    await page.locator('#pausa').click();
    await page.addStyleTag({ content: `.bq * { transition: none !important; }
      [data-molde]:not([data-molde='']) canvas { visibility: hidden !important; }
      [data-molde]:not([data-molde='']) .bq .cobra-atras { filter: none !important; }
      [data-molde='rosa'] ${FRASE} { color: #f0f !important; }
      [data-molde='ciano'] ${FRASE} { color: #0ff !important; }` });
    const inicio = await page.locator('.mundo.bq').evaluate((el) => el.getBoundingClientRect().top + scrollY - innerHeight * 0.7);
    const medidas = [];
    for (let passo = 450; passo <= 900; passo += 90) {
      await rolarPara(page, inicio + passo);
      await page.waitForTimeout(900);
      const acesa = await page.locator('.bq .cena-bq:first-child .cobra-atras').count();
      const { y, height } = await page.locator(FRASE).boundingBox();
      // Só conta a frase inteira à vista, abaixo da barra do topo.
      if (acesa && y > 90 && y + height < 838) medidas.push({ passo, ...await contrasteDaFrase(page) });
    }
    expect(medidas.length, 'a cobra não passou atrás da frase').toBeGreaterThan(2);
    expect(Math.min(...medidas.map((m) => m.pontos)), 'não achou as letras na foto').toBeGreaterThan(1000);
    expect(medidas.filter((m) => m.menor < 4.5)).toEqual([]);
  });
}
