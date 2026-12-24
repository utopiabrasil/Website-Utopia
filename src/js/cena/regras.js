// Decisões da cena 3D, sem navegador: tudo aqui é função pura ou contador, testado em tests/unit/cena.test.mjs.
// Números: docs/specs/2026-12-23-u008-limites-3d.md e 2026-12-23-u009-limites-cobra.md.
const LARGURA_COMPUTADOR = 900;
const MEMORIA_MINIMA_GB = 4;
const RESPIRO_MS = 4000;
const REDES_LENTAS = ['slow-2g', '2g'];
const RESPOSTA_LENTA_MS = 600;
const ESPERAS_MS = [4000, 8000, 16000, 32000, 32000, 32000, 32000, 32000];
const VOLTAS_MAXIMAS = 2;
const QUADRO_ALIVIADO_MS = 35;
const PIXELS = { celular: 1.2e6, computador: 3e6, reduzido: 8e5 };
const ULTIMO_NIVEL = 1;

export const limita = (v) => Math.min(1, Math.max(0, v));
export const ehCelular = (largura) => largura < LARGURA_COMPUTADOR;

/** Milissegundos da resposta mais rápida que veio da rede, ou null. Computador ocupado atrasa umas; rede ruim atrasa todas. */
export function melhorResposta(entradas) {
  const tempos = entradas
    .filter((e) => e.transferSize > 0 && e.requestStart > 0)
    .map((e) => e.responseStart - e.requestStart);
  return tempos.length ? Math.min(...tempos) : null;
}

/** O palpite do navegador (`rede`) cai com o computador ocupado: só vale se a página também demorou a responder. */
const redeLenta = (rede, respostaMs) => REDES_LENTAS.includes(rede) && respostaMs >= RESPOSTA_LENTA_MS;

/** Motivo conhecido antes de baixar a cena, ou null. Navegador que não informa rede ou memória segue. */
export function motivoParaFicarParada({ reduzido, economia, rede, respostaMs, memoria }) {
  if (reduzido) return 'movimento-reduzido';
  if (economia) return 'economia-de-dados';
  if (redeLenta(rede, respostaMs)) return 'rede-lenta';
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

/** Depois do quadro lento: quanto esperar até olhar de novo, e se já dá para voltar. */
export function criarVoltas() {
  let olhadas = 0;
  let voltas = 0;
  return {
    /** Milissegundos até a próxima olhada, ou null para desistir. */
    espera() {
      if (voltas >= VOLTAS_MAXIMAS || olhadas >= ESPERAS_MS.length) return null;
      olhadas += 1;
      return ESPERAS_MS[olhadas - 1];
    },
    /** `quadros` vazios contados em `ms`. Se até eles demoram, o computador segue ocupado. */
    aliviou(ms, quadros) {
      const sim = ms / quadros <= QUADRO_ALIVIADO_MS;
      if (sim) voltas += 1;
      return sim;
    },
  };
}

/** Próximo degrau de qualidade, ou null para dar um descanso. */
export const proximoNivel = (nivel) => (nivel < ULTIMO_NIVEL ? nivel + 1 : null);

/** `emCena`: a abertura ou o logo do fim está na tela, com movimento próprio. Quanto desenhar agora: 'todos', 'metade' (30 por segundo) ou 'nenhum' (o laço para). */
export function ritmo({ oculta, mudou, pausado, foraDaTela, desdeRolagem, emCena, celular }) {
  if (oculta) return 'nenhum';
  if (mudou) return 'todos';
  if (pausado || foraDaTela) return 'nenhum';
  if (emCena) return celular ? 'metade' : 'todos';
  return desdeRolagem < RESPIRO_MS ? 'todos' : 'nenhum';
}
