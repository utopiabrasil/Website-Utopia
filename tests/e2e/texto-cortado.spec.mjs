import { expect, test } from '@playwright/test';
import { PARADO } from './comum.mjs';
import { textoCortado } from './texto-cortado.mjs';

const PAGINA = `<body style="margin:0;overflow-x:hidden;font:16px monospace">
  <p style="width:460px;white-space:nowrap;margin:0">texto largo demais para a tela de teste</p>
  <div style="width:100px;border:1px solid;overflow:hidden"><p style="white-space:nowrap">vaza do cartão aqui</p></div>
  <p style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">só para leitor de tela, bem comprido</p>
  <div style="position:absolute;left:300px;width:400px;height:40px;background:green"></div>
  <p style="visibility:hidden;width:600px">escondido</p>
  <p style="width:200px">cabe</p>
</body>`;

test('acha texto além da tela e do cartão, mesmo sem a página rolar', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.setContent(PAGINA.replace('texto largo demais', 'texto largo demais, muito mais largo,'));
  const cortados = await textoCortado(page);

  expect(cortados.map((c) => c.trecho.slice(0, 10))).toEqual(['texto larg', 'vaza do ca']);
  expect(cortados.every((c) => c.px > 1)).toBe(true);
});

// O selo tem fundo próprio: medir só contra ele esconde que ele estoura o cartão.
test('acha selo com fundo que estoura o cartão', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.setContent(`<body style="margin:0;font:16px monospace">
    <div style="width:100px;border:1px solid;overflow:hidden">
      <span style="display:inline-block;background:green;white-space:nowrap">selo largo demais aqui</span>
    </div></body>`);
  const cortados = await textoCortado(page);

  expect(cortados.map((c) => c.trecho)).toEqual(['selo largo demais aqui']);
  expect(cortados[0].px).toBeGreaterThan(1);
});

// Sem parar as transições, o que ainda não apareceu escapa da medição e o resultado varia.
test('mede também o bloco que ainda não apareceu na tela', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.setContent(`<style>.reveal { opacity: 0 }</style><body style="margin:0;font:16px monospace">
    <p class="reveal" style="white-space:nowrap">texto escondido e muito mais largo do que a tela</p></body>`);
  await page.addStyleTag({ content: PARADO });
  const cortados = await textoCortado(page);

  expect(cortados).toHaveLength(1);
});
