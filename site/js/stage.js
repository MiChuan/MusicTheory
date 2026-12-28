import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const NEON = 0x5cff9b;
export const ICE = 0xa9e9ff;
export const WARM = 0xf2f7f5;
export const DEEP = 0x04060a;

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1920, 1080) },
    uScan: { value: 1 },
    uGrain: { value: 0.055 },
    uVig: { value: 0.85 },
    uFade: { value: 1 },
    uChroma: { value: 1 }
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
  `,
  fragmentShader: /* glsl */`
    precision highp float;
    uniform sampler2D tDiffuse;
    uniform float uTime, uScan, uGrain, uVig, uFade, uChroma;
    uniform vec2 uRes;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv;
      vec2 d = uv - 0.5;
      float r2 = dot(d, d);
      float ca = uChroma * (0.0006 + r2 * 0.0030);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + d * ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - d * ca).b;
      // fine scanlines
      float sl = 0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159 * 0.6667);
      col *= 1.0 - uScan * 0.085 * sl;
      // slow travelling scan bar
      float by = fract(uTime * 0.055);
      float bar = exp(-pow((uv.y - by) * 9.0, 2.0));
      col += vec3(0.36, 1.0, 0.61) * bar * 0.035 * uScan;
      // vignette
      col *= 1.0 - uVig * smoothstep(0.18, 0.95, r2 * 1.55);
      // grain
      float g = hash(gl_FragCoord.xy * 0.7 + vec2(uTime * 60.0, uTime * 31.0)) - 0.5;
      col += g * uGrain * 0.5;
      // gentle contrast curve
      col = (col - 0.5) * 1.04 + 0.5;
      col *= uFade;
      col += (hash(gl_FragCoord.xy + 3.0) - 0.5) / 255.0;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `
};

const GroundShader = {
  vertexShader: /* glsl */`
    varying vec3 vW;
    void main(){
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vW = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */`
    precision highp float;
    varying vec3 vW;
    uniform float uTime;
    uniform vec3 uNeon;
    float gridLine(vec2 p, float s, float w){
      vec2 q = p / s;
      vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q);
      return 1.0 - min(min(g.x, g.y) / w, 1.0);
    }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    void main(){
      vec2 p = vW.xz;
      float dist = length(vW - cameraPosition);
      float fade = 1.0 - smoothstep(8.0, 64.0, dist);
      float g1 = gridLine(p, 1.0, 1.3);
      float g2 = gridLine(p, 4.0, 1.8);
      float ice = noise(p * 0.11) * 0.55 + noise(p * 0.47) * 0.25 + noise(p * 1.7) * 0.12;
      vec3 col = vec3(0.005, 0.009, 0.014);
      col += vec3(0.030, 0.070, 0.090) * ice;
      col += uNeon * (g1 * 0.075 + g2 * 0.20) * fade;
      col += uNeon * 0.045 * pow(max(0.0, 1.0 - dist / 26.0), 3.0);
      vec3 haze = vec3(0.008, 0.013, 0.021);
      col = mix(col, haze, smoothstep(18.0, 70.0, dist));
      gl_FragColor = vec4(col, 1.0);
    }
  `
};

export function createStage(canvas, fixed) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(DEEP);
  scene.fog = new THREE.FogExp2(DEEP, 0.022);

  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 500);
  camera.position.set(0, 1.5, 9.6);
  camera.lookAt(0, 0.7, 0);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uNeon: { value: new THREE.Color(NEON) } },
      vertexShader: GroundShader.vertexShader,
      fragmentShader: GroundShader.fragmentShader
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  scene.add(ground);

  // starfield dome (code generated, no texture)
  const starCount = 1100;
  const sp = new Float32Array(starCount * 3);
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < starCount; i++) {
    const th = rnd() * Math.PI * 2;
    const ph = Math.acos(rnd() * 0.95);
    const r = 90 + rnd() * 90;
    sp[i * 3] = r * Math.sin(ph) * Math.cos(th);
    sp[i * 3 + 1] = Math.abs(r * Math.cos(ph)) + 1.5;
    sp[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: 0x9fd0ff, size: 0.55, sizeAttenuation: true, transparent: true, opacity: 0.75,
    depthWrite: false, fog: false
  }));
  scene.add(stars);

  const w = fixed.w;
  const h = fixed.h;
  renderer.setSize(w, h, false);

  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.setSize(w, h);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.82, 0.7, 0.22);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const finalPass = new ShaderPass(FinalShader);
  finalPass.uniforms.uRes.value.set(w, h);
  composer.addPass(finalPass);

  return { renderer, scene, camera, ground, stars, composer, bloom, finalPass, w, h };
}
