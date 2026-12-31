// site/shared/stage3.js
// Shared post-processing stage for chapter 03 (sunset coast): bloom + warm grade + grain + vignette.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1920, 1080) },
    uGrain: { value: 0.045 },
    uVig: { value: 0.30 },
    uFade: { value: 1 },
    uScan: { value: 0.14 },
    uWarm: { value: 1.0 }
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */`
    precision highp float;
    uniform sampler2D tDiffuse;
    uniform float uTime, uGrain, uVig, uFade, uScan, uWarm;
    uniform vec2 uRes;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    void main(){
      vec2 uv = vUv;
      vec2 d = uv - 0.5;
      float r2 = dot(d, d);
      float ca = 0.00030 + r2 * 0.0014;
      vec3 col;
      col.r = texture2D(tDiffuse, uv + d * ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - d * ca).b;
      // warm sunset grade: amber highlights, slightly lifted warm shadows
      col = mix(col, col * vec3(1.045, 1.0, 0.935), 0.9 * uWarm);
      col += vec3(0.010, 0.005, 0.0) * (1.0 - smoothstep(0.0, 0.5, dot(col, vec3(0.33)))) * uWarm;
      // faint horizontal scan pattern (series DNA, very light)
      float sl = 0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159265 * 0.5);
      col *= 1.0 - uScan * 0.035 * sl;
      // vignette
      col *= 1.0 - uVig * smoothstep(0.20, 0.95, r2 * 1.55);
      // film grain
      float g = hash(gl_FragCoord.xy * 0.71 + vec2(uTime * 61.0, uTime * 37.0)) - 0.5;
      col += g * uGrain * 0.5 * (1.0 - 0.45 * dot(col, vec3(0.33)));
      col *= uFade;
      col += (hash(gl_FragCoord.xy + 5.0) - 0.5) / 255.0;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `
};

export function createStage3(canvas, fixed) {
  const w = fixed.w;
  const h = fixed.h;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 1200);
  camera.position.set(0, 3.2, 15);
  camera.lookAt(0, 0.0, -5);

  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.setSize(w, h);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.42, 0.58, 0.92);
  if (new URLSearchParams(location.search).has('nobloom')) bloom.enabled = false;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const finalPass = new ShaderPass(FinalShader);
  finalPass.uniforms.uRes.value.set(w, h);
  composer.addPass(finalPass);

  return { renderer, scene, camera, composer, bloom, finalPass, w, h };
}
