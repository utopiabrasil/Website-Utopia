import { readFileSync } from 'node:fs';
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

// O site atual não respeita movimento reduzido: o teste para tudo que se mexe.
export const PARADO = `
  canvas { visibility: hidden !important; }
  *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
  .reveal, .reveal-stagger > * { opacity: 1 !important; transform: none !important; }
`;
