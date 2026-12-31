// site/shared/space.js
// Procedural night sky for chapter 04: deep-indigo dome with a warm Milky Way band and a violet
// nebula, three tiers of stars (far / bright / warm) and slow drifting stardust.
// No textures, no external assets — everything is generated in shaders.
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
    for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(11.3, 7.7); a *= 0.5; }
    return s;
  }
`;

const STAR_VERT = /* glsl */`
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPix;
  varying vec3 vColor;
  varying float vTw;
  void main(){
    vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float tw = 0.72 + 0.28 * sin(uTime * (0.6 + aPhase * 1.7) + aPhase * 37.0);
    vTw = tw;
    gl_PointSize = aSize * uPix * (0.85 + 0.3 * tw) * (60.0 / max(-mv.z, 1.0));
    gl_Position = projectionMatrix * mv;
  }
`;

const STAR_FRAG = /* glsl */`
  precision highp float;
  uniform float uFade;
  varying vec3 vColor;
  varying float vTw;
  void main(){
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    float core = smoothstep(1.0, 0.0, d);
    float a = pow(core, 2.6) + 0.35 * pow(core, 8.0);
    if (a < 0.004) discard;
    gl_FragColor = vec4(vColor * (0.75 + 0.55 * vTw) * a * uFade, a * uFade);
  }
`;

export function createSpace(scene, opts = {}) {
  const rand = (() => {
    let s = 1337;
    return () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
  })();

  // ---------------------------------------------------------------- sky dome
  const skyU = {
    uTime: { value: 0 },
    uDawn: { value: 1 },
    uNebula: { value: 1 }
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyU,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uTime, uDawn, uNebula;
      varying vec3 vDir;
      ${NOISE}
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        // vertical gradient: deep indigo zenith -> slightly lifted horizon
        vec3 zen = vec3(0.0016, 0.0028, 0.0078);
        vec3 mid = vec3(0.0032, 0.0052, 0.0140);
        vec3 hor = vec3(0.0072, 0.0092, 0.0210);
        vec3 col = mix(hor, mid, smoothstep(-0.08, 0.22, h));
        col = mix(col, zen, smoothstep(0.18, 0.78, h));

        // Milky Way: band on a tilted great circle
        vec3 n = normalize(vec3(0.42, 0.46, -0.78));
        float band = 1.0 - abs(dot(d, n));
        float bmask = smoothstep(0.74, 0.995, band);
        vec2 q = vec2(atan(d.x, d.z) * 2.45, d.y * 4.6);
        float cloud = fbm(q * 1.55 + vec2(0.0, uTime * 0.004));
        float dust = fbm(q * 4.1 + 3.7);
        float mw = bmask * (0.34 + 0.80 * smoothstep(0.30, 0.82, cloud));
        mw *= 0.55 + 0.60 * smoothstep(0.16, 0.62, dust);
        vec3 mwCol = mix(vec3(0.16, 0.20, 0.34), vec3(0.46, 0.38, 0.27), smoothstep(0.35, 0.78, cloud));
        col += mwCol * mw * 0.125 * uDawn;
        // dark dust lanes across the band
        float lane = smoothstep(0.52, 0.76, fbm(q * 2.9 + vec2(7.1, 2.3)));
        col *= 1.0 - 0.36 * bmask * lane;

        // violet nebula (upper right) + a faint teal wisp (left)
        vec3 nd = normalize(vec3(0.62, 0.34, -0.70));
        float neb = pow(max(dot(d, nd), 0.0), 9.0);
        float nn = fbm(d.xz * 3.6 + 4.2);
        col += vec3(0.20, 0.12, 0.42) * neb * (0.25 + 0.55 * nn) * 0.10 * uNebula * uDawn;
        vec3 nd2 = normalize(vec3(-0.66, 0.18, -0.72));
        float neb2 = pow(max(dot(d, nd2), 0.0), 14.0);
        col += vec3(0.10, 0.22, 0.38) * neb2 * 0.045 * uNebula * uDawn;

        col *= mix(0.20, 1.0, uDawn);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 48, 32), skyMat);
  sky.renderOrder = -10;
  scene.add(sky);

  // ---------------------------------------------------------------- stars (3 tiers)
  const starU = {
    uTime: { value: 0 },
    uPix: { value: 1 },
    uFade: { value: 1 }
  };
  const starMat = new THREE.ShaderMaterial({
    uniforms: starU,
    vertexShader: STAR_VERT,
    fragmentShader: STAR_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending
  });

  function buildStars(count, tier) {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const ph = new Float32Array(count);
    const C = new THREE.Color();
    for (let i = 0; i < count; i++) {
      // upper hemisphere-biased shell, radius 120..300
      let x, y, z, tries = 0;
      do {
        x = rand() * 2 - 1;
        y = rand() * 2 - 1;
        z = rand() * 2 - 1;
        tries++;
      } while (x * x + y * y + z * z > 1 || (y < -0.25 && tries < 8) || (Math.abs(x) + Math.abs(y) + Math.abs(z) < 0.2 && tries < 12));
      const l = Math.hypot(x, y, z) || 1;
      const r = 120 + rand() * 190;
      pos[i * 3] = (x / l) * r;
      pos[i * 3 + 1] = (y / l) * r * 0.92 + 10;
      pos[i * 3 + 2] = (z / l) * r - 30;
      if (tier === 0) {
        // far field: pale blue-white, tiny
        C.setRGB(0.78 + rand() * 0.16, 0.84 + rand() * 0.12, 1.0);
        size[i] = 1.2 + rand() * 1.6;
      } else if (tier === 1) {
        // bright stars: white with slight tint
        const t = rand();
        C.setRGB(0.92 + 0.08 * t, 0.95, 1.0 - 0.05 * t);
        size[i] = 3.2 + rand() * 3.4;
      } else {
        // warm stars
        C.setRGB(1.0, 0.86 + rand() * 0.08, 0.68 + rand() * 0.14);
        size[i] = 3.0 + rand() * 3.0;
      }
      col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b;
      ph[i] = rand();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
    const pts = new THREE.Points(g, starMat);
    pts.frustumCulled = false;
    pts.renderOrder = -5 + tier;
    return pts;
  }

  const starField = new THREE.Group();
  starField.add(buildStars(2600, 0));
  starField.add(buildStars(340, 1));
  starField.add(buildStars(180, 2));
  scene.add(starField);

  // ---------------------------------------------------------------- stardust (near drifting motes)
  const dustCount = 420;
  const dpos = new Float32Array(dustCount * 3);
  const dcol = new Float32Array(dustCount * 3);
  const dsize = new Float32Array(dustCount);
  const dph = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dpos[i * 3] = (rand() * 2 - 1) * 26;
    dpos[i * 3 + 1] = -4 + rand() * 18;
    dpos[i * 3 + 2] = -16 + rand() * 26;
    const warm = rand();
    dcol[i * 3] = 0.86 + 0.14 * warm;
    dcol[i * 3 + 1] = 0.84 + 0.10 * warm;
    dcol[i * 3 + 2] = 0.92 - 0.2 * warm;
    dsize[i] = 1.0 + rand() * 2.4;
    dph[i] = rand();
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dustGeo.setAttribute('aColor', new THREE.BufferAttribute(dcol, 3));
  dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dsize, 1));
  dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dph, 1));
  const dustMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFade: { value: 0.55 },
      uPix: { value: 1 },
      uDrift: { value: 1 }
    },
    vertexShader: /* glsl */`
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uTime, uPix, uDrift;
      varying vec3 vColor;
      varying float vTw;
      void main(){
        vColor = aColor;
        vec3 p = position;
        p.x += sin(uTime * 0.11 + aPhase * 6.283) * 0.9 * uDrift;
        p.y += cos(uTime * 0.09 + aPhase * 9.42) * 0.7 * uDrift + 0.18 * uDrift * sin(uTime * 0.05 + aPhase * 3.0);
        p.z += sin(uTime * 0.07 + aPhase * 4.13) * 0.6 * uDrift;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vTw = 0.55 + 0.45 * sin(uTime * (0.7 + aPhase) + aPhase * 19.0);
        gl_PointSize = aSize * uPix * (48.0 / max(-mv.z, 1.0));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uFade;
      varying vec3 vColor;
      varying float vTw;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.0, d);
        a = pow(a, 2.2) * (0.35 + 0.65 * vTw);
        if (a < 0.004) discard;
        gl_FragColor = vec4(vColor, a * uFade);
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  dust.renderOrder = 4;
  scene.add(dust);

  let pixelScale = opts.pixelScale || 1.0;

  return {
    sky, starField, dust,
    starU, skyU, dustU: dustMat.uniforms,
    setPixelScale(k) {
      pixelScale = k;
      starU.uPix.value = k;
      dustMat.uniforms.uPix.value = k;
    },
    update(t, o = {}) {
      skyU.uTime.value = t;
      skyU.uDawn.value = o.dawn === undefined ? 1 : o.dawn;
      skyU.uNebula.value = o.nebula === undefined ? 1 : o.nebula;
      starU.uTime.value = t;
      starU.uFade.value = o.stars === undefined ? 1 : o.stars;
      dustMat.uniforms.uTime.value = t;
      dustMat.uniforms.uFade.value = o.dust === undefined ? 0.55 : o.dust;
      dustMat.uniforms.uDrift.value = o.drift === undefined ? 1 : o.drift;
      // slow sky drift
      const yaw = o.yaw === undefined ? 0 : o.yaw;
      sky.rotation.y = yaw;
      starField.rotation.y = yaw;
      starField.rotation.x = o.pitch === undefined ? 0 : o.pitch;
      starField.scale.setScalar(pixelScale === 1 ? 1 : 1);
    }
  };
}
