// site/shared/snow.js
// Procedural snow mountain for chapter 06, three altitudes of "the same mountain":
//   dawn   - foot of the mountain in morning mist (warm pink-gold light)
//   noon   - mid-slope ridge under a bright blue sky
//   aurora - summit at dusk with stars and aurora curtains
// No textures, no external assets.
import * as THREE from 'three';

const NOISE = /* glsl */`
  float hash13(vec3 p){
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }
`;

export const SNOW_PALETTES = {
  dawn: {
    skyZen: [0.14, 0.24, 0.44], skyMid: [0.66, 0.42, 0.34], skyHor: [1.0, 0.60, 0.36],
    sunDir: [-0.46, 0.13, -1.0], sunCol: [1.0, 0.66, 0.40], sunPow: 1.0,
    fog: 0xe0b79e, fogNear: 120, fogFar: 430,
    hemiSky: 0xffd9c2, hemiGnd: 0x5c6188, hemiI: 1.15,
    sunColHex: 0xffcf9e, sunI: 2.5,
    snow: 0xfff1e0, rock: 0x6a6a84,
    ridgeBack: 0xb08a86, ridgeFront: 0x7a6478,
    particleCol: [1.0, 0.94, 0.88], particleA: 0.34,
    aurora: 0.0, stars: 0.18
  },
  noon: {
    skyZen: [0.075, 0.20, 0.52], skyMid: [0.24, 0.46, 0.78], skyHor: [0.72, 0.84, 0.95],
    sunDir: [-0.18, 0.62, -1.0], sunCol: [1.0, 0.97, 0.88], sunPow: 0.62,
    fog: 0xc6daee, fogNear: 150, fogFar: 470,
    hemiSky: 0xd8e8ff, hemiGnd: 0x6d7590, hemiI: 1.35,
    sunColHex: 0xffffff, sunI: 2.9,
    snow: 0xffffff, rock: 0x6c7288,
    ridgeBack: 0x9fb6d6, ridgeFront: 0x6d86a8,
    particleCol: [0.96, 0.98, 1.0], particleA: 0.30,
    aurora: 0.0, stars: 0.0
  },
  aurora: {
    skyZen: [0.012, 0.020, 0.070], skyMid: [0.030, 0.050, 0.130], skyHor: [0.075, 0.10, 0.20],
    sunDir: [-0.30, 0.38, -1.0], sunCol: [0.55, 0.66, 0.95], sunPow: 0.42,
    fog: 0x1a2444, fogNear: 120, fogFar: 430,
    hemiSky: 0x3d4f8a, hemiGnd: 0x141a2e, hemiI: 1.05,
    sunColHex: 0xa8b8ff, sunI: 1.5,
    snow: 0xd9e4ff, rock: 0x3d4562,
    ridgeBack: 0x2a3760, ridgeFront: 0x18203c,
    particleCol: [0.82, 0.88, 1.0], particleA: 0.40,
    aurora: 1.0, stars: 1.0
  }
};

// deterministic pseudo random for ridge silhouettes
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// analytic height of the massif (world x -> screen right, z -> into the screen)
function heightAt(x, z) {
  const g = (cx, sx, cz, sz) => Math.exp(-(((x - cx) / sx) ** 2 + ((z - cz) / sz) ** 2));
  let h = 0;
  h += 50 * g(54, 42, -166, 66);     // main summit (right of centre)
  h += 27 * g(124, 34, -128, 50);    // right ridge
  h += 19 * g(-4, 28, -150, 48);     // left shoulder
  h += 9 * g(-86, 44, -100, 38);     // low left foothill
  h += 6 * g(86, 24, -72, 28);       // foreground spur
  const d = 0.50 + 0.50 * Math.sin(x * 0.175 + z * 0.06);
  h += 2.6 * Math.sin(x * 0.145 + 0.8) * Math.cos(z * 0.115 + 0.4) * (0.45 + 0.55 * d);
  h += 1.25 * Math.sin(x * 0.36 - z * 0.21 + 1.7) + 0.6 * Math.sin(x * 0.62 + z * 0.44 + 0.3);
  return h;
}

function buildRidge(seed, base, amp, color, z, flip = 1) {
  const rnd = seeded(seed);
  const pts = [];
  const N = 46;
  for (let i = 0; i < N; i++) {
    const x = -460 + (920 * i) / (N - 1);
    const peak = Math.exp(-Math.pow((x - 60 * flip) / 190, 2) * 1.4) + 0.55 * Math.exp(-Math.pow((x + 190 * flip) / 150, 2));
    const n = 0.45 + 0.55 * rnd();
    pts.push([x, base + amp * peak * n + amp * 0.28 * (rnd() - 0.5)]);
  }
  const shape = new THREE.Shape();
  shape.moveTo(-460, -60);
  pts.forEach((p) => shape.lineTo(p[0], p[1]));
  shape.lineTo(460, -60);
  shape.closePath();
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color, fog: false, depthWrite: true })
  );
  mesh.position.z = z;
  mesh.renderOrder = -5;
  return mesh;
}

export function createSnow(scene, opts = {}) {
  const variant = opts.variant || 'dawn';
  const P = SNOW_PALETTES[variant];
  const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const sunDir = v3(P.sunDir).normalize();

  // ---------------------------------------------------------------- fog
  scene.fog = new THREE.Fog(P.fog, P.fogNear, P.fogFar);

  // ---------------------------------------------------------------- sky dome
  const skyU = {
    uTime: { value: 0 },
    uSunDir: { value: sunDir },
    uZen: { value: v3(P.skyZen) },
    uMid: { value: v3(P.skyMid) },
    uHor: { value: v3(P.skyHor) },
    uSunCol: { value: v3(P.sunCol) },
    uSunPow: { value: P.sunPow },
    uAurora: { value: P.aurora },
    uStars: { value: P.stars },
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
      uniform float uTime, uSunPow, uAurora, uStars, uFade;
      varying vec3 vDir;
      ${NOISE}
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.10, h));
        col = mix(col, uZen, smoothstep(0.08, 0.62, h));
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        float disc = smoothstep(0.99935, 0.99985, sd);
        float glow = pow(sd, 320.0) * 0.50 + pow(sd, 34.0) * 0.14 + pow(sd, 6.0) * 0.05;
        col += uSunCol * (disc * 2.0 + glow * uSunPow);
        col = mix(col, uHor * 1.22, (1.0 - smoothstep(0.0, 0.05, abs(h - 0.010))) * 0.42);
        // stars
        if (uStars > 0.001) {
          vec3 g = floor(d * 280.0);
          vec3 f = fract(d * 280.0) - 0.5;
          float st = hash13(g);
          float tw = 0.62 + 0.38 * sin(uTime * 1.7 + st * 41.0);
          float star = smoothstep(0.9962, 1.0, st) * smoothstep(0.44, 0.05, length(f));
          col += vec3(0.84, 0.90, 1.0) * star * tw * uStars * smoothstep(0.03, 0.30, h) * 1.5;
        }
        // aurora curtains
        if (uAurora > 0.001) {
          float az = atan(d.x, -d.z);
          float el = d.y;
          float band = 0.0;
          for (int i = 0; i < 3; i++) {
            float fi = float(i);
            float base = 0.20 + 0.10 * fi + 0.05 * sin(az * 2.0 + fi * 1.7 + uTime * 0.07);
            float w = 0.11 + 0.03 * fi;
            float env = smoothstep(base - w, base, el) * (1.0 - smoothstep(base + 0.02, base + w * 0.9, el));
            float streak = 0.5 + 0.5 * sin(az * (17.0 + fi * 5.0) + sin(az * 5.0 + uTime * 0.2) * 2.0 + fi * 2.1 + uTime * 0.14);
            band += env * (0.34 + 0.66 * streak) * (1.0 - 0.22 * fi);
          }
          vec3 acol = mix(vec3(0.20, 0.95, 0.70), vec3(0.50, 0.36, 1.0), smoothstep(0.18, 0.55, el));
          col += acol * band * uAurora * 0.85;
        }
        col *= mix(0.20, 1.0, uFade);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 48, 32), skyMat);
  sky.renderOrder = -10;
  scene.add(sky);

  // ---------------------------------------------------------------- lights
  const hemi = new THREE.HemisphereLight(P.hemiSky, P.hemiGnd, P.hemiI);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(P.sunColHex, P.sunI);
  sun.position.set(sunDir.x * 260, sunDir.y * 260 + 40, sunDir.z * 260);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x9fb4e0, 0.45);
  fill.position.set(-160, 80, 120);
  scene.add(fill);

  // ---------------------------------------------------------------- far ridges
  const ridgeBack = buildRidge(11, 20, 56, P.ridgeBack, -360, 1);
  const ridgeFront = buildRidge(29, 8, 44, P.ridgeFront, -300, -1);
  scene.add(ridgeBack, ridgeFront);

  // ---------------------------------------------------------------- terrain
  const SEG_X = 200;
  const SEG_Z = 190;
  const W = 340;
  const D = 340;
  const geo = new THREE.PlaneGeometry(W, D, SEG_X, SEG_Z);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const snowC = new THREE.Color(P.snow);
  const rockC = new THREE.Color(P.rock);
  const tmp = new THREE.Color();
  const Z0 = -115;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) + Z0;
    const h = Math.max(-2.5, heightAt(x, z));
    pos.setY(i, h);
    pos.setZ(i, z);
    const e = 1.6;
    const nx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e);
    const nz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
    const ny = 1 / Math.sqrt(1 + nx * nx + nz * nz);
    // snow keeps on gentle slopes and high ground, rock shows on steep faces
    let snow = Math.max(0, Math.min(1, (ny - 0.48) / 0.34));
    snow = Math.min(1, snow + Math.max(0, (h - 24) / 26) * 0.55);
    const grain = 0.5 + 0.5 * Math.sin(x * 0.9 + z * 0.7) * Math.sin(x * 0.31 - z * 0.43);
    snow = Math.max(0, Math.min(1, snow + (grain - 0.5) * 0.14));
    tmp.copy(rockC).lerp(snowC, snow);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  terrain.position.z = 0;
  scene.add(terrain);

  // ---------------------------------------------------------------- snow particles
  const N = variant === 'noon' ? 260 : 320;
  const sp = new Float32Array(N * 3);
  const sph = new Float32Array(N);
  const rnd = seeded(97);
  for (let i = 0; i < N; i++) {
    sp[i * 3] = (rnd() * 2 - 1) * 90;
    sp[i * 3 + 1] = rnd() * 60;
    sp[i * 3 + 2] = -130 + rnd() * 150;
    sph[i] = rnd();
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sg.setAttribute('aPhase', new THREE.BufferAttribute(sph, 1));
  const snowU = {
    uTime: { value: 0 }, uFade: { value: 1 }, uPix: { value: 1 },
    uCol: { value: v3(P.particleCol) }, uA: { value: P.particleA }
  };
  const snowPoints = new THREE.Points(sg, new THREE.ShaderMaterial({
    uniforms: snowU,
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.NormalBlending,
    vertexShader: /* glsl */`
      attribute float aPhase;
      uniform float uTime, uPix;
      varying float vA;
      void main(){
        vec3 p = position;
        float fall = mod(p.y - uTime * (1.6 + aPhase * 1.3), 60.0);
        p.y = fall - 6.0;
        p.x += sin(uTime * 0.55 + aPhase * 6.28) * 1.6 + sin(uTime * 0.21 + aPhase * 11.0) * 0.8;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = 0.45 + 0.55 * sin(uTime * 0.9 + aPhase * 23.0) * 0.5 + 0.2;
        gl_PointSize = (1.0 + 1.9 * fract(aPhase * 7.3)) * uPix * (40.0 / max(-mv.z, 1.0)) * 2.2;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uCol;
      uniform float uA, uFade;
      varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = pow(smoothstep(1.0, 0.0, d), 1.8) * vA;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uCol, a * uA * uFade);
      }
    `
  }));
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);

  return {
    variant, sky, terrain, hemi, sun, fill, ridgeBack, ridgeFront, snowPoints,
    sunDir,
    setPixelScale(k) { snowU.uPix.value = k; },
    update(t, o = {}) {
      const f = o.fade === undefined ? 1 : o.fade;
      skyU.uTime.value = t; skyU.uFade.value = f;
      snowU.uTime.value = t; snowU.uFade.value = f;
    }
  };
}
