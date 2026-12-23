import { expect, test } from '@playwright/test';
import { abrir, LARGURAS, nome, NOVAS, PAGINAS } from './comum.mjs';
import { textoCortado } from './texto-cortado.mjs';

async function rolarTudo(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await new Promise((pronto) => setTimeout(pronto, 50));
    }
  });
}

const deslocamentoLateral = (page) => page.evaluate(async () => {
  window.scrollTo({ left: 9999, top: 0, behavior: 'instant' });
  await new Promise((pronto) => requestAnimationFrame(() => requestAnimationFrame(pronto)));
  return window.scrollX;
});

for (const pagina of PAGINAS) {
  for (const largura of LARGURAS) {
    test(`sem rolagem lateral nem erro de script em ${nome(pagina)} a ${largura}`, async ({ page }) => {
      const erros = [];
      page.on('pageerror', (erro) => erros.push(erro.message));
      await abrir(page, pagina, largura);
      await rolarTudo(page);
      expect(await deslocamentoLateral(page), 'a página rola para o lado').toBe(0);
      expect(erros, 'erros de script').toEqual([]);
    });

    // Checagem à parte: overflow escondido corta o texto sem criar rolagem.
    test(`texto cortado em ${nome(pagina)} a ${largura}`, async ({ page }) => {
      await abrir(page, pagina, largura);
      await rolarTudo(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      // Espera o fim das transições de entrada, que deslocam o texto.
      await page.waitForTimeout(1200);
      const cortados = (await textoCortado(page)).map((c) => `"${c.trecho}" passa ${c.px} px`);
      if (cortados.length) process.stdout.write(`[relatório] ${pagina} a ${largura}: texto cortado: ${cortados.join('; ')}\n`);
      if (NOVAS.includes(pagina)) expect(cortados, 'texto cortado').toEqual([]);
    });
  }
}
