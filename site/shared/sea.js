// site/shared/sea.js
// Procedural daytime sea for chapter 05, three palettes of "the same sea":
//   dawn    - morning light on turquoise water (open sea, low warm sun)
//   shallow - bright noon shallows with caustic veins and sand bar
//   deep    - cobalt open sea with an atoll ring around a blue hole
// No textures, no external assets.
import * as THREE from 'three';

const NOISE = /* glsl */`
  float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float vnoise(vec2 p){
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p){
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(11.3, 7.7); a *= 0.5; }
    return s;
  }
`;

export const SEA_PALETTES = {
  dawn: {
    skyZen: [0.005, 0.030, 0.120], skyMid: [0.035, 0.130, 0.310], skyHor: [0.300, 0.155, 0.050],
    sunDir: [-0.26, 0.090, -1.0], sunCol: [1.0, 0.66, 0.34], sunPow: 1.0,
    hz: [0.085, 0.075, 0.045],
    wDeep: [0.002, 0.018, 0.045], wShallow: [0.010, 0.120, 0.160], wFoam: [0.82, 0.90, 0.88],
    caustic: 0.20, sunSpec: 1.0, waveAmp: 1.0, atoll: 0.0
  },
  shallow: {
    skyZen: [0.010, 0.070, 0.230], skyMid: [0.060, 0.240, 0.500], skyHor: [0.300, 0.480, 0.560],
    sunDir: [-0.16, 0.420, -0.85], sunCol: [1.0, 0.95, 0.82], sunPow: 0.7,
    hz: [0.180, 0.330, 0.380],
    wDeep: [0.006, 0.080, 0.110], wShallow: [0.050, 0.380, 0.380], wFoam: [0.92, 0.97, 0.96],
    caustic: 1.0, sunSpec: 1.1, waveAmp: 0.8, atoll: 0.0
  },
  deep: {
    skyZen: [0.002, 0.010, 0.036], skyMid: [0.010, 0.036, 0.090], skyHor: [0.035, 0.085, 0.130],
    sunDir: [-0.20, 0.240, -1.0], sunCol: [0.70, 0.82, 1.0], sunPow: 0.45,
    hz: [0.030, 0.075, 0.115],
    wDeep: [0.0015, 0.014, 0.038], wShallow: [0.006, 0.070, 0.130], wFoam: [0.62, 0.80, 0.88],
    caustic: 0.12, sunSpec: 0.7, waveAmp: 0.9, atoll: 1.0
  }
};

export function createSea(scene, opts = {}) {
  const P = SEA_PALETTES[opts.variant || 'dawn'];
  const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const sunDir = v3(P.sunDir).normalize();

  // ---------------------------------------------------------------- sky dome
  const skyU = {
    uTime: { value: 0 },
    uSunDir: { value: sunDir },
    uZen: { value: v3(P.skyZen) },
    uMid: { value: v3(P.skyMid) },
    uHor: { value: v3(P.skyHor) },
    uSunCol: { value: v3(P.sunCol) },
    uSunPow: { value: P.sunPow },
    uFade: { value: 1 }
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyU,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uSunDir, uZen, uMid, uHor, uSunCol;
      uniform float uTime, uSunPow, uFade;
      varying vec3 vDir;
      ${NOISE}
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.085, h));
        col = mix(col, uZen, smoothstep(0.07, 0.62, h));
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        float disc = smoothstep(0.99935, 0.99985, sd);
        float glow = pow(sd, 320.0) * 0.50 + pow(sd, 34.0) * 0.14 + pow(sd, 6.0) * 0.05;
        col += uSunCol * (disc * 2.0 + glow * uSunPow);
        col = mix(col, uHor * 1.25, (1.0 - smoothstep(0.0, 0.05, abs(h - 0.010))) * 0.45);
        col *= mix(0.18, 1.0, uFade);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 48, 32), skyMat);
  sky.renderOrder = -10;
  scene.add(sky);

  // ---------------------------------------------------------------- water
  const waterU = {
    uTime: { value: 0 },
    uSunDir: { value: sunDir },
    uSunCol: { value: v3(P.sunCol) },
    uHz: { value: v3(P.hz) },
    uDeep: { value: v3(P.wDeep) },
    uShallow: { value: v3(P.wShallow) },
    uFoam: { value: v3(P.wFoam) },
    uCaustic: { value: P.caustic },
    uSpec: { value: P.sunSpec },
    uAmp: { value: P.waveAmp },
    uFade: { value: 1 }
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterU,
    vertexShader: /* glsl */`
      uniform float uTime, uAmp;
      varying vec3 vW;
      varying float vH;
      float swell(vec2 p, float t){
        float h = 0.0;
        h += sin(p.x * 0.170 + t * 0.50) * 0.075;
        h += sin(p.y * 0.420 - t * 0.75 + 1.3) * 0.048;
        h += sin((p.x + p.y) * 0.660 + t * 1.15) * 0.022;
        h += sin((p.x * 0.7 - p.y * 1.4) * 1.04 + t * 1.55 + 2.1) * 0.010;
        return h * uAmp;
      }
      void main(){
        vec3 p = position;
        float d = length(p.xz);
        float att = 1.0 - 0.86 * smoothstep(34.0, 150.0, d);
        float h0 = swell(p.xz, uTime) * att;
        p.y += h0;
        vH = h0;
        vW = (modelMatrix * vec4(p, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uSunDir, uSunCol, uHz, uDeep, uShallow, uFoam;
      uniform float uTime, uCaustic, uSpec, uAmp, uFade;
      varying vec3 vW;
      varying float vH;
      ${NOISE}
      void main(){
        vec3 V = normalize(cameraPosition - vW);
        float dist = length(vW.xz);
        float nearK = 1.0 - smoothstep(18.0, 90.0, dist);
        // base colour: bright turquoise near, deep indigo far
        float dm = smoothstep(6.0, 78.0, dist);
        vec3 col = mix(uShallow, uDeep, dm);
        // gentle wave shading from analytic slope
        float sl = -0.075 * 0.170 * cos(vW.x * 0.170 + uTime * 0.50)
                   - 0.048 * 0.420 * cos(vW.z * 0.420 - uTime * 0.75 + 1.3);
        col *= 1.0 + clamp(sl * 16.0, -0.22, 0.26);
        // stylised swell lines: thin light ridges running across the surface
        float ragged = fbm(vW.xz * 0.42 + vec2(uTime * 0.08, uTime * 0.16)) * 5.0;
        float ridge = sin(vW.z * 3.1 + vW.x * 0.22 + ragged + uTime * 1.15);
        float lineFade = 1.0 - smoothstep(10.0, 46.0, dist);
        float line = smoothstep(0.982, 1.0, ridge) * lineFade;
        col += uFoam * line * 0.085;
        // sun glints: small high-frequency sparkles only
        float g1 = sin(vW.x * 6.3 + uTime * 1.9) * sin(vW.z * 8.1 - uTime * 1.5);
        float g2 = sin((vW.x + vW.z) * 11.0 + uTime * 2.6);
        float glint = smoothstep(0.86, 1.0, g1 * 0.55 + g2 * 0.45) * (0.30 + 0.70 * nearK);
        vec3 R = reflect(-normalize(uSunDir), normalize(vec3(sl * 3.0, 1.0, sl * 3.0)));
        float rv = max(dot(R, V), 0.0);
        col += vec3(0.95, 0.97, 0.95) * glint * (0.07 + 0.10 * uSpec) * (0.45 + 0.55 * pow(rv, 4.0));
        // caustic veins (seen through shallows)
        vec2 cp = vW.xz * 0.42 + vec2(uTime * 0.07, uTime * 0.05);
        float c1 = fbm(cp + vec2(fbm(cp * 1.7 + 3.1), 0.0));
        float vein = pow(1.0 - abs(c1 * 2.0 - 1.0), 7.0);
        col += vec3(0.42, 0.80, 0.78) * vein * uCaustic * 0.30 * (0.25 + 0.75 * nearK);
        // sky tint at grazing angle
        col = mix(col, uHz * 1.4, pow(1.0 - max(dot(normalize(vec3(sl * -4.0, 1.0, sl * -4.0)), V), 0.0), 5.0) * 0.22);
        // far haze
        col = mix(col, uHz, smoothstep(120.0, 195.0, dist) * 0.80);
        col *= 0.50 + 0.50 * uFade;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 200, 200), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0;
  scene.add(water);

  // ---------------------------------------------------------------- atoll ring (deep variant)
  let atoll = null;
  if (P.atoll > 0.5) {
    atoll = new THREE.Group();
    const sand = new THREE.Mesh(
      new THREE.RingGeometry(13.0, 17.4, 96, 2),
      new THREE.MeshBasicMaterial({ color: 0xd9c79a, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
    );
    const hole = new THREE.Mesh(
      new THREE.CircleGeometry(13.0, 96),
      new THREE.MeshBasicMaterial({ color: 0x031a2e, transparent: true, opacity: 0.94 })
    );
    const lime = new THREE.Mesh(
      new THREE.RingGeometry(12.5, 13.2, 96, 1),
      new THREE.MeshBasicMaterial({ color: 0x7fe3d0, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    sand.rotation.x = hole.rotation.x = lime.rotation.x = -Math.PI / 2;
    sand.position.y = 0.36; hole.position.y = 0.34; lime.position.y = 0.35;
    hole.renderOrder = 1; sand.renderOrder = 2; lime.renderOrder = 3;
    atoll.add(hole, sand, lime);
    atoll.position.set(0, 0, -30);
    scene.add(atoll);
  }

  // ---------------------------------------------------------------- mist particles
  const M = 220;
  const mp = new Float32Array(M * 3);
  const mph = new Float32Array(M);
  const rnd = (() => { let s = 7; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; })();
  for (let i = 0; i < M; i++) {
    mp[i * 3] = (rnd() * 2 - 1) * 42;
    mp[i * 3 + 1] = 0.3 + rnd() * 5.5;
    mp[i * 3 + 2] = -40 + rnd() * 46;
    mph[i] = rnd();
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  mg.setAttribute('aPhase', new THREE.BufferAttribute(mph, 1));
  const mistU = { uTime: { value: 0 }, uFade: { value: 1 }, uPix: { value: 1 } };
  const mist = new THREE.Points(mg, new THREE.ShaderMaterial({
    uniforms: mistU,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float aPhase;
      uniform float uTime, uPix;
      varying float vA;
      void main(){
        vec3 p = position;
        p.x += sin(uTime * 0.25 + aPhase * 6.28) * 1.4;
        p.y += sin(uTime * 0.31 + aPhase * 9.4) * 0.4 + 0.22 * sin(uTime * 0.11 + aPhase * 3.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = 0.35 + 0.45 * sin(uTime * (0.6 + aPhase) + aPhase * 17.0);
        gl_PointSize = (1.0 + 2.0 * fract(aPhase * 5.7)) * uPix * (46.0 / max(-mv.z, 1.0));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uFade;
      varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = pow(smoothstep(1.0, 0.0, d), 2.2) * vA;
        if (a < 0.004) discard;
        gl_FragColor = vec4(vec3(0.86, 0.94, 0.96), a * 0.45 * uFade);
      }
    `
  }));
  mist.frustumCulled = false;
  scene.add(mist);

  return {
    sky, water, atoll, mist,
    sunDir,
    setPixelScale(k) { mistU.uPix.value = k; },
    update(t, o = {}) {
      const f = o.fade === undefined ? 1 : o.fade;
      skyU.uTime.value = t; skyU.uFade.value = f;
      waterU.uTime.value = t; waterU.uFade.value = f;
      mistU.uTime.value = t; mistU.uFade.value = f;
      if (atoll) atoll.rotation.y = 0.06 * Math.sin(t * 0.12);
    }
  };
}
