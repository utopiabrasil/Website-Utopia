// As peças de retângulo arredondado na placa de vídeo (serviços e objetos da abertura). A forma é um uniforme: mudar de tamanho não reenvia vértice nenhum.
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshPhysicalMaterial, Vector4 } from 'three';
import { limita } from '../regras.js';
import { arranjo, PECAS } from './pecas.js';

const CORES = [0x00ff41, 0xd6dad6, 0x242824, 0x6c736c, 0x0b7a2c].map((c) => new Color(c));
const PONTOS_POR_CANTO = 9;
const CONTORNO = PONTOS_POR_CANTO * 4;
// Da frente para trás: quanto recua a borda, quanto recua a face, de que lado (z) e quanto a normal olha para o lado.
const ANEIS = [[1, 0, 1, 0], [0.3, 0.3, 1, 1], [0, 1, 1, 1], [0, 1, -1, 1], [0.3, 0.3, -1, 1], [1, 0, -1, 0]];
const MEIO = 2;

function criarIndices() {
  const frente = ANEIS.length * CONTORNO;
  const ultimo = (ANEIS.length - 1) * CONTORNO;
  const saida = [];
  for (let i = 0; i < CONTORNO; i += 1) {
    const j = (i + 1) % CONTORNO;
    saida.push(frente, i, j, frente + 1, ultimo + j, ultimo + i);
    for (let a = 0; a < ultimo; a += CONTORNO) {
      saida.push(a + i, a + CONTORNO + i, a + CONTORNO + j, a + i, a + CONTORNO + j, a + j);
    }
  }
  return saida;
}

/** Retângulo arredondado sem tamanho: cada vértice guarda de que canto é e em que ponto da borda está. */
function criarForma() {
  const [posicao, normal, borda] = [[], [], []];
  const cantos = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  ANEIS.forEach(([recuo, funda, face, lado], anel) => {
    cantos.forEach(([sx, sy], c) => {
      for (let i = 0; i < PONTOS_POR_CANTO; i += 1) {
        const t = (c + i / (PONTOS_POR_CANTO - 1)) * (Math.PI / 2);
        posicao.push(sx, sy, face);
        borda.push(Math.cos(t), Math.sin(t), recuo, funda);
        const frente = anel === 2 || anel === 3 ? 0 : face;
        const m = Math.hypot(lado, frente);
        normal.push((Math.cos(t) * lado) / m, (Math.sin(t) * lado) / m, frente / m);
      }
    });
  });
  posicao.push(0, 0, 1, 0, 0, -1);
  normal.push(0, 0, 1, 0, 0, -1);
  borda.push(0, 0, 0, 0, 0, 0, 0, 0);
  const forma = new BufferGeometry();
  forma.setAttribute('position', new BufferAttribute(new Float32Array(posicao), 3));
  forma.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  forma.setAttribute('aBorda', new BufferAttribute(new Float32Array(borda), 4));
  return forma.setIndex(criarIndices());
}

const MOLDE = `
float chanfro = min(min(0.06, uForma.w * 0.4), min(uForma.x, uForma.y) * 0.3);
vec2 lados = max(vec2(0.001), uForma.xy - 2.0 * chanfro * aBorda.z);
float raio = max(0.001, min(uForma.z - chanfro * aBorda.z, min(lados.x, lados.y) * 0.5));
vec3 transformed = vec3(position.xy * max(vec2(0.0), lados * 0.5 - raio) + aBorda.xy * raio,
  position.z * (uForma.w * 0.5 - chanfro * aBorda.w));`;

function criarMaterial() {
  const material = new MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.75, roughness: 0.4, metalness: 0.12 });
  const forma = new Vector4();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uForma = { value: forma };
    shader.vertexShader = `uniform vec4 uForma; attribute vec4 aBorda;\n${shader.vertexShader.replace('#include <begin_vertex>', MOLDE)}`;
  };
  material.customProgramCacheKey = () => 'peca';
  return { material, forma };
}

/** `quantas` peças que aceitam um arranjo (o formato de `trocar`, em pecas.js). */
export function criarPecas(quantas = PECAS) {
  const geometria = criarForma();
  const grupo = new Group();
  const pecas = Array.from({ length: quantas }, () => {
    const { material, forma } = criarMaterial();
    const malha = new Mesh(geometria, material);
    malha.frustumCulled = false;
    grupo.add(malha);
    return { malha, material, forma };
  });
  return {
    grupo,
    aplicar(lista) {
      lista.forEach((p, n) => {
        const { malha, material, forma } = pecas[n];
        malha.visible = p.l > 0.02 && p.a > 0.02;
        if (!malha.visible) return;
        malha.position.set(p.x, p.y, p.z);
        malha.rotation.set(p.rx, p.giro, p.rz);
        forma.set(p.l, p.a, p.r, p.d);
        const cor = material.color.copy(CORES[p.corDe]).lerp(CORES[p.corPara], p.k);
        material.emissive.setHex(0x00551a).multiplyScalar(limita((cor.g - cor.r - 0.3) * MEIO));
      });
    },
  };
}

export function criarServicos() {
  const { grupo, aplicar } = criarPecas();
  return {
    grupo,
    /** `t` vai de 0, antes do primeiro serviço, a 6. */
    arrumar(t) {
      aplicar(arranjo(t));
    },
  };
}
