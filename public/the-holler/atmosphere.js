// Wet Asphalt & Mist Shader (GLSL / Three.js)
import * as T from './vendor/three.module.js';
const HOLLerShader = `// Procedural wet-asphalt reflection & mist tinting for @holler_night_horror
uniform float uTime;
uniform vec3 uFogColor;     // #5A6E6C (cold lamp mist)
uniform vec3 uAmberColor;   // #C98A4B (beam highlight)
uniform vec3 uBaseDark;     // #131716 (wet shadow)
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
vec3 applyHollerAtmosphere(vec2 uv, vec3 sceneColor, float depth) {
  float puddle = smoothstep(0.45, 0.72, valueNoise(uv * 14.0));
  float ripple = sin(uv.y * 90.0 + uTime * 3.0) * 0.5 + 0.5;
  vec3 wetSurface = mix(uBaseDark, sceneColor, 0.65);
  wetSurface += uAmberColor * puddle * ripple * 0.12;
  float fogFactor = 1.0 - exp(-depth * 0.08);
  float drift = valueNoise(uv * 4.0 + vec2(uTime * 0.03, -uTime * 0.015));
  return mix(wetSurface, uFogColor * (0.6 + 0.4 * drift), clamp(fogFactor, 0.0, 0.85));
}
`;
export function bindHollerAtmosphere(material){
  const uniforms={uTime:{value:0},uFogColor:{value:new T.Color('#5A6E6C')},uAmberColor:{value:new T.Color('#C98A4B')},uBaseDark:{value:new T.Color('#131716')}};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.fragmentShader=shader.fragmentShader.replace('void main() {', HOLLerShader+'\nvoid main() {').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = applyHollerAtmosphere(vMapUv / vec2(7.0, 11.0), gl_FragColor.rgb, max(vViewPosition.z, 0.0));\n#include <tonemapping_fragment>');
  };
  material.customProgramCacheKey=()=> 'holler-wet-asphalt-v1';
  material.needsUpdate=true;
  return (time)=>uniforms.uTime.value=time;
}
