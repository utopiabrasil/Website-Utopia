// O axe só julga texto parado: a home troca a palavra do título e os balões a cada 4 s, com o texto transparente no meio.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { abrir, esperarEntrada, pararTrocas } from './comum.mjs';

const semContraste = async (page) => {
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  return violations.flatMap(({ nodes }) => nodes.map(({ target }) => String(target)));
};

/** Troca quase sem descanso: sem a pausa, o axe pega um texto no meio do caminho em quase toda leitura. */
const apressarTroca = (page) => page.addInitScript(() => {
  const original = window.setInterval;
  window.setInterval = (fazer, ms, ...resto) => original(fazer, ms === 4000 ? 520 : ms, ...resto);
});

test('o axe não lê texto da home no meio da troca', async ({ page }) => {
  await apressarTroca(page);
  await abrir(page, '/', 1440);
  await expect(page.locator('#giro-negocio .saiu'), 'a troca não começou').toHaveCount(1);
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
