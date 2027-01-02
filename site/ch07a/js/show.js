// site/ch07a/js/show.js — 第七章上集《音程是什么》：五彩池晨雾 + 音程尺
import { createJiuzhai } from '../../shared/jiuzhai.js';
import { createDeck, ss } from '../../shared/deck.js';
import * as G from '../../shared/gfx.js';
import * as K from '../../shared/intervalkit.js';

function drop(parent, x, y, r, col) {
  const g = G.group(parent, '');
  G.mk(g, 'ellipse', { cx: x, cy: y + r * 2.1, rx: r * 2.3, ry: r * 0.55, fill: 'none', stroke: col, 'stroke-width': 1.6, opacity: 0.46 });
  G.mk(g, 'circle', { cx: x, cy: y, r, fill: col, opacity: 0.92 });
  G.mk(g, 'circle', { cx: x - r * 0.3, cy: y - r * 0.3, r: r * 0.32, fill: 'rgba(255,255,255,0.85)' });
  return g;
}

function bracket(parent, x1, x2, y, lift, col, w = 3) {
  const d = 'M ' + x1 + ' ' + y + ' L ' + x1 + ' ' + (y - lift) + ' L ' + x2 + ' ' + (y - lift) + ' L ' + x2 + ' ' + y;
  return G.growPath(parent, d, col, w);
}

export function createShow(stage, tl, ps, focus) {
  stage.bloom.strength = 0.26;
  stage.bloom.radius = 0.70;
  stage.bloom.threshold = 0.94;
  stage.finalPass.uniforms.uWarm.value = 0.42;
  stage.finalPass.uniforms.uGrain.value = 0.028;
  stage.finalPass.uniforms.uVig.value = 0.34;
  stage.finalPass.uniforms.uScan.value = 0.04;

  const jz = createJiuzhai(stage.scene, { variant: 'pools' });
  jz.setPixelScale(stage.w / 1920);
  window.__jz = jz;

  const deck = createDeck(stage, tl, ps, focus, {
    endAt: (t) => ss(t, deck.L['s09-1'].t0 - 0.4, deck.L['s09-1'].t0 + 0.4)
  });
  const { L } = deck;
  const board = document.getElementById('scenes');
  const at = (id, d = 0.1, span = 0.55) => ss(t_now, L[id].t0 + d, L[id].t0 + d + span);
  let t_now = 0;

  // ============================================================ p1 : two drops, one interval
  const g1 = G.group(board, 'st1');
  const g1a = G.group(g1, 's1_pool');
  G.growPath(g1a, G.quadPath(1250, 700, 1180, 560, 1408, 500), K.WARM, 3, 0.9);
  drop(g1a, 1248, 724, 15, K.GOLD);
  drop(g1a, 1408, 486, 13, K.ICE);
  K.tag(g1a, 1300, 398, '两个音之间的距离', K.WARM, 'middle', 27);
  K.tag(g1a, 1136, 560, '三度', K.GOLD, 'end', 25);
  const g1b = G.group(g1, 's1_hint');
  K.tag(g1b, 1330, 846, '音程 · 旋律音程 / 和声音程', K.ICE, 'middle', 25);

  // ============================================================ p2 : melodic vs harmonic
  const g2 = G.group(board, 'st2');
  G.mk(g2, 'rect', { x: 946, y: 330, width: 404, height: 588, rx: 18, fill: 'rgba(5,16,22,0.58)', stroke: 'rgba(255,207,143,0.22)', 'stroke-width': 1.4 });
  G.mk(g2, 'rect', { x: 1400, y: 330, width: 356, height: 440, rx: 18, fill: 'rgba(5,16,22,0.58)', stroke: 'rgba(111,224,210,0.22)', 'stroke-width': 1.4 });
  const g2m = G.group(g2, 's2_mel');
  K.tag(g2m, 1100, 372, '旋律音程', K.GOLD, 'middle', 28);
  K.tag(g2m, 1100, 408, '先 — 后', K.DIM, 'middle', 20);
  G.growPath(g2m, G.quadPath(1024, 620, 1060, 500, 1168, 520), K.WARM, 2.6, 0.9);
  drop(g2m, 1020, 654, 15, K.GOLD);
  drop(g2m, 1180, 512, 14, K.ICE);
  const g2d = G.group(g2, 's2_dir');
  [['上行', -14, 830, 14, 796], ['下行', -14, 796, 14, 830], ['平行', -14, 813, 14, 813]].forEach((d, i) => {
    const cx = 990 + i * 124;
    K.tag(g2d, cx, 882, d[0], K.SUB, 'middle', 20);
    G.mk(g2d, 'circle', { cx: cx + d[1], cy: d[2], r: 7, fill: K.GOLD, opacity: 0.9 });
    G.mk(g2d, 'circle', { cx: cx + d[3], cy: d[4], r: 7, fill: K.ICE, opacity: 0.9 });
    G.mk(g2d, 'line', { x1: cx + d[1], y1: d[2], x2: cx + d[3], y2: d[4], stroke: K.LINE, 'stroke-width': 2 });
  });
  const g2h = G.group(g2, 's2_harm');
  K.tag(g2h, 1610, 372, '和声音程', K.ICE, 'middle', 28);
  K.tag(g2h, 1610, 408, '同 — 时', K.DIM, 'middle', 20);
  drop(g2h, 1520, 610, 15, K.GOLD);
  drop(g2h, 1520, 476, 15, K.ICE);
  G.mk(g2h, 'line', { x1: 1520, y1: 498, x2: 1520, y2: 588, stroke: 'rgba(244,248,255,0.55)', 'stroke-width': 2, 'stroke-dasharray': '5 6' });
  K.tag(g2h, 1680, 560, '两音对齐', K.WARM, 'middle', 21);
  const g2al = G.group(g2, 's2_align');
  G.growPath(g2al, 'M 1580 476 L 1620 476 L 1620 610 L 1580 610', K.ICE, 2.6, 0.9);
  K.tag(g2al, 1610, 706, '上下对齐 · 一起响', K.SUB, 'middle', 21);

  // ============================================================ p3 : degree ruler (8 cells)
  const g3 = G.group(board, 'st3');
  const g3c = G.group(g3, 's3_count');
  const r3 = K.cells(g3c, { x: 930, y: 560, w: 92, h: 58, gap: 4, items: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'].map((n) => ({ label: n })) });
  const g3e = G.group(g3, 's3_ex');
  G.mk(g3e, 'rect', { x: 930, y: 560, width: 92 * 2 + 4, height: 58, rx: 6, fill: 'rgba(255,207,143,0.20)' });
  [0, 2].forEach((i, k) => { if (r3[i]) G.dot(g3e, r3[i].x + 46, 560 - 18, 8, k === 0 ? K.GOLD : K.ICE, 3.2); });
  G.growPath(g3e, 'M 976 534 L 976 508 L 1120 508 L 1120 534', K.GOLD, 3, 0.95);
  K.tag(g3e, 1048, 484, '三度', K.GOLD, 'middle', 28);
  const g3o = G.group(g3, 's3_oct');
  K.tag(g3o, 1312, 692, '一度  ·  ·  ·  八度', K.WARM, 'middle', 24);
  G.mk(g3o, 'line', { x1: 934, y1: 654, x2: 1692, y2: 654, stroke: K.LINE, 'stroke-width': 2 });
  const g3n = G.group(g3, 's3_name');
  K.tag(g3n, 1312, 758, '级数只看音名，不看升降号', K.SUB, 'middle', 24);

  // ============================================================ p4 : tone-number ruler (12 semitones)
  const g4 = G.group(board, 'st4');
  const g4t = G.group(g4, 's4_tone');
  const semis = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const r4 = K.cells(g4t, { x: 930, y: 560, w: 64, h: 56, gap: 3, items: semis.map((n) => ({ label: n, size: n.length > 1 ? 19 : 24 })) });
  const g4s = G.group(g4, 's4_semi');
  G.growPath(g4s, 'M 962 636 L 962 664 L 1094 664 L 1094 636', K.WARM, 3, 0.95);
  K.tag(g4s, 1028, 700, '全音 = 2 半音', K.WARM, 'middle', 24);
  const g4e = G.group(g4, 's4_ex');
  for (let i = 1; i <= 3; i++) G.mk(g4e, 'rect', { x: 930 + i * 67, y: 560, width: 64, height: 56, rx: 4, fill: 'rgba(255,207,143,0.24)' });
  G.dot(g4e, 962, 542, 8, K.GOLD, 3.2);
  G.dot(g4e, 962 + 4 * 67, 542, 8, K.ICE, 3.2);
  G.growPath(g4e, 'M 962 532 L 962 498 L 1230 498 L 1230 532', K.GOLD, 3, 0.95);
  K.tag(g4e, 1096, 470, '2 全音', K.GOLD, 'middle', 25);
  const g4n = G.group(g4, 's4_name');
  const c4 = K.card(g4n, 990, 736, 600, 74, K.GOLD);
  G.txt(c4, 1030, 784, '三度 · 2 全音 → 大三度', { size: 30, fill: K.WARM, anchor: 'start', ls: 2 });

  // ============================================================ p5 : 14 natural intervals
  const g5 = G.group(board, 'st5');
  const g5d = G.group(g5, 's5_def');
  K.tag(g5d, 1300, 396, '基本音级之间构成 → 自然音程', K.GOLD, 'middle', 28);
  const rows5 = [
    { key: 's5_pure', label: '纯', y: 486, col: K.GOLD, items: ['纯一', '纯四', '纯五', '纯八'] },
    { key: 's5_big', label: '大', y: 614, col: K.WARM, items: ['大二', '大三', '大六', '大七'] },
    { key: 's5_big', label: '小', y: 742, col: K.ICE, items: ['小二', '小三', '小六', '小七'] },
    { key: 's5_more', label: '增减', y: 866, col: K.CORAL, items: ['增四', '减五'] }
  ];
  const grp5 = {};
  rows5.forEach((r) => {
    if (!grp5[r.key]) grp5[r.key] = G.group(g5, r.key);
    const g = grp5[r.key];
    K.tag(g, 1000, r.y + 8, r.label, r.col, 'end', 24);
    r.items.forEach((n, i) => {
      const x = 1084 + i * 190;
      const c = G.dot(g, x, r.y, 36, r.col, 1.5);
      G.txt(g, x, r.y + 7, n, { size: 21, fill: r.col, weight: 600 });
    });
  });
  K.tag(grp5.s5_more, 1470, 872, '共 14 种', K.GOLD, 'start', 28);
  K.tag(grp5.s5_more, 1470, 906, '增四、减五：自然音程，但不协和', K.DIM, 'start', 20);

  // ============================================================ p6 : chromatic intervals
  const g6 = G.group(board, 'st6');
  const g6d = G.group(g6, 's6_def');
  K.tag(g6d, 1300, 386, '变化音程 · 基本音级以外', K.CORAL, 'middle', 28);
  const g6r = G.group(g6, 's6_rule');
  K.tag(g6r, 1300, 432, '除增四、减五外的一切增减音程（含倍增、倍减）', K.WARM, 'middle', 22);
  const g6e1 = G.group(g6, 's6_ex1');
  const r6 = K.cells(g6e1, { x: 930, y: 592, w: 64, h: 54, gap: 3, items: semis.map((n) => ({ label: n, size: n.length > 1 ? 19 : 24 })) });
  G.mk(g6e1, 'rect', { x: 930, y: 592, width: 3 * 67 + 64, height: 54, rx: 4, fill: 'rgba(255,143,122,0.22)' });
  G.dot(g6e1, 962, 572, 8, K.CORAL, 3.0);
  G.dot(g6e1, 962 + 3 * 67, 572, 8, K.CORAL, 3.0);
  G.growPath(g6e1, 'M 962 566 L 962 532 L 1094 532 L 1094 566', K.CORAL, 3, 0.95);
  K.tag(g6e1, 1030, 508, 'C—D♯ 增二度 · 3 半音', K.CORAL, 'middle', 24);
  const g6e2 = G.group(g6, 's6_ex2');
  const r6b = K.cells(g6e2, { x: 930, y: 786, w: 112, h: 56, gap: 4, items: ['C', 'D', 'E', 'F♭'].map((n) => ({ label: n, size: n.length > 1 ? 25 : 24 })) });
  G.mk(g6e2, 'rect', { x: 930, y: 786, width: 3 * 116 + 112, height: 56, rx: 6, fill: 'rgba(255,143,122,0.20)' });
  G.dot(g6e2, 986, 766, 8, K.CORAL, 3.0);
  G.dot(g6e2, 930 + 3 * 116 + 56, 766, 8, K.CORAL, 3.0);
  G.growPath(g6e2, 'M 986 760 L 986 724 L 1282 724 L 1282 760', K.CORAL, 3, 0.95);
  K.tag(g6e2, 1134, 700, 'C—F♭ 减四度 · 4 半音', K.CORAL, 'middle', 24);
  K.tag(g6e2, 1520, 800, '增四、减五除外', K.DIM, 'start', 21);

  // ============================================================ p7 : simple vs compound
  const g7 = G.group(board, 'st7');
  const g7s = G.group(g7, 's7_single');
  const r7 = K.cells(g7s, { x: 930, y: 724, w: 104, h: 56, gap: 4, items: ['C', 'D', 'E', 'F', 'G'].map((n) => ({ label: n })) });
  G.growPath(g7s, 'M 982 710 L 982 668 L 1494 668 L 1494 710', K.GOLD, 3, 0.95);
  K.tag(g7s, 1238, 644, 'C—G 纯五度 · 单音程', K.GOLD, 'middle', 24);
  const g7c = G.group(g7, 's7_comp');
  drop(g7c, 1150, 450, 15, K.GOLD);
  drop(g7c, 1490, 450, 15, K.ICE);
  K.arc(g7c, 1162, 432, 1478, 432, -116, K.ICE, 3.0);
  K.tag(g7c, 1320, 346, 'C—d² 九度 · 复音程', K.ICE, 'middle', 25);
  const g7r = G.group(g7, 's7_rule');
  G.mk(g7r, 'line', { x1: 900, y1: 524, x2: 1820, y2: 524, stroke: 'rgba(255,230,192,0.55)', 'stroke-width': 2, 'stroke-dasharray': '8 9' });
  K.tag(g7r, 910, 510, '八度 · 分界', K.WARM, 'start', 21);
  K.tag(g7r, 1320, 584, '复音程 = 八度 + 单音程', K.WARM, 'middle', 25);
  const g7e = G.group(g7, 's7_ex');
  K.tag(g7e, 1320, 852, '十度 = 八度 + 三度', K.SUB, 'middle', 24);

  // ============================================================ p8 : recap arc of 14
  const g8 = G.group(board, 'st8');
  G.growPath(g8, 'M 990 760 Q 1360 520 1720 760', 'rgba(255,207,143,0.55)', 2.4, 0.9);
  for (let i = 0; i < 14; i++) {
    const u = i / 13;
    const x = 990 + 730 * u;
    const y = 760 - 140 * Math.sin(Math.PI * u);
    const col = i >= 12 ? K.CORAL : (i % 3 === 0 ? K.GOLD : (i % 3 === 1 ? K.WARM : K.ICE));
    G.dot(g8, x, y, 9, col, 3.0);
  }

  // ============================================================ p9 : next (falls hint)
  const g9 = G.group(board, 'st9');
  [0, 1, 2].forEach((i) => {
    G.mk(g9, 'rect', { x: 1490 + i * 90, y: 350, width: 62, height: 470, rx: 26, fill: 'rgba(232,248,252,0.16)', stroke: 'rgba(232,248,252,0.30)', 'stroke-width': 1.6 });
  });
  K.tag(g9, 1600, 318, '瀑布水声渐近 · 下一集', K.WARM, 'middle', 24);

  // reveal every static stroke path (growPath starts with dashoffset = 1)
  board.querySelectorAll('path[pathLength]').forEach((el) => el.setAttribute('stroke-dashoffset', '0'));

  // ============================================================ update
  function update(t) {
    t_now = t;
    deck.update(t);
    const cam = stage.camera;
    cam.position.set(Math.sin(t * 0.05) * 2.2, 12.2 + Math.sin(t * 0.07) * 0.35, 34.0);
    cam.lookAt(12, 6.4, -70);
    jz.update(t, { fade: ss(t, 0, 1.4) });
    stage.finalPass.uniforms.uTime.value = t;

    const p = deck.PG;
    const pa = (i) => ss(t, p['scene_' + i].start, p['scene_' + i].start + 0.45) * (1 - ss(t, p['scene_' + i].end - 0.2, p['scene_' + i].end + 0.3));

    G.setOp(g1, pa(1));
    if (pa(1) > 0.01) { G.setOp(g1a, at('s01-1', 0.15, 0.7)); G.setOp(g1b, at('s01-2', 0.1, 0.6)); }

    G.setOp(g2, pa(2));
    if (pa(2) > 0.01) {
      G.setOp(g2m, at('s02-1')); G.setOp(g2h, at('s02-2'));
      G.setOp(g2d, at('s02-3')); G.setOp(g2al, at('s02-4'));
    }

    G.setOp(g3, pa(3));
    if (pa(3) > 0.01) {
      G.setOp(g3c, at('s03-1', 0.15, 0.65));
      G.setOp(g3e, at('s03-2')); G.setOp(g3o, at('s03-4')); G.setOp(g3n, at('s03-3'));
    }

    G.setOp(g4, pa(4));
    if (pa(4) > 0.01) {
      G.setOp(g4t, at('s04-1', 0.15, 0.65));
      G.setOp(g4s, at('s04-2')); G.setOp(g4e, at('s04-3')); G.setOp(g4n, at('s04-4'));
    }

    G.setOp(g5, pa(5));
    if (pa(5) > 0.01) {
      G.setOp(g5d, at('s05-1', 0.1, 0.6));
      G.setOp(grp5.s5_pure, at('s05-2')); G.setOp(grp5.s5_big, at('s05-3')); G.setOp(grp5.s5_more, at('s05-4'));
    }

    G.setOp(g6, pa(6));
    if (pa(6) > 0.01) {
      G.setOp(g6d, at('s06-1', 0.15, 0.6));
      G.setOp(g6r, at('s06-2'));
      G.setOp(g6e1, at('s06-3')); G.setOp(g6e2, at('s06-4'));
    }

    G.setOp(g7, pa(7));
    if (pa(7) > 0.01) {
      G.setOp(g7s, at('s07-1')); G.setOp(g7c, at('s07-2'));
      G.setOp(g7r, at('s07-3')); G.setOp(g7e, at('s07-4'));
    }

    G.setOp(g8, pa(8));
    G.setOp(g9, pa(9));
  }

  return { update };
}
