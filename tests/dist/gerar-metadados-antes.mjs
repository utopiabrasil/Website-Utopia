// Uso: node tests/dist/gerar-metadados-antes.mjs <dist do site antes da mudança>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { metadados } from '../lib/html.mjs';

const origem = process.argv[2];
if (!origem) throw new Error('informe a pasta dist de referência');
const enderecos = JSON.parse(readFileSync(new URL('../enderecos-atuais.json', import.meta.url), 'utf8'));
const paginas = enderecos.filter((e) => e !== '/' && !e.includes('#'));
const antes = Object.fromEntries(paginas.map((pagina) => {
  const { titulos, metas } = metadados(readFileSync(join(origem, pagina), 'utf8'));
  return [pagina, { titulo: titulos[0], metas }];
}));
writeFileSync(new URL('metadados-antes.json', import.meta.url), `${JSON.stringify(antes, null, 2)}\n`);
