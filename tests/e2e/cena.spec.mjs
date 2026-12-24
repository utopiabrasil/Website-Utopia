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
    await expect(page.locator('#pausa')).toHaveText('Pausar animação');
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
    await conferirImagemParada(page, { semMovimento: motivo === 'movimento-reduzido' });
    expect(pedidos).toEqual([]);
    expect(erros).toEqual([]);
  });
}

test('rede lenta de verdade: imagem parada e nenhum 3D baixado', async ({ page }) => {
  const pedidos = ouvirPedidos3d(page);
  await prepararMedida(page, { rede: '2g' });
  const rede = await page.context().newCDPSession(page);
  await rede.send('Network.enable');
  await rede.send('Network.emulateNetworkConditions', { offline: false, latency: 1000, downloadThroughput: -1, uploadThroughput: -1 });
  await page.goto('/');
  await esperarParada(page, 'rede-lenta');
  await conferirImagemParada(page);
  expect(pedidos).toEqual([]);
});

// Com o computador ocupado o navegador chuta rede ruim até em localhost, e a cobra sumia (U-013).
for (const rede of ['slow-2g', '3g']) {
  test(`o navegador diz ${rede}, mas a página responde logo: o 3D entra`, async ({ page }) => {
    await prepararMedida(page, { rede });
    await page.goto('/');
    await esperarCena(page);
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
  await conferirImagemParada(page, { semMovimento: true });
});

/** Um quadro já pedido ainda pode sair depois do clique, mais tarde ainda em máquina ocupada. Em 2 s tem que acabar. */
const esperarAssentar = (page) => expect.poll(async () => (await contarQuadros(page, 200)).quadros, { timeout: 2000 }).toBe(0);

for (const tela of [CELULAR, COMPUTADOR]) {
  test(`pausar zera os quadros, rolar pausado ainda acompanha, em ${tela.width}`, async ({ page }) => {
    await prepararMedida(page);
    await page.setViewportSize(tela);
    await page.goto('/');
    await esperarCena(page);
    await page.waitForTimeout(600);
    expect((await contarQuadros(page, 500)).desenhados, 'respira com o botão à vista').toBeGreaterThan(5);
    await page.locator('#pausa').press('Enter');
    await expect(page.locator('#pausa')).toHaveText('Continuar animação');
    await esperarAssentar(page);
    expect(await contarQuadros(page, 1000)).toEqual({ quadros: 0, desenhados: 0 });
    await rolarPara(page, 60);
    await page.waitForTimeout(100);
    expect((await page.evaluate(() => window.medida3d.quadros.filter((q) => q.desenhos > 0).at(-1).agora > performance.now() - 1000)), 'redesenha ao rolar').toBe(true);
    await esperarAssentar(page);
    expect(await contarQuadros(page, 1000)).toEqual({ quadros: 0, desenhados: 0 });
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
  // No rodapé a cobra já ficou para cima; a cabeça leva um instante para alcançar a rolagem.
  await rolarPara(page, await page.evaluate(() => document.documentElement.scrollHeight));
  await page.waitForTimeout(1500);
  expect(await contarQuadros(page, 700)).toEqual({ quadros: 0, desenhados: 0 });
  await rolarPara(page, 0);
  await page.waitForTimeout(200);
  expect((await contarQuadros(page, 500)).desenhados).toBeGreaterThan(5);
});

for (const tela of [CELULAR, COMPUTADOR]) {
  test(`ir ao fim e voltar depressa deixa a cobra na mesma pose, em ${tela.width}`, async ({ page }) => {
    const erros = ouvirErros(page);
    await page.setViewportSize(tela);
    await page.goto('/');
    await esperarCena(page);
    // Com a pausa o tempo não anda: a mesma rolagem tem de dar o mesmo desenho.
    await page.locator('#pausa').press('Enter');
    const fim = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (const fracao of [0.08, 0.32, 0.84]) {
      const foto = async () => {
        await rolarPara(page, Math.round(fim * fracao));
        await page.waitForTimeout(1200);
        return page.evaluate(() => new Promise((ok) => {
          dispatchEvent(new Event('resize'));
          requestAnimationFrame(() => setTimeout(() => ok(document.querySelector('#cena').toDataURL())));
        }));
      };
      const antes = await foto();
      await rolarPara(page, fim);
      await page.waitForTimeout(60);
      await rolarPara(page, 0);
      await page.waitForTimeout(60);
      expect(await foto() === antes, `mesma pose em ${fracao * 100}% da página`).toBe(true);
    }
    expect(erros).toEqual([]);
  });
}

test('cada serviço no meio da tela monta o seu arranjo', async ({ page }) => {
  await page.setViewportSize(COMPUTADOR);
  await page.goto('/');
  await esperarCena(page);
  const itens = page.locator('.lista li');
  expect(await itens.count()).toBe(6);
  for (let i = 0; i < 6; i += 1) {
    await itens.nth(i).evaluate((li) => li.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect.poll(() => page.evaluate(() => Math.floor(window.utopia.servico))).toBe(i);
    await expect(itens.nth(i)).toHaveClass(/foco/);
  }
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
  // A entrada anda na velocidade da tela; a respiração começa depois dela.
  await expect(page.locator('html')).toHaveClass(/cobra-pronta/, { timeout: 10000 });
  await page.waitForTimeout(1200);
  // Conta pelo relógio dos quadros: com o computador ocupado, a espera de 2 s passa de 2 s.
  const porSegundo = await page.evaluate(async () => {
    const inicio = window.medida3d.quadros.length;
    await new Promise((ok) => { setTimeout(ok, 2000); });
    const vezes = window.medida3d.quadros.slice(inicio).filter((q) => q.desenhos > 0).map((q) => q.agora);
    return ((vezes.length - 1) * 1000) / (vezes.at(-1) - vezes[0]);
  });
  expect(porSegundo).toBeGreaterThan(15);
  expect(porSegundo).toBeLessThanOrEqual(33);
});

test('quadro lento: menos pixels, depois imagem parada, e o 3D volta quando o computador alivia', async ({ page }) => {
  test.setTimeout(60000);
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
  const descansando = { situacao: 'descansando', motivo: 'quadro-lento' };
  await expect.poll(() => situacao(page), { timeout: 15000 }).toEqual(descansando);
  await conferirImagemParada(page, { descansando: true });
  // Ainda ocupado na primeira olhada (4 s): segue a imagem parada, sem desenhar.
  expect((await contarQuadros(page, 6000)).desenhados).toBe(0);
  expect(await situacao(page)).toEqual(descansando);
  await page.evaluate(() => { window.travarQuadroMs = 0; });
  await esperarCena(page);
  await expect(page.locator('html')).toHaveClass(/tem3d/);
  expect((await contarQuadros(page, 500)).desenhados).toBeGreaterThan(3);
  expect(erros).toEqual([]);
});

test('aparelho que só fica lento com o 3D: volta duas vezes e para de vez', async ({ page }) => {
  test.setTimeout(90000);
  const erros = ouvirErros(page);
  await prepararMedida(page);
  await page.goto('/');
  await esperarCena(page);
  await page.evaluate(() => {
    const raiz = document.documentElement;
    window.entradas = 0;
    const olhar = () => {
      const tem = raiz.classList.contains('tem3d');
      if (tem && !window.travarQuadroMs) window.entradas += 1;
      window.travarQuadroMs = tem ? 60 : 0;
    };
    olhar();
    new MutationObserver(olhar).observe(raiz, { attributes: true, attributeFilter: ['class'] });
  });
  await esperarParada(page, 'quadro-lento', 75000);
  expect(await page.evaluate(() => window.entradas), 'a entrada e duas voltas').toBe(3);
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
  expect(await page.evaluate(() => window.__cobra)).toBeUndefined();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(() => page.locator('#cena').evaluate((c) => Math.abs(c.width / c.height - 844 / 390) < 0.02)).toBe(true);
});

test('as páginas de serviço sem cena não pedem nada do 3D', async ({ page }) => {
  const pedidos = [];
  page.on('request', (r) => /\/(cena|motor|palco)[^/]*\.js|\.gltf|\.glb|\.bin/.test(r.url()) && pedidos.push(r.url()));
  for (const p of ['automacao', 'base-conhecimento', 'integracao', 'landing-pages', 'saas']) {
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
