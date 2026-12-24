// O que fica atrás da cobra: brilho verde na abertura e o contorno do logo que ela preenche nos passos do projeto.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import { limita } from '../regras.js';
import { suave } from './rolo.js';

const LADO = 128;
const CENTRO = 57.4 / 119.68;
const RETO = 5.27 / 119.68;

function criarBrilho() {
  const desenho = Object.assign(document.createElement('canvas'), { width: LADO, height: LADO });
  const tinta = desenho.getContext('2d');
  const mancha = tinta.createRadialGradient(LADO / 2, LADO / 2, 0, LADO / 2, LADO / 2, LADO / 2);
  mancha.addColorStop(0, 'rgba(0,255,65,1)');
  mancha.addColorStop(0.4, 'rgba(0,255,65,.55)');
  mancha.addColorStop(1, 'rgba(0,255,65,0)');
  tinta.fillStyle = mancha;
  tinta.fillRect(0, 0, LADO, LADO);
  const textura = new CanvasTexture(desenho);
  textura.colorSpace = SRGBColorSpace;
  const brilho = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false }));
  brilho.renderOrder = -2;
  return brilho;
}

function criarContorno() {
  const meia = Array.from({ length: 73 }, (_, i) => {
    const a = (i / 72) * Math.PI;
    return [-CENTRO + (a <= Math.PI / 2 ? RETO : -RETO) + Math.cos(a), Math.sin(a)];
  });
  const fechada = [...meia, meia[0]];
  const pontos = [1, -1].flatMap((lado) => fechada.slice(1)
    .flatMap(([x, y], i) => [fechada[i][0] * lado, fechada[i][1] * lado, 0, x * lado, y * lado, 0]));
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new BufferAttribute(new Float32Array(pontos), 3));
  return new LineSegments(geometria, new LineBasicMaterial({ color: 0x00ff41, transparent: true }));
}

export function criarFundo() {
  const brilho = criarBrilho();
  const contorno = criarContorno();
  return {
    objetos: [brilho, contorno],
    /** `entrada`: segundos desde o começo da entrada; o brilho acende com ela. `ponto(x, y)` leva pixels da tela para a cena. Devolve se algum dos dois aparece. */
    atualizar({ rota, rolagem, desloca, macio, entrada, altura, unidade: u, ponto }) {
      const { R, tw, heroi, roloObra, H } = rota;
      const forca = 1 - limita(rolagem / (H * 0.5));
      brilho.visible = forca > 0.01;
      if (brilho.visible) {
        const { x, y } = ponto(heroi.cx, heroi.cy - desloca);
        brilho.position.set(x, y, -R * 1.6 * u);
        brilho.scale.set(R * 5.4 * u, R * 4.2 * u, 1);
        brilho.material.opacity = 0.2 * forca * suave(limita((entrada - 0.3) / 1.1));
      }
      const yObra = roloObra ? roloObra.cy - desloca : Infinity;
      const pronto = roloObra ? limita((macio - roloObra.S0) / (roloObra.S1 - roloObra.S0)) : 1;
      contorno.visible = pronto < 0.98 && yObra - R < altura && yObra + R > 0;
      if (contorno.visible) {
        const { x, y } = ponto(roloObra.cx, yObra);
        contorno.position.set(x, y, -tw * u);
        contorno.scale.setScalar(R * u);
        contorno.material.opacity = 0.55 * (1 - limita((pronto - 0.8) / 0.18));
      }
      return brilho.visible || contorno.visible;
    },
  };
}
