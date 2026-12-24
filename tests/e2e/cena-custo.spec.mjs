// Tempo de processador do 3D com o computador 4 vezes mais lento. Roda sozinho: outro teste ao lado falsearia o tempo.
// Não substitui aparelho real: a placa de vídeo aqui é a do computador.
import { cpus } from 'node:os';
import { expect, test } from '@playwright/test';
import { excessosDoQuadro, LIMITES_3D } from '../lib/regras.mjs';
import { esperarCena, prepararMedida } from './cena.mjs';

const TELAS = { celular: { width: 390, height: 844 }, computador: { width: 1440, height: 900 } };

const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const tempos = () => cpus().reduce((s, { times: t }) => ({
  livre: s.livre + t.idle, total: s.total + t.user + t.nice + t.sys + t.irq + t.idle,
}), { livre: 0, total: 0 });

/** Espera o computador folgar, até 20 s. Se não folgar, mede assim mesmo e a carga aparece no relatório. */
async function esperarFolga() {
  let carga = 100;
  for (let vez = 0; vez < 10 && carga > 50; vez += 1) {
    const antes = tempos();
    await pausa(2000);
    const depois = tempos();
    carga = Math.round(100 * (1 - (depois.livre - antes.livre) / (depois.total - antes.total)));
  }
  process.stdout.write(`[medida] processador em uso antes de medir: ${carga}%\n`);
  return carga;
}

test.describe.configure({ timeout: 120000 });

async function deixarLento(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
}

/** Rola do alto até o fim da máquina, um pouco por quadro, e devolve só os quadros desenhados. */
const rolarMedindo = (page) => page.evaluate(async () => {
  const inicio = window.medida3d.quadros.length;
  const fim = document.querySelector('.palco').offsetHeight;
  const passo = fim / 150;
  for (let y = 0; y <= fim; y += passo) {
    window.scrollTo({ top: y, behavior: 'instant' });
    await new Promise((ok) => requestAnimationFrame(ok));
  }
  const tela = document.querySelector('#cena');
  return {
    quadros: window.medida3d.quadros.slice(inicio).filter((q) => q.desenhos > 0),
    pixels: tela.width * tela.height,
    texturasMB: window.medida3d.texturasMB,
  };
});

const somarBloqueio = (tarefas) => Math.round(tarefas.reduce((s, t) => s + Math.max(0, t.ms - 50), 0));

/** Abre a página num navegador novo, como na primeira visita, e soma as tarefas que prendem a tela. */
async function medirEntrada(playwright, baseURL, tela) {
  const navegador = await playwright.chromium.launch({ channel: 'chrome' });
  const page = await navegador.newPage({ baseURL, viewport: tela });
  await page.addInitScript(() => {
    window.tarefas = [];
    new PerformanceObserver((l) => window.tarefas.push(...l.getEntries().map((e) => ({ em: e.startTime, ms: e.duration }))))
      .observe({ type: 'longtask', buffered: true });
  });
  await deixarLento(page);
  await page.goto('/');
  await esperarCena(page);
  await page.waitForTimeout(1500);
  const { tarefas, pedida } = await page.evaluate(() => ({
    tarefas: window.tarefas, pedida: performance.getEntriesByName('utopia:cena-pedida')[0].startTime,
  }));
  await navegador.close();
  return {
    maior: Math.round(Math.max(0, ...tarefas.map((t) => t.ms))),
    bloqueio: somarBloqueio(tarefas),
    maiorDo3d: Math.round(Math.max(0, ...tarefas.filter((t) => t.em >= pedida).map((t) => t.ms))),
  };
}

for (const [aparelho, tela] of Object.entries(TELAS)) {
  test(`custo por quadro rolando, processador 4x mais lento, no ${aparelho}`, async ({ page }) => {
    await esperarFolga();
    await prepararMedida(page);
    await page.setViewportSize(tela);
    await deixarLento(page);
    await page.goto('/');
    await esperarCena(page);
    await page.waitForTimeout(800);
    const { quadros, pixels, texturasMB } = await rolarMedindo(page);
    expect(quadros.length, 'quadros desenhados na rolagem').toBeGreaterThan(40);

    const media = (campo) => quadros.reduce((s, q) => s + q[campo], 0) / quadros.length;
    const pior = (campo) => Math.max(...quadros.map((q) => q[campo]));
    const casas = (n) => Math.round(n * 100) / 100;
    const medida = {
      triangulos: pior('triangulos'), desenhos: pior('desenhos'), dadosKB: casas(pior('dadosKB')),
      leituras: pior('leituras'), leiturasMs: casas(media('leiturasMs')), cpuMs: casas(media('cpuMs')),
    };
    const { quadro, ...resto } = LIMITES_3D[aparelho];
    const tamanhos = { texturasMB: casas(texturasMB), pixels };
    process.stdout.write(`[medida] quadro no ${aparelho}: ${JSON.stringify({ ...medida, ...tamanhos, quadros: quadros.length })}\n`);
    expect(excessosDoQuadro(medida, quadro)).toEqual([]);
    expect(excessosDoQuadro(tamanhos, { texturasMB: resto.texturasMB, pixels: resto.pixels })).toEqual([]);
  });

  // Outro programa no computador só soma tempo, nunca tira: uma visita dentro do limite prova que o código cabe nele.
  test(`o 3D entra sem travar, processador 4x mais lento, no ${aparelho}`, async ({ playwright, baseURL }) => {
    const carga = await esperarFolga();
    const cabe = (e) => e.maior <= 300 && e.bloqueio <= 500;
    const entradas = [];
    while (entradas.length < 5 && !entradas.some(cabe)) entradas.push(await medirEntrada(playwright, baseURL, tela));
    process.stdout.write(`[medida] entrada no ${aparelho}, visita por visita: ${JSON.stringify(entradas)}\n`);
    expect(entradas.some(cabe), `maior tarefa até 300 ms e bloqueio até 500 ms; processador a ${carga}% antes: ${JSON.stringify(entradas)}`).toBe(true);
  });
}
