// Tom e borda de cada ponto, juntos em quatro bytes: os dois vão de -1 a 1 e mudam em todo quadro da entrada e do fecho.
const CHEIO = 32767;

export const porFace = (face, o, tom, junto) => {
  face[o * 2] = Math.round(tom * CHEIO);
  face[o * 2 + 1] = Math.round(junto * CHEIO);
};

/** Cor cheia e nenhuma borda: o corpo da cobra. */
export function limparFace(face) {
  for (let o = 0; o < face.length / 2; o += 1) porFace(face, o, 1, 0);
  return face;
}

export const criarFace = (pontos) => limparFace(new Int16Array(pontos * 2));
