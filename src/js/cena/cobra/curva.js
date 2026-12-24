// A curva mais curta entre dois lugares, cada um com a sua direção, sem dobrar mais que o raio dado (Dubins). Contas puras.
// Lugar: { x, y, g }, em pixels com y para baixo; g é a direção, em radianos.
const VOLTA = Math.PI * 2;
const giro = (a) => ((a % VOLTA) + VOLTA) % VOLTA;

/** As quatro combinações de arco, reta e arco: [sentido do primeiro, sentido do último, giro, reta, giro], em raios. */
function opcoes(a, b, d) {
  const [sa, ca, sb, cb, junto] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.cos(a - b)];
  const saida = [];
  const por = (quadrado, montar) => { if (quadrado >= 0) saida.push(montar(Math.sqrt(quadrado))); };
  por(2 + d * d - 2 * junto + 2 * d * (sa - sb), (p) => {
    const t = Math.atan2(cb - ca, d + sa - sb);
    return [1, 1, giro(t - a), p, giro(b - t)];
  });
  por(2 + d * d - 2 * junto + 2 * d * (sb - sa), (p) => {
    const t = Math.atan2(ca - cb, d - sa + sb);
    return [-1, -1, giro(a - t), p, giro(t - b)];
  });
  por(d * d - 2 + 2 * junto + 2 * d * (sa + sb), (p) => {
    const t = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, p);
    return [1, -1, giro(t - a), p, giro(t - b)];
  });
  por(d * d - 2 + 2 * junto - 2 * d * (sa + sb), (p) => {
    const t = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, p);
    return [-1, 1, giro(a - t), p, giro(b - t)];
  });
  return saida;
}

const arco = ({ x, y, g }, sentido, v, raio) => {
  const fim = g + (sentido * v) / raio;
  return {
    x: x + sentido * raio * (Math.sin(fim) - Math.sin(g)),
    y: y - sentido * raio * (Math.cos(fim) - Math.cos(g)),
    g: fim,
  };
};
const reta = ({ x, y, g }, v) => ({ x: x + Math.cos(g) * v, y: y + Math.sin(g) * v, g });

/** Pontos de `de` até `ate`, a cada `passo` pixels mais ou menos (o passo se ajusta para a conta fechar). O primeiro não vem. */
export function curvar(de, ate, raio, passo) {
  const [dx, dy] = [(ate.x - de.x) / raio, (ate.y - de.y) / raio];
  const rumo = Math.atan2(dy, dx);
  const tamanho = ([, , t, p, q]) => t + p + q;
  const [s1, s2, t, p, q] = opcoes(giro(de.g - rumo), giro(ate.g - rumo), Math.hypot(dx, dy))
    .reduce((a, b) => (tamanho(b) < tamanho(a) ? b : a));
  const [um, dois, total] = [t * raio, (t + p) * raio, (t + p + q) * raio];
  const fimDoArco = arco(de, s1, um, raio);
  const fimDaReta = reta(fimDoArco, dois - um);
  const n = Math.max(1, Math.round(total / passo));
  return Array.from({ length: n }, (_, i) => {
    const v = ((i + 1) / n) * total;
    if (v <= um) return arco(de, s1, v, raio);
    return v <= dois ? reta(fimDoArco, v - um) : arco(fimDaReta, s2, v - dois, raio);
  });
}
