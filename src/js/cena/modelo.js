// PROVISÓRIO: o símbolo da Utopia, simples, só para provar o motor. O objeto do Designer entra no lugar deste arquivo.
// Contrato: ./CONTRATO.md. O motor (cena.js e laco.js) não muda quando o objeto muda.
import {
  AmbientLight, Color, DirectionalLight, ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, Shape,
} from 'three';
import { limita } from './regras.js';

// Medidas do logo oficial, com o raio valendo 1 (plano U-005, seção 2).
const RETO = 5.27 / 59.84;
const CENTRO = 57.4 / 59.84 / 2;
const LARGURA = 182.3 / 59.84;
const FUNDURA = 0.5;
const CHEGA_EM = 0.85;
const suave = (k) => k * k * (3 - 2 * k);

function meiaLua() {
  const forma = new Shape();
  forma.moveTo(-1 - RETO / 2, 0);
  forma.lineTo(1 + RETO / 2, 0);
  forma.absarc(RETO / 2, 0, 1, 0, Math.PI / 2);
  forma.absarc(-RETO / 2, 0, 1, Math.PI / 2, Math.PI);
  const geometria = new ExtrudeGeometry(forma, {
    depth: FUNDURA, curveSegments: 32, bevelThickness: 0.06, bevelSize: 0.06, bevelOffset: -0.06, bevelSegments: 4,
  });
  return geometria.translate(0, 0, -FUNDURA / 2);
}

function montarSimbolo(geometria, material) {
  const grupo = new Group();
  const cima = new Mesh(geometria, material);
  const baixo = new Mesh(geometria, material);
  cima.position.x = -CENTRO;
  baixo.position.x = CENTRO;
  baixo.rotation.z = Math.PI;
  grupo.add(cima, baixo);
  return grupo;
}

function luzes() {
  const principal = new DirectionalLight(0xffffff, 2.2);
  principal.position.set(-4, 5, 6);
  const contra = new DirectionalLight(0xbfffd0, 1.4);
  contra.position.set(6, -2, 3);
  return [new AmbientLight(0xffffff, 1.1), principal, contra];
}

/** Centro e tamanho, em pixels da tela, que o símbolo ocupa dentro de uma caixa. */
const lugar = (caixa) => ({
  x: caixa.esquerda + caixa.largura / 2,
  y: caixa.topo + caixa.altura / 2,
  raio: Math.min(caixa.largura / (LARGURA + 0.25), caixa.altura / 2.5),
});

const entre = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, raio: a.raio + (b.raio - a.raio) * k });

export function criarModelo({ cena, medidas }) {
  const alvos = ['#alvo-abertura', '#alvo-maquina'].map((s) => document.querySelector(s));
  alvos.forEach(medidas.registrar);
  const geometria = meiaLua();
  const material = new MeshPhysicalMaterial({ color: new Color(0x00ff41), roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.12 });
  const simbolo = montarSimbolo(geometria, material);
  cena.add(simbolo, ...luzes());

  return {
    atualiza({ caixa, ponto, unidade, altura, rolagem, tempo }) {
      const [saida, chegada] = alvos.map((el) => lugar(caixa(el)));
      // Chega quando o lugar da máquina ainda está entrando na tela: parado no meio do caminho, cobriria o título.
      const fim = chegada.y + rolagem - altura * CHEGA_EM;
      const ida = suave(limita(rolagem / Math.max(1, fim)));
      const aqui = entre(saida, chegada, ida);
      const alcance = aqui.raio * LARGURA;
      if (aqui.y + alcance < 0 || aqui.y - alcance > altura) return false;
      const { x, y } = ponto(aqui.x, aqui.y);
      const respiro = Math.sin(tempo / 1400);
      simbolo.position.set(x, y, 0);
      simbolo.rotation.set(0.12 + respiro * 0.04, -0.3 + respiro * 0.12 + ida * Math.PI * 2, 0);
      simbolo.scale.setScalar(aqui.raio * unidade);
      return true;
    },
    qualidade(nivel) {
      material.clearcoat = nivel > 0 ? 0 : 1;
      material.needsUpdate = true;
    },
    soltar() {
      geometria.dispose();
      material.dispose();
    },
  };
}
