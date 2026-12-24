// Corte do corpo: entre o círculo e o quadrado arredondado, como a borda chanfrada do logo.
export const LADOS = 20;
/** Altura do corpo em relação à largura. */
export const ACHATA = 0.72;

const potencia = (v, e) => Math.sign(v) * Math.abs(v) ** e;

/** Por lado: ponto (x, y), normal (nx, ny) do corte cheio e normal pronta (cx, cy) do corpo achatado, de tamanho 1. */
export const SECAO = Array.from({ length: LADOS }, (_, i) => {
  const a = (i / LADOS) * Math.PI * 2;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [nx, ny] = [potencia(c, 1.28), potencia(s, 1.28)];
  const m = Math.hypot(nx * ACHATA, ny);
  return { x: potencia(c, 0.72), y: potencia(s, 0.72), nx, ny, cx: (nx * ACHATA) / m, cy: ny / m };
});
