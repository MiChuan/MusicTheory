// Chapter 02 show: warm daylight world, seven segments (180 s).
import * as THREE from 'three';
import {
  PAL, makeSky, makeGround, makeGrass, makeDust, makeGlow, makeBeam, makePillar,
  makeArc, makeArcRays, makeRing12, makeBeads, makeWave, makeSteps, makePool
} from './objects.js';
import { clamp, lerp, smooth, seg, win } from '../../js/util.js';

const W = 1920;
const H = 1080;

export function createShow(stage, tl) {
  const { scene, camera, finalPass } = stage;
  const L = {};
  tl.lines.forEach((l) => { L[l.id] = l; });
  const SG = {};
  tl.segments.forEach((s) => { SG[s.id] = s; });

  // ------------------------------------------------------------ DOM helpers
  const $ = (id) => document.getElementById(id);
  const labelsEl = $('labels');
  const cardsEl = $('cards');
  const subEl = $('sub');
  const subTxt = $('subTxt');
  const titleEl = $('title');
  const endEl = $('endcard');
  const hudEl = $('hud');
  const tcEl = $('tc');
  const eqA = $('eq-a');
  const eqB = $('eq-b');
  const exRows = Array.from(document.querySelectorAll('#c-ex .exrow'));

  const labels = [];
  function mkLabel(html, cls) {
    const el = document.createElement('div');
    el.className = 'lbl ' + (cls || '');
    el.innerHTML = html;
    el.style.opacity = '0';
    labelsEl.appendChild(el);
    labels.push(el);
    return el;
  }
  function clearLabels() {
    for (let i = 0; i < labels.length; i++) {
      if (labels[i].__on) { labels[i].style.opacity = '0'; labels[i].__on = false; }
    }
  }
  const cards = Array.from(cardsEl.querySelectorAll('.card, .bigcap'));
  function clearCards() {
    for (let i = 0; i < cards.length; i++) {
      if (cards[i].__on) { cards[i].style.opacity = '0'; cards[i].__on = false; }
    }
  }
  function card(id, alpha, ty = 0, scale = 1) {
    const el = $(id);
    if (!el) return;
    if (alpha <= 0.003) {
      if (el.__on) { el.style.opacity = '0'; el.__on = false; }
      return;
    }
    el.__on = true;
    el.style.opacity = alpha.toFixed(3);
    if (ty !== 0 || scale !== 1) {
      el.style.transform = 'translateY(' + ty.toFixed(1) + 'px) scale(' + scale.toFixed(4) + ')';
    }
  }
  function setText(el, html) {
    if (el.__html !== html) { el.__html = html; el.innerHTML = html; }
  }
  function toggleClass(el, cls, on) {
    const k = '__c_' + cls;
    if (el[k] !== on) { el[k] = on; el.classList.toggle(cls, on); }
  }

  const _v = new THREE.Vector3();
  const _v2 = new THREE.Vector3();
  const _v3 = new THREE.Vector3();
  function place(el, pos, alpha, scale = 1, dx = 0, dy = 0) {
    if (alpha <= 0.002) {
      if (el.__on) { el.style.opacity = '0'; el.__on = false; }
      return;
    }
    _v.copy(pos).project(camera);
    if (_v.z > 1) {
      if (el.__on) { el.style.opacity = '0'; el.__on = false; }
      return;
    }
    const x = (_v.x * 0.5 + 0.5) * W + dx;
    const y = (-_v.y * 0.5 + 0.5) * H + dy;
    el.__on = true;
    el.style.opacity = alpha.toFixed(3);
    el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%) scale(' + scale.toFixed(3) + ')';
  }
  // helper: 1-based visibility window with fade
  const w = (t, a, b, f = 0.3) => win(t, a, b, f);

  // ------------------------------------------------------------ camera keys
  const CAM = [
    [0, 0.0, 2.05, 10.8, 0, 1.8, -1.0],
    [3, 0.0, 1.9, 9.6, 0, 2.0, -1.2],
    [7.5, 0.2, 1.9, 9.2, 0, 2.0, -1.2],
    [9.5, 0.0, 2.0, 9.9, 0, 2.0, -1.2],
    [15, -0.3, 2.0, 9.3, 0, 2.0, -1.2],
    [21, -1.0, 1.95, 8.5, -0.8, 1.9, -1.2],
    [26, -0.4, 1.9, 8.2, -0.3, 1.7, -1.2],
    [31, 1.0, 1.9, 8.4, 0.8, 1.7, -1.2],
    [39, 0.0, 2.05, 9.6, 0, 1.9, -1.2],
    [44, 0.0, 2.0, 9.2, 0, 1.9, -1.1],
    [48, 0.0, 1.75, 8.0, 0, 2.1, 1.0],
    [53, 0.4, 1.9, 7.6, 0, 2.0, 1.3],
    [58, 0.0, 2.2, 8.6, 0, 2.7, -1.4],
    [63, 0.0, 2.3, 9.4, 0, 2.5, -1.4],
    [68, -1.2, 3.6, 9.4, 0, 1.2, -1.8],
    [73, 1.6, 4.8, 8.8, 0, 0.9, -1.8],
    [79, -1.4, 4.9, 8.6, 0, 1.0, -1.8],
    [84, 0.0, 4.6, 9.8, 0, 1.3, -1.8],
    [88, 0.0, 2.0, 9.2, 0, 1.8, 0.0],
    [93, -1.2, 1.9, 8.6, 0.2, 1.9, 0.0],
    [99, 0.9, 2.0, 8.8, 0.2, 2.0, 0.0],
    [105, -0.7, 2.05, 9.2, 0.2, 1.9, 0.0],
    [112, 0.0, 2.2, 9.8, 0.1, 1.7, 0.0],
    [118, 0.2, 2.1, 10.0, -0.4, 1.0, 0.4],
    [123, -2.4, 2.0, 8.4, -3.1, 0.85, 0.55],
    [129, -3.5, 1.85, 7.8, -4.1, 0.75, 0.55],
    [136, -3.8, 1.9, 7.6, -4.2, 0.9, 0.55],
    [143, -2.6, 1.9, 7.8, -3.4, 0.85, 0.55],
    [149, 0.5, 3.4, 9.8, -1.2, 0.6, 0.4],
    [154, 0.5, 3.9, 10.6, -0.8, 0.5, 0.4],
    [158, 0.0, 2.1, 9.4, 0, 1.5, 0.7],
    [163, 0.2, 2.2, 9.0, 0, 2.2, -1.0],
    [169, 0.0, 2.4, 9.8, 0, 1.8, -1.5],
    [174, 0.0, 2.55, 11.2, 0, 2.25, -1.3],
    [180, 0.0, 2.85, 11.8, 0, 2.35, -1.5]
  ];
  function camAt(t) {
    let i = 0;
    while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
    const k0 = CAM[Math.max(0, i - 1)];
    const k1 = CAM[i];
    const k2 = CAM[i + 1];
    const k3 = CAM[Math.min(CAM.length - 1, i + 2)];
    const u = clamp((t - k1[0]) / (k2[0] - k1[0]));
    const u2 = u * u;
    const u3 = u2 * u;
    const out = [];
    for (let c = 1; c <= 6; c++) {
      const p0 = k0[c], p1 = k1[c], p2 = k2[c], p3 = k3[c];
      out.push(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3));
    }
    return out;
  }

  // ------------------------------------------------------------ world
  const sky = makeSky();
  scene.add(sky.mesh);
  const ground = makeGround();
  scene.add(ground.mesh);
  const grass = makeGrass(22000);
  scene.add(grass.mesh);
  const dust = makeDust(700);
  scene.add(dust.points);

  const hemi = new THREE.HemisphereLight(0xbcd8ff, 0x3f5a2a, 0.75);
  scene.add(hemi);
  const sunLight = new THREE.DirectionalLight(0xffd9a8, 2.4);
  sunLight.position.set(-8, 7, -5);
  scene.add(sunLight);

  // --- arc (12-step light ladder)
  const arcPos = new THREE.Vector3(0, 0.45, -1.1);
  const arc = makeArc(4.5, 0.30);
  arc.group.position.copy(arcPos);
  arc.group.scale.x = -1; // low (C) on the left, high (B) on the right
  scene.add(arc.group);
  const arcRays = makeArcRays(arc, arcPos, true);
  scene.add(arcRays.group);

  // --- 12-tick ring
  const ring12 = makeRing12(2.9);
  ring12.group.position.set(0, 2.6, -1.2);
  scene.add(ring12.group);

  // --- partial series beads
  const beads = makeBeads();
  scene.add(beads.group);

  // --- waves
  const waveMain = makeWave({ color: PAL.gold, length: 5.6, thick: 0.11 });
  waveMain.mesh.position.set(0, 1.62, 2.0);
  const wave2 = makeWave({ color: PAL.white, length: 5.6, thick: 0.06 });
  wave2.mesh.position.set(0, 2.12, 1.72);
  const wave3 = makeWave({ color: PAL.amber, length: 5.6, thick: 0.06 });
  wave3.mesh.position.set(0, 2.60, 1.55);
  scene.add(waveMain.mesh, wave2.mesh, wave3.mesh);

  // --- 3:2 pillars (03c)
  const p3A = makePillar(PAL.amber, 0.07);
  const p3B = makePillar(PAL.amber, 0.07);
  p3A.group.position.set(-0.95, 0, -0.5);
  p3B.group.position.set(0.95, 0, -0.5);
  p3A.setH(1.28); p3B.setH(1.92);
  scene.add(p3A.group, p3B.group);

  // --- fifth ring (03d-g, 06c, 07)
  const P5_N = 12;
  const P5_R = 2.75;
  const P5_PC = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];
  const P5_NAMES = ['C', 'G', 'D', 'A', 'E', 'B', '♯F', '♯C', '♯G', '♯D', '♯A', '♯E'];
  const p5Group = new THREE.Group();
  p5Group.position.set(0, 0.05, -1.6);
  scene.add(p5Group);
  const p5 = [];
  for (let i = 0; i < P5_N; i++) {
    const a = (90 + i * 30) * Math.PI / 180;
    const x = Math.cos(a) * P5_R;
    const z = Math.sin(a) * P5_R;
    const h = 0.95 + P5_PC[i] * 0.085;
    const api = makePillar(PAL.amber, 0.06);
    api.group.position.set(x, 0, z);
    api.setH(h);
    p5Group.add(api.group);
    p5.push({ api, a, x, z, h });
  }
  // gap wedge between pillar 11 and pillar 0
  const gapAngle0 = (60 - 8) * Math.PI / 180;
  const gapLen = (30 - 16) * Math.PI / 180;
  const gapMat = new THREE.MeshBasicMaterial({ color: 0xfff2d6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const gapMesh = new THREE.Mesh(new THREE.RingGeometry(P5_R - 0.24, P5_R + 0.24, 24, 1, gapAngle0, gapLen), gapMat);
  gapMesh.rotation.x = Math.PI / 2;
  gapMesh.position.y = 0.06;
  p5Group.add(gapMesh);
  const gapGlow = makeGlow(0xfff0d2, 2.0);
  gapGlow.mesh.position.set(Math.cos(75 * Math.PI / 180) * P5_R, 0.2, Math.sin(75 * Math.PI / 180) * P5_R);
  p5Group.add(gapGlow.mesh);

  // --- triad (04)
  const triadGroup = new THREE.Group();
  triadGroup.position.set(0.1, 0, 0.1);
  scene.add(triadGroup);
  const TRI = [
    { name: 'do', x: -1.55, z: 0.35, h: 1.8 },
    { name: 'mi', x: 0.15, z: -0.35, h: 2.25 },
    { name: 'sol', x: 1.75, z: 0.35, h: 2.7 }
  ];
  const triP = TRI.map((p) => {
    const api = makePillar(PAL.amber, 0.075);
    api.group.position.set(p.x, 0, p.z);
    api.setH(p.h);
    triadGroup.add(api.group);
    return api;
  });
  const triBeams = TRI.map((p) => {
    const b = makeBeam(0xffc47a);
    b.setEnds(new THREE.Vector3(p.x - 2.1, 6.6, p.z - 0.6), new THREE.Vector3(p.x, 0.03, p.z), 0.42);
    triadGroup.add(b.mesh);
    return b;
  });
  const triPools = TRI.map((p) => {
    const pl = makePool(0xffe4b2);
    pl.mesh.position.set(p.x, 0.04, p.z);
    pl.mesh.scale.setScalar(1.5);
    triadGroup.add(pl.mesh);
    return pl;
  });
  const triPoolC = makePool(0xfff0d0);
  triPoolC.mesh.position.set(0.1, 0.035, 0.12);
  triPoolC.mesh.scale.setScalar(4.6);
  triadGroup.add(triPoolC.mesh);
  const triEdges = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => {
    const bm = makeBeam(0xffcf8a);
    bm.setEnds(new THREE.Vector3(TRI[a].x, 0.06, TRI[a].z), new THREE.Vector3(TRI[b].x, 0.06, TRI[b].z), 0.07);
    bm.mesh.position.z = 0.36;
    triadGroup.add(bm.mesh);
    return bm;
  });
  const ghostGroup = new THREE.Group();
  triadGroup.add(ghostGroup);
  const ghostEdges = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => {
    const bm = makeBeam(0xff8a4a);
    ghostGroup.add(bm.mesh);
    return { bm, a, b };
  });
  const ghostPillars = TRI.map((p) => {
    const api = makePillar(PAL.ember, 0.045);
    ghostGroup.add(api.group);
    return api;
  });

  // --- steps (05)
  const steps = makeSteps();
  scene.add(steps.group);
  const stepTop = (i) => new THREE.Vector3(steps.steps[i].x, steps.steps[i].h + 0.02, steps.steps[i].z);
  const bNatH = makeBeam(0xffc47a, true); scene.add(bNatH.mesh);
  const bNatW = makeBeam(0xffc47a, true); scene.add(bNatW.mesh);
  const bChrW = makeBeam(0xffc47a, true); scene.add(bChrW.mesh);
  const bVert1 = makeBeam(0xffe0b0, true); scene.add(bVert1.mesh);
  const bVert2 = makeBeam(0xffe0b0, true); scene.add(bVert2.mesh);
  [bNatH, bNatW, bChrW, bVert1, bVert2].forEach((b) => { b.mesh.visible = false; });

  // --- single orb for 04a / 06
  const orb5 = new THREE.Group();
  const orb5Core = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe9c4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  const orb5Glow = makeGlow(0xffdca6, 2.2);
  orb5Glow.mesh.scale.setScalar(2.4);
  orb5.add(orb5Core, orb5Glow.mesh);
  scene.add(orb5);

  // ------------------------------------------------------------ labels
  // 02
  const lc1 = mkLabel('c¹', 'note sm');
  const lc2 = mkLabel('c²', 'note sm');
  const NOTE = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const NAT_STEP = [0, 2, 4, 5, 7, 9, 11];
  const noteEls = NOTE.map((n) => mkLabel(n, 'note'));
  const tagHalf1 = mkLabel('半音', 'tag');
  const tagHalf2 = mkLabel('B–C 半音', 'tag');
  const tagWhole = mkLabel('全音', 'tag');
  // 03
  const lblFund = mkLabel('基音', 'tag');
  const lblOver = mkLabel('泛音 · 分音', 'tag');
  const beadNums = [];
  for (let i = 0; i < 16; i++) beadNums.push(mkLabel(String(i + 1), 'num'));
  const lblP3A = mkLabel('基音', 'tag');
  const lblP3B = mkLabel('第 3 分音', 'tag');
  const p5Labels = P5_NAMES.map((n) => mkLabel(n, 'pl'));
  const lblGap = mkLabel('缺口 · 23.46 音分', 'tag');
  // 04
  const triLabels = TRI.map((p) => mkLabel(p.name, 'pl'));
  const lblOrb5 = mkLabel('第 5 分音', 'tag');
  const lblGhost = mkLabel('换一个调，音高全变', 'tag');
  // 05
  const sMi = mkLabel('mi', 'step');
  const sFa = mkLabel('fa', 'step');
  const sDo = mkLabel('do', 'step');
  const sRe = mkLabel('re', 'step');
  const sC1 = mkLabel('C', 'step');
  const sCs1 = mkLabel('♯C', 'step');
  const sC2 = mkLabel('C', 'step');
  const sCx = mkLabel('×C', 'step');
  const sCs2 = mkLabel('♯C', 'step');
  const sEb = mkLabel('♭E', 'step');
  // 06
  const signA = mkLabel('?', 'sign blank');
  const signB = mkLabel('?', 'sign blank');
  const lblEqGap = mkLabel('相差约 23.46 音分', 'tag');

  // ------------------------------------------------------------ per-segment updaters
  const colAmber = new THREE.Color(0xffa845);
  const colEmber = new THREE.Color(0xfff2d2);
  const colDim = new THREE.Color(0xc98f52);
  const tmpV = new THREE.Vector3();
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();

  function arcLocalPoint(a, r, out) {
    out.set(Math.cos(a) * r, Math.sin(a) * r, 0);
    arc.group.localToWorld(out);
    return out;
  }

  function upd01(t) {
    const fade = w(t, 0.9, 8.6, 0.5);
    arc.group.visible = fade > 0.002;
    arcRays.group.visible = fade > 0.002;
    for (let i = 0; i < 12; i++) {
      const st = 0.95 + i * 0.085;
      const a = smooth(seg(t, st, st + 0.34));
      const op = a * fade * (0.66 + 0.05 * Math.sin(t * 2.2 + i * 0.6));
      arc.mats[i].opacity = op;
      arc.mats[i].color.copy(colAmber);
      arc.ticks[i].material.opacity = a * fade * 0.5;
      arcRays.rays[i].u.uFade.value = a * 0.42;
    }
    arc.ticks[12].material.opacity = 0.5 * fade;
    arc.ends[0].u.uFade.value = smooth(seg(t, 5.0, 6.0)) * fade * 0.9;
    arc.ends[1].u.uFade.value = smooth(seg(t, 5.0, 6.0)) * fade * 0.9;
    const s = win(t, L.s01b.t0 - 0.15, 8.4, 0.4);
    titleEl.style.opacity = s.toFixed(3);
    titleEl.style.transform = 'scale(' + lerp(0.97, 1, smooth(seg(t, L.s01b.t0 - 0.15, L.s01b.t0 + 0.8))).toFixed(4) + ')';
  }

  function upd02(t) {
    const A = L.s02a, B = L.s02b, C = L.s02c, D = L.s02d, E = L.s02e, F = L.s02f;
    const t0 = SG['02'].t0, t1 = SG['02'].t1;
    const fade = w(t, t0 - 0.25, t1 + 0.35, 0.5);
    arc.group.visible = fade > 0.002;
    arcRays.group.visible = fade > 0.002;
    if (fade > 0.002) {
      // sweep: left (C) to right (B), seg index 0..11
      const sw = smooth(seg(t, B.t0, B.t1));
      const pF = smooth(seg(t, F.t0 - 0.05, F.t0 + 0.8));
      for (let i = 0; i < 12; i++) {
        // 1) base reveal sweep in B
        const gate = smooth(seg(sw, i / 12 * 0.94, i / 12 * 0.94 + 0.12));
        let op = lerp(0.16, 0.62, gate);
        arc.mats[i].color.copy(colAmber);
        // 2) s02c half/whole on seg 0 (C-D region)
        if (t >= C.t0 - 0.1 && t <= C.t1 + 0.2) {
          const pC = seg(t, C.t0, C.t1);
          if (i === 0) op = 0.95 + 0.05 * Math.sin(t * 6.0);
          else if (i === 1 && pC > 0.5) op = 0.95;
          else op = 0.34;
        }
        // 3) s02d pairs
        if (t >= D.t0 - 0.1 && t <= D.t1 + 0.2) {
          op = (i % 2 === 0) ? 0.86 : 0.42;
        }
        // 4) s02e natural notes
        if (t >= E.t0 - 0.25 && t <= F.t0 + 0.15) {
          const gE = smooth(seg(t, E.t0 - 0.2, E.t0 + 0.5));
          const isNat = NAT_STEP.indexOf(i) >= 0;
          const isHalf = (i === 4 || i === 11);
          if (i === 4 || i === 11) {
            op = 1.05;
            arc.mats[i].color.copy(colEmber);
          } else if (isNat) {
            op = lerp(op, 0.78, gE);
          } else {
            op = lerp(op, 0.14, gE);
          }
        }
        // 5) s02f ring crossfade
        if (pF > 0) {
          op = op * (1 - pF);
        }
        arc.mats[i].opacity = op * fade * 1.0;
        arc.ticks[i].material.opacity = 0.42 * fade * (1 - pF);
        arcRays.rays[i].u.uFade.value = (0.10 + 0.45 * op) * fade * (1 - pF * 0.8);
      }
      arc.ticks[12].material.opacity = 0.42 * fade * (1 - pF);
      arc.ends[0].u.uFade.value = fade * (1 - pF) * (0.55 + 0.35 * smooth(seg(t, E.t0, E.t0 + 0.6)));
      arc.ends[1].u.uFade.value = fade * (1 - pF) * (0.55 + 0.35 * smooth(seg(t, E.t0, E.t0 + 0.6)));
    }
    // ring in 02f
    const pF = smooth(seg(t, F.t0 - 0.05, F.t0 + 0.9));
    ring12.group.visible = pF > 0.002 && t < t1 + 0.5;
    if (ring12.group.visible) {
      ring12.group.position.set(0, 2.55, -1.15);
      ring12.group.rotation.set(0, 0, t * 0.12);
      ring12.mat.opacity = pF * fade * 0.75;
      ring12.tickMat.opacity = pF * fade * 0.65;
    }

    // ---- labels
    arc.group.updateMatrixWorld(true);
    // c1 / c2 (02a-b, and visible through E/F)
    const la = w(t, A.t0 - 0.15, E.t0 + 0.2, 0.35);
    if (la > 0) {
      tmpV.copy(arc.ends[0].mesh.position);
      arc.group.localToWorld(tmpV);
      place(lc1, tmpV, la, 1, -8, 26);
      tmpV.copy(arc.ends[1].mesh.position);
      arc.group.localToWorld(tmpV);
      place(lc2, tmpV, la, 1, 8, 26);
    }
    // s02c tags
    if (t >= C.t0 && t < C.t1 + 0.25) {
      const midC = C.t0 + (C.t1 - C.t0) * 0.54;
      const p1 = w(t, C.t0 + 0.1, midC - 0.05, 0.15);
      if (p1 > 0) {
        arcLocalPoint(arc.mids[0].a, arc.radius + 0.62, tmpV);
        place(tagHalf1, tmpV, p1, 1, 0, -14);
      }
      const p2 = w(t, midC + 0.02, C.t1 + 0.2, 0.15);
      if (p2 > 0) {
        const a = (arc.mids[0].a + arc.mids[1].a) / 2;
        arcLocalPoint(a, arc.radius + 0.62, tmpV);
        place(tagWhole, tmpV, p2, 1, 0, -14);
      }
    }
    // s02e natural note labels
    if (t >= E.t0 - 0.15 && t <= F.t0 + 0.35) {
      const fadeE = w(t, E.t0 - 0.1, F.t0 + 0.25, 0.3);
      for (let k = 0; k < 7; k++) {
        const st = E.t0 + 0.15 + k * 0.36;
        const a = smooth(seg(t, st, st + 0.25)) * fadeE;
        arcLocalPoint(arc.mids[NAT_STEP[k]].a, arc.radius - 0.64, tmpV);
        place(noteEls[k], tmpV, a, 1, 0, -8);
      }
      const pTag = w(t, E.t0 + 1.7, F.t0 + 0.1, 0.25);
      if (pTag > 0) {
        arcLocalPoint(arc.mids[4].a, arc.radius - 1.12, tmpV);
        place(tagHalf1, tmpV, pTag, 1, 0, -10);
        arcLocalPoint(arc.mids[11].a, arc.radius - 1.12, tmpV);
        place(tagHalf2, tmpV, pTag, 1, -26, -10);
      }
    }
    // cards
    card('c-def', w(t, A.t0 + 0.15, A.t1 + 0.25, 0.3), 10 * (1 - smooth(seg(t, A.t0 + 0.15, A.t0 + 0.7))));
    const midC2 = C.t0 + (C.t1 - C.t0) * 0.54;
    card('c-half', w(t, C.t0 + 0.05, midC2 - 0.1, 0.22));
    card('c-whole', w(t, midC2 + 0.05, D.t1 + 0.15, 0.22));
    card('c-ef', w(t, E.t0 + 0.25, F.t0 + 0.1, 0.3));
    card('c-02end', w(t, F.t0 + 0.35, t1 + 0.25, 0.3), 14 * (1 - smooth(seg(t, F.t0 + 0.35, F.t0 + 0.9))));
  }

  function hideP5Labels() { /* handled by generic label reset */ }

  function upd03(t) {
    const A = L.s03a, B = L.s03b, C = L.s03c, D = L.s03d, E = L.s03e, F = L.s03f, G = L.s03g;
    const t0 = SG['03'].t0, t1 = SG['03'].t1;

    // ---- waves
    const wOn = w(t, t0 + 0.2, t0 + 11.2, 0.45);
    waveMain.mesh.visible = wOn > 0.002;
    wave2.mesh.visible = wOn > 0.002 && t > B.t0 - 0.2;
    wave3.mesh.visible = wOn > 0.002 && t > B.t0 + 0.1;
    if (wOn > 0.002) {
      const comp = 1 - smooth(seg(t, B.t0 - 0.1, B.t0 + 0.7));
      waveMain.u.uComp.value = comp > 0.5 ? 1 : 0;
      waveMain.u.uAmp.value = lerp(0.22, 0.36, comp);
      waveMain.u.uMode.value = 1;
      waveMain.u.uPhase.value = t * 4.4;
      waveMain.u.uFade.value = wOn * 0.95;
      const pO = smooth(seg(t, B.t0 + 0.05, B.t0 + 0.8));
      wave2.u.uAmp.value = 0.17;
      wave2.u.uMode.value = 2;
      wave2.u.uPhase.value = t * 4.4;
      wave2.u.uFade.value = wOn * pO * 0.8;
      wave3.u.uAmp.value = 0.12;
      wave3.u.uMode.value = 3;
      wave3.u.uPhase.value = t * 4.4;
      wave3.u.uFade.value = wOn * pO * 0.7;
      tmpV.set(2.95, 1.85, 2.0);
      place(lblFund, tmpV, w(t, B.t0 + 0.1, t0 + 11.2, 0.3) * 0.95, 1, 58, 0);
      tmpV.set(2.95, 4.04, -2.7);
      place(lblOver, tmpV, w(t, B.t0 + 0.4, t0 + 11.2, 0.3) * 0.95, 1, 74, -4);
    }

    // ---- beads (分音列)
    const bOn = w(t, B.t0 - 0.25, C.t1 + 0.45, 0.4);
    beads.group.visible = bOn > 0.002;
    if (bOn > 0.002) {
      for (let i = 0; i < 16; i++) {
        const st = B.t0 - 0.1 + i * 0.09;
        const a = smooth(seg(t, st, st + 0.3));
        const isThird = i === 2;
        const hi = isThird ? (t >= C.t0 - 0.1 ? 0.5 + 0.5 * Math.sin(t * 7.0) : 0) : 0;
        beads.beads[i].mat.opacity = a * bOn * (0.85 + hi * 0.7);
        beads.beads[i].mat.color.setHex(isThird && hi > 0.1 ? 0xfff3dc : 0xffcf8f);
        beads.beads[i].mat.opacity = Math.min(1.3, a * bOn * (0.8 + hi));
        const sc = 1 + (isThird ? hi * 0.9 : 0);
        beads.beads[i].mesh.scale.setScalar(sc);
        const p = beads.beads[i].pos;
        place(beadNums[i], p, a * bOn * 0.9, 1, 0, 34);
      }
    }

    // ---- 3:2 pillars
    const p3On = w(t, C.t0 - 0.05, C.t1 + 0.35, 0.35);
    p3A.group.visible = p3On > 0.002;
    p3B.group.visible = p3On > 0.002;
    if (p3On > 0.002) {
      const g = smooth(seg(t, C.t0, C.t0 + 0.6));
      p3A.setFade(p3On * g * 0.95);
      p3B.setFade(p3On * smooth(seg(t, C.t0 + 0.35, C.t0 + 0.95)) * 0.95);
      tmpV.set(-0.95, 1.55, -0.5);
      place(lblP3A, tmpV, p3On * g * 0.95, 1, -20, -10);
      tmpV.set(0.95, 2.2, -0.5);
      place(lblP3B, tmpV, p3On * smooth(seg(t, C.t0 + 0.35, C.t0 + 0.95)) * 0.95, 1, 18, -12);
    }

    // ---- fifth ring
    const ringOn = w(t, D.t0 - 0.15, t1 + 0.25, 0.45);
    p5Group.visible = ringOn > 0.002;
    if (ringOn > 0.002) {
      p5Group.position.set(0, 0.05, -1.6);
      p5Group.scale.setScalar(1);
      for (let i = 0; i < 12; i++) {
        let st;
        if (i < 6) st = D.t0 + 0.15 + i * Math.min(0.62, (D.t1 - D.t0) * 0.085);
        else st = E.t0 + 0.02 + (i - 6) * 0.34;
        const rise = smooth(seg(t, st, st + 0.5));
        const op = rise * ringOn;
        p5[i].api.setFade(op * 0.95);
        // height also grows with rise: adjust shaft only via group scale (setH again)
        p5[i].api.group.scale.set(1, Math.max(0.02, rise) * 1, 1);
        p5[i].api.group.scale.y = Math.max(0.02, rise * p5[i].h);
        p5[i].api.group.position.y = 0;
        p5[i].api.tip.mesh.position.set(0, 1, 0);
        p5[i].api.tip.mesh.scale.setScalar(0.52);
      }
      p5Group.updateMatrixWorld(true);
      for (let i = 0; i < 12; i++) {
        let st;
        if (i < 6) st = D.t0 + 0.15 + i * Math.min(0.62, (D.t1 - D.t0) * 0.085);
        else st = E.t0 + 0.02 + (i - 6) * 0.34;
        const rise = smooth(seg(t, st, st + 0.5));
        tmpV.set(p5[i].x, p5[i].h + 0.24, p5[i].z);
        p5Group.localToWorld(tmpV);
        place(p5Labels[i], tmpV, rise * ringOn * 0.95, 1, (i % 2 ? 12 : -12), -8 - (i % 3) * 9);
      }
      // gap wedge
      const gA = smooth(seg(t, F.t0 + 0.1, F.t0 + 0.9));
      gapMat.opacity = ringOn * gA * (0.22 + 0.10 * Math.sin(t * 4.2));
      gapGlow.u.uFade.value = ringOn * gA * 0.85;
      gapGlow.mesh.scale.setScalar(1.5);
      if (gA > 0.01) {
        tmpV.set(Math.cos(75 * Math.PI / 180) * P5_R, 0.35, Math.sin(75 * Math.PI / 180) * P5_R);
        p5Group.localToWorld(tmpV);
        place(lblGap, tmpV, ringOn * gA * 0.95, 1, 86, 8);
      }
      // cards
      card('c-gap', w(t, F.t0 + 0.2, G.t0 + 0.15, 0.3), 10 * (1 - smooth(seg(t, F.t0 + 0.2, F.t0 + 0.75))));
      card('c-ruler', w(t, F.t0 + 0.55, G.t0 + 0.3, 0.3), 10 * (1 - smooth(seg(t, F.t0 + 0.55, F.t0 + 1.1))));
      card('c-03end', w(t, G.t0 + 0.35, t1 + 0.2, 0.3), 14 * (1 - smooth(seg(t, G.t0 + 0.35, G.t0 + 0.9))));
    }
    card('c-32', w(t, C.t0 + 0.15, C.t1 + 0.3, 0.3));
  }

  function upd04(t) {
    const A = L.s04a, B = L.s04b, C = L.s04c, D = L.s04d, E = L.s04e;
    const t0 = SG['04'].t0, t1 = SG['04'].t1;
    const fade = w(t, t0 - 0.2, t1 + 0.35, 0.45);

    // --- orb 5: from bead 5 position to top of mi pillar
    const oOn = w(t, A.t0 - 0.1, B.t0 + 0.15, 0.35);
    orb5.visible = oOn > 0.002;
    if (oOn > 0.002) {
      const p = smooth(seg(t, A.t0 + 0.15, B.t0 + 0.2));
      const src = _v.set(beads.pts[4].x, beads.pts[4].y, beads.pts[4].z);
      _v2.set(TRI[1].x + 0.1, TRI[1].h + 0.08, TRI[1].z + 0.1);
      _v.lerp(_v2, p);
      _v.y += Math.sin(p * Math.PI) * 0.9;
      orb5.position.copy(_v);
      orb5Core.material.opacity = oOn;
      orb5Glow.u.uFade.value = oOn * 0.9;
      place(lblOrb5, _v, oOn * 0.95, 1, 0, -42);
    }

    // --- triad group
    triadGroup.visible = fade > 0.002;
    if (fade > 0.002) {
      triadGroup.position.set(0.1, 0, 0.1);
      triadGroup.scale.setScalar(1);
      triadGroup.rotation.set(0, 0, 0);
      // pillars rise per line
      const rise = [
        smooth(seg(t, B.t0 - 0.35, B.t0 + 0.35)),
        smooth(seg(t, B.t0 - 0.1, B.t0 + 0.55)),
        smooth(seg(t, C.t0 - 0.2, C.t0 + 0.55))
      ];
      for (let i = 0; i < 3; i++) {
        const r = Math.max(0.02, rise[i]);
        triP[i].setFade(fade * (rise[i] > 0.01 ? 0.95 : 0));
        triP[i].group.scale.set(1, r * TRI[i].h, 1);
        triP[i].tip.mesh.position.set(0, 1, 0);
        triP[i].tip.mesh.scale.setScalar(0.56);
      }
      // beams & pools
      const pBeam = smooth(seg(t, C.t0 - 0.1, C.t0 + 0.9));
      const pEdge = smooth(seg(t, D.t0 - 0.2, D.t0 + 0.7));
      const pGhost = smooth(seg(t, D.t0 + (D.t1 - D.t0) * 0.48, D.t0 + (D.t1 - D.t0) * 0.48 + 0.8)) * (1 - smooth(seg(t, E.t0 - 0.15, E.t0 + 0.45)));
      for (let i = 0; i < 3; i++) {
        triBeams[i].u.uFade.value = fade * pBeam * 0.34 * (1 - pGhost * 0.35);
        triPools[i].u.uFade.value = fade * pBeam * 0.55 * (1 - pGhost * 0.3);
      }
      triPoolC.u.uFade.value = fade * pBeam * (0.55 + 0.12 * Math.sin(t * 3.0)) * (1 - pGhost * 0.25);
      for (let i = 0; i < 3; i++) triEdges[i].u.uFade.value = fade * pEdge * 0.55 * (1 - pGhost * 0.5);

      // ghost (transposed) triad
      if (pGhost > 0.002) {
        triadGroup.updateMatrixWorld(true);
        const ang = 0.30;
        const c0 = 0.12;
        const gp = TRI.map((p) => {
          const dx = p.x - c0, dz = p.z - 0.12;
          return {
            x: c0 + dx * Math.cos(ang) - dz * Math.sin(ang) + 0.35,
            z: 0.12 + dx * Math.sin(ang) + dz * Math.cos(ang),
            h: p.h
          };
        });
        for (let i = 0; i < 3; i++) {
          ghostPillars[i].group.position.set(gp[i].x, 0, gp[i].z);
          ghostPillars[i].group.scale.set(1, gp[i].h * 0.94, 1);
          ghostPillars[i].setFade(fade * pGhost * 0.55);
        }
        for (let i = 0; i < 3; i++) {
          const e = ghostEdges[i];
          e.bm.setEnds(new THREE.Vector3(gp[e.a].x, 0.08, gp[e.a].z), new THREE.Vector3(gp[e.b].x, 0.08, gp[e.b].z), 0.06);
          e.bm.mesh.position.z = 0.40;
          e.bm.u.uFade.value = fade * pGhost * 0.8;
        }
        tmpV.set(0.55, 3.35, 0.1);
        place(lblGhost, tmpV, fade * pGhost * 0.95, 1, 0, -16);
      } else {
        for (let i = 0; i < 3; i++) { ghostPillars[i].setFade(0); ghostEdges[i].bm.u.uFade.value = 0; }
      }

      // labels
      triadGroup.updateMatrixWorld(true);
      const pGhostFade = 1 - pGhost * 0.75;
      for (let i = 0; i < 3; i++) {
        const on = (i < 2 ? smooth(seg(t, B.t0 - 0.1 + (i ? 0.25 : 0), B.t0 + 0.5 + (i ? 0.25 : 0))) : smooth(seg(t, C.t0 - 0.1, C.t0 + 0.55)));
        tmpV.set(TRI[i].x, TRI[i].h + 0.26, TRI[i].z);
        triadGroup.localToWorld(tmpV);
        place(triLabels[i], tmpV, fade * on * pGhostFade * 0.95, 1, 0, -8);
      }

      card('c-54', w(t, B.t0 + 0.15, C.t0 + 0.35, 0.3), 10 * (1 - smooth(seg(t, B.t0 + 0.15, B.t0 + 0.7))));
      card('c-456', w(t, C.t0 + 0.3, D.t1 + 0.15, 0.3), 10 * (1 - smooth(seg(t, C.t0 + 0.3, C.t0 + 0.85))));
      card('c-04end', w(t, E.t0 + 0.15, t1 + 0.25, 0.3), 14 * (1 - smooth(seg(t, E.t0 + 0.15, E.t0 + 0.75))));
    }
  }

  function upd05(t) {
    const A = L.s05a, B = L.s05b, C = L.s05c, D = L.s05d, E = L.s05e, F = L.s05f;
    const t0 = SG['05'].t0, t1 = SG['05'].t1;
    const fade = w(t, t0 - 0.2, t1 + 0.4, 0.45);
    steps.group.visible = fade > 0.002;
    const bShow = fade > 0.002;
    bNatH.mesh.visible = bShow; bNatW.mesh.visible = bShow; bChrW.mesh.visible = bShow;
    bVert1.mesh.visible = bShow; bVert2.mesh.visible = bShow;
    const exOn = w(t, B.t0 - 0.2, F.t1 + 0.2, 0.3);
    card('c-ex', exOn, 10 * (1 - smooth(seg(t, B.t0 - 0.2, B.t0 + 0.5))));
    const keys = { 'nat-h': 0, 'nat-w': 0, 'chr-h': 0, 'chr-w': 0 };
    if (exOn > 0.003) {
      const pB = w(t, B.t0 - 0.1, B.t1 + 0.12, 0.2);
      const pC = w(t, C.t0 - 0.1, C.t1 + 0.12, 0.2);
      const pD = w(t, D.t0 - 0.1, D.t1 + 0.12, 0.2);
      const pE = w(t, E.t0 - 0.1, E.t1 + 0.12, 0.2);
      const pF = w(t, F.t0 - 0.1, F.t1 + 0.4, 0.25);
      for (const r of exRows) {
        const k = r.dataset.k;
        const pv = k === 'nat-h' ? pB : k === 'nat-w' ? pC : k === 'chr-h' ? pD : pE;
        const on = pv > 0.4 || pF > 0.4;
        toggleClass(r, 'on', on);
      }
    }
    if (fade <= 0.002) return;

    const g = new Array(24).fill(0.05);
    // reveal sweep
    for (let i = 0; i < 24; i++) {
      const st = A.t0 - 0.15 + i * 0.06;
      const a = smooth(seg(t, st, st + 0.25));
      g[i] = 0.05 + a * 0.10;
    }
    // bridge setup defaults
    bNatH.u.uFade.value = 0; bNatW.u.uFade.value = 0; bChrW.u.uFade.value = 0;
    bVert1.u.uFade.value = 0; bVert2.u.uFade.value = 0;

    const pW = (a, b) => w(t, a, b, 0.22);
    // 05b 自然半音 mi-fa: steps 4,5
    const lB = pW(B.t0 - 0.05, B.t1 + 0.1);
    if (lB > 0.003) {
      g[4] = lerp(g[4], 1.0, lB); g[5] = lerp(g[5], 1.0, lB);
      bNatH.setEnds(stepTop(4).add(tmpA.set(0, 0.16, 0)), stepTop(5).add(tmpB.set(0, 0.16, 0)), 0.24);
      bNatH.u.uFade.value = lB * (0.85 + 0.15 * Math.sin(t * 5.0));
      place(sMi, tmpV.set(steps.steps[4].x, steps.steps[4].h + 0.95, steps.steps[4].z), lB, 1, 0, 0);
      place(sFa, tmpV.set(steps.steps[5].x, steps.steps[5].h + 0.95, steps.steps[5].z), lB, 1, 0, 0);
    }
    // 05c 自然全音 do-re: steps 0,2
    const lC = pW(C.t0 - 0.05, C.t1 + 0.1);
    if (lC > 0.003) {
      g[0] = lerp(g[0], 1.0, lC); g[2] = lerp(g[2], 1.0, lC);
      const a = stepTop(0).add(tmpA.set(0, 0.16, 0));
      const b = stepTop(2).add(tmpB.set(0, 0.16, 0));
      bNatW.setEnds(a, b, 0.24);
      bNatW.u.uFade.value = lC * (0.85 + 0.15 * Math.sin(t * 5.0));
      place(sDo, tmpV.set(steps.steps[0].x, steps.steps[0].h + 1.05, steps.steps[0].z), lC, 1, 0, 0);
      place(sRe, tmpV.set(steps.steps[2].x, steps.steps[2].h + 1.05, steps.steps[2].z), lC, 1, 0, 0);
    }
    // 05d 变化半音 C - #C at step 1
    const lD = pW(D.t0 - 0.05, D.t1 + 0.1);
    if (lD > 0.003) {
      g[1] = lerp(g[1], 1.0, lD);
      const a = stepTop(1);
      const b = tmpB.copy(a).add(tmpA.set(0.0, 0.95, 0));
      bVert1.setEnds(a, b, 0.20);
      bVert1.u.uFade.value = lD * 0.9;
      place(sC1, tmpV.set(a.x, a.y + 0.24, a.z), lD, 1, 0, 0);
      place(sCs1, tmpV.set(b.x, b.y + 0.22, b.z), lD, 1, 0, 0);
    }
    // 05e 变化全音: same-degree xC at step1 (first half), skip-grade #C-bE (second half)
    const lE = pW(E.t0 - 0.05, E.t1 + 0.1);
    if (lE > 0.003) {
      const pE = seg(t, E.t0, E.t1);
      if (pE < 0.52) {
        g[1] = Math.max(g[1], lE);
        const a = stepTop(1);
        const b = tmpB.copy(a).add(tmpA.set(0.0, 1.55, 0));
        bVert2.setEnds(a, b, 0.20);
        bVert2.u.uFade.value = lE * 0.9;
        const f1 = 1 - smooth(seg(pE, 0.42, 0.52));
        place(sC2, tmpV.set(a.x, a.y + 0.24, a.z), lE * f1, 1, 0, 0);
        place(sCx, tmpV.set(b.x, b.y + 0.22, b.z), lE * f1, 1, 0, 0);
      } else {
        const f2 = smooth(seg(pE, 0.5, 0.6));
        g[1] = Math.max(g[1], lE * f2); g[3] = Math.max(g[3], lE * f2);
        const a = stepTop(1).add(tmpA.set(0, 0.16, 0));
        const b = stepTop(3).add(tmpB.set(0, 0.16, 0));
        bChrW.setEnds(a, b, 0.24);
        bChrW.u.uFade.value = lE * f2 * 0.95;
        place(sCs2, tmpV.set(steps.steps[1].x, steps.steps[1].h + 1.05, steps.steps[1].z), lE * f2, 1, 0, 0);
        place(sEb, tmpV.set(steps.steps[3].x, steps.steps[3].h + 1.2, steps.steps[3].z), lE * f2, 1, 0, 0);
      }
    }
    // 05f overview
    const lF = pW(F.t0 - 0.05, F.t1 + 0.3);
    if (lF > 0.003) {
      for (const i of [0, 1, 2, 3, 4, 5]) g[i] = Math.max(g[i], 0.55 * lF);
      bNatH.setEnds(stepTop(4).add(tmpA.set(0, 0.16, 0)), stepTop(5).add(tmpB.set(0, 0.16, 0)), 0.2); bNatH.u.uFade.value = Math.max(bNatH.u.uFade.value, lF * 0.6);
      bNatW.setEnds(stepTop(0).add(tmpA.set(0, 0.16, 0)), stepTop(2).add(tmpB.set(0, 0.16, 0)), 0.2);
      bNatW.u.uFade.value = Math.max(bNatW.u.uFade.value, lF * 0.6);
      bChrW.setEnds(stepTop(1).add(tmpA.set(0, 0.16, 0)), stepTop(3).add(tmpB.set(0, 0.16, 0)), 0.2);
      bChrW.u.uFade.value = Math.max(bChrW.u.uFade.value, lF * 0.6);
      bVert1.setEnds(stepTop(1), stepTop(1).add(tmpA.set(0, 0.75, 0)), 0.2);
      bVert1.u.uFade.value = Math.max(bVert1.u.uFade.value, lF * 0.55);
      card('c-key', w(t, F.t0 + 0.1, t1 + 0.25, 0.3), 14 * (1 - smooth(seg(t, F.t0 + 0.1, F.t0 + 0.6))));
    }

    // apply step glows
    for (let i = 0; i < 24; i++) {
      const op = g[i] * fade;
      steps.steps[i].mat.opacity = op;
    }
  }

  function upd06(t) {
    const A = L.s06a, B = L.s06b, C = L.s06c;
    const t0 = SG['06'].t0, t1 = SG['06'].t1;
    const fade = w(t, t0 - 0.15, t1 + 0.4, 0.4);
    const pRing = smooth(seg(t, B.t0 - 0.3, B.t0 + 0.6));
    const pRingOut = smooth(seg(t, C.t0 - 0.35, C.t0 + 0.2));
    const pBack = smooth(seg(t, C.t0 - 0.2, C.t0 + 0.5));

    // ring 12 (06b)
    ring12.group.visible = fade > 0.002 && pRing > 0.002 && pRingOut < 0.98;
    if (ring12.group.visible) {
      ring12.group.position.set(0, 2.5, -1.3);
      ring12.group.rotation.set(0, 0, t * 0.18);
      const op = fade * pRing * (1 - pRingOut);
      ring12.mat.opacity = op * 0.8;
      ring12.tickMat.opacity = op * 0.7;
    }

    // pool (06a-c)
    const pool = _pool06;
    pool.mesh.visible = fade > 0.002;
    if (pool.mesh.visible) {
      pool.mesh.position.set(0, 0.035, 0.85);
      pool.mesh.scale.setScalar(lerp(3.0, 4.2, smooth(seg(t, A.t0, B.t0))));
      pool.u.uFade.value = fade * (0.7 + 0.12 * Math.sin(t * 3.0));
    }

    // fifth ring back in 06c
    const p5On = fade * pBack;
    p5Group.visible = p5On > 0.002;
    if (p5Group.visible) {
      p5Group.position.set(0, 0.05, -1.6);
      p5Group.scale.setScalar(1);
      for (let i = 0; i < 12; i++) {
        p5[i].api.setFade(p5On * 0.9);
        p5[i].api.group.scale.set(1, p5[i].h, 1);
        p5[i].api.tip.mesh.position.set(0, 1, 0);
        p5[i].api.tip.mesh.scale.setScalar(0.52);
      }
      gapMat.opacity = p5On * (0.5 + 0.25 * Math.sin(t * 4.0));
      gapGlow.u.uFade.value = p5On * 0.8;
    }

    // signs
    const sA = w(t, A.t0 - 0.05, t1 + 0.2, 0.3);
    signA.__on = true; signB.__on = true;
    if (fade > 0.002) {
      // 06a: two blank signs apart
      // 06b: merge to one plaque "#C = #D"
      // 06c: split to two heights at pillar 7 top
      const pMerge = smooth(seg(t, B.t0 - 0.25, B.t0 + 0.25));
      const pSplit = smooth(seg(t, C.t0 - 0.15, C.t0 + 0.35));
      if (pMerge <= 0.6) {
        setText(signA, '?'); toggleClass(signA, 'blank', true);
      } else if (pMerge > 0.6 && pSplit > 0.05) {
        setText(signA, '♯C'); toggleClass(signA, 'blank', false);
      } else {
        setText(signA, '♯C = ♭D'); toggleClass(signA, 'blank', false);
      }
      // base anchors in world (front of stage)
      const ax = lerp(-0.62, 0.0, pMerge);
      const ay = lerp(1.35, 1.5, pMerge);
      const az = 0.95;
      tmpV.set(ax, ay, az);
      place(signA, tmpV, sA, lerp(0.92, 1.05, pMerge), 0, 0);
      if (pSplit > 0.05) {
        // separate positions anchored at pillar 7 top (world) with different heights
        p5Group.updateMatrixWorld(true);
        const px = p5[7].x, pz = p5[7].z;
        tmpA.set(px, p5[7].h + 0.62, pz);
        p5Group.localToWorld(tmpA);
        tmpB.set(px, p5[7].h + 0.10, pz);
        p5Group.localToWorld(tmpB);
        // signA moves from merged anchor to pillar top
        setText(signB, '♭D'); toggleClass(signB, 'blank', false);
        tmpV.copy(_v3.set(0, 1.5, az)).lerp(tmpA, pSplit);
        place(signA, tmpV, sA, lerp(1.05, 0.86, pSplit), -86 * pSplit, -26 * pSplit);
        tmpV.copy(_v3.set(0, 1.5, az)).lerp(tmpB, pSplit);
        place(signB, tmpV, sA * pSplit, lerp(1.05, 0.86, pSplit), 98 * pSplit, 44 * pSplit);
        // gap note between the two heights
        tmpV.copy(tmpA).lerp(tmpB, 0.5);
        place(lblEqGap, tmpV, sA * pSplit, 1, 134 * pSplit, 152 * pSplit);
      } else if (pMerge <= 0.6) {
        tmpV.set(0.62 * (1 - pMerge * 0), ay, az);
        // second blank sign moves toward center while merging
        tmpV.set(lerp(0.62, 0.0, pMerge), ay, az);
        place(signB, tmpV, sA * (1 - pMerge * 0.0) * (1 - smooth(seg(pMerge, 0.55, 0.8))), 0.92, 0, 0);
        setText(signB, '?');
        toggleClass(signB, 'blank', true);
      }
      if (pMerge > 0.6 && pSplit <= 0.05) {
        signB.style.opacity = '0'; signB.__on = false;
      }
    }

    // card
    card('c-eq', w(t, A.t0 + 0.05, t1 + 0.25, 0.3), 10 * (1 - smooth(seg(t, A.t0 + 0.05, A.t0 + 0.6))));
    toggleClass(eqA, 'on', t >= B.t0 - 0.1 && t < C.t0 - 0.15);
    toggleClass(eqB, 'on', t >= C.t0 - 0.15 && t <= t1 + 0.2);
  }

  const _pool06 = makePool(0xffe9c2);
  scene.add(_pool06.mesh);

  function upd07(t) {
    const A = L.s07a;
    const t0 = SG['07'].t0, t1 = SG['07'].t1;
    const fade = w(t, t0 - 0.3, 179.5, 0.5);
    // left: ring 12
    ring12.group.visible = fade > 0.002;
    if (ring12.group.visible) {
      ring12.group.position.set(-5.15, 4.85, -2.0);
      ring12.group.scale.setScalar(0.56);
      ring12.group.rotation.set(0, 0, t * 0.25);
      ring12.mat.opacity = fade * 0.72;
      ring12.tickMat.opacity = fade * 0.6;
    }
    // centre: fifth ring
    p5Group.visible = fade > 0.002;
    if (p5Group.visible) {
      p5Group.position.set(0.1, 0.12, -0.9);
      p5Group.scale.setScalar(0.94);
      for (let i = 0; i < 12; i++) {
        p5[i].api.setFade(fade * 0.85);
        p5[i].api.group.scale.set(1, p5[i].h, 1);
        p5[i].api.tip.mesh.position.set(0, 1, 0);
        p5[i].api.tip.mesh.scale.setScalar(0.52);
      }
      gapMat.opacity = fade * (0.55 + 0.2 * Math.sin(t * 4.0));
      gapGlow.u.uFade.value = fade * 0.85;
    }
    // right: triad
    triadGroup.visible = fade > 0.002;
    if (triadGroup.visible) {
      triadGroup.position.set(4.85, 0.12, -1.5);
      triadGroup.scale.setScalar(0.90);
      triadGroup.rotation.set(0, 0, 0);
      for (let i = 0; i < 3; i++) {
        triP[i].setFade(fade * 0.9);
        triP[i].group.scale.set(1, TRI[i].h, 1);
        triP[i].tip.mesh.position.set(0, 1, 0);
        triP[i].tip.mesh.scale.setScalar(0.56);
        triBeams[i].u.uFade.value = fade * 0.22;
        triPools[i].u.uFade.value = fade * 0.38;
        triEdges[i].u.uFade.value = fade * 0.5;
        ghostPillars[i].setFade(0);
        ghostEdges[i].bm.u.uFade.value = 0;
      }
      triPoolC.u.uFade.value = fade * 0.5;
    }
    // endcard
    const e = w(t, A.t0 - 0.35, 179.45, 0.45);
    endEl.style.opacity = e.toFixed(3);
    endEl.style.transform = 'scale(' + lerp(0.965, 1, smooth(seg(t, A.t0 - 0.35, A.t0 + 0.9))).toFixed(4) + ')';
  }

  function splitSub(text) {
    const n = text.length;
    if (n <= 32) return [text];
    const marks = '；。，：';
    let best = -1;
    let bestD = 1e9;
    for (let i = 0; i < n - 1; i++) {
      if (marks.indexOf(text[i]) >= 0 && i >= 10 && i <= n - 10) {
        const dd = Math.abs(i - n / 2);
        if (dd < bestD) { bestD = dd; best = i; }
      }
    }
    if (best < 0) return [text];
    return [text.slice(0, best + 1), text.slice(best + 1)];
  }

  const _sun = new THREE.Vector3();

  function update(t) {
    // camera
    const c = camAt(t);
    camera.position.set(c[0], c[1], c[2]);
    camera.lookAt(c[3], c[4], c[5]);
    camera.updateMatrixWorld(true);

    // world uniforms
    const dawn = smooth(seg(t, 0.0, 2.6));
    sky.u.uDawn.value = dawn;
    sky.u.uTime.value = t;
    sky.u.uSunDir.value.set(-0.42, lerp(-0.055, 0.165, smooth(seg(t, 0.05, 2.9))), -0.9).normalize();
    ground.u.uDawn.value = dawn;
    ground.u.uTime.value = t;
    grass.u.uDawn.value = dawn;
    grass.u.uTime.value = t;
    dust.u.uTime.value = t;
    dust.u.uFade.value = dawn * 0.85;
    sunLight.intensity = 2.4 * dawn;
    hemi.intensity = 0.75 * dawn;

    finalPass.uniforms.uTime.value = t;
    finalPass.uniforms.uFade.value = Math.min(1, smooth(seg(t, 0.0, 0.7))) * (1 - smooth(seg(t, 179.35, 180.0)));

    // reset DOM transient states
    clearLabels();
    clearCards();
    arc.group.visible = false;
    arcRays.group.visible = false;
    ring12.group.visible = false;
    beads.group.visible = false;
    waveMain.mesh.visible = false;
    wave2.mesh.visible = false;
    wave3.mesh.visible = false;
    p3A.group.visible = false;
    p3B.group.visible = false;
    p5Group.visible = false;
    triadGroup.visible = false;
    steps.group.visible = false;
    bNatH.mesh.visible = false; bNatW.mesh.visible = false; bChrW.mesh.visible = false;
    bVert1.mesh.visible = false; bVert2.mesh.visible = false;
    orb5.visible = false;
    _pool06.mesh.visible = false;

    titleEl.style.opacity = '0';
    endEl.style.opacity = '0';

    // segment updaters
    if (t < SG['02'].t0 + 0.2) upd01(t);
    if (t >= SG['02'].t0 - 0.35 && t <= SG['02'].t1 + 0.5) upd02(t);
    if (t >= SG['03'].t0 - 0.2 && t <= SG['03'].t1 + 0.5) upd03(t);
    if (t >= SG['04'].t0 - 0.25 && t <= SG['04'].t1 + 0.5) upd04(t);
    if (t >= SG['05'].t0 - 0.25 && t <= SG['05'].t1 + 0.5) upd05(t);
    if (t >= SG['06'].t0 - 0.2 && t <= SG['06'].t1 + 0.5) upd06(t);
    if (t >= SG['07'].t0 - 0.35) upd07(t);

    // subtitle
    let cur = null;
    for (const l of tl.lines) {
      if (t >= l.t0 - 0.12 && t <= l.t1 + 0.22) { cur = l; break; }
    }
    if (cur) {
      if (subTxt.dataset.id !== cur.id) {
        subTxt.dataset.id = cur.id;
        const parts = splitSub(cur.text);
        subTxt.classList.toggle('two', parts.length > 1);
        subTxt.innerHTML = parts.map((x) => '<span class="ln">' + x + '</span>').join('');
      }
      const a = Math.min(smooth(seg(t, cur.t0 - 0.12, cur.t0 + 0.08)), 1 - smooth(seg(t, cur.t1 + 0.05, cur.t1 + 0.22)));
      subEl.style.opacity = a.toFixed(3);
    } else {
      subEl.style.opacity = '0';
      subTxt.dataset.id = '';
    }

    // HUD / timecode
    const mm = Math.floor(t / 60);
    const ss = Math.floor(t % 60);
    tcEl.textContent = ('0' + mm).slice(-2) + ':' + ('0' + ss).slice(-2) + ' / 03:00';
    hudEl.style.opacity = String(0.6 + 0.4 * smooth(seg(t, 1.2, 2.4)));
  }

  return { update };
}
