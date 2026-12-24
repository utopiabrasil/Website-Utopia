// Contas da rolagem da home, sem navegador. Caixas vêm em pixels da tela: { topo, altura }.
import { ehCelular, limita } from '../cena/regras.js';

/** Quanto o bloco já chegou, de 0 a 1, com o topo indo de `de` até `ate` (fração da tela). O fim da página conta como chegada. */
export function chegada({ topo, alto, de, ate, falta }) {
  const alvo = Math.max(ate * alto, topo - falta);
  const p = limita((de * alto - topo) / Math.max(1, de * alto - alvo));
  return 1 - (1 - p) ** 2;
}

/** Passagem inteira pela tela: 0 entrando por baixo, 1 saindo por cima. */
export const passagem = ({ topo, altura, alto }) => limita((alto - topo) / (alto + altura));

/** Qual dos três exemplos da máquina presa aparece. */
export function exemploDaVez({ topo, altura, alto }) {
  return Math.min(2, Math.floor(limita(-topo / Math.max(1, altura - alto)) * 3));
}

/** Item em cima da linha de leitura (-1 antes do primeiro) e posição corrida na lista (2,5 = meio do terceiro). */
export function leitura(caixas, linha) {
  const ativa = caixas.findLastIndex(({ topo }) => topo < linha);
  if (ativa < 0) return { ativa, posicao: 0 };
  const { topo, altura } = caixas[ativa];
  return { ativa, posicao: ativa + limita((linha - topo) / Math.max(1, altura)) };
}

/** Altura da tela onde a lista é lida. Com palco preso no celular, a leitura desce para baixo dele. */
export function linhaDosServicos({ largura, alto, palco }) {
  if (!palco) return alto * 0.5;
  return ehCelular(largura) ? Math.min(alto * 0.86, palco + 64 + alto * 0.22) : alto * 0.62;
}

export function linhaDosPassos({ largura, alto, palco }) {
  if (!palco) return alto * 0.72;
  return ehCelular(largura) ? Math.min(alto * 0.84, palco + 104 + alto * 0.3) : alto * 0.58;
}
