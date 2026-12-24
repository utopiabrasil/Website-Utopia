// Peso da home com o 3D, separado como na U-008. As medidas saem no relatório de toda rodada.
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { excessosDoQuadro, LIMITES_3D } from '../lib/regras.mjs';
import { esperarCena } from './cena.mjs';

const KB = 1024;
const TELAS = { celular: { width: 390, height: 844 }, computador: { width: 1440, height: 900 } };

function ouvirRespostas(page) {
  const respostas = [];
  page.on('response', (r) => respostas.push(r.body().then((corpo) => {
    const tipo = r.request().resourceType();
    // Imagem e fonte já são comprimidas; o texto conta como a Vercel entrega.
    const bytes = /image|font/.test(tipo) && !r.url().endsWith('.svg') ? corpo.length : gzipSync(corpo).length;
    return { url: r.url(), tipo, bytes, inicio: r.request().timing().startTime };
  })));
  return () => Promise.all(respostas);
}

for (const [aparelho, tela] of Object.entries(TELAS)) {
  test(`peso da home com 3D no ${aparelho}`, async ({ page }) => {
    const respostas = ouvirRespostas(page);
    await page.setViewportSize(tela);
    await page.goto('/');
    await esperarCena(page);
    await page.waitForLoadState('networkidle');
    const marcos = await page.evaluate(() => {
      const em = (nome) => performance.timeOrigin + performance.getEntriesByName(nome)[0].startTime;
      return {
        carregou: performance.timeOrigin + performance.getEntriesByType('navigation')[0].loadEventStart,
        pedida: em('utopia:cena-pedida'), pronta: em('utopia:cena-pronta'),
      };
    });
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await new Promise((ok) => setTimeout(ok, 60));
      }
    });
    await page.waitForLoadState('networkidle');
    const daPagina = new Set(await page.locator('img').evaluateAll((imgs) => imgs.map((i) => i.currentSrc)));
    const todas = await respostas();
    const somar = (filtro) => Math.ceil(todas.filter(filtro).reduce((s, r) => s + r.bytes, 0) / KB);
    const do3d = (r) => r.inicio >= marcos.pedida && r.tipo !== 'font' && !daPagina.has(r.url);
    const peso = {
      primeira: somar((r) => r.inicio < marcos.carregou),
      abertura3d: somar((r) => do3d(r) && r.inicio <= marcos.pronta),
      total3d: somar(do3d),
      codigo3d: somar((r) => do3d(r) && r.tipo === 'script'),
      pagina: somar(() => true),
    };
    process.stdout.write(`[medida] peso no ${aparelho}, em KB: ${JSON.stringify(peso)}\n`);
    expect(peso.codigo3d, 'o 3D foi medido').toBeGreaterThan(0);
    expect(excessosDoQuadro(peso, LIMITES_3D[aparelho].peso)).toEqual([]);
  });
}
