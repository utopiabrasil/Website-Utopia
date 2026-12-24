// Mede o 3D por fora, no navegador: o código do site não tem gancho de teste.
import { expect } from '@playwright/test';

function instrumentar() {
  const m = { quadros: [], texturasMB: 0, atual: null };
  window.medida3d = m;
  const somar = (campo, valor) => { if (m.atual) m.atual[campo] += valor; };

  const proto = WebGL2RenderingContext.prototype;
  const antes = (nome, fazer) => {
    const original = proto[nome];
    proto[nome] = function medido(...args) {
      fazer(...args);
      return original.apply(this, args);
    };
  };
  const desenho = (pontos, copias = 1) => { somar('desenhos', 1); somar('triangulos', (pontos / 3) * copias); };
  antes('drawElements', (_, n) => desenho(n));
  antes('drawArrays', (_, __, n) => desenho(n));
  antes('drawElementsInstanced', (_, n, __, ___, copias) => desenho(n, copias));
  antes('drawArraysInstanced', (_, __, n, copias) => desenho(n, copias));
  antes('drawRangeElements', (_, __, ___, n) => desenho(n));
  // bufferData(alvo, dados, uso, inicio, tamanho) e bufferSubData(alvo, destino, dados, inicio, tamanho)
  const bytes = (dados, tamanho) => (typeof dados === 'number' ? 0 : (tamanho ? tamanho * (dados.BYTES_PER_ELEMENT ?? 1) : dados?.byteLength ?? 0));
  antes('bufferData', (_, dados, __, ___, tamanho) => somar('dadosKB', bytes(dados, tamanho) / 1024));
  antes('bufferSubData', (_, __, dados, ___, tamanho) => somar('dadosKB', bytes(dados, tamanho) / 1024));
  // Estimativa por cima: 4 bytes por pixel, com mipmaps.
  antes('texStorage2D', (_, __, ___, w, h) => { m.texturasMB += (w * h * 4 * 1.34) / 1048576; });
  antes('texImage2D', (...a) => { if (a.length >= 9) m.texturasMB += (a[3] * a[4] * 4 * 1.34) / 1048576; });

  const ler = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function medido() {
    const inicio = performance.now();
    const caixa = ler.call(this);
    somar('leituras', 1);
    somar('leiturasMs', performance.now() - inicio);
    return caixa;
  };

  const pedir = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (fazer) => pedir((agora) => {
    if (window.travarQuadroMs) {
      const fim = performance.now() + window.travarQuadroMs;
      while (performance.now() < fim);
    }
    if (m.quadros.at(-1)?.agora !== agora) {
      m.quadros.push({ agora, desenhos: 0, triangulos: 0, dadosKB: 0, leituras: 0, leiturasMs: 0, cpuMs: 0 });
    }
    m.atual = m.quadros.at(-1);
    const inicio = performance.now();
    try { fazer(agora); } finally {
      m.atual.cpuMs += performance.now() - inicio;
      m.atual = null;
    }
  });
}

/** Prepara a página antes de abrir. `aparelho` finge rede, memória ou falta de WebGL 2. */
export async function prepararMedida(page, aparelho = {}) {
  await page.addInitScript(instrumentar);
  await page.addInitScript((a) => {
    const fingir = (alvo, nome, valor) => Object.defineProperty(alvo, nome, { get: () => valor, configurable: true });
    if (a.memoria) fingir(Navigator.prototype, 'deviceMemory', a.memoria);
    if (a.rede || a.economia) {
      fingir(Navigator.prototype, 'connection', { effectiveType: a.rede ?? '4g', saveData: a.economia ?? false });
    }
    if (a.semWebGL2) {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function semWebGL2(tipo, ...resto) {
        return tipo === 'webgl2' ? null : original.call(this, tipo, ...resto);
      };
    }
  }, aparelho);
}

export const situacao = (page) => page.evaluate(() => {
  const { cena } = window.utopia;
  return cena && { situacao: cena.situacao, motivo: cena.motivo };
});

export async function esperarCena(page) {
  await expect.poll(() => situacao(page), { timeout: 15000 }).toEqual({ situacao: 'ativa', motivo: undefined });
}

export async function esperarParada(page, motivo, timeout = 15000) {
  await expect.poll(() => situacao(page), { timeout }).toEqual({ situacao: 'parada', motivo });
}

/** A página ficou inteira com a imagem parada: sem tela 3D, logo e balões à vista. O botão de pausa fica enquanto as palavras giram. */
export async function conferirImagemParada(page, { semMovimento = false, descansando = false } = {}) {
  if (descansando) await expect(page.locator('#cena')).toHaveCSS('opacity', '0');
  else await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('#pausa')).toHaveCount(semMovimento ? 0 : 1);
  await expect(page.locator('html')).not.toHaveClass(/tem3d/);
  await expect(page.locator('#alvo-abertura .marca')).toHaveCSS('opacity', '1');
  await expect(page.locator('.balao--entra')).toHaveCSS('opacity', '1');
  await expect(page.locator('#cta-abertura')).toBeVisible();
}

export function ouvirErros(page) {
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (c) => c.type() === 'error' && erros.push(c.text()));
  return erros;
}

export const rolarPara = (page, topo) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), topo);

/** Quadros pedidos e desenhos feitos durante `ms`. */
export async function contarQuadros(page, ms) {
  const inicio = await page.evaluate(() => window.medida3d.quadros.length);
  await page.waitForTimeout(ms);
  return page.evaluate((i) => {
    const novos = window.medida3d.quadros.slice(i);
    return { quadros: novos.length, desenhados: novos.filter((q) => q.desenhos > 0).length };
  }, inicio);
}
