// O axe só julga texto parado: a home troca a palavra do título e os balões a cada 4 s, com o texto transparente no meio.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { abrir, esperarEntrada, pararTrocas } from './comum.mjs';

const semContraste = async (page) => {
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  return violations.flatMap(({ nodes }) => nodes.map(({ target }) => String(target)));
};

/** Troca quase sem descanso, seja qual for o intervalo do site: sem a pausa, o axe pega um texto no meio do caminho. Conta as trocas. */
const apressarTroca = (page) => page.addInitScript(() => {
  const original = window.setInterval;
  window.setInterval = (fazer, ms, ...resto) => original(fazer, Math.min(ms, 520), ...resto);
  window.trocas = 0;
  addEventListener('utopia:palavra', () => { window.trocas += 1; });
});

test('o axe não lê texto da home no meio da troca', async ({ page }) => {
  await apressarTroca(page);
  await abrir(page, '/', 1440);
  await expect.poll(() => page.evaluate(() => window.trocas), { message: 'a troca não ficou apressada: este teste não provaria nada', timeout: 4000 })
    .toBeGreaterThanOrEqual(3);
  await pararTrocas(page);
  await esperarEntrada(page);
  for (let vez = 0; vez < 4; vez += 1) expect(await semContraste(page)).toEqual([]);
});

test('o axe continua a acusar contraste ruim no texto parado', async ({ page }) => {
  await abrir(page, '/', 1440);
  await page.addStyleTag({ content: '#entra, #giro-negocio .on { color: #333 !important; }' });
  await pararTrocas(page);
  await esperarEntrada(page);
  expect((await semContraste(page)).sort()).toEqual(['#entra', '#giro-negocio > .on']);
});
