import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { pages } from '../../site.config.js';
import { paginasTestadas } from '../lib/regras.mjs';

const json = (arquivo) => JSON.parse(readFileSync(new URL(`../${arquivo}`, import.meta.url), 'utf8'));

export const LARGURAS = [360, 390, 768, 1440];
export const PAGINAS = paginasTestadas(Object.keys(pages), json('enderecos-atuais.json'));
export const NOVAS = json('paginas-novas.json');

export const nome = (pagina) => pagina.replace(/^\/(pages\/)?|\.html$/g, '');

export async function abrir(page, pagina, largura) {
  await page.setViewportSize({ width: largura, height: 800 });
  await page.goto(pagina, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}

/** Espera acabar a entrada da página: texto no meio do aparecimento tem contraste menor. Efeito de rolagem ou sem fim não conta. */
export const esperarEntrada = (page) => page.evaluate(() => Promise.allSettled(document.getAnimations()
  .filter((a) => a.timeline === document.timeline && Number.isFinite(a.effect?.getComputedTiming().endTime))
  .map((a) => a.finished)));

/** Só a home: para a troca da palavra e dos balões no botão de pausa do site, com os textos à vista. Sem isso o axe lê texto a meio
    caminho, ou lê antes de os balões entrarem e não julga nenhum. Clique sem rolar a página. */
export async function pararTrocas(page) {
  if (!await page.locator('#giro-negocio').count()) return;
  await page.locator('#pausa').dispatchEvent('click');
  await expect(page.locator('.troca-agora')).toHaveCount(0);
  for (const texto of ['#giro-negocio .on', '.balao--entra', '.balao--sai']) await expect(page.locator(texto)).toHaveCSS('opacity', '1');
}

// O site atual não respeita movimento reduzido: o teste para tudo que se mexe.
export const PARADO = `
  canvas { visibility: hidden !important; }
  *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
  .reveal, .reveal-stagger > * { opacity: 1 !important; transform: none !important; }
`;
