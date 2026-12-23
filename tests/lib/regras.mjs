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
