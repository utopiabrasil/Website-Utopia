// O 3D interrompido no meio da montagem (U-020): sem erro solto, e a imagem parada fica. Aqui a placa de vídeo demora de propósito.
import { expect, test } from '@playwright/test';
import { conferirImagemParada, esperarParada, ouvirErros, prepararMedida } from './cena.mjs';

/** A montagem compila duas vezes: primeiro o reflexo do verniz, depois a cena inteira, já com o reflexo desenhado. */
const PARTES = ['reflexo', 'cena'];
const PAGINAS = ['/', '/pages/agentes-ia.html'];

/** A placa diz "ainda não" enquanto a parte escolhida compila; com o contexto perdido, responde a verdade. */
function segurarCompilacao(parte) {
  const COMPILOU = 0x91b1; // COMPLETION_STATUS_KHR
  const proto = WebGL2RenderingContext.prototype;
  const { getProgramParameter, drawElements, drawArrays } = proto;
  let desenhou = false;
  proto.drawElements = function anotado(...a) { desenhou = true; return drawElements.apply(this, a); };
  proto.drawArrays = function anotado(...a) { desenhou = true; return drawArrays.apply(this, a); };
  proto.getProgramParameter = function lento(programa, qual) {
    if (qual !== COMPILOU || desenhou !== (parte === 'cena') || this.isContextLost()) return getProgramParameter.call(this, programa, qual);
    window.compilando = this;
    return false;
  };
}

async function abrirCompilando(page, pagina, parte) {
  const erros = ouvirErros(page);
  await prepararMedida(page);
  await page.addInitScript(segurarCompilacao, parte);
  await page.goto(pagina);
  await page.waitForFunction(() => window.compilando, null, { timeout: 15000 });
  return erros;
}

async function conferirParada(page, pagina, opcoes) {
  await page.waitForTimeout(800);
  if (pagina === '/') await conferirImagemParada(page, opcoes);
  await expect(page.locator('#cena')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/tem3d/);
}

for (const pagina of PAGINAS) {
  for (const parte of PARTES) {
    test(`ligar movimento reduzido enquanto compila (${parte}) não deixa erro, em ${pagina}`, async ({ page }) => {
      const erros = await abrirCompilando(page, pagina, parte);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await esperarParada(page, 'movimento-reduzido');
      await conferirParada(page, pagina, { semMovimento: true });
      expect(erros).toEqual([]);
    });

    test(`contexto perdido enquanto compila (${parte}): a imagem parada fica, em ${pagina}`, async ({ page }) => {
      const erros = await abrirCompilando(page, pagina, parte);
      await page.evaluate(() => window.compilando.getExtension('WEBGL_lose_context').loseContext());
      await esperarParada(page, 'contexto-perdido');
      await conferirParada(page, pagina);
      expect(erros).toEqual([]);
    });
  }
}
