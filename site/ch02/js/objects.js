// Procedural objects for chapter 02 (warm daylight world).
// Everything is code-generated: sky, sun, grass field, dust, light pillars,
// arcs, beams, steps, wave strings. No textures, no models.
import * as THREE from 'three';

export const PAL = {
  amber: 0xffb65c,
  warm: 0xfff3dc,
  ember: 0xe8842a,
  gold: 0xffd08a,
  white: 0xfffaf0,
  skyZen: 0x2f6fc4
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ------------------------------------------------------------------ sky
export function makeSky() {
  const u = {
    uTime: { value: 0 },
    uDawn: { value: 0 },
    uSunDir: { value: new THREE.Vector3(-0.42, -0.02, -0.9).normalize() }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec3 vDir;
      uniform float uTime, uDawn;
      uniform vec3 uSunDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p){
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2(17.1, 9.3); a *= 0.5; }
        return s;
      }
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.25, 1.0);
        // day palette (linear)
        vec3 zen = vec3(0.030, 0.105, 0.310);
        vec3 mid = vec3(0.115, 0.265, 0.520);
        vec3 hor = vec3(0.560, 0.400, 0.235);
        vec3 day = mix(hor, mid, smoothstep(0.0, 0.20, h));
        day = mix(day, zen, smoothstep(0.16, 0.78, h));
        // night palette (ch01 deep space echo)
        vec3 nzen = vec3(0.006, 0.010, 0.020);
        vec3 nhor = vec3(0.018, 0.048, 0.058);
        vec3 night = mix(nhor, nzen, smoothstep(0.0, 0.5, h));
        vec3 col = mix(night, day, uDawn);
        // stars
        vec2 sp = d.xz / (abs(d.y) + 0.30) * 120.0;
        float st = hash(floor(sp * 3.1));
        float star = smoothstep(0.996, 1.0, st) * smoothstep(0.01, 0.22, d.y) * (1.0 - uDawn);
        col += vec3(0.55, 0.75, 1.0) * star * 0.9;
        // sun disc + glow
        vec3 sdir = normalize(uSunDir);
        float sd = max(dot(d, sdir), 0.0);
        float disc = smoothstep(0.99948, 0.99978, sd);
        float glow = pow(sd, 160.0) * 0.5 + pow(sd, 12.0) * 0.34 + pow(sd, 2.5) * 0.10;
        vec3 sunCol = mix(vec3(1.0, 0.44, 0.16), vec3(1.0, 0.74, 0.42), uDawn);
        col += sunCol * (disc * 2.4 + glow * mix(0.10, 0.62, uDawn));
        // clouds (day only)
        if (uDawn > 0.01 && d.y > 0.004) {
          vec2 hdir = normalize(d.xz + vec2(0.0001));
          float rad = 1.0 / (d.y + 0.22);
          vec2 cuv = hdir * rad * 1.55 + vec2(uTime * 0.010, uTime * 0.003);
          float n = fbm(cuv * 0.85 + 3.0);
          float dens = smoothstep(0.46, 0.72, n);
          float band = smoothstep(0.008, 0.10, d.y) * (1.0 - smoothstep(0.42, 0.80, d.y));
          vec3 cl = mix(vec3(0.24, 0.25, 0.32), vec3(0.66, 0.58, 0.46), smoothstep(0.42, 0.85, n));
          float lit = 0.72 + 0.50 * pow(sd, 3.0) + 0.25 * (1.0 - dens);
          col = mix(col, cl * lit, dens * band * 0.72 * uDawn);
        }
        // horizon haze band
        float hz = 1.0 - smoothstep(0.0, 0.075, abs(d.y));
        vec3 hazeDay = vec3(0.560, 0.405, 0.250);
        vec3 hazeNight = vec3(0.020, 0.050, 0.060);
        col = mix(col, mix(hazeNight, hazeDay, uDawn), hz * 0.88);
        // below horizon
        col = mix(col, mix(vec3(0.012, 0.018, 0.016), vec3(0.075, 0.120, 0.050), uDawn), smoothstep(0.0, -0.12, d.y));
        gl_FragColor = vec4(max(col, 0.0), 1.0);
      }
    `
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(320, 48, 24), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -20;
  return { mesh, u };
}

// ------------------------------------------------------------------ ground
export function makeGround() {
  const u = { uTime: { value: 0 }, uDawn: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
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
      uniform float uTime, uDawn;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p){
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.07 + vec2(11.3, 5.7); a *= 0.5; }
        return s;
      }
      void main(){
        vec2 p = vW.xz;
        float dist = length(vW - cameraPosition);
        float n1 = fbm(p * 0.16);
        float n2 = fbm(p * 0.75);
        float n3 = fbm(p * 3.1);
        vec3 g1 = vec3(0.012, 0.042, 0.010);
        vec3 g2 = vec3(0.044, 0.100, 0.024);
        vec3 g3 = vec3(0.095, 0.120, 0.032);
        vec3 col = mix(g1, g2, smoothstep(0.25, 0.80, n1));
        col = mix(col, g3, smoothstep(0.55, 0.9, n2) * 0.4);
        col *= 0.82 + 0.36 * n3;
        // warm sun side (sun sits low at -x)
        col += vec3(0.070, 0.040, 0.010) * smoothstep(-4.0, 14.0, -p.x) * 0.5;
        // distance haze to horizon
        vec3 haze = vec3(0.560, 0.405, 0.250);
        col = mix(col, haze, smoothstep(26.0, 150.0, dist) * 0.92);
        col *= mix(0.07, 1.0, uDawn);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(620, 620, 1, 1), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0;
  return { mesh, u };
}

// ------------------------------------------------------------------ instanced grass
export function makeGrass(count = 24000) {
  const rnd = rng(20261229);
  // blade geometry: 3 segments ribbon
  const pos = [];
  const uv = [];
  const idx = [];
  const levels = [0, 0.42, 0.76, 1.0];
  const halfW = [0.5, 0.40, 0.22];
  for (let l = 0; l < 3; l++) {
    pos.push(-halfW[l], levels[l], 0, halfW[l], levels[l], 0);
    uv.push(0, levels[l], 1, levels[l]);
  }
  pos.push(0, 1.0, 0);
  uv.push(0.5, 1.0);
  for (let l = 0; l < 2; l++) {
    const a = l * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, b, d, a, d, c);
  }
  idx.push(4, 5, 6);

  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);

  const off = new Float32Array(count * 3);
  const scl = new Float32Array(count * 2);
  const tint = new Float32Array(count);
  const phase = new Float32Array(count);
  const lean = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    let x = 0, z = 0, tries = 0, inClear = false;
    for (;;) {
      if (i < count * 0.6) {
        x = -11 + rnd() * 22;
        z = -3.0 + Math.pow(rnd(), 0.75) * 10.0;
      } else {
        x = -26 + rnd() * 52;
        z = -14 + rnd() * 11.5;
      }
      inClear = Math.hypot(x / 5.6, (z - 0.1) / 4.5) < 1.0;
      if (inClear && rnd() > 0.10 && tries < 5) { tries++; continue; }
      break;
    }
    off[i * 3] = x;
    off[i * 3 + 1] = 0;
    off[i * 3 + 2] = z;
    const far = z < -3.0 ? 1.2 : 1.0;
    const shortK = inClear ? 0.45 : 1.0;
    scl[i * 2] = (0.042 + rnd() * 0.062) * far;
    scl[i * 2 + 1] = (0.22 + rnd() * 0.48) * far * shortK;
    tint[i] = rnd();
    phase[i] = rnd() * 6.2831;
    lean[i] = (rnd() - 0.5) * 0.5;
  }
  geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(off, 3));
  geo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scl, 2));
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 1));
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
  geo.setAttribute('aLean', new THREE.InstancedBufferAttribute(lean, 1));
  geo.instanceCount = count;

  const u = { uTime: { value: 0 }, uDawn: { value: 0 }, uWind: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      precision highp float;
      attribute vec3 aOffset;
      attribute vec2 aScale;
      attribute float aTint;
      attribute float aPhase;
      attribute float aLean;
      uniform float uTime, uWind;
      varying vec2 vUv;
      varying float vTint;
      varying vec3 vW;
      void main(){
        vUv = uv;
        vTint = aTint;
        vec3 p = position;
        float sway = sin(uTime * 1.05 + aPhase + aOffset.x * 0.32 + aOffset.z * 0.21);
        float gust = 0.55 + 0.45 * sin(uTime * 0.37 + aOffset.x * 0.12);
        float bendX = (sway * 0.30 * gust + aLean) * uv.y * uv.y * uWind;
        p.x = p.x * aScale.x + bendX * aScale.y * 0.42;
        p.y = p.y * aScale.y;
        float ang = aPhase * 1.7;
        vec2 r = vec2(cos(ang) * p.x, sin(ang) * p.x);
        p.x = r.x;
        p.z = r.y;
        p.xz += aOffset.xz;
        p.y += aOffset.y;
        vW = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv;
      varying float vTint;
      varying vec3 vW;
      uniform float uDawn;
      void main(){
        vec3 base = mix(vec3(0.010, 0.036, 0.008), vec3(0.028, 0.062, 0.014), vTint);
        vec3 tip  = mix(vec3(0.085, 0.150, 0.030), vec3(0.190, 0.210, 0.055), vTint);
        vec3 col = mix(base, tip, smoothstep(0.05, 1.0, vUv.y));
        // backlight from the sun side (-x)
        float sun = 0.72 + 0.62 * smoothstep(7.0, -7.0, vW.x);
        col *= sun;
        col = mix(col, vec3(0.72, 0.52, 0.24), smoothstep(0.80, 1.0, vUv.y) * 0.26);
        float dist = length(vW - cameraPosition);
        col = mix(col, vec3(0.56, 0.405, 0.25), smoothstep(20.0, 62.0, dist));
        col *= mix(0.06, 1.0, uDawn);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, u };
}

// ------------------------------------------------------------------ dust / pollen
export function makeDust(count = 800) {
  const rnd = rng(777);
  const p = new Float32Array(count * 3);
  const ph = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    p[i * 3] = -9 + rnd() * 18;
    p[i * 3 + 1] = 0.15 + rnd() * 3.8;
    p[i * 3 + 2] = -6 + rnd() * 11;
    ph[i] = rnd() * 6.2831;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const u = { uTime: { value: 0 }, uFade: { value: 1 }, uSize: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      precision highp float;
      attribute float aPhase;
      uniform float uTime, uSize;
      varying float vA;
      void main(){
        vec3 p = position;
        p.x += sin(uTime * 0.23 + aPhase) * 0.45;
        p.y += sin(uTime * 0.31 + aPhase * 1.7) * 0.22;
        p.z += cos(uTime * 0.19 + aPhase * 0.6) * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.55 + 0.45 * sin(uTime * 1.7 + aPhase * 3.0);
        vA = tw;
        gl_PointSize = uSize * (1.6 + 2.6 * fract(aPhase * 3.17)) * (14.0 / max(-mv.z, 1.0));
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uFade;
      varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = pow(max(0.0, 1.0 - d), 2.2);
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.60) * a * vA * uFade * 0.85, a * uFade);
      }
    `
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, u };
}

// ------------------------------------------------------------------ glow billboard
export function makeGlow(color = 0xffc070, pow = 2.6) {
  const u = { uColor: { value: new THREE.Color(color) }, uFade: { value: 1 }, uPow: { value: pow } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uColor;
      uniform float uFade, uPow;
      varying vec2 vUv;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float a = pow(max(0.0, 1.0 - d), uPow);
        gl_FragColor = vec4(uColor * a * uFade, a * uFade);
      }
    `
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.frustumCulled = false;
  return { mesh, u };
}

// ------------------------------------------------------------------ soft beam between two points (XY plane)
export function makeBeam(color = 0xffb65c, solid = false) {
  const u = { uColor: { value: new THREE.Color(color) }, uFade: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uColor;
      uniform float uFade;
      varying vec2 vUv;
      void main(){
        float e = 1.0 - abs(vUv.y * 2.0 - 1.0);
        float a = pow(e, 1.6) * uFade;
        float ends = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        gl_FragColor = vec4(uColor * (0.75 + 0.55 * e) * a * (0.5 + 0.5 * ends), a);
      }
    `
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.frustumCulled = false;
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  function setEnds(a, b, width = 0.12) {
    A.copy(a); B.copy(b);
    const dx = B.x - A.x, dy = B.y - A.y;
    const len = Math.hypot(dx, dy);
    mesh.position.set((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    mesh.rotation.set(0, 0, Math.atan2(dy, dx));
    mesh.scale.set(len, width, 1);
  }
  return { mesh, u, setEnds };
}

// ------------------------------------------------------------------ vertical light pillar (origin at base)
export function makePillar(color = 0xffb65c, radius = 0.055) {
  const u = { uColor: { value: new THREE.Color(color) }, uFade: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      varying float vY;
      void main(){
        vY = clamp(position.y, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uColor;
      uniform float uFade;
      varying float vY;
      void main(){
        float core = pow(max(0.0, 1.0 - abs(vY * 2.0 - 1.0)), 0.6);
        float a = mix(0.30, 0.85, core) * uFade;
        vec3 c = mix(uColor, vec3(1.0, 0.96, 0.86), 0.35 + 0.5 * core);
        gl_FragColor = vec4(c * a, a);
      }
    `
  });
  const geo = new THREE.CylinderGeometry(radius * 0.7, radius, 1, 10, 1, true);
  geo.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(shaft);
  // base ring on the ground
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 3.2, radius * 4.4, 40),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  group.add(ring);
  const tip = makeGlow(color, 2.2);
  group.add(tip.mesh);
  const api = {
    group, shaft, ring, tip, u, ringMat: ring.material, tipU: tip.u,
    setH(h) { group.scale.set(1, h, 1); tip.mesh.position.set(0, 1, 0); tip.mesh.scale.setScalar(0.55); },
    setFade(f) { u.uFade.value = f; ring.material.opacity = 0.5 * f; tip.u.uFade.value = f * 0.9; }
  };
  return api;
}

// ------------------------------------------------------------------ 12 segment arc (光阶)
export function makeArc(radius = 4.6, thick = 0.30) {
  const group = new THREE.Group();
  const segs = [];
  const span = 150, gapDeg = 1.3;
  const segLen = (span - gapDeg * 11) / 12;
  const start = 15;
  const mats = [];
  for (let i = 0; i < 12; i++) {
    const a0 = (start + i * (segLen + gapDeg)) * Math.PI / 180;
    const al = (segLen * Math.PI) / 180;
    const geo = new THREE.RingGeometry(radius - thick / 2, radius + thick / 2, 24, 1, a0, al);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffb65c, transparent: true, opacity: 0.0,
      depthWrite: false, side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 3;
    group.add(m);
    segs.push(m);
    mats.push(mat);
  }
  // radial ticks at boundaries
  const ticks = [];
  for (let i = 0; i <= 12; i++) {
    const a = (start - gapDeg / 2 + i * (segLen + gapDeg)) * Math.PI / 180;
    const tick = new THREE.Mesh(
      new THREE.PlaneGeometry(0.045, 0.62),
      new THREE.MeshBasicMaterial({ color: 0xffe6c0, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide })
    );
    tick.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0.005);
    tick.rotation.z = a - Math.PI / 2;
    group.add(tick);
    ticks.push(tick);
  }
  const mids = [];
  for (let i = 0; i < 12; i++) {
    const a = (start + i * (segLen + gapDeg) + segLen / 2) * Math.PI / 180;
    mids.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius, a });
  }
  const endA = (start - gapDeg * 0.5) * Math.PI / 180;
  const endB = (start + span + gapDeg * 0.5) * Math.PI / 180;
  const gA = makeGlow(0xffe2b0, 2.2);
  gA.mesh.position.set(Math.cos(endA) * radius, Math.sin(endA) * radius, 0.02);
  const gB = makeGlow(0xffe2b0, 2.2);
  gB.mesh.position.set(Math.cos(endB) * radius, Math.sin(endB) * radius, 0.02);
  group.add(gA.mesh, gB.mesh);
  return { group, segs, mats, ticks, mids, ends: [gA, gB], radius };
}

// vertical light rays from ground up to arc segment midpoints (world coords, arc at arcPos)
export function makeArcRays(arc, arcPos, mirrorX = false) {
  const group = new THREE.Group();
  const rays = [];
  for (let i = 0; i < 12; i++) {
    const m = arc.mids[i];
    const x = arcPos.x + (mirrorX ? -m.x : m.x);
    const top = arcPos.y + m.y;
    const z = arcPos.z;
    const u = { uFade: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        varying vec2 vUv;
        void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform float uFade;
        varying vec2 vUv;
        void main(){
          float e = pow(1.0 - abs(vUv.x * 2.0 - 1.0), 2.2);
          float v = mix(0.55, 0.10, vUv.y);
          float a = e * v * uFade;
          gl_FragColor = vec4(vec3(1.0, 0.76, 0.42) * a * 1.3, a);
        }
      `
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.position.set(x, top / 2, z);
    mesh.scale.set(0.34, top, 1);
    group.add(mesh);
    rays.push({ mesh, u });
  }
  return { group, rays };
}

// ------------------------------------------------------------------ full 12-tick ring
export function makeRing12(radius = 2.9) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffb65c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.075, 10, 120), mat);
  group.add(torus);
  const tickMat = new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const ticks = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.55), tickMat);
    t.position.set(Math.cos(a) * (radius - 0.42), Math.sin(a) * (radius - 0.42), 0);
    t.rotation.z = a + Math.PI / 2;
    group.add(t);
    ticks.push(t);
  }
  return { group, mat, tickMat, ticks, radius };
}

// ------------------------------------------------------------------ partial series beads (16)
export function makeBeads() {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.085, 12, 8);
  const beads = [];
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const u = i / 15;
    const x = -5.4 + 10.8 * u;
    const y = 3.52 + 0.42 * Math.sin(Math.PI * u);
    const z = -2.7;
    const mat = new THREE.MeshBasicMaterial({ color: 0xffcf8f, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    group.add(m);
    beads.push({ mesh: m, mat, pos: new THREE.Vector3(x, y, z) });
    pts.push({ x, y, z });
  }
  return { group, beads, pts };
}

// ------------------------------------------------------------------ composite / partial wave string
export function makeWave({ color = 0xffc070, length = 5.6, thick = 0.085 } = {}) {
  const u = {
    uAmp: { value: 0.1 },
    uMode: { value: 1 },
    uPhase: { value: 0 },
    uComp: { value: 0 },
    uFade: { value: 1 },
    uColor: { value: new THREE.Color(color) },
    uLen: { value: length }
  };
  const geo = new THREE.PlaneGeometry(length, thick, 220, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      uniform float uAmp, uMode, uPhase, uComp, uLen;
      varying vec2 vUv;
      void main(){
        vUv = uv;
        float uu = position.x / uLen + 0.5;
        float s = sin(uMode * 3.14159265 * uu) * cos(uPhase);
        if (uComp > 0.5) {
          s = 1.0 * sin(3.14159265 * uu) * cos(uPhase)
            + 0.55 * sin(6.2831853 * uu) * cos(uPhase * 2.0)
            + 0.34 * sin(9.424778 * uu) * cos(uPhase * 3.0)
            + 0.20 * sin(12.56637 * uu) * cos(uPhase * 4.0);
          s *= 0.55;
        }
        vec3 p = position;
        p.y += s * uAmp;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uColor;
      uniform float uFade;
      varying vec2 vUv;
      void main(){
        float c = 1.0 - abs(vUv.y * 2.0 - 1.0);
        float a = pow(c, 1.1) * uFade;
        gl_FragColor = vec4(uColor * (0.55 + 1.35 * c) * uFade, a);
      }
    `
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, u };
}

// ------------------------------------------------------------------ 24 steps (half-tone staircase)
export function makeSteps() {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xcdb388, roughness: 0.92, metalness: 0.0 });
  const w = 0.38, d = 1.2, x0 = -4.6, dx = 0.4, z0 = 0.55;
  const steps = [];
  for (let i = 0; i < 24; i++) {
    const h = 0.13 + i * 0.058;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w - 0.035, h, d), stone);
    m.position.set(x0 + i * dx, h / 2, z0);
    group.add(m);
    const gMat = new THREE.MeshBasicMaterial({ color: 0xffb65c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, d - 0.06), gMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(x0 + i * dx, h + 0.012, z0);
    group.add(glow);
    steps.push({ mesh: m, glow, mat: gMat, x: x0 + i * dx, h, z: z0 });
  }
  return { group, steps, x0, dx, z0 };
}

// ------------------------------------------------------------------ soft ground light pool
export function makePool(color = 0xffe6b8) {
  const u = { uColor: { value: new THREE.Color(color) }, uFade: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uColor;
      uniform float uFade;
      varying vec2 vUv;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float a = pow(max(0.0, 1.0 - d), 2.4) * uFade;
        gl_FragColor = vec4(uColor * a, a);
      }
    `
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.rotation.x = -Math.PI / 2;
  return { mesh, u };
}
