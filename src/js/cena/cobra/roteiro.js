// As caixas da página viram o roteiro da cobra: por onde passa e em que rolagem. Contas puras; quem lê a página é pagina.js.
import { montarCaminho } from './caminho.js';
import { GROSSURA } from './rolo.js';

const mistura = (a, b, k) => a + (b - a) * k;

/** Enquanto um bloco está preso na tela, o caminho também para: anda junto com a página. */
const criarDesloca = (prisoes) => (S) => prisoes.reduce((t, [a, b]) => t - Math.min(Math.max(S - a, 0), b - a), S);

export function criarCaneta({ W, H, R, tw, desloca }) {
  const itens = [];
  return {
    itens, W, H, R, tw, desloca, fora: 4 * tw,
    /** Ponto preso na página, visto quando a rolagem está em S. */
    na: (S, x, y, extra) => itens.push({ S, x, y: desloca(S) + (y - S), z: 0, onda: 1, ...extra }),
    /** Ponto na tela, visto quando a rolagem está em S. */
    em: (S, x, y, extra) => itens.push({ S, x, y: desloca(S) + y, z: 0, onda: 1, ...extra }),
    /** Rolagem em que a altura y da página está na fração `onde` da tela. */
    ver: (y, onde = 0.6) => y - H * onde,
  };
}

/** Enrolada no lugar do símbolo, e sai pela direita. */
function abertura({ itens, na, desloca, W, H, R, tw, fora }, { abre }) {
  const y = abre.cy;
  itens.push({ rolo: true, S1: H * 0.04, cx: abre.cx, cy: desloca(0) + y });
  na(H * 0.16, abre.cx - R * 1.25, y + R * 0.75, { z: R * 0.45, onda: 0 });
  na(H * 0.32, abre.cx - R * 0.1, y + R * 1.6, { z: R * 0.2, onda: 0.4 });
  na(H * 0.55, Math.min(W - tw, abre.cx + R * 1.3), y + R * 2.2);
  na(H * 0.75, W + fora, y + R * 2.4);
}

/** Entra mensagem de um lado, sai resultado do outro. */
function maquina({ em, W, H, fora }, { msg, saida, alvo, movel }, [p0, p1]) {
  const meio = alvo.y + alvo.h / 2;
  const f = alvo.h / 2;
  const q = (k) => p0 + (p1 - p0) * k;
  em(p0 - H * 0.12, W + fora, meio - f * 0.3);
  em(q(0.04), alvo.cx + alvo.w * 0.2, meio - f * 0.45);
  em(q(0.12), alvo.cx - alvo.w * 0.25, meio + f * 0.3);
  em(q(0.2), msg.cx, msg.cy, { onda: 0.4 });
  em(q(0.3), -fora, msg.cy + f * 0.5);
  em(q(0.36), -fora, saida.cy + f * 0.2);
  em(q(0.44), alvo.cx - alvo.w * 0.3, meio - f * 0.2);
  em(q(0.52), alvo.cx + alvo.w * 0.2, meio + f * 0.35);
  em(q(0.6), saida.cx, saida.cy, { onda: 0.4 });
  em(q(0.68), W + fora, saida.cy - f * 0.4);
  em(q(0.73), W + fora, meio + f * 0.4);
  em(q(0.82), alvo.cx + alvo.w * 0.22, meio - f * 0.35);
  em(q(0.91), alvo.cx - alvo.w * 0.22, meio + f * 0.15);
  em(q(1), movel ? -fora : alvo.x - alvo.w * 0.4, meio - f * 0.3);
}

/** Preta sobre o verde. */
function quemSomos({ na, ver, fora }, { quem, alvoQuem: a }) {
  na(ver(quem.y, 0.45), -fora, quem.y + quem.h * 0.25);
  na(ver(a.cy, 0.72), a.x + a.w * 0.16, a.cy + a.h * 0.16);
  na(ver(a.cy, 0.62), a.x + a.w * 0.5, a.cy - a.h * 0.18);
  na(ver(a.cy, 0.52), a.x + a.w * 0.86, a.cy + a.h * 0.14);
}

/** Mergulha por baixo do papel e leva o pedido de cena em cena. */
function butequim({ na, ver, W, tw }, { bq, cenas, movel }) {
  na(ver(bq.y, 0.82), W * 0.84, bq.y - tw * 3);
  na(ver(bq.y, 0.6), W * 0.9, bq.y + tw * 3.2, { tras: 1 });
  cenas.forEach((c, i) => {
    const lado = c.cx > W / 2 ? 1 : -1;
    if (movel) {
      const borda = lado > 0 ? W - tw * 0.8 : tw * 0.8;
      na(ver(c.y, 0.7), W - borda, c.y + tw * 1.5);
      na(ver(c.cy, 0.62), c.cx, c.cy, { onda: 0.3 });
      na(ver(c.y + c.h, 0.62), borda, c.y + c.h + tw * 0.6);
      return;
    }
    const beira = lado > 0 ? c.x : c.x + c.w;
    na(ver(c.cy, 0.82), c.cx + lado * c.w * 0.3, c.y - tw * 0.6);
    na(ver(c.cy, 0.62), c.cx, c.cy, { onda: 0.3 });
    na(ver(c.cy, 0.42), beira - lado * tw * 2.4, c.y + c.h - tw);
    if (i < cenas.length - 1) na(ver(c.cy, 0.28), W / 2, c.y + c.h + tw * 1.6);
  });
}

/** Colibri: por trás da conversa, e sai. Clientes: volta atravessando o topo do campo verde. */
function colibriEClientes({ na, ver, W, tw, fora }, { conversa: c, clientes, movel }) {
  na(ver(c.y, 0.8), movel ? -fora : c.x - c.w * 0.6, c.y - tw * 2);
  na(ver(c.cy, 0.62), c.cx, c.cy, { onda: 0.3 });
  na(ver(c.y + c.h, 0.62), W + fora, c.y + c.h - tw);
  na(ver(clientes.y, 1), W + fora, clientes.y - tw * 4);
  na(ver(clientes.y, 0.8), W * 0.78, clientes.y + tw * 1.1);
  na(ver(clientes.y, 0.62), W * 0.42, clientes.y + tw * 0.9);
  na(ver(clientes.y, 0.45), -fora, clientes.y + tw * 1.4);
}

/** Como um projeto anda: o rolo se desenha enquanto os passos passam. */
function projeto({ itens, em, desloca, H, R, fora }, { obra }) {
  if (!obra) return null;
  em(obra.de - H * 0.36, -fora, obra.y - R * 1.2);
  em(obra.de - H * 0.18, obra.x + R * 0.6, obra.y - R * 1.5, { z: R * 0.4, onda: 0 });
  const rolo = { rolo: true, S0: obra.de - H * 0.04, S1: mistura(obra.de, obra.ate, 0.86), cx: obra.x, cy: desloca(obra.de) + obra.y };
  itens.push(rolo);
  em(obra.ate + H * 0.06, obra.x - R * 1.4, obra.y + R * 0.9, { z: R * 0.45, onda: 0 });
  em(obra.ate + H * 0.14, -fora, obra.y + R * 1.6);
  return rolo;
}

/** Chamada final: fecha o símbolo antes do fim da página. */
export function chamada({ itens, na, desloca, H, R, fora }, { fecha, pagina }) {
  const S1 = Math.min(pagina - H - 2, fecha.cy - H * 0.42);
  const S0 = Math.min(S1 - H * 0.45, fecha.cy - H * 1.15);
  na(S0 - H * 0.2, -fora, fecha.cy - R * 2.2);
  na(S0, fecha.cx + R * 0.5, fecha.cy - R * 1.6, { z: R * 0.4, onda: 0 });
  const rolo = { rolo: true, S0: S0 + 1, S1, cx: fecha.cx, cy: desloca(S1) + (fecha.cy - S1) };
  itens.push(rolo);
  return rolo;
}

/** Largura de cada caixa do logo, em raios da meia-lua. */
export const LARGURA = { abre: 2.9592, fecha: 3.1 };

/** A cobra tem o tamanho do logo da página: `abre` é a marca da abertura e `fecha`, o logo da chamada. */
const raioDoLogo = ({ abre, fecha, obra }) => Math.min(
  abre.w / LARGURA.abre, fecha.w / LARGURA.fecha, ...(obra ? [obra.w / 3.3, obra.h / 2.3] : []),
);

/** `p` são as caixas lidas por pagina.js. Devolve tudo o que o quadro precisa para saber onde a cobra está. */
export function montarRota(p) {
  const presaMaquina = [p.maquina.y, p.maquina.y + Math.max(0, p.maquina.h - p.presoAlto)];
  const desloca = criarDesloca([presaMaquina, ...(p.obra ? [[p.obra.de, p.obra.ate]] : [])]);
  const R = raioDoLogo(p);
  const tw = R * GROSSURA;
  const caneta = criarCaneta({ W: p.W, H: p.H, R, tw, desloca });
  abertura(caneta, p);
  maquina(caneta, p, presaMaquina);
  quemSomos(caneta, p);
  butequim(caneta, p);
  colibriEClientes(caneta, p);
  const roloObra = projeto(caneta, p);
  const roloFim = chamada(caneta, p);
  return { ...montarCaminho(caneta.itens, R, tw), desloca, R, tw, H: p.H, heroi: caneta.itens[0], roloObra, roloFim };
}
