import { expect, test } from '@playwright/test';
import { abrir, LARGURAS, nome, NOVAS, PAGINAS } from './comum.mjs';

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

// Texto que passa da borda da tela, mesmo quando a página não rola (overflow escondido).
const textoCortado = (page) => page.evaluate(() => {
  const nos = [...document.querySelectorAll('h1, h2, h3, h4, p, li, a, button')];
  return nos.filter((el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
    .filter((el) => el.getBoundingClientRect().left < window.innerWidth
      && el.getBoundingClientRect().right > window.innerWidth + 1)
    .map((el) => `${el.tagName} "${el.textContent.trim().slice(0, 40)}"`);
});

for (const pagina of PAGINAS) {
  for (const largura of LARGURAS) {
    test(`sem rolagem lateral nem erro de script em ${nome(pagina)} a ${largura}`, async ({ page }, info) => {
      const erros = [];
      page.on('pageerror', (erro) => erros.push(erro.message));
      await abrir(page, pagina, largura);
      await rolarTudo(page);
      expect(await deslocamentoLateral(page), 'a página rola para o lado').toBe(0);
      expect(erros, 'erros de script').toEqual([]);

      await page.evaluate(() => window.scrollTo(0, 0));
      const cortados = await textoCortado(page);
      if (cortados.length) process.stdout.write(`[relatório] ${pagina} a ${largura}: texto além da borda: ${cortados.join('; ')}\n`);
      if (NOVAS.includes(pagina)) expect(cortados, 'texto além da borda').toEqual([]);
      info.annotations.push({ type: 'texto-cortado', description: String(cortados.length) });
    });
  }
}
