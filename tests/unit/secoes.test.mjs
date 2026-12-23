import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
test('colunas de Resultados ficam no CSS, para o celular poder mudar', () => {
  const section = read('index.html').match(/<section class="results"[\s\S]*?<\/section>/)[0];
  assert.doesNotMatch(section, /style="[^"]*grid-(template-columns|column)/);
});

test('ícones de Missão, Visão e Valores somam no máximo 60 KB', () => {
  const rows = [...read('index.html').matchAll(/class="mvv-row-icon"><img src="\/([^"]+)"/g)];
  assert.equal(rows.length, 3);
  const bytes = rows.reduce((total, [, file]) => total + statSync(new URL(file, root)).size, 0);
  assert.ok(bytes <= 60 * 1024, `${bytes} bytes`);
});
