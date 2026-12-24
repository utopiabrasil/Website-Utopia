// Corte do corpo: quase redondo, um pouco mais cheio dos lados.
export const LADOS = 20;
/** Altura do corpo em relação à largura. */
export const ACHATA = 0.76;

const potencia = (v, e) => Math.sign(v) * Math.abs(v) ** e;

/** Por lado: ponto (x, y), normal (nx, ny) do corte cheio e normal pronta (cx, cy) do corpo achatado, de tamanho 1. */
export const SECAO = Array.from({ length: LADOS }, (_, i) => {
  const a = (i / LADOS) * Math.PI * 2;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [nx, ny] = [potencia(c, 1.14), potencia(s, 1.14)];
  const m = Math.hypot(nx * ACHATA, ny);
  return { x: potencia(c, 0.86), y: potencia(s, 0.86), nx, ny, cx: (nx * ACHATA) / m, cy: ny / m };
});
