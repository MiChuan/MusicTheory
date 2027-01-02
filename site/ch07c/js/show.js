// site/ch07c/js/show.js — 第七章下集《音程的秩序》：镜海暮色 + 稳定音程 / 调式中的音程 / 解决
import { createJiuzhai } from '../../shared/jiuzhai.js';
import { createDeck, ss } from '../../shared/deck.js';
import * as G from '../../shared/gfx.js';
import * as K from '../../shared/intervalkit.js';

function drop(parent, x, y, r, col) {
  const g = G.group(parent, '');
  G.mk(g, 'ellipse', { cx: x, cy: y + r * 2.1, rx: r * 2.3, ry: r * 0.55, fill: 'none', stroke: col, 'stroke-width': 1.6, opacity: 0.44 });
  G.mk(g, 'circle', { cx: x, cy: y, r, fill: col, opacity: 0.94 });
  G.mk(g, 'circle', { cx: x - r * 0.3, cy: y - r * 0.3, r: r * 0.32, fill: 'rgba(255,255,255,0.85)' });
  return g;
}

function arrow(parent, x1, y1, x2, y2, col) {
  const d = 'M ' + x1 + ' ' + y1 + ' L ' + x2 + ' ' + y2;
  G.mk(parent, 'line', { x1, y1, x2, y2, stroke: col, 'stroke-width': 2.6 });
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hl = 13, ha = 0.42;
  const p1 = [x2 - hl * Math.cos(a - ha), y2 - hl * Math.sin(a - ha)];
  const p2 = [x2 - hl * Math.cos(a + ha), y2 - hl * Math.sin(a + ha)];
  G.mk(parent, 'polygon', { points: x2 + ',' + y2 + ' ' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1), fill: col });
}

function wavePath(parent, x0, x1, y0, amp, freq, col, jag) {
  const pts = [];
  const n = jag ? 48 : 72;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = x0 + (x1 - x0) * u;
    let off;
    if (jag) off = (i % 2 ? 1 : -1) * amp * (0.55 + 0.45 * Math.sin(u * 7.0));
    else off = Math.sin(u * freq * Math.PI * 2) * amp * (0.45 + 0.55 * Math.sin(u * Math.PI));
    pts.push({ x, y: y0 + off });
  }
  return G.growPath(parent, pts.map((p, i) => (i ? 'L ' : 'M ') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' '), col, 3.2, 0.95);
}

export function createShow(stage, tl, ps, focus) {
  stage.bloom.strength = 0.30;
  stage.bloom.radius = 0.72;
  stage.bloom.threshold = 0.93;
  stage.finalPass.uniforms.uWarm.value = 0.44;
  stage.finalPass.uniforms.uGrain.value = 0.028;
  stage.finalPass.uniforms.uVig.value = 0.36;
  stage.finalPass.uniforms.uScan.value = 0.04;

  const jz = createJiuzhai(stage.scene, { variant: 'mirror' });
  jz.setPixelScale(stage.w / 1920);
  window.__jz = jz;

  const deck = createDeck(stage, tl, ps, focus, {
    endAt: (t) => ss(t, deck.L['s09-1'].t0 - 0.4, deck.L['s09-1'].t0 + 0.4)
  });
  const { L } = deck;
  const board = document.getElementById('scenes');
  let t_now = 0;
  const at = (id, d = 0.1, span = 0.55) => ss(t_now, L[id].t0 + d, L[id].t0 + d + span);

  // ============================================================ p1 : mirror lake silhouette
  const g1 = G.group(board, 'st1');
  const g1a = G.group(g1, 's1_lake');
  const peaks = [[1110, 700], [1190, 590], [1270, 648], [1360, 512], [1450, 610], [1540, 552], [1620, 700]];
  const line = (pts) => pts.map((p, i) => (i ? 'L ' : 'M ') + p[0] + ' ' + p[1]).join(' ');
  G.mk(g1a, 'line', { x1: 1040, y1: 700, x2: 1700, y2: 700, stroke: 'rgba(255,230,192,0.55)', 'stroke-width': 2 });
  G.mk(g1a, 'path', { d: line(peaks), fill: 'none', stroke: 'rgba(255,230,192,0.75)', 'stroke-width': 2.6, 'stroke-linejoin': 'round' });
  G.mk(g1a, 'path', { d: line(peaks.map((p) => [p[0], 700 + (700 - p[1]) * 0.82])), fill: 'none', stroke: 'rgba(111,224,210,0.55)', 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-dasharray': '7 6' });
  const g1b = G.group(g1, 's1_hint');
  K.tag(g1b, 1370, 840, '镜海 · 倒影', K.WARM, 'middle', 26);

  // ============================================================ p2 : stable / unstable intervals
  const g2 = G.group(board, 'st2');
  const notes2 = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const rom2 = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ'];
  const stable = [0, 2, 4];
  const g2s = G.group(g2, 's2_stable');
  const g2u = G.group(g2, 's2_unstable');
  notes2.forEach((n, i) => {
    const x = 990 + i * 112, y = 620;
    const st = stable.indexOf(i) >= 0;
    const host = st ? g2s : g2u;
    if (st) G.dot(host, x, y, 14, K.GOLD, 3.2);
    else G.dot(host, x, y, 9, K.ICE, 2.8);
    G.txt(host, x, y + 44, n, { size: 24, fill: st ? K.WARM : K.SUB, weight: st ? 600 : 400 });
    G.txt(host, x, y + 74, rom2[i], { size: 19, fill: st ? K.GOLD : K.DIM, cls: 'rm' });
  });
  const g2c = G.group(g2, 's2_calma');
  K.arc(g2c, 990, 598, 1550, 598, -130, K.ICE, 3.2);
  K.tag(g2c, 1270, 434, 'C—A 大六度：协和', K.ICE, 'middle', 25);
  const g2w = G.group(g2, 's2_why');
  K.arc(g2w, 1536, 712, 1450, 712, 44, K.CORAL, 2.8);
  arrow(g2w, 1520, 726, 1462, 726, K.CORAL);
  K.tag(g2w, 1380, 800, 'A（Ⅵ）不稳定，要落回 G（Ⅴ）', K.CORAL, 'middle', 23);

  // ============================================================ p3 : intervals in C major (staircase)
  const g3 = G.group(board, 'st3');
  const steps3 = [['D', '大二'], ['E', '大三'], ['F', '纯四'], ['G', '纯五'], ['A', '大六'], ['B', '大七'], ['C', '纯八']];
  const g3s = G.group(g3, 's3_scale');
  const g3st = G.group(g3, 's3_stable');
  steps3.forEach((s, i) => {
    const x = 950 + i * 116, y = 820 - i * 44;
    const isStable = (i === 1 || i === 3);
    G.mk(g3s, 'rect', { x, y, width: 100, height: 46, rx: 8, fill: isStable ? 'rgba(255,207,143,0.20)' : 'rgba(8,18,26,0.66)', stroke: isStable ? 'rgba(255,207,143,0.85)' : 'rgba(111,224,210,0.55)', 'stroke-width': 1.8 });
    G.txt(g3s, x + 50, y + 30, s[0], { size: 25, fill: isStable ? K.GOLD : K.INK, weight: 500 });
    G.txt(g3s, x + 50, y - 10, s[1], { size: 20, fill: isStable ? K.WARM : K.ICE });
    if (isStable) G.ring(g3st, x + 50, y + 23, 40, 'rgba(255,207,143,0.7)', 2.0, '5 5');
  });
  K.tag(g3st, 1520, 462, '稳定：Ⅰ—Ⅲ · Ⅰ—Ⅴ', K.GOLD, 'middle', 24);
  const g3e = G.group(g3, 's3_ex');
  K.tag(g3e, 1000, 900, 'C—E 大三度 · C—G 纯五度，都稳定', K.WARM, 'start', 23);
  const g3r = G.group(g3, 's3_rest');
  K.tag(g3r, 1000, 452, '含 Ⅱ Ⅳ Ⅵ Ⅶ 的都不稳定', K.CORAL, 'start', 23);

  // ============================================================ p4 : intervals in a minor
  const g4 = G.group(board, 'st4');
  const g4n = G.group(g4, 's4_nat');
  K.tag(g4n, 952, 398, 'a 自然小调', K.ICE, 'start', 25);
  K.cells(g4n, { x: 950, y: 430, w: 64, h: 54, gap: 4, items: ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((n) => ({ label: n, size: 22 })) });
  K.tag(g4n, 952, 530, '小三度 · 纯五度 · 小七度', K.DIM, 'start', 21);
  const g4h = G.group(g4, 's4_harm');
  K.tag(g4h, 952, 668, 'a 和声小调', K.CORAL, 'start', 25);
  K.cells(g4h, { x: 950, y: 700, w: 64, h: 54, gap: 4, items: [{ label: 'A', size: 22 }, { label: 'B', size: 22 }, { label: 'C', size: 22 }, { label: 'D', size: 22 }, { label: 'E', size: 22 }, { label: 'F', size: 22 }, { label: 'G♯', size: 21, tc: K.CORAL, stroke: 'rgba(255,143,122,0.85)', fill: 'rgba(255,143,122,0.16)' }] });
  K.tag(g4h, 952, 794, '升 Ⅶ 级 → 导音，多一个增二度', K.DIM, 'start', 21);
  const g4e = G.group(g4, 's4_ex');
  K.arc(g4e, 1322, 686, 1390, 686, -86, K.CORAL, 3.0);
  K.tag(g4e, 1360, 588, 'F—G♯ 增二度', K.CORAL, 'middle', 23);
  const g4w = G.group(g4, 's4_why');
  K.tag(g4w, 1400, 856, '同一个音程，写在哪一级，性质会不同', K.WARM, 'middle', 24);

  // ============================================================ p5 : resolution
  const g5 = G.group(board, 'st5');
  const g5d = G.group(g5, 's5_def');
  K.tag(g5d, 1380, 356, '不协和音程 → 解决到协和音程', K.GOLD, 'middle', 27);
  const g5a = G.group(g5, 's5_aug');
  drop(g5a, 1090, 520, 14, K.CORAL);
  drop(g5a, 1320, 520, 14, K.CORAL);
  K.arc(g5a, 1104, 506, 1306, 506, -74, K.CORAL, 2.8);
  K.tag(g5a, 1205, 414, 'F—B 增四度', K.CORAL, 'middle', 23);
  arrow(g5a, 1066, 596, 1014, 660, K.ICE);
  arrow(g5a, 1344, 596, 1396, 660, K.ICE);
  drop(g5a, 1020, 742, 15, K.ICE);
  drop(g5a, 1380, 742, 15, K.GOLD);
  K.arc(g5a, 1034, 724, 1366, 724, -58, K.ICE, 2.8);
  K.tag(g5a, 1200, 654, 'E—C 小六度', K.ICE, 'middle', 23);
  K.tag(g5a, 1205, 836, '增扩大', K.GOLD, 'middle', 26);
  const g5r = G.group(g5, 's5_dim');
  drop(g5r, 1540, 520, 14, K.CORAL);
  drop(g5r, 1720, 520, 14, K.CORAL);
  K.arc(g5r, 1554, 506, 1706, 506, -74, K.CORAL, 2.8);
  K.tag(g5r, 1630, 414, 'B—F 减五度', K.CORAL, 'middle', 23);
  arrow(g5r, 1566, 596, 1600, 656, K.GOLD);
  arrow(g5r, 1700, 596, 1672, 656, K.GOLD);
  drop(g5r, 1590, 742, 15, K.GOLD);
  drop(g5r, 1682, 742, 15, K.GOLD);
  K.arc(g5r, 1602, 724, 1670, 724, -42, K.GOLD, 2.8);
  K.tag(g5r, 1636, 654, 'C—E 大三度', K.GOLD, 'middle', 23);
  K.tag(g5r, 1630, 836, '减缩小', K.GOLD, 'middle', 26);
  const g5rule = G.group(g5, 's5_rule');
  K.tag(g5rule, 1380, 902, '不稳定音级，各自走向最近的稳定音级', K.WARM, 'middle', 24);

  // ============================================================ p6 : melodic use (step / leap)
  const g6 = G.group(board, 'st6');
  const deg6 = ['C', 'D', 'E', 'F', 'G'];
  deg6.forEach((n, i) => {
    const x = 1020 + i * 120, y = 640;
    G.dot(g6, x, y, 10, i === 0 ? K.GOLD : K.ICE, 2.8);
    G.txt(g6, x, y + 46, n, { size: 23, fill: K.SUB });
  });
  const g6s = G.group(g6, 's6_step');
  K.arc(g6s, 1020, 616, 1140, 616, -38, K.GOLD, 2.8);
  K.arc(g6s, 1140, 616, 1260, 616, -38, K.GOLD, 2.8);
  K.tag(g6s, 1140, 546, '级进', K.GOLD, 'middle', 24);
  const g6l = G.group(g6, 's6_leap');
  K.arc(g6l, 1020, 612, 1500, 612, -150, K.CORAL, 3.0);
  K.tag(g6l, 1260, 434, '跳进', K.CORAL, 'middle', 25);
  const g6e = G.group(g6, 's6_ex');
  K.tag(g6e, 1380, 764, 'C—D 级进 · C—G 跳进', K.WARM, 'middle', 25);
  const g6f = G.group(g6, 's6_flow');
  K.tag(g6f, 1380, 824, '级进平稳，跳进开阔', K.SUB, 'middle', 24);

  // ============================================================ p7 : harmonic colour (three waves)
  const g7 = G.group(board, 'st7');
  const g7c = G.group(g7, 's7_con');
  wavePath(g7c, 1020, 1780, 470, 16, 1.4, K.GOLD, false);
  K.tag(g7c, 1400, 414, '协和 · 纯五度：温暖、安定', K.GOLD, 'middle', 24);
  const g7d = G.group(g7, 's7_dis');
  wavePath(g7d, 1020, 1780, 650, 34, 3.0, K.WARM, false);
  K.tag(g7d, 1400, 586, '不协和 · 小二度：紧张、要往前走', K.WARM, 'middle', 24);
  const g7t = G.group(g7, 's7_tri');
  wavePath(g7t, 1020, 1780, 820, 26, 2.0, K.CORAL, true);
  K.tag(g7t, 1400, 880, '三全音 · 增四度：最尖锐', K.CORAL, 'middle', 24);
  const g7l = G.group(g7, 's7_look');
  K.tag(g7l, 1400, 300, '听音乐，也听两个音之间的距离', K.ICE, 'middle', 26);

  // ============================================================ p8 : three sentences
  const g8 = G.group(board, 'st8');
  ['协和不一定稳定，稳定看调式级别', '解决：增扩大、减缩小，走向协和', '级数看音名，音数看全音'].forEach((s, i) => {
    const y = 430 + i * 118;
    const c = K.card(g8, 1020, y, 760, 88, [K.GOLD, K.ICE, K.WARM][i]);
    G.txt(c, 1070, y + 54, s, { size: 29, fill: K.INK, anchor: 'start', ls: 1 });
  });

  // ============================================================ p9 : next (chord preview)
  const g9 = G.group(board, 'st9');
  [0, 1, 2].forEach((i) => {
    const x = 1180 + i * 160;
    G.mk(g9, 'rect', { x: x - 26, y: 470, width: 52, height: 360, rx: 22, fill: 'rgba(255,207,143,0.14)', stroke: 'rgba(255,207,143,0.55)', 'stroke-width': 1.8 });
    G.dot(g9, x, 470, 11, K.GOLD, 3.0);
  });
  K.tag(g9, 1380, 906, '三个音叠在一起 · 和弦', K.WARM, 'middle', 25);

  // reveal every static stroke path (growPath starts with dashoffset = 1)
  board.querySelectorAll('path[pathLength]').forEach((el) => el.setAttribute('stroke-dashoffset', '0'));

  // ============================================================ update
  function update(t) {
    t_now = t;
    deck.update(t);
    const cam = stage.camera;
    cam.position.set(Math.sin(t * 0.045) * 2.2, 9.8 + Math.sin(t * 0.06) * 0.35, 46.0);
    cam.lookAt(6, 8.2, -120);
    jz.update(t, { fade: ss(t, 0, 1.4) });
    stage.finalPass.uniforms.uTime.value = t;

    const p = deck.PG;
    const pa = (i) => ss(t, p['scene_' + i].start, p['scene_' + i].start + 0.45) * (1 - ss(t, p['scene_' + i].end - 0.2, p['scene_' + i].end + 0.3));

    G.setOp(g1, pa(1));
    if (pa(1) > 0.01) { G.setOp(g1a, at('s01-1', 0.15, 0.7)); G.setOp(g1b, at('s01-2')); }

    G.setOp(g2, pa(2));
    if (pa(2) > 0.01) {
      G.setOp(g2s, at('s02-1')); G.setOp(g2u, at('s02-2'));
      G.setOp(g2c, at('s02-3')); G.setOp(g2w, at('s02-4'));
    }

    G.setOp(g3, pa(3));
    if (pa(3) > 0.01) {
      G.setOp(g3s, at('s03-1', 0.15, 0.8)); G.setOp(g3st, at('s03-2'));
      G.setOp(g3e, at('s03-3')); G.setOp(g3r, at('s03-4'));
    }

    G.setOp(g4, pa(4));
    if (pa(4) > 0.01) {
      G.setOp(g4n, at('s04-1', 0.1, 0.6)); G.setOp(g4h, at('s04-2'));
      G.setOp(g4e, at('s04-3')); G.setOp(g4w, at('s04-4'));
    }

    G.setOp(g5, pa(5));
    if (pa(5) > 0.01) {
      G.setOp(g5d, at('s05-1', 0.1, 0.6)); G.setOp(g5a, at('s05-2'));
      G.setOp(g5r, at('s05-3')); G.setOp(g5rule, at('s05-4'));
    }

    G.setOp(g6, pa(6));
    if (pa(6) > 0.01) {
      G.setOp(g6s, at('s06-1')); G.setOp(g6l, at('s06-2'));
      G.setOp(g6e, at('s06-3')); G.setOp(g6f, at('s06-4'));
    }

    G.setOp(g7, pa(7));
    if (pa(7) > 0.01) {
      G.setOp(g7c, at('s07-1')); G.setOp(g7d, at('s07-2'));
      G.setOp(g7t, at('s07-3')); G.setOp(g7l, at('s07-4'));
    }

    G.setOp(g8, pa(8));
    G.setOp(g9, pa(9));
  }

  return { update };
}
