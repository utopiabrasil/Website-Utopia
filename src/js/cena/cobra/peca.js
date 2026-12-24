// O logo 3D parado, em geometria limpa (U-011). O corpo em bloco é montado anel por anel e, de perto, a base mostra as emendas:
// enquanto nenhum sulco abriu, quem aparece é esta peça, na mesma forma, luz e cor. Em raios, a partir do meio do rolo, y para cima.
import { BufferAttribute, BufferGeometry } from 'three';
import { abaular, CENTRO, CHANFRO, FUNDO, RETO, TOM_LADO, tomDaFace } from './bloco.js';
import { criarFace, porFace } from './face.js';

const VOLTA = Math.PI * 2;

const dentroDaMeiaLua = (x, y) => {
  const dx = Math.max(0, Math.abs(x) - RETO);
  return y >= -0.5 && dx * dx + (y + 0.5) ** 2 <= 1;
};

/** Contorno da meia-lua visto do meio dela, com os dois cantos exatos. */
function contorno() {
  const cantos = [Math.atan2(-0.5, 1 + RETO), Math.atan2(-0.5, -1 - RETO)];
  const angulos = [...Array.from({ length: 160 }, (_, i) => -Math.PI + (i / 160) * VOLTA), ...cantos].sort((a, b) => a - b);
  return angulos.map((angulo) => {
    const [dx, dy] = [Math.cos(angulo), Math.sin(angulo)];
    let [a, b] = [0, 4];
    for (let i = 0; i < 26; i += 1) {
      const m = (a + b) / 2;
      if (dentroDaMeiaLua(dx * m, dy * m)) a = m;
      else b = m;
    }
    return [dx * a, dy * a];
  });
}

/** Da face da frente à de trás: [quanto recua da borda, profundidade], um quarto de círculo em cada. */
function perfilDaBorda(passos) {
  const frente = Array.from({ length: passos + 1 }, (_, i) => {
    const a = (i / passos) * (Math.PI / 2);
    return [CHANFRO * (1 - Math.sin(a)), FUNDO - CHANFRO + CHANFRO * Math.cos(a)];
  });
  return [...frente, ...[...frente].reverse().map(([folga, z]) => [folga, -z])];
}

function pontosDaMetade(metade, borda, perfil, passos) {
  const ponto = (x, y, z, tom, borda_ = 0) => ({ x: metade * (x - CENTRO), y: metade * (y + 0.5), z, tom, metade, luz: borda_ });
  const aneis = perfil.flatMap(([folga, z], anel) => borda.map(([bx, by]) => {
    const k = 1 - folga / Math.hypot(bx, by);
    const naLateral = anel === passos || anel === passos + 1;
    // Por onde a luz do fim corre: o chanfro da frente.
    const naBorda = anel < passos ? Math.sin((anel / passos) * Math.PI) : 0;
    return ponto(bx * k, by * k, z, naLateral ? TOM_LADO : tomDaFace(bx * k, by * k), naBorda);
  }));
  return [...aneis, ponto(0, 0, FUNDO, tomDaFace(0, 0)), ponto(0, 0, -FUNDO, tomDaFace(0, 0))];
}

function facesDaMetade(base, n, aneis) {
  const atras = base + (aneis - 1) * n;
  const tampa = base + aneis * n;
  const faces = [];
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    for (let a = 0; a < aneis - 1; a += 1) {
      const p = base + a * n;
      const q = p + n;
      faces.push(p + i, q + i, q + j, p + i, q + j, p + j);
    }
    faces.push(tampa, base + i, base + j, tampa + 1, atras + j, atras + i);
  }
  return faces;
}

export function pecaInteira(passos = 5) {
  const borda = contorno();
  const perfil = perfilDaBorda(passos);
  const metades = [1, -1].map((metade) => pontosDaMetade(metade, borda, perfil, passos));
  const pontos = metades.flat();
  const lista = (valores, itens) => new BufferAttribute(new Float32Array(valores), itens);
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', lista(pontos.flatMap(({ x, y, z }) => [x, y, z]), 3));
  geometria.setIndex(metades.flatMap((m, i) => facesDaMetade(i * m.length, borda.length, perfil.length)));
  geometria.computeVertexNormals();
  const { normal } = geometria.attributes;
  pontos.forEach(({ x, y, metade }, o) => {
    const n = abaular({ nx: normal.getX(o), ny: normal.getY(o), nz: normal.getZ(o) }, x + metade * CENTRO, y - metade * 0.5);
    normal.setXYZ(o, n.nx, n.ny, n.nz);
  });
  const face = criarFace(pontos.length);
  pontos.forEach(({ tom }, o) => porFace(face, o, tom, 0));
  geometria.setAttribute('aFace', new BufferAttribute(face, 2, true));
  geometria.setAttribute('aTras', lista(pontos.map(() => 0), 1));
  // O primeiro zero diz que não é pele de cobra; o um, que é a peça: com isso ela desliza e acende (pele.js).
  geometria.setAttribute('aPele', lista(pontos.flatMap(({ luz, metade }) => [0, 1, luz, metade]), 4));
  return geometria;
}
