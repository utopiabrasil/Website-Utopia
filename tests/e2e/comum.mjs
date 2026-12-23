import { readFileSync } from 'node:fs';

const json = (arquivo) => JSON.parse(readFileSync(new URL(`../${arquivo}`, import.meta.url), 'utf8'));

export const LARGURAS = [360, 390, 768, 1440];
export const PAGINAS = json('enderecos-atuais.json').filter((e) => e !== '/' && !e.includes('#'));
export const NOVAS = json('paginas-novas.json');

export const nome = (pagina) => pagina.replace(/^\/(pages\/)?|\.html$/g, '');

export async function abrir(page, pagina, largura) {
  await page.setViewportSize({ width: largura, height: 800 });
  await page.goto(pagina, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}
