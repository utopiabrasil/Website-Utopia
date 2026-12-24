// Base do 3D da home: quando entra, quando fica a imagem parada, quando para de desenhar.
import { expect, test } from '@playwright/test';
import { excessosDoQuadro, LIMITES_3D } from '../lib/regras.mjs';
import {
  conferirImagemParada, contarQuadros, esperarCena, esperarParada, ouvirErros, prepararMedida, rolarPara, situacao,
} from './cena.mjs';

const CELULAR = { width: 390, height: 844 };
const COMPUTADOR = { width: 1440, height: 900 };
const PEDACOS_3D = /\/assets\/(cena|three)[^/]*\.js|\.gltf|\.glb|\.bin/;

function ouvirPedidos3d(page) {
  const pedidos = [];
  page.on('request', (r) => PEDACOS_3D.test(r.url()) && pedidos.push(r.url()));
  return pedidos;
}

for (const tela of [CELULAR, COMPUTADOR]) {
  test(`o 3D entra depois do conteúdo, sem mexer na página, em ${tela.width}`, async ({ page }) => {
    const erros = ouvirErros(page);
    await prepararMedida(page);
    await page.addInitScript(() => {
      window.saltos = [];
      new PerformanceObserver((l) => window.saltos.push(...l.getEntries().map((e) => ({ valor: e.value, em: e.startTime }))))
        .observe({ type: 'layout-shift', buffered: true });
    });
    await page.setViewportSize(tela);
    await page.goto('/');
    await esperarCena(page);
    await expect(page.locator('#cena')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('#pausa')).toHaveText('Pausar');
    const tempos = await page.evaluate(() => ({
      carregou: performance.getEntriesByType('navigation')[0].loadEventStart,
      pediu: performance.getEntriesByName('utopia:cena-pedida')[0].startTime,
      codigo: performance.getEntriesByType('resource').filter((r) => /\/(cena|three)[^/]*\.js/.test(r.name)).map((r) => r.startTime),
    }));
    expect(tempos.pediu).toBeGreaterThanOrEqual(tempos.carregou);
    expect(tempos.codigo.length).toBeGreaterThan(0);
    expect(Math.min(...tempos.codigo)).toBeGreaterThanOrEqual(tempos.pediu);
    await page.waitForTimeout(700);
    // Antes disso, só a troca de fonte mexe na página (igual com e sem 3D).
    const saltos = await page.evaluate((desde) => window.saltos.filter((s) => s.em >= desde), tempos.pediu);
    expect(saltos, 'a página pulou quando o 3D entrou').toEqual([]);
    expect(erros).toEqual([]);
  });
}

const FRACOS = [
  ['movimento reduzido', 'movimento-reduzido', {}],
  ['economia de dados', 'economia-de-dados', { economia: true }],
  ['rede 3g', 'rede-lenta', { rede: '3g' }],
  ['2 GB de memória', 'pouca-memoria', { memoria: 2 }],
  ['sem WebGL 2', 'sem-webgl2', { semWebGL2: true }],
];
for (const [nome, motivo, aparelho] of FRACOS) {
  test(`imagem parada e nenhum 3D baixado: ${nome}`, async ({ page }) => {
    const erros = ouvirErros(page);
    const pedidos = ouvirPedidos3d(page);
    if (motivo === 'movimento-reduzido') await page.emulateMedia({ reducedMotion: 'reduce' });
    await prepararMedida(page, aparelho);
    await page.setViewportSize(CELULAR);
    await page.goto('/', { waitUntil: 'networkidle' });
    await esperarParada(page, motivo);
    await conferirImagemParada(page);
    expect(pedidos).toEqual([]);
    expect(erros).toEqual([]);
  });
}

test('código do 3D não chega: imagem parada, sem erro de script', async ({ page }) => {
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.route(/\/assets\/cena[^/]*\.js/, (rota) => rota.abort());
  await page.goto('/');
  await esperarParada(page, 'erro');
  await conferirImagemParada(page);
  expect(erros).toEqual([]);
});

test('3D que demora mais de 10 s desiste, e o que chega depois não entra', async ({ page }) => {
  test.setTimeout(45000);
  let soltar;
  const espera = new Promise((ok) => { soltar = ok; });
  await page.route(/\/assets\/cena[^/]*\.js/, async (rota) => { await espera; await rota.continue(); });
  await page.goto('/');
  await esperarParada(page, 'demorou', 20000);
  soltar();
  await page.waitForTimeout(1500);
  expect(await situacao(page)).toEqual({ situacao: 'parada', motivo: 'demorou' });
  await conferirImagemParada(page);
});

test('contexto perdido: imagem parada e o 3D não volta nesta visita', async ({ page }) => {
  const erros = ouvirErros(page);
  await prepararMedida(page);
  await page.goto('/');
  await esperarCena(page);
  await page.evaluate(() => {
    const perda = document.querySelector('#cena').getContext('webgl2').getExtension('WEBGL_lose_context');
    perda.loseContext();
    setTimeout(() => perda.restoreContext(), 300);
  });
  await esperarParada(page, 'contexto-perdido');
  await page.waitForTimeout(800);
  await conferirImagemParada(page);
  expect((await contarQuadros(page, 500)).desenhados).toBe(0);
  expect(erros).toEqual([]);
});

test('erro no meio de um quadro: imagem parada, sem erro solto', async ({ page }) => {
  const erros = ouvirErros(page);
  await prepararMedida(page);
  await page.goto('/');
  await esperarCena(page);
  await page.evaluate(() => {
    WebGL2RenderingContext.prototype.drawElements = () => { throw new Error('quebrou'); };
    WebGL2RenderingContext.prototype.drawArrays = WebGL2RenderingContext.prototype.drawElements;
  });
  await esperarParada(page, 'erro');
  await conferirImagemParada(page);
  expect(erros).toEqual([]);
});

test('ligar movimento reduzido com o 3D rodando troca na hora', async ({ page }) => {
  await page.goto('/');
  await esperarCena(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await esperarParada(page, 'movimento-reduzido');
  await conferirImagemParada(page);
});

for (const tela of [CELULAR, COMPUTADOR]) {
  test(`pausar zera os quadros, rolar pausado ainda acompanha, em ${tela.width}`, async ({ page }) => {
    await prepararMedida(page);
    await page.setViewportSize(tela);
    await page.goto('/');
    await esperarCena(page);
    await page.waitForTimeout(600);
    expect((await contarQuadros(page, 500)).desenhados, 'respira com o botão à vista').toBeGreaterThan(5);
    await page.locator('#pausa').press('Enter');
    await expect(page.locator('#pausa')).toHaveText('Continuar');
    expect(await contarQuadros(page, 1000)).toEqual({ quadros: 0, desenhados: 0 });
    await rolarPara(page, 60);
    await page.waitForTimeout(100);
    expect((await page.evaluate(() => window.medida3d.quadros.filter((q) => q.desenhos > 0).at(-1).agora > performance.now() - 1000)), 'redesenha ao rolar').toBe(true);
    await page.waitForTimeout(200);
    expect(await contarQuadros(page, 500)).toEqual({ quadros: 0, desenhados: 0 });
    await page.locator('#pausa').press('Enter');
    expect((await contarQuadros(page, 500)).desenhados).toBeGreaterThan(5);
  });
}

// Pontos da U-009: 5 s depois da última rolagem, com o botão fora da tela, nada é desenhado.
for (const [i, fracao] of [0.2, 0.35, 0.5, 0.65, 0.8, 1].entries()) {
  test(`parado por 5 s no ponto ${i + 1} de 6: zero quadros`, async ({ page }) => {
    await prepararMedida(page);
    await page.setViewportSize(CELULAR);
    await page.goto('/');
    await esperarCena(page);
    await rolarPara(page, await page.evaluate((f) => (document.documentElement.scrollHeight - innerHeight) * f, fracao));
    await expect(page.locator('#pausa')).not.toBeInViewport();
    await page.waitForTimeout(5000);
    expect(await contarQuadros(page, 1000)).toEqual({ quadros: 0, desenhados: 0 });
  });
}

test('objeto fora da tela: zero quadros logo depois da rolagem, e volta ao subir', async ({ page }) => {
  await prepararMedida(page);
  await page.setViewportSize(CELULAR);
  await page.goto('/');
  await esperarCena(page);
  await rolarPara(page, await page.evaluate(() => document.querySelector('#services').getBoundingClientRect().top));
  await page.waitForTimeout(300);
  expect(await contarQuadros(page, 700)).toEqual({ quadros: 0, desenhados: 0 });
  await rolarPara(page, 0);
  await page.waitForTimeout(200);
  expect((await contarQuadros(page, 500)).desenhados).toBeGreaterThan(5);
});

test('aba escondida: zero quadros', async ({ page }) => {
  await prepararMedida(page);
  await page.goto('/');
  await esperarCena(page);
  const esconder = (sim) => page.evaluate((v) => {
    Object.defineProperty(document, 'hidden', { get: () => v, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, sim);
  await esconder(true);
  await page.waitForTimeout(100);
  expect(await contarQuadros(page, 700)).toEqual({ quadros: 0, desenhados: 0 });
  await esconder(false);
  expect((await contarQuadros(page, 500)).desenhados).toBeGreaterThan(5);
});

test('no celular, respirando, desenha até 30 vezes por segundo', async ({ page }) => {
  await prepararMedida(page);
  await page.setViewportSize(CELULAR);
  await page.goto('/');
  await esperarCena(page);
  await page.waitForTimeout(600);
  const { desenhados } = await contarQuadros(page, 2000);
  expect(desenhados).toBeGreaterThan(30);
  expect(desenhados).toBeLessThanOrEqual(66);
});

test('quadro lento: primeiro menos pixels, depois imagem parada, sem erro', async ({ page }) => {
  const erros = ouvirErros(page);
  await prepararMedida(page);
  await page.setViewportSize(COMPUTADOR);
  await page.goto('/');
  await esperarCena(page);
  const pixels = () => page.evaluate(() => {
    const c = document.querySelector('#cena');
    return c ? c.width * c.height : 0;
  });
  expect(await pixels()).toBeGreaterThan(1_200_000);
  await page.evaluate(() => { window.travarQuadroMs = 60; });
  await expect.poll(async () => { const p = await pixels(); return p > 0 && p <= 800_000; }, { timeout: 12000 }).toBe(true);
  expect(await situacao(page)).toEqual({ situacao: 'ativa', motivo: undefined });
  await esperarParada(page, 'quadro-lento');
  await conferirImagemParada(page);
  expect(erros).toEqual([]);
});

test('girar o celular ajusta a tela; a barra do navegador abrindo não mexe nela', async ({ page }) => {
  await prepararMedida(page);
  await page.setViewportSize(CELULAR);
  await page.goto('/');
  await esperarCena(page);
  await page.evaluate(() => {
    window.trocas = 0;
    new MutationObserver((l) => { window.trocas += l.length; })
      .observe(document.querySelector('#cena'), { attributes: true, attributeFilter: ['width', 'height'] });
    dispatchEvent(new Event('resize'));
  });
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.trocas)).toBe(0);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(() => page.locator('#cena').evaluate((c) => Math.abs(c.width / c.height - 844 / 390) < 0.02)).toBe(true);
});

test('as páginas de serviço não pedem nada do 3D', async ({ page }) => {
  const pedidos = [];
  page.on('request', (r) => /\/cena[^/]*\.js|\.gltf|\.glb|\.bin/.test(r.url()) && pedidos.push(r.url()));
  for (const p of ['agentes-ia', 'automacao', 'base-conhecimento', 'integracao', 'landing-pages', 'saas']) {
    await page.goto(`/pages/${p}.html`, { waitUntil: 'load' });
    await page.waitForTimeout(300);
  }
  expect(pedidos).toEqual([]);
});

test('o medidor acusa quadro que relê a página, reenvia dados e trava', async ({ page }) => {
  await prepararMedida(page);
  await page.goto('/');
  await esperarCena(page);
  const quadro = await page.evaluate(() => new Promise((ok) => {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    requestAnimationFrame(() => {
      for (let i = 0; i < 7; i += 1) document.body.getBoundingClientRect();
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(256 * 1024 / 4), gl.DYNAMIC_DRAW);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(512), 0, 256);
      for (let i = 0; i < 26; i += 1) gl.drawArrays(gl.TRIANGLES, 0, 6000);
      const fim = performance.now() + 15;
      while (performance.now() < fim);
      setTimeout(() => ok(window.medida3d.quadros.find((q) => q.leituras >= 7)));
    });
  }));
  expect(quadro.dadosKB).toBeGreaterThanOrEqual(257);
  const { triangulos, desenhos, dadosKB, leituras, cpuMs } = LIMITES_3D.celular.quadro;
  expect(excessosDoQuadro(quadro, { triangulos, desenhos, dadosKB, leituras, cpuMs })).toHaveLength(5);
});
