import { expect, test } from '@playwright/test';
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
