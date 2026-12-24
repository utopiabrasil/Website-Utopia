// Fase 1 da U-006: o que só o navegador mostra.
import { expect, test } from '@playwright/test';
import { textoCortado, textoCortadoNaRolagem } from './texto-cortado.mjs';

const TELAS = [[360, 640], [390, 844], [1440, 900]];

for (const [width, height] of TELAS) {
  // A U-008 pedia texto como maior elemento. A foto do logo 3D, aprovada na U-011 (S23), passou a ser maior: vale com pré-carga e no mesmo prazo.
  test(`maior elemento é da abertura e aparece em até 2,5 s em ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'networkidle' });
    const { alvo, em, adiantada } = await page.evaluate(() => new Promise((ok) => {
      new PerformanceObserver((lista) => {
        const { element: el, startTime, url } = lista.getEntries().at(-1);
        const nomes = { h1: 'titulo', '.abertura__apoio': 'apoio', '#alvo-abertura .marca': 'foto' };
        const achado = Object.keys(nomes).find((seletor) => el?.closest(seletor));
        const adiantadas = [...document.querySelectorAll('link[rel=preload][as=image]')].map((l) => l.href);
        ok({ alvo: nomes[achado] ?? el?.outerHTML.slice(0, 80), em: startTime, adiantada: !url || adiantadas.includes(url) });
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    }));
    process.stdout.write(`[medida] maior elemento em ${width}x${height}: ${alvo}, ${Math.round(em)} ms\n`);
    expect(['titulo', 'apoio', 'foto']).toContain(alvo);
    expect(adiantada, 'imagem com pré-carga').toBe(true);
    expect(em).toBeLessThanOrEqual(2500);
  });
}

for (const [width, height] of TELAS.slice(0, 2)) {
  test(`botão principal visível sem rolar em ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('#cta-abertura')).toBeInViewport({ ratio: 1 });
  });
}

// O objeto 3D passa uns 12 px da caixa da marca em cima e embaixo (U-012).
for (const [width, height] of [[320, 640], [360, 640], [390, 844], [430, 932]]) {
  test(`balões não cobrem o objeto nem o botão de pausa em ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('#pausa')).toBeVisible();
    const caixas = await page.evaluate(() => {
      document.querySelector('#entra').textContent = 'Mais 2 chopes, mesa 5';
      document.querySelector('#sai').textContent = 'Status enviado ao cliente';
      const caixa = (seletor) => {
        const e = document.querySelector(seletor);
        e.style.transition = e.style.translate = e.style.transform = 'none';
        return e.getBoundingClientRect().toJSON();
      };
      return { entra: caixa('.balao--entra'), sai: caixa('.balao--sai'), pausa: caixa('#pausa'), marca: document.querySelector('.marca').getBoundingClientRect().toJSON() };
    });
    expect(caixas.sai.top, 'resposta abaixo do objeto').toBeGreaterThanOrEqual(caixas.marca.bottom + 12);
    expect(caixas.entra.bottom, 'pergunta acima do objeto').toBeLessThanOrEqual(caixas.marca.top - 8);
    expect(caixas.entra.right, 'pergunta à esquerda do botão').toBeLessThanOrEqual(caixas.pausa.left);
  });
}

test('nada vem de outro domínio e só duas fontes são baixadas', async ({ page, baseURL }) => {
  const pedidos = [];
  page.on('request', (r) => pedidos.push({ url: r.url(), tipo: r.resourceType() }));
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.locator('#produtos').scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  expect(pedidos.filter((p) => !p.url.startsWith(baseURL) && !p.url.startsWith('data:'))).toEqual([]);
  expect(pedidos.filter((p) => p.tipo === 'font').length).toBeLessThanOrEqual(2);
});

for (const width of [360, 1440]) {
  test(`alvos de toque de 44 px em ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const pequenos = await page.locator('a[href], button').evaluateAll((nos) => nos
      .filter((n) => n.checkVisibility() && !n.classList.contains('pular'))
      .map((n) => ({ nome: n.textContent.trim().slice(0, 30), h: n.getBoundingClientRect().height, w: n.getBoundingClientRect().width }))
      .filter((c) => c.h < 44 || c.w < 44));
    expect(pequenos).toEqual([]);
  });
}

test('sem JavaScript: conteúdo inteiro e âncoras antigas funcionam', async ({ browser, baseURL }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false, baseURL, reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  const page = await contexto.newPage();
  for (const [ancora, titulo] of [['services', 'O que fazemos para a sua empresa'], ['results', 'Produtos da Utopia'], ['about', 'Somos uma software house.']]) {
    await page.goto(`/#${ancora}`);
    await expect(page.getByRole('heading', { name: titulo })).toBeInViewport();
  }
  await expect(page.locator('#cta-abertura')).toHaveAttribute('href', /wa\.me\/5527992630725\?text=/);
  await expect(page.locator('#giro-negocio')).toHaveText('negócio.');
  await expect(page.locator('#pausa')).toHaveCount(0);
  await contexto.close();
});

test('menu do celular abre e fecha ao escolher uma seção', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.locator('#menu').getByRole('link', { name: 'Clientes' }).click();
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Clientes da Utopia' })).toBeInViewport();
});

test('texto largo demais de propósito é acusado mesmo sob overflow escondido', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  expect(await textoCortado(page)).toEqual([]);
  await page.evaluate(() => {
    document.body.style.overflowX = 'hidden';
    document.querySelector('#como').insertAdjacentHTML('beforeend', '<p style="white-space:nowrap">texto de prova largo demais para a tela do celular, posto de propósito</p>');
  });
  expect((await textoCortado(page)).length).toBeGreaterThan(0);
});

test('tirar um cliente não quebra a seção', async ({ page }) => {
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.locator('.logos li').nth(1).evaluate((li) => li.remove());
    expect(await textoCortadoNaRolagem(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

// Achado A-1 do review: o fundo fixo da abertura não pode ser pintado sobre as seções seguintes.
for (const [width, height] of TELAS) {
  test(`fundo do palco não cobre os títulos seguintes em ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: '.palco__fundo, .palco__fundo * { pointer-events: auto !important; } html { scroll-behavior: auto !important; }' });
    for (const id of ['quem-titulo', 'produtos-titulo']) {
      for (const bloco of ['start', 'center', 'end']) {
        const cobertos = await page.locator(`#${id}`).evaluate((titulo, block) => {
          titulo.scrollIntoView({ block });
          const fundo = document.querySelector('.palco__fundo');
          const r = titulo.getBoundingClientRect();
          let total = 0;
          for (let x = r.left + 2; x < r.right; x += 4) {
            for (let y = r.top + 2; y < r.bottom; y += 4) {
              if (fundo.contains(document.elementFromPoint(x, y))) total += 1;
            }
          }
          return total;
        }, bloco);
        expect(cobertos, `${id} (${bloco})`).toBe(0);
      }
    }
  });
}

test('o fundo do palco continua preso no alto durante a abertura', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }));
  await expect.poll(() => page.locator('.palco__fundo').evaluate((n) => Math.round(n.getBoundingClientRect().top))).toBe(0);
});

// B-1: com movimento reduzido, passar o mouse não desliza nada.
test('movimento reduzido: botão e lista de serviços não deslizam', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  for (const [alvo, mede] of [['#cta-abertura', '#cta-abertura'], ['.lista a >> nth=0', '.lista h3 >> nth=0']]) {
    await page.locator(alvo).hover();
    await expect(page.locator(mede)).toHaveCSS('transform', 'none');
  }
});

// B-2: sem Popover (Safari 16.4, Firefox 114) o menu abre, fecha e leva à seção.
test('menu em navegador sem Popover', async ({ page }) => {
  await page.addInitScript(() => { delete HTMLElement.prototype.popover; });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const botao = page.getByRole('button', { name: 'Menu' });
  await expect(botao).toHaveAttribute('aria-expanded', 'false');
  await botao.click();
  await expect(botao).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toBeHidden();
  await expect(botao).toBeFocused();
  await botao.click();
  await page.locator('#menu a').first().click();
  await expect(page.locator('#menu')).toBeHidden();
});

// B-3: em 320 px (zoom) os exemplos cabem na tela.
test('em 320 px os cartões de exemplo não vazam para o lado', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const vazando = await page.locator('.exemplos, .exemplos *').evaluateAll((nos) => nos
    .filter((n) => n.getBoundingClientRect().right > 320.5)
    .map((n) => `${n.tagName} ${n.className} ${Math.round(n.getBoundingClientRect().right)}`));
  expect(vazando).toEqual([]);
});

// B-4: sair do menu com Tab fecha o menu.
test('menu fecha quando o foco sai dele', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu' }).press('Enter');
  await expect(page.locator('#menu')).toBeVisible();
  await page.locator('#menu a').last().focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#menu')).toBeHidden();
});

// Trocas do Copy (docs/copy/2026-12-23-u006-textos-do-prototipo.md).
test('textos dos exemplos dizem que são inventados', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.msg small')).toHaveText(['Exemplo', 'Exemplo', 'Exemplo']);
  await expect(page.locator('.maquina__nota')).toHaveText('Exemplos inventados do que dá para construir.');
  await expect(page.locator('.exemplos')).toContainText('Tem horário terça para limpeza?');
  await expect(page.locator('.painel dt').filter({ hasText: 'Para você' })).toHaveCount(1);
});

test('em 320 px o topo mostra o logo e o menu inteiros com o botão de WhatsApp', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.locator('#produtos').evaluate((n) => n.scrollIntoView({ behavior: 'instant' }));
  await expect(page.locator('.topo')).toHaveClass(/com-cta/);
  const medidas = await page.evaluate(() => ({
    logo: document.querySelector('.topo__logo img').getBoundingClientRect().width,
    fim: document.querySelector('.topo__menu').getBoundingClientRect().right,
  }));
  expect(medidas.logo).toBeGreaterThanOrEqual(60);
  expect(medidas.fim).toBeLessThanOrEqual(312);
});

// U-010: a página inteira cabe na tela, não só os exemplos. 350 e 359 cercam o ponto em que o rodapé vira duas colunas.
for (const width of [320, 350, 359, 360, 375, 768, 1440]) {
  test(`a home não rola para o lado em ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const medida = await page.evaluate(() => {
      window.scrollTo({ left: 200, behavior: 'instant' });
      return {
        largura: document.documentElement.scrollWidth,
        rolou: window.scrollX,
        vazando: [...document.querySelectorAll('.rodape, .rodape *')]
          .filter((n) => n.getBoundingClientRect().right > innerWidth + 0.5 || n.scrollWidth > n.clientWidth + 1)
          .map((n) => `${n.tagName} ${n.textContent.trim().slice(0, 30)}`),
      };
    });
    expect(medida).toEqual({ largura: width, rolou: 0, vazando: [] });
  });
}
