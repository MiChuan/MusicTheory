// Stage for chapter 02: warm daylight. Post chain = bloom + warm grade + grain.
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
    uGrain: { value: 0.05 },
    uVig: { value: 0.34 },
    uFade: { value: 1 },
    uScan: { value: 0.18 },
    uWarm: { value: 1 }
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
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv;
      vec2 d = uv - 0.5;
      float r2 = dot(d, d);
      float ca = 0.00035 + r2 * 0.0016;
      vec3 col;
      col.r = texture2D(tDiffuse, uv + d * ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - d * ca).b;
      // warm grade: lift shadows slightly warm, bias highlights amber
      col = mix(col, col * vec3(1.045, 1.0, 0.94), uWarm);
      col = pow(col, vec3(0.98, 1.0, 1.03));
      // very light scanline texture (series DNA, much softer than ch01)
      float sl = 0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159 * 0.5);
      col *= 1.0 - uScan * 0.045 * sl;
      // vignette
      col *= 1.0 - uVig * smoothstep(0.22, 0.95, r2 * 1.6);
      // film grain
      float g = hash(gl_FragCoord.xy * 0.7 + vec2(uTime * 61.0, uTime * 37.0)) - 0.5;
      col += g * uGrain * 0.5 * (1.0 - 0.5 * dot(col, vec3(0.33)));
      col *= uFade;
      col += (hash(gl_FragCoord.xy + 5.0) - 0.5) / 255.0;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `
};

export function createStage(canvas, fixed) {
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
  renderer.toneMappingExposure = 0.94;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 900);
  camera.position.set(0, 2.0, 10.5);
  camera.lookAt(0, 1.8, -1);

  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.setSize(w, h);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.30, 0.55, 0.95);
  if (new URLSearchParams(location.search).has("nobloom")) bloom.enabled = false;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const finalPass = new ShaderPass(FinalShader);
  finalPass.uniforms.uRes.value.set(w, h);
  composer.addPass(finalPass);

  return { renderer, scene, camera, composer, bloom, finalPass, w, h };
}
