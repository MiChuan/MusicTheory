// site/ch06b/js/show.js — 第六章中集《调的关系》：山腰正午 + 音级特性 / 十五调环 / 关系与同主音
import { createSnow } from '../../shared/snow.js';
import { createDeck, ss, lerp, rad } from '../../shared/deck.js';
import * as G from '../../shared/gfx.js';
import * as K from '../../shared/snowkit.js';

const MAJOR_NAMES = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'C♯', 'C♭', 'G♭', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
const MINOR_NAMES = ['a', 'e', 'b', 'f♯', 'c♯', 'g♯', 'd♯', 'a♯', 'a♭', 'e♭', 'b♭', 'f', 'c', 'g', 'd'];
const ROMANS = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ'];

export function createShow(stage, tl, ps, focus) {
  stage.bloom.strength = 0.32;
  stage.bloom.radius = 0.70;
  stage.bloom.threshold = 0.94;
  stage.finalPass.uniforms.uWarm.value = 0.16;
  stage.finalPass.uniforms.uGrain.value = 0.026;
  stage.finalPass.uniforms.uVig.value = 0.34;
  stage.finalPass.uniforms.uScan.value = 0.05;

  const snow = createSnow(stage.scene, { variant: 'noon' });
  snow.setPixelScale(stage.w / 1920);
  window.__snow = snow;

  const deck = createDeck(stage, tl, ps, focus, {
    endAt: (t) => ss(t, deck.L['s09-2'].t0 - 0.4, deck.L['s09-2'].t0 + 0.4)
  });
  const { L } = deck;
  const board = document.getElementById('scenes');

  // ============================================================ p1 : ridge and two slopes
  const g1 = G.group(board, 'st1');
  const gRidge = G.group(g1, 's1_ridge');
  G.mk(gRidge, 'path', { d: 'M 1110 760 L 1320 620 L 1500 540 L 1700 430 L 1830 400', fill: 'none', stroke: 'rgba(255,207,143,0.62)', 'stroke-width': 3, 'stroke-linecap': 'round' });
  const r1a = K.tag(gRidge, 1460, 420, '阳坡 · 大调', K.GOLD, 'start', 28);
  const r1b = K.tag(gRidge, 1140, 700, '阴坡 · 小调', K.ICE, 'start', 28);

  // ============================================================ p2 : seven degree pillars
  const g2 = G.group(board, 'st2');
  const gStable = G.group(g2, 's2_stable');
  const gWeak = G.group(g2, 's2_weak');
  const gMain = G.group(g2, 's2_main');
  const gTend = G.group(g2, 's2_tend');
  const cols2 = [];
  const stableIdx = [0, 2, 4];
  const mainIdx = [0, 3, 4];
  for (let i = 0; i < 7; i++) {
    const x = 1108 + i * 112;
    cols2.push(x);
    const st = stableIdx.indexOf(i) >= 0;
    const host = st ? gStable : gWeak;
    G.mk(host, 'rect', { x: x - 27, y: 620, width: 54, height: 178, rx: 9, fill: st ? 'rgba(255,207,143,0.18)' : 'rgba(143,208,255,0.10)', stroke: st ? 'rgba(255,207,143,0.8)' : 'rgba(143,208,255,0.45)', 'stroke-width': 1.8 });
    G.txt(host, x, 602, ROMANS[i], { size: 34, fill: st ? K.GOLD : K.INK, cls: 'rm' });
  }
  mainIdx.forEach((i) => {
    const x = cols2[i];
    G.mk(gMain, 'rect', { x: x - 38, y: 566, width: 76, height: 246, rx: 12, fill: 'none', stroke: 'rgba(255,207,143,0.92)', 'stroke-width': 2.2, 'stroke-dasharray': '5 8' });
  });
  const arcPairs = [[1, 0], [3, 2], [5, 4], [6, 0]];
  const arcs2 = arcPairs.map(([a, b]) => K.arc(gTend, cols2[a], 558, cols2[b], 558, -44 - Math.abs(cols2[a] - cols2[b]) * 0.03, K.CORAL, 2.4));
  const tendLbl = K.tag(gTend, 1440, 452, '倾向 · 解决', K.CORAL, 'middle', 21);

  // ============================================================ p3 : fifteen major keys
  const g3 = G.group(board, 'st3');
  const kc3 = K.keyCircle(g3, { id: 's3_key', cx: 1470, cy: 630, r: 236, names: MAJOR_NAMES, zeroId: 's3_none', sharpId: 's3_sharp', flatId: 's3_flat' });
  const c3a = K.tag(g3, 1470, 622, 'C 大调', K.GOLD, 'middle', 30);
  const c3b = K.tag(g3, 1470, 658, '15 个', K.DIM, 'middle', 19);

  // ============================================================ p4 : relative major / minor
  const g4 = G.group(board, 'st4');
  const g4rows = G.group(g4, 's4_pair');
  const rowT4 = K.pillRow(g4rows, { x: 1120, y: 548, step: 58, r: 20, notes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], color: K.GOLD, step0: 1 });
  const rowB4 = K.pillRow(g4rows, { x: 1120, y: 736, step: 58, r: 20, notes: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], color: K.ICE });
  const gShare = G.group(g4, 's4_share');
  const samePos = [[0, 2], [5, 0], [4, 6]];
  const links4 = samePos.map(([a, b]) => G.mk(gShare, 'line', { x1: rowT4.items[a].x, y1: 568, x2: rowB4.items[b].x, y2: 716, stroke: 'rgba(207,225,245,0.45)', 'stroke-width': 1.8, 'stroke-dasharray': '4 7' }));
  const shareLbl = K.tag(gShare, 1540, 650, '同调号 · 同音列', K.SUB, 'start', 20);
  const gMin3 = G.group(g4, 's4_minor3');
  const arc4 = K.arc(gMin3, rowT4.items[0].x, 570, rowB4.items[0].x, 714, -78, K.ICE, 2.8);
  const min3Lbl = K.tag(gMin3, rowT4.items[0].x + 62, 648, '小三度', K.ICE, 'start', 21);
  const gSame4 = G.group(g4, 's4_same');
  const sameLbl = K.tag(gSame4, 1500, 470, '大调 Ⅵ 级 = 小调主音', K.WARM, 'start', 20);

  // ============================================================ p5 : fifteen minor keys
  const g5 = G.group(board, 'st5');
  const kc5 = K.keyCircle(g5, { id: 's5_form', cx: 1470, cy: 630, r: 236, names: MINOR_NAMES, zeroId: 's5_zero', sharpId: 's5_sharp', flatId: 's5_flat' });
  const c5a = K.tag(g5, 1470, 622, 'a 小调', K.ICE, 'middle', 30);
  const c5b = K.tag(g5, 1470, 658, '15 个', K.DIM, 'middle', 19);
  const share5 = K.tag(g5, 1470, 886, '与 15 个大调一一配对', K.SUB, 'middle', 19);

  // ============================================================ p6 : parallel major / minor
  const g6 = G.group(board, 'st6');
  const g6rows = G.group(g6, 's6_pair');
  const rowT6 = K.pillRow(g6rows, { x: 1120, y: 560, step: 58, r: 20, notes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], color: K.GOLD });
  const rowB6 = K.pillRow(g6rows, { x: 1120, y: 748, step: 58, r: 20, notes: ['C', 'D', 'E♭', 'F', 'G', 'A♭', 'B♭'], hi: [2, 5, 6], color: K.ICE });
  const gDiff = G.group(g6, 's6_diff');
  const diffLinks = [2, 5, 6].map((i) => G.mk(gDiff, 'line', { x1: rowT6.items[i].x, y1: 582, x2: rowB6.items[i].x, y2: 726, stroke: K.CORAL, 'stroke-width': 2.2, 'stroke-opacity': 0.85 }));
  const diffLbl = K.tag(gDiff, 1548, 660, '差 3 个降号：♭E ♭A ♭B', K.CORAL, 'start', 20);
  const gSame6 = G.group(g6, 's6_same');
  const same6Lbl = K.tag(gSame6, 1120, 486, '同一主音 C · 两面坡', K.WARM, 'start', 21);
  const gChange = G.group(g6, 's6_change');
  const changeLbl = K.tag(gChange, 1120, 826, '小调低 Ⅲ、Ⅵ、Ⅶ 级', K.CORAL, 'start', 21);

  // ============================================================ p7 : comparison table
  const g7 = G.group(board, 'st7');
  const g7third = G.group(g7, 's7_third');
  const g7six = G.group(g7, 's7_six');
  const g7chord = G.group(g7, 's7_chord');
  const g7sys = G.group(g7, 's7_system');
  K.tag(g7, 1430, 430, 'C 大调', K.GOLD, 'middle', 26);
  K.tag(g7, 1650, 430, 'c 小调', K.ICE, 'middle', 26);
  const rows7 = [
    { g: g7third, y: 510, lab: 'Ⅲ 级', a: 'E', b: 'E♭' },
    { g: g7six, y: 590, lab: 'Ⅵ 级', a: 'A', b: 'A♭' },
    { g: g7six, y: 670, lab: 'Ⅶ 级', a: 'B', b: 'B♭' }
  ];
  rows7.forEach((r) => {
    G.mk(r.g, 'line', { x1: 1110, y1: r.y + 20, x2: 1810, y2: r.y + 20, stroke: 'rgba(207,225,245,0.18)', 'stroke-width': 1.2 });
    K.tag(r.g, 1118, r.y + 4, r.lab, K.SUB, 'start', 21);
    G.txt(r.g, 1430, r.y + 6, r.a, { size: 32, fill: K.GOLD });
    G.txt(r.g, 1650, r.y + 6, r.b, { size: 32, fill: K.CORAL });
  });
  const card7a = K.card(g7chord, 1110, 752, 330, 92, K.GOLD);
  G.txt(g7chord, 1140, 792, 'C – E – G', { size: 26, fill: K.GOLD, anchor: 'start' });
  G.txt(g7chord, 1140, 824, '大三和弦 · 明亮', { size: 18, fill: K.DIM, anchor: 'start' });
  const card7b = K.card(g7chord, 1480, 752, 330, 92, K.ICE);
  G.txt(g7chord, 1510, 792, 'C – E♭ – G', { size: 26, fill: K.ICE, anchor: 'start' });
  G.txt(g7chord, 1510, 824, '小三和弦 · 柔和', { size: 18, fill: K.DIM, anchor: 'start' });
  const sysLbl = K.tag(g7sys, 1120, 886, '同一座山，两面坡', K.WARM, 'start', 20);

  // ============================================================ p8 : small 15-key ring
  const g8 = G.group(board, 'st8');
  const kc8 = K.keyCircle(g8, { id: 's8_ring', cx: 1660, cy: 700, r: 118, off: 0, names: ['', '', '', '', '', '', '', '', '', '', '', '', '', '', ''] });
  const c8a = K.tag(g8, 1660, 696, '15 对', K.GOLD, 'middle', 26);
  const c8b = K.tag(g8, 1660, 730, '30 个调', K.SUB, 'middle', 20);

  // ============================================================ p9 : next preview dots
  const g9 = G.group(board, 'st9');
  const d9 = [0, 1, 2].map((i) => G.dot(g9, 1150, 500 + i * 98, 8, [K.GOLD, K.ICE, K.CORAL][i], 3.6));
  G.mk(g9, 'line', { x1: 1150, y1: 512, x2: 1150, y2: 686, stroke: 'rgba(207,225,245,0.3)', 'stroke-width': 1.6, 'stroke-dasharray': '4 8' });

  // ============================================================ update
  function update(t) {
    deck.update(t);
    const cam = stage.camera;
    cam.position.set(Math.sin(t * 0.05) * 0.9, 19.5 + Math.sin(t * 0.07) * 0.2, 20.0);
    cam.lookAt(8, 19.0, -130);
    snow.update(t, { fade: ss(t, 0, 1.4) });
    stage.finalPass.uniforms.uTime.value = t;

    const p = deck.PG;
    // ---- p1
    {
      const a = ss(t, 0.05, 0.8) * (1 - ss(t, p.scene_1.end - 0.2, p.scene_1.end + 0.3));
      G.setOp(g1, a);
      G.show(r1a, ss(t, 0.5, 1.0));
      G.show(r1b, ss(t, 1.1, 1.6));
    }
    // ---- p2
    {
      const A = L['s02-1'], Bb = L['s02-2'], Cc = L['s02-3'], Dd = L['s02-4'];
      const a = ss(t, p.scene_2.start, p.scene_2.start + 0.45) * (1 - ss(t, p.scene_2.end - 0.2, p.scene_2.end + 0.3));
      G.setOp(g2, a);
      if (a > 0.01) {
        G.setOp(gStable, ss(t, A.t0 + 0.1, A.t0 + 0.7));
        G.setOp(gWeak, ss(t, Bb.t0 + 0.05, Bb.t0 + 0.65));
        G.setOp(gMain, ss(t, Cc.t0 + 0.1, Cc.t0 + 0.7));
        arcs2.forEach((arc, i) => {
          const k = i === 3 ? 0.7 : 0.0;
          const pp = ss(t, Dd.t0 + 0.15 + k, Dd.t0 + 0.75 + k);
          G.grow(arc, pp); arc.style.opacity = pp > 0 ? '0.9' : '0';
        });
        G.show(tendLbl, ss(t, Dd.t0 + 0.6, Dd.t0 + 1.05));
      }
    }
    // ---- p3
    {
      const A = L['s03-1'], Bb = L['s03-2'], Cc = L['s03-3'], Dd = L['s03-4'];
      const a = ss(t, p.scene_3.start, p.scene_3.start + 0.45) * (1 - ss(t, p.scene_3.end - 0.2, p.scene_3.end + 0.3));
      G.setOp(g3, a);
      if (a > 0.01) {
        G.setOp(kc3.g, ss(t, A.t0 + 0.1, A.t0 + 0.7));
        G.setOp(kc3.subs.sharp, ss(t, Bb.t0 + 0.05, Bb.t0 + 0.8));
        G.setOp(kc3.subs.flat, ss(t, Cc.t0 + 0.05, Cc.t0 + 0.8));
        G.show(c3a, ss(t, Dd.t0 + 0.05, Dd.t0 + 0.5));
        G.show(c3b, ss(t, Dd.t0 + 0.2, Dd.t0 + 0.65));
      }
    }
    // ---- p4
    {
      const A = L['s04-1'], Bb = L['s04-2'], Cc = L['s04-3'], Dd = L['s04-4'];
      const a = ss(t, p.scene_4.start, p.scene_4.start + 0.45) * (1 - ss(t, p.scene_4.end - 0.2, p.scene_4.end + 0.3));
      G.setOp(g4, a);
      if (a > 0.01) {
        G.show(g4rows, ss(t, A.t0 + 0.1, A.t0 + 0.7));
        G.show(gShare, ss(t, Bb.t0 + 0.1, Bb.t0 + 0.7));
        G.show(shareLbl, ss(t, Bb.t0 + 0.3, Bb.t0 + 0.8));
        const pp = ss(t, Cc.t0 + 0.1, Cc.t0 + 0.75);
        G.grow(arc4, pp); arc4.style.opacity = pp > 0 ? '0.9' : '0';
        G.show(min3Lbl, ss(t, Cc.t0 + 0.4, Cc.t0 + 0.9));
        G.show(sameLbl, ss(t, Dd.t0 + 0.15, Dd.t0 + 0.7));
      }
    }
    // ---- p5
    {
      const A = L['s05-1'], Bb = L['s05-2'], Cc = L['s05-3'], Dd = L['s05-4'];
      const a = ss(t, p.scene_5.start, p.scene_5.start + 0.45) * (1 - ss(t, p.scene_5.end - 0.2, p.scene_5.end + 0.3));
      G.setOp(g5, a);
      if (a > 0.01) {
        G.setOp(kc5.g, ss(t, A.t0 + 0.1, A.t0 + 0.7));
        G.setOp(kc5.subs.sharp, ss(t, Bb.t0 + 0.05, Bb.t0 + 0.7));
        G.setOp(kc5.subs.flat, ss(t, Cc.t0 + 0.05, Cc.t0 + 0.7));
        G.show(c5a, ss(t, A.t0 + 0.2, A.t0 + 0.65));
        G.show(c5b, ss(t, A.t0 + 0.35, A.t0 + 0.8));
        G.show(share5, ss(t, Dd.t0 + 0.1, Dd.t0 + 0.6));
      }
    }
    // ---- p6
    {
      const A = L['s06-1'], Bb = L['s06-2'], Cc = L['s06-3'], Dd = L['s06-4'];
      const a = ss(t, p.scene_6.start, p.scene_6.start + 0.45) * (1 - ss(t, p.scene_6.end - 0.2, p.scene_6.end + 0.3));
      G.setOp(g6, a);
      if (a > 0.01) {
        G.show(g6rows, ss(t, A.t0 + 0.1, A.t0 + 0.7));
        G.show(same6Lbl, ss(t, Bb.t0 + 0.05, Bb.t0 + 0.55));
        G.show(gDiff, ss(t, Cc.t0 + 0.1, Cc.t0 + 0.7));
        G.show(diffLbl, ss(t, Cc.t0 + 0.3, Cc.t0 + 0.8));
        G.show(changeLbl, ss(t, Dd.t0 + 0.1, Dd.t0 + 0.6));
      }
    }
    // ---- p7
    {
      const A = L['s07-1'], Bb = L['s07-2'], Cc = L['s07-3'], Dd = L['s07-4'];
      const a = ss(t, p.scene_7.start, p.scene_7.start + 0.45) * (1 - ss(t, p.scene_7.end - 0.2, p.scene_7.end + 0.3));
      G.setOp(g7, a);
      if (a > 0.01) {
        G.show(g7third, ss(t, A.t0 + 0.1, A.t0 + 0.6));
        G.show(g7six, ss(t, Bb.t0 + 0.1, Bb.t0 + 0.6));
        G.show(g7chord, ss(t, Cc.t0 + 0.1, Cc.t0 + 0.7));
        G.show(sysLbl, ss(t, Dd.t0 + 0.1, Dd.t0 + 0.6));
      }
    }
    // ---- p8
    {
      const A = L['s08-1'], Bb = L['s08-2'];
      const a = ss(t, p.scene_8.start, p.scene_8.start + 0.45) * (1 - ss(t, p.scene_8.end - 0.2, p.scene_8.end + 0.3));
      G.setOp(g8, a);
      if (a > 0.01) {
        G.show(kc8.g, ss(t, Bb.t0 + 0.05, Bb.t0 + 0.7));
        G.show(c8a, ss(t, Bb.t0 + 0.1, Bb.t0 + 0.6));
        G.show(c8b, ss(t, Bb.t0 + 0.25, Bb.t0 + 0.75));
        kc8.g.setAttribute('transform', 'rotate(' + (t * 6).toFixed(2) + ' 1660 700)');
      }
    }
    // ---- p9
    {
      const a = ss(t, p.scene_9.start, p.scene_9.start + 0.45) * (1 - ss(t, p.scene_9.end - 0.15, p.scene_9.end + 0.2));
      G.setOp(g9, a);
    }
  }

  return { update };
}
