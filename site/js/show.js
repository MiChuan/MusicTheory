import * as THREE from 'three';
import { NEON, ICE, WARM, DEEP } from './stage.js';
import {
  makeString, makeCloud, makeContainer, makeTower, makeKeyboard, makeBand,
  buildKeyTable, LAYER_NAMES, LAYER_NOTE, TONE_COLORS
} from './objects.js';
import { clamp, lerp, smooth, seg, win } from './util.js';

const W = 1920;
const H = 1080;

export function createShow(stage, tl) {
  const { scene, camera, finalPass } = stage;
  const L = {};
  tl.lines.forEach((l) => { L[l.id] = l; });
  const SG = {};
  tl.segments.forEach((s) => { SG[s.id] = s; });
  const keys = buildKeyTable();

  // ------------------------------------------------------------ DOM
  const $ = (id) => document.getElementById(id);
  const labelsEl = $('labels');
  const subEl = $('sub');
  const subTxt = $('subTxt');
  const titleEl = $('title');
  const cardsEl = $('cards');
  const endEl = $('endcard');
  const legendEl = $('legend');
  const hudEl = $('hud');
  const tcEl = $('tc');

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

  const _v = new THREE.Vector3();
  const _v2 = new THREE.Vector3();
  function place(el, pos, alpha, scale = 1, dx = 0, dy = 0) {
    if (alpha <= 0.002) {
      if (el.style.opacity !== '0') el.style.opacity = '0';
      return;
    }
    _v.copy(pos).project(camera);
    if (_v.z > 1) { el.style.opacity = '0'; return; }
    const x = (_v.x * 0.5 + 0.5) * W + dx;
    const y = (-_v.y * 0.5 + 0.5) * H + dy;
    el.style.opacity = alpha.toFixed(3);
    el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%) scale(' + scale.toFixed(3) + ')';
  }

  // ------------------------------------------------------------ camera keys
  const CAM = [
    [0, 0.0, 1.10, 12.2, 0, 0.75, 0],
    [6, 0.0, 1.15, 8.4, 0, 0.85, 0],
    [10, 0.3, 1.2, 7.4, 0, 1.1, 0],
    [16, 1.5, 1.25, 6.2, 0, 1.2, 0],
    [29, 1.9, 1.3, 6.4, 0, 1.2, 0],
    [35, 0.2, 1.4, 8.3, 0, 1.15, 0],
    [43, 0.0, 1.4, 8.5, 0, 1.15, 0],
    [48, 0.0, 1.4, 8.0, 0, 1.1, 0],
    [52, 0.0, 1.45, 8.4, 0, 0.95, 0],
    [70, 0.2, 1.45, 8.8, 0, 1.0, 0],
    [87, 0.0, 1.6, 9.2, 0, 1.0, 0],
    [98, 0.0, 1.5, 8.4, 0, 1.0, 0],
    [112, 0.0, 1.35, 8.0, 0, 0.95, 0],
    [120, 0.0, 1.05, 6.9, 0, 0.55, 0],
    [127, 0.0, 1.3, 7.6, 0, 0.8, 0],
    [132, 0.0, 1.8, 9.6, 0, 0.95, 0],
    [141, 0.0, 2.15, 9.5, 0, 1.15, 0],
    [155, 0.0, 2.25, 9.7, 0, 1.3, 0],
    [167, 0.0, 2.25, 9.8, 0, 1.2, 0],
    [180, 0.0, 2.6, 13.0, 0, 1.6, 0]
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

  // ------------------------------------------------------------ shared objects
  const strA = makeString({ color: NEON, length: 4.6, thick: 0.06 });
  const strB = makeString({ color: ICE, length: 4.6, thick: 0.06 });
  scene.add(strA.mesh, strB.mesh);
  strA.mesh.visible = false;
  strB.mesh.visible = false;

  const noise = makeCloud(260, NEON);
  noise.u.uMorph.value = 0;
  noise.u.uLine.value = 0;
  noise.points.scale.setScalar(0.40);
  scene.add(noise.points);
  noise.points.visible = false;

  // seg01 rings
  const ringMat0 = new THREE.MeshBasicMaterial({ color: NEON, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const rings01 = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 6, 96), ringMat0.clone());
    m.rotation.x = Math.PI / 2;
    m.position.set(0, 1.0, 0);
    m.visible = false;
    scene.add(m);
    rings01.push(m);
  }

  // seg03
  const cloud = makeCloud(64, NEON);
  scene.add(cloud.points);
  cloud.points.visible = false;
  const container = makeContainer();
  container.group.position.set(0, 0.95, 0);
  scene.add(container.group);
  const axisMat = new THREE.MeshBasicMaterial({ color: NEON, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 4.24, 6), axisMat);
  axis.position.set(0, 0.95, 0);
  scene.add(axis);
  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const SOLFA = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'];
  const letterEls = [];
  for (let i = 0; i < 7; i++) {
    const el = mkLabel('<span class="lt">' + LETTERS[i] + '</span><span class="sf">' + SOLFA[i] + '</span>', 'note');
    letterEls.push(el);
  }

  // seg04
  const tower = makeTower(keys);
  tower.group.position.set(0, 0.15, 0);
  scene.add(tower.group);
  tower.group.visible = false;
  const layerEls = [];
  for (let i = 0; i < 9; i++) {
    layerEls.push(mkLabel('<b>' + LAYER_NAMES[i] + '</b><i>' + LAYER_NOTE[i] + '</i>', 'layer'));
  }
  const barC = mkLabel('<b>c¹</b> 中央 C <em>261.6 Hz</em>', 'data');
  const barA = mkLabel('<b>a¹</b> 标准音 <em>440 Hz</em>', 'data');

  // seg05
  const kb = makeKeyboard(keys);
  kb.group.position.set(0, 0.55, 0.65);
  kb.group.rotation.x = -0.98;
  kb.group.scale.setScalar(0.9);
  scene.add(kb.group);
  kb.group.visible = false;

  const bandRange = makeBand(NEON, 0.38);
  bandRange.mesh.scale.set(7.2, 0.13, 1);
  bandRange.mesh.position.set(0, 0.98, 0);
  kb.group.add(bandRange.mesh);

  const bandSpecs = [
    { name: '钢琴', i0: 0, i1: 87, y: 1.38, color: ICE, op: 0.20, fx: 'L' },
    { name: '人声', i0: 27, i1: 63, y: 1.82, color: NEON, op: 0.24, fx: 'C' },
    { name: '小提琴', i0: 34, i1: 79, y: 2.26, color: WARM, op: 0.18, fx: 'R' }
  ];
  const bandObjs = bandSpecs.map((s) => {
    const b = makeBand(s.color, s.op);
    const x0 = kb.xs(s.i0);
    const x1 = kb.xs(s.i1);
    b.mesh.position.set((x0 + x1) / 2, s.y, 0);
    b.mesh.scale.set(x1 - x0, 0.2, 1);
    kb.group.add(b.mesh);
    const el = mkLabel(s.name + '<small>示例</small>', 'band');
    return { ...s, b, el, cx: (x0 + x1) / 2 };
  });

  const zoneMids = [
    { a: 0, b: 26, color: 0x7fb6ff },
    { a: 27, b: 62, color: 0xeaf6ff },
    { a: 63, b: 87, color: 0x5cff9b }
  ];
  const zoneBands = zoneMids.map((z) => {
    const b = makeBand(z.color, 0.30);
    const x0 = kb.xs(z.a);
    const x1 = kb.xs(z.b);
    b.mesh.position.set((x0 + x1) / 2, 0.74, 0);
    b.mesh.scale.set(x1 - x0, 0.14, 1);
    kb.group.add(b.mesh);
    return b;
  });
  const endL = mkLabel('A₂', 'tip');
  const endR = mkLabel('c⁵', 'tip');

  const sL = makeString({ color: 0x7fb6ff, length: 2.0, thick: 0.075 });
  const sM = makeString({ color: 0xeaf6ff, length: 2.0, thick: 0.075 });
  const sH = makeString({ color: 0x5cff9b, length: 2.0, thick: 0.075 });
  sL.mesh.position.set(-2.55, 2.5, 0.5);
  sM.mesh.position.set(0, 2.5, 0.5);
  sH.mesh.position.set(2.55, 2.5, 0.5);
  [sL, sM, sH].forEach((s) => { s.mesh.visible = false; scene.add(s.mesh); });
  const zoneLbls = ['低沉浑厚', '自然', '清脆明亮'].map((tx) => mkLabel(tx, 'zone'));
  const zonePos = [new THREE.Vector3(-2.55, 2.2, 0.5), new THREE.Vector3(0, 2.2, 0.5), new THREE.Vector3(2.55, 2.2, 0.5)];

  // ------------------------------------------------------------ per-segment update
  const tmpV = new THREE.Vector3();
  const glow = new Array(9).fill(0.2);

  function upd01(t) {
    const fade = win(t, 0.02, 9.85, 0.55);
    const on = t < 10.1;
    strA.mesh.visible = on;
    if (on) {
      strA.mesh.position.set(0, 1.0, 0);
      strA.mesh.scale.x = lerp(0.03, 1, smooth(seg(t, 0.2, 0.8)));
      const dt = Math.max(0, t - 1.0);
      const amp = t < 1.0 ? 0.02 : (0.15 + 0.24 * Math.exp(-dt * 0.55));
      strA.u.uAmp.value = amp;
      strA.u.uMode.value = 1;
      strA.u.uHarm.value.set(1, 0, 0, 0);
      strA.u.uPhase.value = t * 4.6;
      strA.u.uFade.value = fade;
    }
    for (let i = 0; i < rings01.length; i++) {
      const p = (t - 1.0 - i * 0.42) / 1.9;
      const m = rings01[i];
      if (p > 0 && p < 1) {
        m.visible = true;
        const s = 0.45 + p * 5.6;
        m.scale.set(s, s, 1);
        m.material.opacity = (1 - p) * 0.5 * fade;
      } else {
        m.visible = false;
      }
    }
    titleEl.style.opacity = win(t, L.s01b.t0 - 0.15, 9.95, 0.45).toFixed(3);
    titleEl.style.transform = 'scale(' + lerp(0.965, 1, smooth(seg(t, L.s01b.t0 - 0.15, L.s01b.t0 + 0.75))).toFixed(4) + ')';
  }

  function upd02(t) {
    const A = L.s02a, B = L.s02b, C = L.s02c, D = L.s02d, E = L.s02e, F = L.s02f;
    const on = t >= SG['02'].t0 - 0.1 && t <= SG['02'].t1 + 0.35;
    strB.mesh.visible = on;
    if (!on) {
      strB.mesh.visible = false;
      return;
    }
    strA.mesh.visible = true;
    strA.mesh.scale.x = 1;
    const fade = win(t, SG['02'].t0 - 0.05, SG['02'].t1 + 0.1, 0.5);

    // ---- mode / amplitude defaults
    let mode = 1;
    let amp = 0.26;
    let h1 = 1, h2 = 0, h3 = 0, h4 = 0;
    let h1b = 1, h2b = 0, h3b = 0, h4b = 0;
    let ay = 1.3, ax = 0;
    let bx = 0, by = 1.3, bAmp = 0.26;
    let bFade = 0;

    // 音高
    const pB = smooth(seg(t, B.t0 + 0.35, B.t1 - 0.35));
    if (t >= B.t0 - 0.2) mode = 1 + 2 * pB;
    // 强弱
    if (t >= C.t0 && t < C.t1 + 0.1) {
      const k = 0.5 + 0.5 * Math.cos(seg(t, C.t0, C.t1) * Math.PI * 4);
      amp = 0.09 + 0.42 * k;
    } else if (t >= C.t1 + 0.1 && t < D.t0) {
      amp = 0.2;
    }
    // 长短: repeated decaying plucks
    if (t >= D.t0 - 0.1 && t < D.t1 + 0.1) {
      const local = (t - D.t0 + 0.1) % 1.45;
      amp = 0.44 * Math.exp(-local * 2.4);
      mode = 1;
    }
    // 音色
    if (t >= E.t0 - 0.1) {
      const p = smooth(seg(t, E.t0 - 0.1, E.t0 + 0.9));
      ay = lerp(1.3, 1.95, p);
      by = lerp(1.3, 0.72, p);
      bFade = p;
      amp = lerp(amp, 0.24, p);
      bAmp = 0.24;
      h2 = 0.8 * p; h3 = 0.5 * p; h4 = 0.32 * p;
      h2b = 0.22 * p; h3b = 0.10 * p; h4b = 0.05 * p;
      mode = 1;
    }
    // 乐音 / 噪音
    const pF = smooth(seg(t, F.t0 - 0.1, F.t0 + 0.9));
    if (pF > 0) {
      ax = lerp(0, -1.55, pF);
      bx = lerp(0, 3.2, pF);
      ay = lerp(ay, 1.35, pF);
      by = lerp(by, 1.35, pF);
      bFade *= (1 - pF);
      amp = lerp(amp, 0.28, pF);
      h2 = lerp(h2, 0, pF); h3 = lerp(h3, 0, pF); h4 = lerp(h4, 0, pF);
    }

    strA.mesh.position.set(ax, ay, 0);
    strA.u.uMode.value = mode;
    strA.u.uAmp.value = amp;
    strA.u.uHarm.value.set(h1, h2, h3, h4);
    strA.u.uPhase.value = t * 3.3;
    strA.u.uFade.value = fade;

    strB.mesh.position.set(bx, by, 0);
    strB.u.uMode.value = 1;
    strB.u.uAmp.value = bAmp;
    strB.u.uHarm.value.set(h1b, h2b, h3b, h4b);
    strB.u.uPhase.value = t * 3.3;
    strB.u.uFade.value = fade * bFade;

    // noise cloud
    const nOn = t >= F.t0 - 0.15 && t <= SG['02'].t1 + 0.25;
    noise.points.visible = nOn;
    if (nOn) {
      noise.points.position.set(2.3, 1.55, -0.6);
      noise.u.uTime.value = t;
      noise.u.uFade.value = fade * smooth(seg(t, F.t0 - 0.1, F.t0 + 0.8)) * 0.34;
      noise.u.uChaos.value = 0.25 + 0.9 * (0.5 + 0.5 * Math.sin(t * 2.5));
      noise.u.uSize.value = 0.5;
    }
  }

  // labels for seg02 (created lazily to keep code near usage)
  const lblV = mkLabel('小提琴', 'tag');
  const lblP = mkLabel('钢琴', 'tag');
  const lblTone = mkLabel('乐音 · 音高清楚', 'tag');
  const lblNoise = mkLabel('噪音 · 音高模糊', 'tag');
  const pv = new THREE.Vector3();
  function upd02Labels(t) {
    const E = L.s02e, F = L.s02f;
    const on = t > E.t0 && t < SG['02'].t1 + 0.2;
    const a1 = on ? win(t, E.t0 + 0.3, F.t0 - 0.05, 0.3) : 0;
    place(lblV, pv.set(-2.05, 2.32, 0), a1, 1);
    place(lblP, pv.set(-2.05, 1.12, 0), a1, 1);
    const a2 = on ? win(t, F.t0 + 0.35, SG['02'].t1, 0.35) : 0;
    place(lblTone, pv.set(-1.55, 2.25, 0), a2, 1);
    place(lblNoise, pv.set(2.3, 2.55, -0.6), a2, 1);
  }

  const chipEls = Array.from(document.querySelectorAll('#chips .chip'));
  const chipsWrap = document.getElementById('chips');
  function upd02Chips(t) {
    const B = L.s02b, C = L.s02c, D = L.s02d, E = L.s02e;
    const spans = [[B.t0, B.t1], [C.t0, C.t1], [D.t0, D.t1], [E.t0, E.t1]];
    chipsWrap.style.opacity = win(t, B.t0 - 0.3, E.t1 + 0.35, 0.35).toFixed(3);
    chipEls.forEach((el, i) => {
      const on = t >= spans[i][0] - 0.1 && t <= spans[i][1] + 0.15;
      el.classList.toggle('on', on);
    });
  }

  function upd03(t) {
    const A = L.s03a, B = L.s03b, C = L.s03c, D = L.s03d;
    const on = t >= SG['03'].t0 - 0.15 && t <= SG['03'].t1 + 0.4;
    cloud.points.visible = on;
    if (!on) {
      container.group.visible = false;
      axisMat.opacity = 0;
      letterEls.forEach((el) => place(el, pv.set(0, 0, 0), 0));
      return;
    }
    const fade = win(t, SG['03'].t0 - 0.05, SG['03'].t1 + 0.15, 0.55);
    cloud.points.position.set(0, 0.95, 0);
    cloud.u.uTime.value = t;
    const shrink = smooth(seg(t, D.t0 - 0.1, D.t0 + 0.9));
    cloud.points.scale.y = lerp(1, 0.5, shrink);
    cloud.points.position.y = 0.95 - 0.6 * shrink;
    axis.scale.y = lerp(1, 0.45, shrink);
    axis.position.y = 0.95 - 0.45 * shrink;
    cloud.u.uMorph.value = smooth(seg(t, B.t0 - 0.25, B.t0 + 2.1));
    cloud.u.uLine.value = smooth(seg(t, C.t0 + 0.15, C.t0 + 1.9));
    const settle = smooth(seg(t, D.t0 + 0.1, D.t0 + 1.0));
    cloud.u.uFade.value = fade * lerp(1, 0.5, settle);
    cloud.u.uSize.value = lerp(1.0, 0.85, settle);

    const cOp = win(t, B.t0, C.t0 + 2.1, 0.55) * 0.6;
    container.group.visible = cOp > 0.01;
    container.mat.opacity = cOp * 0.55;
    container.ringMat.opacity = cOp;
    axisMat.opacity = win(t, C.t0 + 0.6, SG['03'].t1 + 0.1, 0.6) * 0.65;

    // 7 letters
    const dur = D.t1 - D.t0;
    for (let i = 0; i < 7; i++) {
      const sA = D.t0 + 0.25 + i * Math.min(0.55, (dur * 0.33) / 7 * 1.0);
      const sB = D.t0 + dur * 0.55 + i * Math.min(0.5, (dur * 0.3) / 7);
      const al = smooth(seg(t, sA, sA + 0.25)) * fade;
      pv.set(-2.55 + i * 0.85, 2.78 + 0.08 * Math.sin(i * 1.1), 0.5);
      const sc = lerp(0.6, 1, smooth(seg(t, sA, sA + 0.3)));
      const el = letterEls[i];
      const solfaOn = t >= sB;
      if (el.dataset.solfa !== (solfaOn ? '1' : '0')) {
        el.dataset.solfa = solfaOn ? '1' : '0';
        el.classList.toggle('sf-on', solfaOn);
      }
      place(el, pv, al, sc);
    }
  }

  function upd04(t) {
    const A = L.s04a, B = L.s04b, C = L.s04c, D = L.s04d, E = L.s04e, F = L.s04f;
    const t0 = SG['04'].t0, t1 = SG['04'].t1;
    const on = t >= t0 - 0.1 && t <= t1 + 0.45;
    tower.group.visible = on;
    if (!on) {
      layerEls.forEach((el) => place(el, pv.set(0, 0, 0), 0));
      place(barC, pv.set(0, 0, 0), 0);
      place(barA, pv.set(0, 0, 0), 0);
      legendEl.style.opacity = '0';
      return;
    }
    const fade = win(t, t0, t1 + 0.15, 0.5);
    const rev = smooth(seg(t, t0 + 0.25, t0 + 1.9));
    tower.group.scale.set(1, lerp(0.02, 1, rev), 1);
    tower.group.rotation.y = -1.45 + 0.025 * (t - t0);

    glow.fill(0.11);
    // 八度: c1 + c2 highlight (layers 4,5)
    const gA = win(t, A.t0, B.t0, 0.35);
    if (gA > 0) {
      glow[4] = 0.11 + gA * (0.72 + 0.18 * Math.sin(t * 5.0));
      glow[5] = 0.11 + gA * (0.64 + 0.18 * Math.sin(t * 5.0 + 1.2));
      tower.guideMat.opacity = gA * 0.55;
    } else {
      tower.guideMat.opacity = 0;
    }
    // 高低两侧
    const durC = C.t1 - C.t0;
    const durD = D.t1 - D.t0;
    for (let i = 0; i < 4; i++) {
      const sC = C.t0 + 0.25 + i * (durC * 0.2);
      const sD = D.t0 + 0.25 + i * (durD * 0.2);
      glow[5 + i] = Math.max(glow[5 + i], 0.11 + smooth(seg(t, sC, sC + 0.6)) * 0.72);
      glow[3 - i] = Math.max(glow[3 - i], 0.11 + smooth(seg(t, sD, sD + 0.6)) * 0.72);
    }
    // 中央C / 标准音
    const gE = smooth(seg(t, E.t0 - 0.05, E.t0 + 0.4)) * (1 - 0.0);
    if (t >= E.t0 - 0.05) {
      for (let i = 0; i < 9; i++) glow[i] = lerp(glow[i], 0.05, gE);
      glow[4] = 0.11 + gE * (0.78 + 0.15 * Math.sin(t * 5.0));
    }
    const gF = smooth(seg(t, F.t0 - 0.05, F.t0 + 0.6));
    if (gF > 0) {
      for (let i = 0; i < 9; i++) glow[i] = lerp(glow[i], 0.46, gF);
    }
    tower.setGlow(glow, 0.0);

    // mark for c1 / a1
    let markOn = false;
    if (t >= E.t0 - 0.05 && t < E.t1 + 0.15) {
      const mid = E.t0 + (E.t1 - E.t0) * 0.44;
      const target = t < mid ? tower.keyPos(60) : tower.keyPos(69);
      markOn = true;
      tower.mark.position.copy(target);
      const sc = 1 + 0.06 * Math.sin(t * 6.0);
      tower.mark.scale.setScalar(sc);
      tower.markMat.opacity = fade * 0.95;
      tower.markMat.color.set(t < mid ? ICE : NEON);
    } else {
      tower.markMat.opacity = 0;
    }

    tower.group.updateMatrixWorld(true);
    // layer labels
    const R = tower.R, LH = tower.LH;
    for (let i = 0; i < 9; i++) {
      let st = 0;
      if (i >= 5) st = C.t0 + 0.25 + (i - 5) * (durC * 0.2) + 0.1;
      else if (i === 4) st = E.t0 - 0.1;
      else st = D.t0 + 0.25 + (3 - i) * (durD * 0.2) + 0.1;
      const al = smooth(seg(t, st, st + 0.35)) * fade;
      if (i === 4) _v2.set(R + 0.62, (i - 4) * LH + 0.2, 0);
      else _v2.set(R + 0.62, (i - 4) * LH + 0.1, 0);
      tmpV.copy(_v2);
      tower.group.localToWorld(tmpV);
      place(layerEls[i], tmpV, al, 1, 40, 0);
    }
    // data bars
    const mid = E.t0 + (E.t1 - E.t0) * 0.44;
    tmpV.copy(tower.keyPos(60));
    tower.group.localToWorld(tmpV);
    place(barC, tmpV, fade * win(t, E.t0 + 0.15, mid - 0.05, 0.3), 1, 150, -46);
    tmpV.copy(tower.keyPos(69));
    tower.group.localToWorld(tmpV);
    place(barA, tmpV, fade * win(t, mid - 0.1, F.t0 + 0.2, 0.3), 1, 150, -46);

    legendEl.style.opacity = (fade * win(t, F.t0 - 0.1, t1 + 0.2, 0.4)).toFixed(3);
  }

  function upd05(t) {
    const A = L.s05a, B = L.s05b, C = L.s05c, D = L.s05d, E = L.s05e, F = L.s05f;
    const t0 = SG['05'].t0, t1 = SG['05'].t1;
    const on = t >= t0 - 0.1 && t <= t1 + 0.45;
    kb.group.visible = on;
    if (!on) {
      [sL, sM, sH].forEach((s) => { s.mesh.visible = false; });
      endL.style.opacity = '0'; endR.style.opacity = '0';
      bandObjs.forEach((o) => { o.el.style.opacity = '0'; });
      zoneLbls.forEach((el) => place(el, pv.set(0, 0, 0), 0));
      return;
    }
    const fade = win(t, t0, t1 + 0.15, 0.5);
    // keyboard zones
    const zLow = smooth(seg(t, C.t0, C.t0 + 0.7));
    const zMid = smooth(seg(t, D.t0, D.t0 + 0.7));
    const zHigh = smooth(seg(t, E.t0, E.t0 + 0.7));
    kb.setZones([zLow * 1.05, zMid * 1.05, zHigh * 1.05]);

    // range band
    const gA = smooth(seg(t, A.t0, A.t0 + 1.3));
    bandRange.u.uFade.value = fade * gA * 0.55;
    bandRange.u.uT.value = t;
    bandRange.mesh.scale.x = 7.2 * lerp(0.02, 1, gA);

    // instrument bands
    bandObjs.forEach((o, i) => {
      const g = smooth(seg(t, B.t0 + i * 0.3, B.t0 + 0.7 + i * 0.3));
      o.b.u.uFade.value = fade * g;
      o.b.u.uT.value = t;
      const x0 = kb.xs(o.i0);
      const x1 = kb.xs(o.i1);
      o.b.mesh.scale.x = (x1 - x0) * lerp(0.05, 1, g);
      o.b.mesh.position.x = (x0 + x1) / 2 - (1 - g) * 0;
      tmpV.set(o.fx === 'L' ? x0 + 0.85 : o.fx === 'C' ? (x0 + x1) / 2 : x1 - 0.98, o.y + 0.15, 0);
      kb.group.localToWorld(tmpV);
      place(o.el, tmpV, fade * g, 1);
    });

    // zone bands
    zoneBands.forEach((b, i) => {
      const z = [zLow, zMid, zHigh][i];
      b.u.uFade.value = fade * z * 0.8;
      b.u.uT.value = t;
    });

    // zone captions
    const zones = [
      { el: zoneLbls[0], p: sL.mesh.position, a: zLow, s: sL },
      { el: zoneLbls[1], p: sM.mesh.position, a: zMid, s: sM },
      { el: zoneLbls[2], p: sH.mesh.position, a: zHigh, s: sH }
    ];
    zones.forEach((z, i) => {
      const on2 = t >= F.t0 - 0.1;
      z.s.mesh.visible = on2;
      if (on2) {
        const g = smooth(seg(t, F.t0 + i * 0.25, F.t0 + 0.8 + i * 0.25));
        z.s.u.uAmp.value = 0.2 + 0.06 * Math.sin(t * 2 + i);
        z.s.u.uMode.value = [1, 2, 4][i];
        z.s.u.uPhase.value = t * [2.2, 3.4, 5.6][i];
        z.s.u.uFade.value = fade * g;
        place(z.el, z.p, fade * g, 1, 0, 44);
      } else {
        place(z.el, z.p, 0);
      }
    });

    // end caps labels for 音域
    tmpV.set(-3.62, 0.98, 0);
    kb.group.localToWorld(tmpV);
    place(endL, tmpV, fade * smooth(seg(t, A.t0 + 0.9, A.t0 + 1.5)), 1, -8, -26);
    tmpV.set(3.62, 0.98, 0);
    kb.group.localToWorld(tmpV);
    place(endR, tmpV, fade * smooth(seg(t, A.t0 + 0.9, A.t0 + 1.5)), 1, 8, -26);
  }

  function upd06(t) {
    const A = L.s06a, B = L.s06b;
    const t0 = SG['06'].t0, t1 = SG['06'].t1;
    // recap cards
    const cards = cardsEl.children;
    for (let i = 0; i < cards.length; i++) {
      const st = A.t0 - 0.15 + i * 0.55;
      const a = smooth(seg(t, st, st + 0.4)) * win(t, A.t0 - 0.4, B.t0 - 0.1, 0.3);
      const c = cards[i];
      c.style.opacity = a.toFixed(3);
      c.style.transform = 'translateY(' + lerp(26, 0, smooth(seg(t, st, st + 0.45))).toFixed(1) + 'px)';
    }
    cardsEl.style.opacity = t < B.t0 ? '1' : '0';
    // chapter 2 title
    const e = win(t, B.t0 - 0.05, 178.0, 0.4);
    endEl.style.opacity = e.toFixed(3);
    endEl.style.transform = 'scale(' + lerp(0.97, 1, smooth(seg(t, B.t0, B.t0 + 1.0))).toFixed(4) + ')';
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

  function update(t) {
    // camera
    const c = camAt(t);
    camera.position.set(c[0], c[1], c[2]);
    camera.lookAt(c[3], c[4], c[5]);
    camera.updateMatrixWorld(true);

    finalPass.uniforms.uTime.value = t;
    // global fade in/out
    const gf = Math.min(smooth(seg(t, 0.0, 1.1)), smooth(seg(t, 179.4, 180.0) * 1.0 + 0.0));
    finalPass.uniforms.uFade.value = Math.min(1, smooth(seg(t, 0.0, 1.0))) * (1 - smooth(seg(t, 179.55, 180.0)));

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

    // HUD
    const mm = Math.floor(t / 60);
    const ss = Math.floor(t % 60);
    tcEl.textContent = ('0' + mm).slice(-2) + ':' + ('0' + ss).slice(-2) + ' / 03:00';
    hudEl.style.opacity = String(0.55 + 0.45 * smooth(seg(t, 1.2, 2.4)));

    upd01(t);
    upd02(t);
    upd02Labels(t);
    upd02Chips(t);
    upd03(t);
    upd04(t);
    upd05(t);
    upd06(t);
  }

  return { update };
}
