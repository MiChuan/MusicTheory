// site/shared/ocean.js
// Procedural sunset coast for chapter 03: sky dome (sun + cirrus), sea with swell and sun glitter,
// beach with foam line, and warm sea-mist particles. No textures, no external assets.
import * as THREE from 'three';

export const SUN_DIR = new THREE.Vector3(-0.38, 0.105, -1.0).normalize();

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

export function createOcean(scene) {
  const sunDir = SUN_DIR.clone();

  // ---------------------------------------------------------------- sky dome
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDir },
      uTime: { value: 0 },
      uDawn: { value: 1 }
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uSunDir;
      uniform float uTime, uDawn;
      varying vec3 vDir;
      ${NOISE}
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 zen = vec3(0.030, 0.052, 0.190);
        vec3 mid = vec3(0.230, 0.092, 0.120);
        vec3 hor = vec3(1.020, 0.500, 0.230);
        vec3 col = mix(hor, mid, smoothstep(-0.01, 0.15, h));
        col = mix(col, zen, smoothstep(0.10, 0.62, h));

        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        float disc = smoothstep(0.99948, 0.99982, sd);
        float glow1 = pow(sd, 1200.0);
        float glow2 = pow(sd, 55.0);
        float glow3 = pow(sd, 5.0);
        col += vec3(1.35, 0.86, 0.48) * (disc * 2.0 + glow1 * 0.75);
        col += vec3(1.00, 0.44, 0.16) * glow2 * 0.40;
        col += vec3(0.78, 0.28, 0.10) * glow3 * 0.15;

        // cirrus streaks, lit from the sun side
        float az = atan(d.x, -d.z);
        float band = 0.0;
        if (h > 0.004) {
          vec2 q = vec2(az * 2.1 + uTime * 0.0045, h * 23.0);
          float n = fbm(q * vec2(1.0, 1.0) + vec2(0.0, 1.3));
          band = smoothstep(0.52, 0.86, n) * smoothstep(0.004, 0.045, h) * (1.0 - smoothstep(0.09, 0.30, h));
        }
        vec3 cloudCol = mix(vec3(0.22, 0.10, 0.13), vec3(1.10, 0.58, 0.30), pow(max(dot(d, normalize(uSunDir)), 0.0), 3.0) * 0.8 + 0.22);
        col = mix(col, cloudCol, band * 0.50);

        // horizon haze + below-horizon fade
        col = mix(col, vec3(1.00, 0.52, 0.26), exp(-abs(h) * 40.0) * 0.30);
        col = mix(col, vec3(0.05, 0.055, 0.075), smoothstep(0.0, -0.05, h));
        col *= uDawn;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(520, 48, 32), skyMat);
  sky.frustumCulled = false;
  scene.add(sky);

  // ---------------------------------------------------------------- sea
  const seaGeo = new THREE.PlaneGeometry(420, 400, 200, 180);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSunDir: { value: sunDir }, uDawn: { value: 1 } },
    vertexShader: /* glsl */`
      uniform float uTime;
      varying vec3 vW;
      varying vec3 vN;
      varying float vH;
      float swell(vec2 p, float t){
        float h = 0.0;
        h += sin(p.x * 0.105 + t * 0.55) * 0.20;
        h += sin(p.y * 0.165 - t * 0.72 + 1.7) * 0.15;
        h += sin((p.x * 0.085 + p.y * 0.12) + t * 1.10) * 0.085;
        h += sin((p.x * 0.30 - p.y * 0.26) + t * 1.85) * 0.035;
        return h;
      }
      void main(){
        vec3 p = position;
        float att = 1.0 - 0.82 * smoothstep(45.0, 170.0, length(p.xz));
        float h0 = swell(p.xz, uTime) * att;
        float e = 0.9;
        float hx = swell(p.xz + vec2(e, 0.0), uTime) * att;
        float hz = swell(p.xz + vec2(0.0, e), uTime) * att;
        p.y += h0;
        vH = h0;
        vN = normalize(vec3(-(hx - h0) / e, 1.0, -(hz - h0) / e));
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vW = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uSunDir;
      uniform float uTime, uDawn;
      varying vec3 vW;
      varying vec3 vN;
      varying float vH;
      ${NOISE}
      void main(){
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vW);
        vec3 sun = normalize(uSunDir);

        // base water colour, deep -> shallow near the shore line (z ~ +10)
        float nearShore = smoothstep(-55.0, 10.0, vW.z);
        vec3 cDeep = vec3(0.010, 0.040, 0.095);
        vec3 cMid  = vec3(0.020, 0.080, 0.125);
        vec3 cNear = vec3(0.060, 0.205, 0.195);
        vec3 col = mix(cDeep, cMid, smoothstep(-260.0, -20.0, vW.z));
        col = mix(col, cNear, nearShore * 0.85);

        // fresnel reflection of the sunset sky
        float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 refl = mix(vec3(0.95, 0.48, 0.24), vec3(0.32, 0.14, 0.20), smoothstep(0.02, 0.26, N.y + 0.12));
        col = mix(col, refl, clamp(fres * 0.85, 0.0, 0.80));

        // sun glitter
        vec3 R = reflect(-V, N);
        float sp = max(dot(R, sun), 0.0);
        float spec = pow(sp, 360.0) * 2.6 + pow(sp, 30.0) * 0.30;
        float glit = 0.55 + 0.9 * vnoise(vW.xz * vec2(1.7, 2.6) + vec2(0.0, uTime * 0.85));
        col += vec3(1.55, 0.92, 0.48) * spec * glit;

        // foam / wave crests near the shore
        float fz = vW.z + 0.75 * sin(vW.x * 0.52 + uTime * 1.05) + 0.35 * sin(vW.x * 1.31 - uTime * 0.7);
        float foam = smoothstep(8.4, 11.6, fz);
        float crest = smoothstep(0.16, 0.34, vH) * nearShore * 0.55;
        vec3 foamCol = vec3(1.05, 0.94, 0.82);
        col = mix(col, foamCol, clamp((foam * 0.85 + crest * 0.5) * (0.55 + 0.45 * vnoise(vW.xz * 3.0 + uTime * 0.4)), 0.0, 0.92));

        // distance haze toward horizon
        float dist = length(cameraPosition - vW);
        col = mix(col, vec3(0.68, 0.36, 0.19), smoothstep(70.0, 300.0, dist) * 0.7);
        col *= uDawn;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.position.set(0, -0.32, -186);
  sea.frustumCulled = false;
  scene.add(sea);

  // ---------------------------------------------------------------- beach
  const beachGeo = new THREE.PlaneGeometry(130, 78, 90, 70);
  beachGeo.rotateX(-Math.PI / 2);
  {
    const pos = beachGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i) + 49; // world z in [10, 88]
      const up = Math.min(1, Math.max(0, (z - 9.0) / 16.0));
      const dune = Math.sin(x * 0.35 + 0.8) * 0.10 + Math.sin(x * 0.13 - 1.1) * 0.16 + Math.sin(x * 0.85 + z * 0.2) * 0.04;
      pos.setY(i, -0.50 + up * up * 1.25 + dune * up);
    }
    beachGeo.computeVertexNormals();
  }
  const beachMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSunDir: { value: sunDir }, uDawn: { value: 1 } },
    vertexShader: /* glsl */`
      varying vec3 vW;
      varying vec3 vN;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform vec3 uSunDir;
      uniform float uTime, uDawn;
      varying vec3 vW;
      varying vec3 vN;
      ${NOISE}
      void main(){
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vW);
        float wet = 1.0 - smoothstep(10.5, 15.5, vW.z + 0.5 * sin(vW.x * 0.5 + uTime * 0.8));
        vec3 dry = vec3(0.360, 0.205, 0.095);
        vec3 wetc = vec3(0.105, 0.065, 0.040);
        float ripple = vnoise(vW.xz * vec2(3.2, 5.5));
        vec3 col = mix(dry, wetc, wet);
        col *= 0.86 + 0.28 * ripple;
        // low sun grazing warm light + sky sheen on the wet sand
        float ndl = max(dot(N, normalize(uSunDir)), 0.0);
        col += vec3(0.55, 0.26, 0.10) * ndl * 0.35;
        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        col = mix(col, vec3(0.95, 0.50, 0.26), wet * fres * 0.45);
        // thin foam sheet creeping on the sand
        float sheet = smoothstep(10.6, 9.2, vW.z + 0.55 * sin(vW.x * 0.42 + uTime * 0.95));
        col = mix(col, vec3(1.02, 0.93, 0.82), sheet * (0.45 + 0.35 * vnoise(vW.xz * 2.4 + uTime * 0.5)));
        col *= uDawn;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const beach = new THREE.Mesh(beachGeo, beachMat);
  beach.position.set(0, 0, 49);
  scene.add(beach);

  // ---------------------------------------------------------------- spray / mist
  const N = 520;
  const pos = new Float32Array(N * 3);
  const phase = new Float32Array(N);
  const scl = new Float32Array(N);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < N; i++) {
    pos[i * 3] = -40 + rnd() * 80;
    pos[i * 3 + 1] = -0.1 + rnd() * 7.0;
    pos[i * 3 + 2] = -6 + rnd() * 17;
    phase[i] = rnd() * 6.2831;
    scl[i] = 0.5 + rnd() * 1.1;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  mistGeo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  mistGeo.setAttribute('aScale', new THREE.BufferAttribute(scl, 1));
  const mistMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uFade: { value: 1 } },
    vertexShader: /* glsl */`
      attribute float aPhase;
      attribute float aScale;
      uniform float uTime;
      varying float vA;
      void main(){
        vec3 p = position;
        p.x += sin(uTime * 0.21 + aPhase) * 1.2 + uTime * 0.35;
        p.y += sin(uTime * 0.33 + aPhase * 1.7) * 0.35 + fract(uTime * 0.02 + aPhase) * 0.8;
        p.z += cos(uTime * 0.19 + aPhase * 0.6) * 0.8;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aScale * 7.0 * (14.0 / max(-mv.z, 1.0));
        vA = 0.35 + 0.35 * sin(uTime * 0.9 + aPhase * 2.3);
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uFade;
      varying float vA;
      void main(){
        vec2 d = gl_PointCoord - 0.5;
        float a = smoothstep(0.5, 0.0, length(d));
        gl_FragColor = vec4(vec3(1.0, 0.72, 0.42) * a * vA * uFade, a * vA * uFade);
      }
    `
  });
  const mist = new THREE.Points(mistGeo, mistMat);
  mist.frustumCulled = false;
  scene.add(mist);

  // ---------------------------------------------------------------- lights (for any lit props)
  const sunLight = new THREE.DirectionalLight(0xffb070, 2.2);
  sunLight.position.copy(sunDir).multiplyScalar(30);
  scene.add(sunLight);
  scene.add(new THREE.HemisphereLight(0xffc48a, 0x0c2430, 0.85));
  scene.add(new THREE.AmbientLight(0x3a2a22, 0.6));

  function update(t, opts = {}) {
    const dawn = opts.dawn === undefined ? 1 : opts.dawn;
    skyMat.uniforms.uTime.value = t;
    skyMat.uniforms.uDawn.value = dawn;
    seaMat.uniforms.uTime.value = t;
    seaMat.uniforms.uDawn.value = dawn;
    beachMat.uniforms.uTime.value = t;
    beachMat.uniforms.uDawn.value = dawn;
    mistMat.uniforms.uTime.value = t;
    mistMat.uniforms.uFade.value = dawn;
  }

  return { sky, sea, beach, mist, update, sunDir };
}
