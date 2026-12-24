const NUMERO = /\d+(?:[.,:/]\d+)*(?:\s?%|[x×](?![a-zà-ú]))?/giu;
export const NOME = 'Utopia Solutions';

export function numerosSemFonte(textos, permitidos) {
  const liberados = new Set(permitidos.map((item) => item.texto));
  const achados = textos.flatMap((texto) => texto.match(NUMERO) ?? []);
  return [...new Set(achados)].filter((numero) => !liberados.has(numero));
}

const contarNome = (texto) => texto.replace(/\s+/g, ' ').split(NOME).length - 1;

/** No corpo o nome completo cabe uma vez (linha legal); na descrição, nenhuma. */
export function problemasDoNome({ corpo, descricao }) {
  const noCorpo = contarNome(corpo);
  const naDescricao = contarNome(descricao);
  return [
    ...(noCorpo > 1 ? [`"${NOME}" aparece ${noCorpo} vezes no corpo`] : []),
    ...(naDescricao > 0 ? [`"${NOME}" aparece na descrição`] : []),
  ];
}

/** Página nova reprova; página antiga só entra no relatório. */
export function veredito(pagina, paginasNovas, problemas) {
  const obrigatorio = paginasNovas.includes(pagina);
  return { falha: obrigatorio && problemas.length > 0, relatorio: problemas };
}

/** União das páginas do build com os endereços que já existiam: nenhuma fica sem teste. */
export function paginasTestadas(chaves, enderecos) {
  const antigas = enderecos.filter((e) => e !== '/' && !e.includes('#'));
  return [...new Set([...chaves, ...antigas])];
}

export const novasDesconhecidas = (novas, chaves) => novas.filter((pagina) => !chaves.includes(pagina));

/** O Chrome só entende a propriedade sem prefixo; o minificador não pode apagá-la. Sem desfoque no CSS, nada a conferir. */
export function problemasDoDesfoque(css) {
  const semPrefixo = (css.match(/(?<![-\w])backdrop-filter:(?!none)[^;}]+/g) ?? []).length;
  const comPrefixo = (css.match(/-webkit-backdrop-filter:(?!none)[^;}]+/g) ?? []).length;
  if (semPrefixo === comPrefixo) return [];
  return [`backdrop-filter: ${semPrefixo} sem prefixo, ${comPrefixo} com`];
}

/** Limites do 3D (U-008 e U-009). KB = 1024 bytes comprimidos; imagem conta como é servida. */
export const LIMITES_3D = {
  celular: {
    peso: { primeira: 180, abertura3d: 350, total3d: 800, codigo3d: 180, pagina: 1300 },
    quadro: { triangulos: 30_000, desenhos: 25, dadosKB: 160, leituras: 6, leiturasMs: 1, cpuMs: 10 },
    texturasMB: 48, pixels: 1.2e6,
  },
  computador: {
    peso: { primeira: 180, abertura3d: 700, total3d: 1600, codigo3d: 180, pagina: 2100 },
    quadro: { triangulos: 60_000, desenhos: 40, dadosKB: 240, leituras: 6, leiturasMs: 1, cpuMs: 10 },
    texturasMB: 170, pixels: 3e6,
  },
};

/** Compara medida com limite, campo a campo. Medida que faltou também reprova. */
export function excessosDoQuadro(medida, limites) {
  return Object.entries(limites)
    .filter(([campo, limite]) => !(medida[campo] <= limite))
    .map(([campo, limite]) => `${campo} ${medida[campo] ?? 'sem medida'} (limite ${limite})`);
}
