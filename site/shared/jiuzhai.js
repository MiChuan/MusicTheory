// site/shared/jiuzhai.js
// Procedural Jiuzhaigou valley for chapter 07, three waters of "the same valley":
//   pools  - terraced travertine pools in morning mist (五彩池)
//   falls  - wide waterfall curtain over a travertine cliff at noon (诺日朗瀑布)
//   mirror - still lake at dusk with forest / sky reflection (镜海)
// No textures, no external assets: sky, hills, water, curtains and forest are all generated.
import * as THREE from 'three';

const NOISE = /* glsl */`
  float hash12(vec2 p){
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float vnoise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
               mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p){
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++){ s += a * vnoise(p); p *= 2.03; a *= 0.5; }
    return s;
  }
`;

export const JIUZHAI_PALETTES = {
  pools: {
    skyZen: [0.17, 0.38, 0.64], skyMid: [0.60, 0.71, 0.82], skyHor: [1.0, 0.83, 0.66],
    sunDir: [-0.42, 0.18, -1.0], sunCol: [1.0, 0.82, 0.58], sunPow: 0.95,
    fog: 0xd3e0ea, fogNear: 210, fogFar: 680, fogCol: [0.83, 0.88, 0.92],
    hemiSky: 0xfff0dc, hemiGnd: 0x224c4e, hemiI: 1.18,
    sunColHex: 0xffe2bc, sunI: 2.5,
    water: [0.02, 0.30, 0.36], waterHi: [0.20, 0.76, 0.70], foam: [0.86, 0.98, 0.95], warm: [0.72, 0.46, 0.26],
    travertine: 0xdccfa8, hill: 0x3e5a3c, rock: 0x6c7a6a,
    treeCols: [0xc9562f, 0xe08a2e, 0xd9b23a, 0x5e7a3a, 0x9e3f28],
    ridgeBack: 0x8fa6c4, ridgeFront: 0x6f8aa8,
    mode: 0, waterY: -5.0, falls: 0, mirror: 0, pools: 1, trees: 420, stars: 0.0
  },
  falls: {
    skyZen: [0.14, 0.40, 0.70], skyMid: [0.40, 0.64, 0.88], skyHor: [0.82, 0.92, 0.97],
    sunDir: [0.42, 0.52, 0.75], sunCol: [1.0, 0.98, 0.90], sunPow: 0.45,
    fog: 0xd6ebf7, fogNear: 170, fogFar: 560, fogCol: [0.84, 0.92, 0.96],
    hemiSky: 0xe4f1ff, hemiGnd: 0x3d6a68, hemiI: 1.35,
    sunColHex: 0xfffaf0, sunI: 2.1,
    water: [0.05, 0.42, 0.48], waterHi: [0.42, 0.88, 0.82], foam: [0.95, 0.99, 1.0], warm: [0.80, 0.56, 0.30],
    travertine: 0xe7d8b4, hill: 0x53704a, rock: 0x8a9488,
    treeCols: [0xc9562f, 0xe08a2e, 0xd9b23a, 0x5e7a3a, 0x9e3f28],
    ridgeBack: 0x9cb6d2, ridgeFront: 0x7894b4,
    mode: 1, waterY: 0.0, falls: 1, mirror: 0, pools: 0, trees: 360, stars: 0.0
  },
  mirror: {
    skyZen: [0.07, 0.11, 0.28], skyMid: [0.32, 0.22, 0.38], skyHor: [0.94, 0.60, 0.42],
    sunDir: [0.26, 0.09, -1.0], sunCol: [1.0, 0.60, 0.40], sunPow: 1.15,
    fog: 0x4a4560, fogNear: 170, fogFar: 540, fogCol: [0.32, 0.28, 0.40],
    hemiSky: 0xf0b890, hemiGnd: 0x14283c, hemiI: 0.95,
    sunColHex: 0xffb88a, sunI: 1.7,
    water: [0.04, 0.13, 0.24], waterHi: [0.24, 0.40, 0.48], foam: [0.96, 0.74, 0.56], warm: [0.66, 0.30, 0.16],
    travertine: 0x9a8a78, hill: 0x3a4a44, rock: 0x2e3a44,
    treeCols: [0xa83a26, 0xd9782a, 0xc9a53a, 0x5a4a3a, 0x8a2f22],
    ridgeBack: 0x3c4a78, ridgeFront: 0x2c3658,
    mode: 2, waterY: 0.0, falls: 0, mirror: 1, pools: 0, trees: 340, stars: 0.28
  }
};

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// rolling hills behind and beside the water basin (y <= 0 is the lake bed)
function hillAt(x, z) {
  const g = (cx, sx, cz, sz) => Math.exp(-Math.pow((x - cx) / sx, 2) - Math.pow((z - cz) / sz, 2));
  let h = -10.0;
  h += 30 * g(-46, 86, -212, 60);     // left massif
  h += 27 * g(96, 80, -196, 56);      // right massif
  h += 20 * g(14, 62, -168, 36);      // centre ridge
  h += 16 * g(-140, 70, -160, 50);    // far left
  h += 14 * g(158, 74, -146, 48);     // far right
  h += 13 * g(0, 210, -118, 24);      // shore bank (waterline near z = -100)
  h += 1.8 * Math.sin(x * 0.13 + 0.6) * Math.cos(z * 0.105 + 0.2);
  h += 0.9 * Math.sin(x * 0.34 - z * 0.22 + 1.4);
  return h;
}

function buildRidge(seed, base, amp, color, z, flip) {
  const rnd = seeded(seed);
  const pts = [];
  const N = 48;
  for (let i = 0; i < N; i++) {
    const x = -520 + (1040 * i) / (N - 1);
    const peak = Math.exp(-Math.pow((x - 80 * flip) / 210, 2) * 1.4) + 0.55 * Math.exp(-Math.pow((x + 210 * flip) / 160, 2));
    const n = 0.42 + 0.58 * rnd();
    pts.push([x, base + amp * peak * n + amp * 0.26 * (rnd() - 0.5)]);
  }
  const shape = new THREE.Shape();
  shape.moveTo(-520, -90);
  pts.forEach((p) => shape.lineTo(p[0], p[1]));
  shape.lineTo(520, -90);
  shape.closePath();
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color, fog: false, depthWrite: true })
  );
  mesh.position.z = z;
  mesh.renderOrder = -6;
  return mesh;
}

export function createJiuzhai(scene, opts = {}) {
  const variant = opts.variant || 'pools';
  const P = JIUZHAI_PALETTES[variant];
  const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const sunDir = v3(P.sunDir).normalize();

  scene.fog = new THREE.Fog(P.fog, P.fogNear, P.fogFar);

  // ---------------------------------------------------------------- sky dome
  const skyU = {
    uTime: { value: 0 }, uFade: { value: 1 },
    uZen: { value: v3(P.skyZen) }, uMid: { value: v3(P.skyMid) }, uHor: { value: v3(P.skyHor) },
    uSunDir: { value: sunDir }, uSunCol: { value: v3(P.sunCol) }, uSunPow: { value: P.sunPow },
    uStars: { value: P.stars }
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(460, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: skyU,
      vertexShader: /* glsl */`
        varying vec3 vDir;
        void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform vec3 uZen, uMid, uHor, uSunDir, uSunCol;
        uniform float uTime, uSunPow, uStars, uFade;
        varying vec3 vDir;
        ${NOISE}
        void main(){
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.15, h));
          col = mix(col, uZen, smoothstep(0.10, 0.68, h));
          float sd = max(dot(d, normalize(uSunDir)), 0.0);
          float disc = smoothstep(0.99915, 0.9998, sd);
          float glow = pow(sd, 240.0) * 0.42 + pow(sd, 26.0) * 0.16 + pow(sd, 5.0) * 0.07;
          col += uSunCol * (disc * 1.7 + glow * uSunPow);
          col = mix(col, uHor * 1.10, (1.0 - smoothstep(0.0, 0.06, abs(h - 0.025))) * 0.34);
          if (uStars > 0.001) {
            vec2 sp = d.xz / max(d.y + 0.35, 0.25) * 26.0;
            float st = hash12(floor(sp));
            float tw = 0.62 + 0.38 * sin(uTime * 1.5 + st * 43.0);
            float star = smoothstep(0.9974, 1.0, st) * smoothstep(0.42, 0.05, length(fract(sp) - 0.5));
            col += vec3(0.86, 0.90, 1.0) * star * tw * uStars * smoothstep(0.04, 0.30, h) * 1.6;
          }
          col *= mix(0.20, 1.0, uFade);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    })
  );
  sky.renderOrder = -10;
  scene.add(sky);

  // ---------------------------------------------------------------- lights
  const hemi = new THREE.HemisphereLight(P.hemiSky, P.hemiGnd, P.hemiI);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(P.sunColHex, P.sunI);
  sun.position.set(sunDir.x * 260, sunDir.y * 260 + 60, sunDir.z * 260);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbfd4f0, 0.42);
  fill.position.set(-160, 90, 140);
  scene.add(fill);

  // ---------------------------------------------------------------- far ridges
  const ridgeBack = buildRidge(13, 8, 46, P.ridgeBack, -420, 1);
  const ridgeFront = buildRidge(31, 0, 30, P.ridgeFront, -350, -1);
  scene.add(ridgeBack, ridgeFront);

  // ---------------------------------------------------------------- hills
  const SEG_X = 180;
  const SEG_Z = 170;
  const TW = 560;
  const TD = 380;
  const geo = new THREE.PlaneGeometry(TW, TD, SEG_X, SEG_Z);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const hillC = new THREE.Color(P.hill);
  const rockC = new THREE.Color(P.rock);
  const travC = new THREE.Color(P.travertine);
  const tmp = new THREE.Color();
  const Z0 = -235;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) + Z0;
    const h = Math.max(-12, hillAt(x, z));
    pos.setY(i, h);
    pos.setZ(i, z);
    const e = 2.0;
    const nx = (hillAt(x + e, z) - hillAt(x - e, z)) / (2 * e);
    const nz = (hillAt(x, z + e) - hillAt(x, z - e)) / (2 * e);
    const ny = 1 / Math.sqrt(1 + nx * nx + nz * nz);
    const steep = 1 - ny;
    const grain = 0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.5) * Math.sin(x * 0.23 - z * 0.31);
    // warm forest floor on gentle ground, pale travertine / rock on steep faces near water
    tmp.copy(hillC).lerp(rockC, Math.min(1, steep * 2.2));
    const shore = Math.max(0, 1 - Math.abs(h + 1) / 7.0);
    tmp.lerp(travC, Math.min(0.85, shore * 0.9));
    tmp.multiplyScalar(0.88 + 0.24 * grain);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(terrain);

  // ---------------------------------------------------------------- water
  const waterU = {
    uTime: { value: 0 }, uFade: { value: 1 },
    uMode: { value: P.mode },
    uDeep: { value: v3(P.water) }, uShallow: { value: v3(P.waterHi) },
    uFoam: { value: v3(P.foam) }, uWarm: { value: v3(P.warm) },
    uSkyHor: { value: v3(P.skyHor) }, uFogCol: { value: v3(P.fogCol) },
    uFogNear: { value: P.fogNear }, uFogFar: { value: P.fogFar }
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterU,
    vertexShader: /* glsl */`
      varying vec3 vWorld;
      varying float vDist;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uTime, uMode, uFade, uFogNear, uFogFar;
      uniform vec3 uDeep, uShallow, uFoam, uWarm, uSkyHor, uFogCol;
      varying vec3 vWorld;
      varying float vDist;
      ${NOISE}
      void main(){
        vec2 p = vWorld.xz;
        float t = uTime;
        vec3 col;
        if (uMode < 0.5) {
          // terraced pools: clear turquoise with caustic shimmer
          float n = fbm(p * 0.045 + vec2(t * 0.035, -t * 0.02));
          float n2 = fbm(p * 0.16 + vec2(-t * 0.05, t * 0.04));
          col = mix(uDeep, uShallow, 0.28 + 0.62 * n);
          float ca = pow(abs(sin(p.x * 0.24 + n * 5.5 + t * 0.28)), 4.0)
                   * pow(abs(sin(p.y * 0.28 + n2 * 5.0 - t * 0.22)), 4.0);
          col += uShallow * ca * 0.95;
          col += uFoam * smoothstep(0.80, 0.99, n2) * 0.12;
        } else if (uMode < 1.5) {
          // plunge pool under the falls
          float n = fbm(p * 0.10 + vec2(t * 0.06, t * 0.10));
          float n2 = fbm(p * 0.40 + vec2(-t * 0.22, t * 0.16));
          col = mix(uDeep, uShallow, 0.32 + 0.55 * n);
          float shore = smoothstep(34.0, -8.0, p.y + 96.0);
          col = mix(col, uFoam, shore * (0.30 + 0.60 * n2));
          float rip = pow(abs(sin(p.x * 0.42 + n * 4.0 + t * 0.85)), 6.0);
          col += uShallow * rip * 0.40;
        } else {
          // mirror lake: harbour sky + forest reflection, warm dusk glow, shimmer lines
          float d = clamp((-p.y - 6.0) / 165.0, 0.0, 1.0);
          float n = fbm(vec2(p.x * 0.05 + 3.0, p.y * 0.022));
          col = mix(uDeep, mix(uDeep, uShallow, 0.62), smoothstep(0.22, 0.86, n) * (1.0 - 0.55 * d));
          float band = smoothstep(0.46, 0.70, fbm(vec2(p.x * 0.055 + 1.3, 0.5)));
          vec3 refl = mix(vec3(0.10, 0.13, 0.22), uWarm, 0.55);
          col = mix(col, refl, band * (1.0 - d) * 0.58);
          col = mix(col, uSkyHor, smoothstep(0.42, 1.0, d) * 0.74);
          float sh = sin(p.y * 0.85 + t * 0.55 + sin(p.x * 0.12 + t * 0.18) * 2.2);
          col += uShallow * smoothstep(0.86, 0.99, sh * 0.5 + 0.5) * 0.18 * (0.35 + 0.65 * d);
          col += uFoam * smoothstep(0.82, 1.0, sh * 0.5 + 0.5) * 0.10 * d;
        }
        float fogF = smoothstep(uFogNear, uFogFar, vDist);
        col = mix(col, uFogCol, fogF);
        col *= mix(0.25, 1.0, uFade);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const water = new THREE.Mesh(new THREE.PlaneGeometry(760, 520, 1, 1), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, P.waterY, -190);
  water.renderOrder = 1;
  scene.add(water);

  // ---------------------------------------------------------------- terraced pools (pools variant)
  const terraces = [];
  if (P.pools) {
    const TER = [
      { x: 44, z: -86, r: 26, y: 8.2, sx: 1.40, sz: 0.52 },
      { x: 16, z: -66, r: 20, y: 6.0, sx: 1.42, sz: 0.52 },
      { x: 50, z: -50, r: 19, y: 4.2, sx: 1.48, sz: 0.50 },
      { x: 14, z: -36, r: 19, y: 2.6, sx: 1.54, sz: 0.48 },
      { x: 42, z: -22, r: 18, y: 1.2, sx: 1.60, sz: 0.46 }
    ];
    const travMat = new THREE.MeshLambertMaterial({ color: P.travertine });
    const rimMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(P.travertine).multiplyScalar(0.82) });
    TER.forEach((s) => {
      // pool water (slightly brighter shallow variant of the pool shader)
      const uw = {
        uTime: waterU.uTime, uFade: waterU.uFade, uMode: { value: 0 },
        uDeep: { value: v3(P.water).multiplyScalar(0.92) }, uShallow: { value: v3(P.waterHi) },
        uFoam: { value: v3(P.foam) }, uWarm: { value: v3(P.warm) },
        uSkyHor: { value: v3(P.skyHor) }, uFogCol: { value: v3(P.fogCol) },
        uFogNear: { value: P.fogNear }, uFogFar: { value: P.fogFar }
      };
      const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 56), new THREE.ShaderMaterial({
        uniforms: uw,
        vertexShader: waterMat.vertexShader,
        fragmentShader: waterMat.fragmentShader
      }));
      disc.rotation.x = -Math.PI / 2;
      disc.scale.set(s.r * s.sx, s.r * s.sz, 1);
      disc.position.set(s.x, s.y, s.z);
      scene.add(disc);
      // travertine rim + shallow basin wall
      const rim = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.14, 64), travMat);
      rim.rotation.x = -Math.PI / 2;
      rim.scale.set(s.r * s.sx, s.r * s.sz, 1);
      rim.position.set(s.x, s.y + 0.18, s.z);
      scene.add(rim);
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.6, 40, 1, true), rimMat);
      wall.scale.set(s.r * s.sx, 1, s.r * s.sz);
      wall.position.set(s.x, s.y - 0.75, s.z);
      scene.add(wall);
      terraces.push(disc);
    });
  }

  // ---------------------------------------------------------------- falls curtain (falls variant)
  let curtain = null;
  let curtainU = null;
  if (P.falls) {
    curtainU = {
      uTime: { value: 0 }, uFade: { value: 1 },
      uWhite: { value: new THREE.Color(0xf4fdff) },
      uCyan: { value: new THREE.Color(0x86cfdf) },
      uMist: { value: new THREE.Color(0xdff2fa) }
    };
    curtain = new THREE.Mesh(
      new THREE.PlaneGeometry(176, 38, 1, 1),
      new THREE.ShaderMaterial({
        uniforms: curtainU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: /* glsl */`
          varying vec2 vUv;
          void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: /* glsl */`
          precision highp float;
          uniform float uTime, uFade;
          uniform vec3 uWhite, uCyan, uMist;
          varying vec2 vUv;
          ${NOISE}
          void main(){
            float x = vUv.x, y = vUv.y;
            float band = 0.0;
            band += smoothstep(0.012, 0.05, x) * (1.0 - smoothstep(0.30, 0.345, x));
            band += smoothstep(0.375, 0.41, x) * (1.0 - smoothstep(0.665, 0.71, x));
            band += smoothstep(0.74, 0.775, x) * (1.0 - smoothstep(0.985, 1.0, x));
            float topEdge = 0.84 + 0.12 * fbm(vec2(x * 14.0, 0.3));
            float botEdge = 0.01 + 0.05 * fbm(vec2(x * 21.0, 2.3));
            float s1 = fbm(vec2(x * 120.0, y * 2.6 + uTime * 1.55));
            float s2 = fbm(vec2(x * 280.0 + 4.0, y * 5.0 + uTime * 2.6));
            float fall = smoothstep(0.02, 0.22, y);
            float a = band * smoothstep(topEdge, topEdge - 0.10, y) * smoothstep(botEdge, botEdge + 0.06, y);
            a *= (0.30 + 0.85 * smoothstep(0.30, 0.72, s1)) * (0.55 + 0.60 * s2);
            a *= mix(1.0, 0.35, fall);          // thin out at the very top
            vec3 col = mix(uCyan * 0.92, uWhite, clamp(smoothstep(0.34, 0.78, s2) * 0.9 + 0.10, 0.0, 1.0));
            col = mix(col, uMist, smoothstep(0.14, 0.0, y) * 0.85);
            a *= smoothstep(0.0, 0.05, y) * 0.96 * uFade;
            if (a < 0.012) discard;
            gl_FragColor = vec4(col, a);
          }
        `
      })
    );
    curtain.position.set(52, 21.0, -88.0);
    scene.add(curtain);

    // cliff face behind the curtain (noisy travertine wall)
    const cg = new THREE.PlaneGeometry(280, 48, 72, 18);
    const cp = cg.attributes.position;
    const cc = new Float32Array(cp.count * 3);
    const travBase = new THREE.Color(P.travertine);
    const travDark = new THREE.Color(P.travertine).multiplyScalar(0.62);
    const travWet = new THREE.Color(0x8fa9a4);
    const ctmp = new THREE.Color();
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i), y = cp.getY(i);
      const bump = 2.0 * Math.sin(x * 0.05 + 0.7) * Math.cos(y * 0.11) + 1.2 * Math.sin(x * 0.13 - 0.4);
      cp.setZ(i, bump);
      cp.setY(i, y + 2.5 * Math.sin(x * 0.03));
      const band = 0.5 + 0.5 * Math.sin(y * 0.55 + Math.sin(x * 0.08) * 1.6);
      const grain = 0.5 + 0.5 * Math.sin(x * 0.31 + y * 0.17);
      ctmp.copy(travBase).lerp(travDark, 0.18 + 0.34 * band + 0.16 * grain);
      const wet = Math.max(0, 1 - Math.abs(x - 52) / 96) * Math.max(0, 1 - y / 34);
      ctmp.lerp(travWet, Math.min(0.5, wet * 0.6));
      cc[i * 3] = ctmp.r; cc[i * 3 + 1] = ctmp.g; cc[i * 3 + 2] = ctmp.b;
    }
    cg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    cg.computeVertexNormals();
    const cliff = new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ vertexColors: true }));
    cliff.position.set(0, 19.0, -93.0);
    scene.add(cliff);
  }

  // ---------------------------------------------------------------- autumn forest (instanced cones)
  const rnd = seeded(20260707);
  const treeGeo = new THREE.ConeGeometry(1.0, 3.4, 6, 1);
  treeGeo.translate(0, 1.7, 0);
  const treeMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const NT = P.trees;
  const trees = new THREE.InstancedMesh(treeGeo, treeMat, NT);
  const dummy = new THREE.Object3D();
  const trnd = seeded(77);
  const tcols = P.treeCols.map((h) => new THREE.Color(h));
  let placed = 0;
  let guard = 0;
  while (placed < NT && guard < NT * 40) {
    guard++;
    const x = -250 + trnd() * 500;
    const z = -320 + trnd() * 196;            // behind the waterline (z < -116)
    if (z > -106) continue;
    const h = hillAt(x, z);
    if (h < 1.6 || h > 34) continue;
    const sc = 0.85 + trnd() * 1.15;
    dummy.position.set(x, h - 0.2, z);
    dummy.scale.set(sc, sc * (1.0 + trnd() * 0.45), sc);
    dummy.rotation.y = trnd() * 6.28;
    dummy.updateMatrix();
    trees.setMatrixAt(placed, dummy.matrix);
    const c = tcols[Math.floor(trnd() * tcols.length)].clone();
    c.multiplyScalar(0.82 + trnd() * 0.42);
    trees.setColorAt(placed, c);
    placed++;
  }
  trees.count = placed;
  trees.instanceMatrix.needsUpdate = true;
  if (trees.instanceColor) trees.instanceColor.needsUpdate = true;
  scene.add(trees);

  // ---------------------------------------------------------------- spray / mist particles (falls only)
  let mistU = null;
  let mistPts = null;
  if (P.falls) {
    const MN = 420;
    const mp = new Float32Array(MN * 3);
    const mph = new Float32Array(MN);
    const mr = seeded(31);
    for (let i = 0; i < MN; i++) {
      mp[i * 3] = 58 + (mr() * 2 - 1) * 62;
      mp[i * 3 + 1] = mr() * 18;
      mp[i * 3 + 2] = -88 + mr() * 34;
      mph[i] = mr();
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    mg.setAttribute('aPhase', new THREE.BufferAttribute(mph, 1));
    mistU = { uTime: { value: 0 }, uFade: { value: 1 }, uPix: { value: 1 }, uA: { value: 0.30 } };
    mistPts = new THREE.Points(mg, new THREE.ShaderMaterial({
      uniforms: mistU, transparent: true, depthWrite: false, blending: THREE.NormalBlending,
      vertexShader: /* glsl */`
        attribute float aPhase;
        uniform float uTime, uPix;
        varying float vA;
        void main(){
          vec3 p = position;
          p.y = mod(p.y + uTime * (0.7 + aPhase * 1.1), 22.0);
          p.x += sin(uTime * 0.45 + aPhase * 6.28) * 1.8;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float life = 1.0 - p.y / 22.0;
          vA = life * (0.5 + 0.5 * sin(uTime * 0.8 + aPhase * 31.0));
          gl_PointSize = (40.0 + 90.0 * aPhase) * uPix * (34.0 / max(-mv.z, 1.0));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform float uA, uFade;
        varying float vA;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = pow(smoothstep(1.0, 0.0, d), 1.9) * vA;
          if (a < 0.004) discard;
          gl_FragColor = vec4(0.94, 0.98, 1.0, a * uA * uFade);
        }
      `
    }));
    mistPts.frustumCulled = false;
    scene.add(mistPts);
  }

  // ---------------------------------------------------------------- floating light motes (pools / mirror)
  const MOTES = variant === 'pools' ? 160 : 0;
  let moteU = null;
  let motePts = null;
  if (MOTES) {
    const mp = new Float32Array(MOTES * 3);
    const mph = new Float32Array(MOTES);
    const mr = seeded(53);
    for (let i = 0; i < MOTES; i++) {
      mp[i * 3] = (mr() * 2 - 1) * 110;
      mp[i * 3 + 1] = 3 + mr() * 20;
      mp[i * 3 + 2] = -96 + mr() * 78;
      mph[i] = mr();
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    mg.setAttribute('aPhase', new THREE.BufferAttribute(mph, 1));
    moteU = { uTime: { value: 0 }, uFade: { value: 1 }, uPix: { value: 1 } };
    motePts = new THREE.Points(mg, new THREE.ShaderMaterial({
      uniforms: moteU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        attribute float aPhase;
        uniform float uTime, uPix;
        varying float vA;
        void main(){
          vec3 p = position;
          p.y += sin(uTime * 0.35 + aPhase * 9.0) * 1.6;
          p.x += sin(uTime * 0.22 + aPhase * 14.0) * 2.4;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vA = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 0.7 + aPhase * 37.0), 2.0);
          gl_PointSize = (3.0 + 5.0 * aPhase) * uPix * (44.0 / max(-mv.z, 1.0)) * 2.0;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform float uFade;
        varying float vA;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = pow(smoothstep(1.0, 0.0, d), 2.0) * vA;
          if (a < 0.004) discard;
          gl_FragColor = vec4(1.0, 0.92, 0.78, a * 0.55 * uFade);
        }
      `
    }));
    motePts.frustumCulled = false;
    scene.add(motePts);
  }

  return {
    variant, sky, terrain, water, terraces, curtain, trees, mistPts, motePts, hemi, sun, fill, ridgeBack, ridgeFront,
    setPixelScale(k) {
      if (mistU) mistU.uPix.value = k;
      if (moteU) moteU.uPix.value = k;
    },
    update(t, o = {}) {
      const f = o.fade === undefined ? 1 : o.fade;
      skyU.uTime.value = t; skyU.uFade.value = f;
      waterU.uTime.value = t; waterU.uFade.value = f;
      if (curtainU) { curtainU.uTime.value = t; curtainU.uFade.value = f; }
      if (mistU) { mistU.uTime.value = t; mistU.uFade.value = f; }
      if (moteU) { moteU.uTime.value = t; moteU.uFade.value = f; }
    }
  };
}
