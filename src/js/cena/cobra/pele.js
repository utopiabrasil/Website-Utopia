// Materiais da cobra: verniz verde no escuro e preto no claro. Apaga atrás de texto e some debaixo do bloco por onde mergulha.
import { Color, MeshPhysicalMaterial, Vector2, Vector3, Vector4 } from 'three';
import { CENTRO, CHANFRO } from './bloco.js';

export const MAX_CLAROS = 4;
export const MAX_TEXTOS = 12;

const caixas = (n) => ({ value: Array.from({ length: n }, () => new Vector4()) });

/** Uniformes preenchidos por luz.js a cada quadro, em pixels da tela: caixas são esquerda, topo, direita, base. */
export const criarUniformes = () => ({
  uTela: { value: new Vector2(1, 1) },
  uClaro: caixas(MAX_CLAROS),
  uTexto: caixas(MAX_TEXTOS),
  uTras: { value: new Vector4() },
  /** Escamas: quanto aparecem, o comprimento do corpo em grossuras e a grossura em unidades da cena. */
  uPele: { value: 1 },
  uCorpo: { value: 30 },
  uRelevo: { value: 0.1 },
  /** O logo do fim em movimento (logo-vivo.js): quanto as meias-luas andaram e a luz da borda (ângulo, força). */
  uDesliza: { value: 0 },
  uLuz: { value: new Vector2() },
  /** Para onde aponta a base do logo 3D; gira com ele (movimento.js). */
  uChao: { value: new Vector3(0, -1, 0) },
});

const COMUM = `
uniform vec2 uTela; uniform vec4 uClaro[${MAX_CLAROS}]; uniform vec4 uTexto[${MAX_TEXTOS}]; uniform vec4 uTras;
uniform vec3 uChao; uniform float uPele; uniform float uCorpo; uniform float uRelevo;
uniform vec2 uLuz;
varying float vTras; varying float vTom; varying float vJunto; varying vec4 vPele; varying vec2 vLugar;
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
bool escondida(vec2 px) { return vTras > 0.5 && dentro(uTras, px) > 0.5; }
`;

// A pele, ponto a ponto na tela, sem textura: escamas em losango, um desenho escuro nas costas e, num dos flancos,
// a barriga clara em placas atravessadas. `linha` conta grossuras do corpo desde o rabo; na cabeça vem pronta (negativa).
const ESCAMAS = `
  float pele = step(0.001, vPele.x) * vPele.x * uPele;
  float linha = vPele.y < 0.0 ? -vPele.y * 1.4 : vPele.y * uCorpo;
  float emVolta = atan(vPele.w, vPele.z);
  vec2 grade = vec2(linha * 2.3 + emVolta * 2.228, linha * 2.3 - emVolta * 2.228);
  vec2 casa = fract(grade) - 0.5;
  // De longe a grade viraria chiado: some antes disso.
  float nitido = 1.0 - smoothstep(0.16, 0.42, fwidth(linha) * 2.3);
  float sulco = smoothstep(0.34, 0.5, max(abs(casa.x), abs(casa.y)));
  float barriga = smoothstep(0.7, 0.84, cos(emVolta - 0.1)) * step(0.0, vPele.y);
  float placa = smoothstep(0.34, 0.5, abs(fract(linha * 2.3) - 0.5));
  float costas = abs(emVolta - 1.9) / 0.95 + abs(fract(linha * 0.55) - 0.5) * 1.9;
  float mancha = (1.0 - smoothstep(0.92, 1.04, costas)) * step(0.0, vPele.y);
  float aro = mancha * smoothstep(0.62, 0.74, costas);
  vec3 cor = diffuseColor.rgb;
  cor = mix(cor, mix(cor * 0.5, vec3(0.004, 0.035, 0.012), claro), mancha);
  cor = mix(cor, mix(vec3(0.32, 0.9, 0.3), vec3(0.012, 0.11, 0.04), claro), aro * mix(0.5, 0.75, claro));
  cor = mix(cor, mix(vec3(0.55, 0.95, 0.42), vec3(0.03, 0.15, 0.065), claro), barriga);
  // Na cabeça, lábios claros abaixo da linha da boca e um fio na sobrancelha: sem isso ela some contra o corpo.
  float naCabeca = step(vPele.y, -0.0001);
  float flanco = atan(vPele.w, abs(vPele.z));
  float labios = naCabeca * (1.0 - smoothstep(0.2, 0.3, abs(flanco + 0.46)));
  float fio = naCabeca * (1.0 - smoothstep(0.07, 0.17, abs(flanco - 0.74)));
  cor = mix(cor, mix(vec3(0.55, 0.95, 0.42), vec3(0.035, 0.19, 0.08), claro), labios);
  cor = mix(cor, mix(vec3(0.42, 0.95, 0.36), vec3(0.02, 0.17, 0.065), claro), fio);
  float fenda = mix(sulco, placa, barriga) * nitido;
  float miolo = (1.0 - 2.0 * dot(casa, casa)) * nitido * (1.0 - barriga);
  cor += vec3(0.0, 0.016, 0.006) * claro * max(miolo, 0.0);
  cor *= 1.0 - 0.45 * fenda * (1.0 - claro);
  diffuseColor.rgb = mix(diffuseColor.rgb, cor, pele);`;

// O relevo das escamas sai da inclinação da altura na tela; o verniz acompanha, senão o brilho continua liso.
const RELEVO = `
  float altura = mix((1.0 - 4.0 * casa.x * casa.x) * (1.0 - 4.0 * casa.y * casa.y), 1.0 - placa, barriga) * uRelevo * 0.016 * nitido * pele;
  vec3 passoX = dFdx(-vViewPosition), passoY = dFdy(-vViewPosition);
  vec3 r1 = cross(passoY, normal), r2 = cross(normal, passoX);
  float area = dot(passoX, r1);
  normal = normalize(abs(area) * normal - sign(area) * (dFdx(altura) * r1 + dFdy(altura) * r2));`;

// A luz que corre pela borda do logo do fim: o mesmo ponto nas duas meias-luas, que são uma o avesso da outra.
const LUZ = `
  if (uLuz.y > 0.0 && vPele.x == 0.0 && vPele.y > 0.5) {
    vec2 doMeio = (vLugar - vec2(-${CENTRO.toFixed(4)}, 0.5) * vPele.w) * vPele.w;
    float longe = mod(atan(doMeio.y, doMeio.x) - uLuz.x + 3.14159, 6.28318) - 3.14159;
    totalEmissiveRadiance += vec3(0.16, 0.85, 0.3) * exp(-longe * longe * 7.0) * vPele.z * uLuz.y;
  }`;

const COR = `#include <color_fragment>
  vec2 px = pixelDaTela();
  if (escondida(px)) discard;
  float claro = noClaro(px);
  float texto = 0.0;
  for (int i = 0; i < ${MAX_TEXTOS}; i++) texto = max(texto, perto(uTexto[i], px));
  diffuseColor.rgb = mix(uEscuro, uNoClaro, claro) * vTom;
  ${ESCAMAS}
  diffuseColor.a *= 1.0 - mix(0.86, 0.93, claro) * texto;`;

// A borda arredondada da base do logo, ponto a ponto na tela: nos anéis ela saía em dentes (U-011, 74ab0f7).
// O sinal de vJunto diz a meia-lua; 1 - |vJunto| é a distância até a base. Só na face: no avesso acendia pontos brancos.
const BORDA = `#include <normal_fragment_maps>
  float borda = max(0.0, 1.0 - (1.0 - abs(vJunto)) / ${CHANFRO});
  borda *= smoothstep(0.15, 0.5, normal.z);
  if (borda > 0.0) normal = normalize(mix(normal, uChao * sign(vJunto), borda));
  ${RELEVO}`;

const SOMBRA = `#include <color_fragment>
  vec2 px = pixelDaTela();
  if (escondida(px) || noClaro(px) < 0.5) discard;`;

function ajustarVertices(shader) {
  shader.vertexShader = `attribute float aTras; attribute vec2 aFace; attribute vec4 aPele; uniform float uDesliza;
varying float vTras; varying float vTom; varying float vJunto; varying vec4 vPele; varying vec2 vLugar;\n${
    shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vTras = aTras; vTom = aFace.x; vJunto = aFace.y; vPele = aPele; vLugar = position.xy;
if (aPele.x == 0.0 && aPele.y > 0.5) transformed.x += uDesliza * aPele.w;`)}`;
}

/** Dá a um material as duas cores da cobra: [no escuro, no claro]. */
export function pintar(material, uniformes, [escuro, claro]) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniformes, { uEscuro: { value: new Color(escuro) }, uNoClaro: { value: new Color(claro) } });
    ajustarVertices(shader);
    shader.fragmentShader = `${COMUM}uniform vec3 uEscuro; uniform vec3 uNoClaro;\n${shader.fragmentShader
      .replace('#include <color_fragment>', COR)
      .replace('#include <normal_fragment_maps>', BORDA)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
#ifdef USE_CLEARCOAT
  clearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.35 * pele));
#endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance *= (1.0 - claro) * (1.0 - texto) * mix(1.0, vTom * (1.0 - 0.55 * fenda) * (1.0 - 0.5 * mancha + 0.9 * barriga), pele);\n${LUZ}`)}`;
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
