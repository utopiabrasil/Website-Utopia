// Decisões da cena 3D, sem navegador: tudo aqui é função pura ou contador, testado em tests/unit/cena.test.mjs.
// Números: docs/specs/2026-12-23-u008-limites-3d.md e 2026-12-23-u009-limites-cobra.md.
const LARGURA_COMPUTADOR = 900;
const MEMORIA_MINIMA_GB = 4;
const RESPIRO_MS = 4000;
const REDES_LENTAS = ['slow-2g', '2g', '3g'];
const PIXELS = { celular: 1.2e6, computador: 3e6, reduzido: 8e5 };
const ULTIMO_NIVEL = 1;

export const limita = (v) => Math.min(1, Math.max(0, v));
export const ehCelular = (largura) => largura < LARGURA_COMPUTADOR;

/** Motivo conhecido antes de baixar a cena, ou null. Navegador que não informa rede ou memória segue. */
export function motivoParaFicarParada({ reduzido, economia, rede, memoria }) {
  if (reduzido) return 'movimento-reduzido';
  if (economia) return 'economia-de-dados';
  if (REDES_LENTAS.includes(rede)) return 'rede-lenta';
  if (memoria < MEMORIA_MINIMA_GB) return 'pouca-memoria';
  return null;
}

/** Densidade da tela 3D. O limite é por pixels: uma tela grande passa do teto mesmo com densidade 1. */
export function tetoDeDensidade({ largura, altura, dpr, nivel }) {
  const celular = ehCelular(largura);
  const cheio = celular ? PIXELS.celular : PIXELS.computador;
  const pixels = nivel > 0 ? PIXELS.reduzido : cheio;
  return Math.min(dpr, celular ? 1.5 : 2, Math.sqrt(pixels / (largura * altura)));
}

/** Soma só tempo de desenho. `registrar` devolve true quando a janela fecha lenta. */
export function criarMedidor({ limiteMs = 40, janelaMs = 2000, aquecimentoMs = 1000 } = {}) {
  let aquecido = 0;
  let soma = 0;
  let quadros = 0;
  return {
    registrar(ms) {
      if (aquecido < aquecimentoMs) {
        aquecido += ms;
        return false;
      }
      soma += ms;
      quadros += 1;
      if (soma < janelaMs) return false;
      const lento = soma / quadros > limiteMs;
      soma = 0;
      quadros = 0;
      if (lento) aquecido = 0;
      return lento;
    },
  };
}

/** Próximo degrau de qualidade, ou null para ficar com a imagem parada. */
export const proximoNivel = (nivel) => (nivel < ULTIMO_NIVEL ? nivel + 1 : null);

/** `emCena`: a abertura ou o logo do fim está na tela, com movimento próprio. Quanto desenhar agora: 'todos', 'metade' (30 por segundo) ou 'nenhum' (o laço para). */
export function ritmo({ oculta, mudou, pausado, foraDaTela, desdeRolagem, emCena, celular }) {
  if (oculta) return 'nenhum';
  if (mudou) return 'todos';
  if (pausado || foraDaTela) return 'nenhum';
  if (emCena) return celular ? 'metade' : 'todos';
  return desdeRolagem < RESPIRO_MS ? 'todos' : 'nenhum';
}
