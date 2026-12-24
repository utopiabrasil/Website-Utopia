// Materiais da cobra: verniz verde no escuro e preto no claro. Apaga atrás de texto e some debaixo do bloco por onde mergulha.
import { Color, MeshPhysicalMaterial, Vector2, Vector3, Vector4 } from 'three';
import { CHANFRO } from './bloco.js';

export const MAX_CLAROS = 4;
export const MAX_TEXTOS = 12;

const caixas = (n) => ({ value: Array.from({ length: n }, () => new Vector4()) });

/** Uniformes preenchidos por luz.js a cada quadro, em pixels da tela: caixas são esquerda, topo, direita, base. */
export const criarUniformes = () => ({
  uTela: { value: new Vector2(1, 1) },
  uClaro: caixas(MAX_CLAROS),
  uTexto: caixas(MAX_TEXTOS),
  uTras: { value: new Vector4() },
  /** Para onde aponta a base do logo 3D; gira com ele (movimento.js). */
  uChao: { value: new Vector3(0, -1, 0) },
});

const COMUM = `
uniform vec2 uTela; uniform vec4 uClaro[${MAX_CLAROS}]; uniform vec4 uTexto[${MAX_TEXTOS}]; uniform vec4 uTras;
uniform vec3 uChao;
varying float vCorte; varying float vTras; varying float vTom; varying float vJunto;
float dentro(vec4 r, vec2 p) { vec2 a = step(r.xy, p) * step(p, r.zw); return a.x * a.y; }
float perto(vec4 r, vec2 p) {
  if (r.z <= r.x) return 0.0;
  vec2 d = max(max(r.xy - p, p - r.zw), 0.0);
  return 1.0 - smoothstep(4.0, 34.0, length(d));
}
vec2 pixelDaTela() { return vec2(gl_FragCoord.x, uTela.y - gl_FragCoord.y) * uTela.x; }
float noClaro(vec2 px) {
  float claro = 0.0;
  for (int i = 0; i < ${MAX_CLAROS}; i++) claro = max(claro, dentro(uClaro[i], px));
  return claro;
}
bool escondida(vec2 px) { return vCorte < 0.0 || (vTras > 0.5 && dentro(uTras, px) > 0.5); }
`;

const COR = `#include <color_fragment>
  vec2 px = pixelDaTela();
  if (escondida(px)) discard;
  float claro = noClaro(px);
  float texto = 0.0;
  for (int i = 0; i < ${MAX_TEXTOS}; i++) texto = max(texto, perto(uTexto[i], px));
  diffuseColor.rgb = mix(uEscuro, uNoClaro, claro) * vTom;
  diffuseColor.a *= 1.0 - mix(0.86, 0.93, claro) * texto;`;

// A borda arredondada da base do logo, ponto a ponto na tela: nos anéis ela saía em dentes (U-011, 74ab0f7).
// O sinal de vJunto diz a meia-lua; 1 - |vJunto| é a distância até a base. Só na face: no avesso acendia pontos brancos.
const BORDA = `#include <normal_fragment_maps>
  float borda = max(0.0, 1.0 - (1.0 - abs(vJunto)) / ${CHANFRO});
  borda *= smoothstep(0.15, 0.5, normal.z);
  if (borda > 0.0) normal = normalize(mix(normal, uChao * sign(vJunto), borda));`;

const SOMBRA = `#include <color_fragment>
  vec2 px = pixelDaTela();
  if (escondida(px) || noClaro(px) < 0.5) discard;`;

function ajustarVertices(shader) {
  shader.vertexShader = `attribute float aCorte; attribute float aTras; attribute vec2 aFace;
varying float vCorte; varying float vTras; varying float vTom; varying float vJunto;\n${
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCorte = aCorte; vTras = aTras; vTom = aFace.x; vJunto = aFace.y;')}`;
}

/** Dá a um material as duas cores da cobra: [no escuro, no claro]. */
export function pintar(material, uniformes, [escuro, claro]) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniformes, { uEscuro: { value: new Color(escuro) }, uNoClaro: { value: new Color(claro) } });
    ajustarVertices(shader);
    shader.fragmentShader = `${COMUM}uniform vec3 uEscuro; uniform vec3 uNoClaro;\n${shader.fragmentShader
      .replace('#include <color_fragment>', COR)
      .replace('#include <normal_fragment_maps>', BORDA)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= (1.0 - claro) * (1.0 - texto);')}`;
  };
  material.customProgramCacheKey = () => 'cobra';
  return material;
}

/** Sombra curta, só sobre os blocos claros: mostra que ela está por cima deles. */
export function sombrear(material, uniformes) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniformes);
    ajustarVertices(shader);
    shader.fragmentShader = COMUM + shader.fragmentShader.replace('#include <color_fragment>', SOMBRA);
  };
  material.customProgramCacheKey = () => 'cobra-sombra';
  return material;
}

export const criarVerniz = (extra) => new MeshPhysicalMaterial({
  transparent: true, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.75, roughness: 0.42, metalness: 0.12, ...extra,
});
