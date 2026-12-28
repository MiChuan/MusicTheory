import * as THREE from 'three';
import { NEON, ICE, WARM } from './stage.js';

// ---------------------------------------------------------------- string
export function makeString({ color = NEON, length = 4.4, thick = 0.055, seg = 240 } = {}) {
  const geo = new THREE.PlaneGeometry(length, thick, seg, 1);
  const u = {
    uAmp: { value: 0.32 },
    uHarm: { value: new THREE.Vector4(1, 0, 0, 0) },
    uPhase: { value: 0 },
    uMode: { value: 1 },
    uColor: { value: new THREE.Color(color) },
    uFade: { value: 1 },
    uPow: { value: 1.0 }
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: u,
    vertexShader: /* glsl */`
      uniform float uMode, uAmp, uPhase, uLen;
      uniform vec4 uHarm;
      varying vec2 vUv;
      void main(){
        vUv = uv;
        float x = position.x;
        float uu = x / uLen + 0.5;
        float s = uHarm.x * sin(uMode * 3.14159265 * uu) * cos(uMode * uPhase);
        s += uHarm.y * sin(2.0 * 3.14159265 * uu) * cos(2.0 * uPhase);
        s += uHarm.z * sin(3.0 * 3.14159265 * uu) * cos(3.0 * uPhase);
        s += uHarm.w * sin(4.0 * 3.14159265 * uu) * cos(4.0 * uPhase);
        vec3 p = position;
        p.y += s * uAmp;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uColor;
      uniform float uFade, uPow;
      varying vec2 vUv;
      void main(){
        float c = 1.0 - abs(vUv.y * 2.0 - 1.0);
        float a = pow(c, uPow) * uFade;
        gl_FragColor = vec4(uColor * (0.55 + 1.5 * c) * uFade, a);
      }
    `
  });
  u.uLen = { value: length };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, u };
}

// ---------------------------------------------------------------- morph cloud
export function makeCloud(count = 64, color = NEON) {
  const pos = new Float32Array(count * 3);
  const scatter = new Float32Array(count * 3);
  const ring = new Float32Array(count * 3);
  const delay = new Float32Array(count);
  const size = new Float32Array(count);
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < count; i++) {
    // final: vertical axis (音列)
    const yy = -2.12 + (i / (count - 1)) * 4.24;
    pos[i * 3] = 0.05 * Math.cos(i * 1.7);
    pos[i * 3 + 1] = yy;
    pos[i * 3 + 2] = 0.05 * Math.sin(i * 1.7);
    // scatter cloud
    const a = rnd() * Math.PI * 2;
    const r = 1.0 + rnd() * 2.6;
    scatter[i * 3] = Math.cos(a) * r * 1.5;
    scatter[i * 3 + 1] = (rnd() - 0.5) * 4.6;
    scatter[i * 3 + 2] = Math.sin(a) * r * 0.7;
    // gathered helix inside 乐音体系 cylinder
    const ra = i * 0.52;
    ring[i * 3] = Math.cos(ra) * 1.18;
    ring[i * 3 + 1] = -1.9 + (i / (count - 1)) * 3.8;
    ring[i * 3 + 2] = Math.sin(ra) * 1.18;
    delay[i] = rnd();
    size[i] = 0.7 + rnd() * 0.9;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
  geo.setAttribute('aRing', new THREE.BufferAttribute(ring, 3));
  geo.setAttribute('aDelay', new THREE.BufferAttribute(delay, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const u = {
    uMorph: { value: 0 },
    uLine: { value: 0 },
    uTime: { value: 0 },
    uFade: { value: 1 },
    uColor: { value: new THREE.Color(color) },
    uSize: { value: 1.0 },
    uChaos: { value: 0 }
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: u,
    vertexShader: /* glsl */`
      attribute vec3 aScatter;
      attribute vec3 aRing;
      attribute float aDelay;
      attribute float aSize;
      uniform float uMorph, uLine, uTime, uFade, uSize, uChaos;
      uniform vec3 uColor;
      varying float vA;
      void main(){
        float m1 = clamp((uMorph - aDelay * 0.35) / 0.65, 0.0, 1.0);
        m1 = m1 * m1 * (3.0 - 2.0 * m1);
        float m2 = clamp((uLine - aDelay * 0.3) / 0.7, 0.0, 1.0);
        m2 = m2 * m2 * (3.0 - 2.0 * m2);
        vec3 p = mix(aScatter, aRing, m1);
        p = mix(p, position, m2);
        float ang = m1 * (1.0 - m1) * 2.2 + m2 * (1.0 - m2) * 1.6;
        p.xz = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p.xz;
        p.y += sin(uTime * 1.4 + aDelay * 23.0) * 0.06 * (1.0 - m2);
        p += normalize(vec3(sin(aDelay * 91.0), cos(aDelay * 57.0), sin(aDelay * 33.0))) * uChaos * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uSize * (240.0 / max(0.2, -mv.z));
        gl_Position = projectionMatrix * mv;
        vA = uFade;
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uColor;
      uniform float uFade;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.02, d);
        gl_FragColor = vec4(uColor * (0.9 + 1.6 * a) * uFade, a * uFade);
      }
    `
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, u };
}

// ---------------------------------------------------------------- container (乐音体系 cylinder)
export function makeContainer() {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: NEON, wireframe: true, transparent: true, opacity: 0.0, depthWrite: false
  });
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 4.2, 20, 8, true), mat);
  group.add(cyl);
  const ringMat = new THREE.MeshBasicMaterial({ color: ICE, transparent: true, opacity: 0.0, depthWrite: false });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.012, 8, 64), ringMat);
  r1.rotation.x = Math.PI / 2;
  r1.position.y = 2.1;
  const r2 = r1.clone();
  r2.position.y = -2.1;
  group.add(r1, r2);
  group.visible = false;
  return { group, mat, ringMat };
}

// ---------------------------------------------------------------- 88-key tower
const LOW = new THREE.Color(0x7fb6ff);
const MID = new THREE.Color(0xeaf6ff);
const HIGH = new THREE.Color(0x5cff9b);

export const TONE_COLORS = { low: LOW, mid: MID, high: HIGH };

export function toneOfLayer(k) {
  return k <= 2 ? 'low' : k <= 5 ? 'mid' : 'high';
}

export function buildKeyTable() {
  const keys = [];
  for (let midi = 21; midi <= 108; midi++) {
    const pc = midi % 12;
    const layer = Math.floor((midi - 21) / 12);
    keys.push({ midi, pc, layer, index: midi - 21, black: [1, 3, 6, 8, 10].includes(pc) });
  }
  return keys;
}

export const LAYER_NAMES = [
  '大字二组', '大字一组', '大字组', '小字组', '小字一组',
  '小字二组', '小字三组', '小字四组', '小字五组'
];
export const LAYER_NOTE = ['A₂', 'C₁', 'C', 'c', 'c¹', 'c²', 'c³', 'c⁴', 'c⁵'];

export function makeTower(keys) {
  const group = new THREE.Group();
  const R = 2.15;
  const LH = 0.62;
  const geo = new THREE.BoxGeometry(0.24, 0.10, 0.42);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geo, mat, keys.length);
  const dummy = new THREE.Object3D();
  const basePos = [];
  keys.forEach((k, i) => {
    const a = (k.pc / 12) * Math.PI * 2;
    const x = Math.cos(a) * R;
    const z = Math.sin(a) * R;
    const y = (k.layer - 4) * LH;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    basePos.push({ x, y, z, a });
    const c = TONE_COLORS[toneOfLayer(k.layer)];
    mesh.setColorAt(i, c.clone());
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  group.add(mesh);

  // ring track per layer
  const ringMat = new THREE.MeshBasicMaterial({ color: NEON, transparent: true, opacity: 0.22, depthWrite: false });
  const rings = [];
  for (let l = 0; l < 9; l++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(R, 0.008, 6, 96), ringMat.clone());
    r.rotation.x = Math.PI / 2;
    r.position.y = (l - 4) * LH;
    group.add(r);
    rings.push(r);
  }

  // vertical guide on the c column
  const guideMat = new THREE.MeshBasicMaterial({ color: NEON, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
  const guide = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 5.4, 6), guideMat);
  guide.position.set(R, 0, 0);
  group.add(guide);

  // highlight marker (single) reused for c1 / a1
  const markMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
  const mark = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.56), markMat);
  group.add(mark);

  const tmpColor = new THREE.Color();
  function setGlow(glows, dim = 0.35) {
    keys.forEach((k, i) => {
      const g = glows[k.layer] === undefined ? 0 : glows[k.layer];
      tmpColor.copy(TONE_COLORS[toneOfLayer(k.layer)]).multiplyScalar(dim + g);
      mesh.setColorAt(i, tmpColor);
    });
    mesh.instanceColor.needsUpdate = true;
  }
  function keyPos(midi) {
    const k = keys.find((q) => q.midi === midi);
    const p = basePos[k.index];
    return new THREE.Vector3(p.x, p.y + 0.1, p.z);
  }
  return { group, mesh, rings, guide, guideMat, mark, markMat, setGlow, keyPos, R, LH };
}

// ---------------------------------------------------------------- keyboard roll (音域/音区)
export function makeKeyboard(keys) {
  const group = new THREE.Group();
  const W = 7.2;
  const xs = (i) => -W / 2 + (i / 87) * W;
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const whiteKeys = keys.filter((k) => !k.black);
  const mesh = new THREE.InstancedMesh(geo, mat, keys.length);
  const dummy = new THREE.Object3D();
  keys.forEach((k, i) => {
    const h = k.black ? 0.30 : 0.46;
    dummy.position.set(xs(i), h / 2, k.black ? -0.06 : 0);
    dummy.scale.set(0.062, h, k.black ? 0.2 : 0.26);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, new THREE.Color(0x1a2630));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  group.add(mesh);

  const tmp = new THREE.Color();
  // amount per 音区 (0..3) : 0 dim, 1 lit
  function setZones(z, dim = 1) {
    keys.forEach((k, i) => {
      const zone = k.layer <= 2 ? 0 : k.layer <= 5 ? 1 : 2;
      const g = z[zone] === undefined ? 0 : z[zone];
      const base = TONE_COLORS[zone === 0 ? 'low' : zone === 1 ? 'mid' : 'high'];
      tmp.copy(base).multiplyScalar((0.05 + g * 0.33) * (k.black ? 0.5 : 1.0));
      mesh.setColorAt(i, tmp);
    });
    mesh.instanceColor.needsUpdate = true;
  }
  setZones([0, 0, 0]);
  return { group, mesh, setZones, W, xs };
}

// ---------------------------------------------------------------- range band (semi transparent slab)
export function makeBand(color = NEON, opacity = 0.35) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uFade: { value: 0 }, uT: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uColor;
      uniform float uFade, uT;
      varying vec2 vUv;
      void main(){
        float edge = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        float fill = 0.28 + 0.22 * (0.5 + 0.5 * sin(vUv.x * 60.0 + uT * 2.0));
        float border = smoothstep(0.0, 0.02, vUv.y) + smoothstep(1.0, 0.98, vUv.y);
        float a = (fill * edge + border * 0.5) * uFade * ${opacity.toFixed(2)};
        gl_FragColor = vec4(uColor * (0.6 + 0.7 * edge), a);
      }
    `
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  return { mesh, u: mat.uniforms, mat };
}
