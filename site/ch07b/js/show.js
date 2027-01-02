// site/ch07b/js/show.js — 第七章中集《音程的换算》：诺日朗瀑布正午 + 转位 / 等音程 / 协和
import { createJiuzhai } from '../../shared/jiuzhai.js';
import { createDeck, ss } from '../../shared/deck.js';
import * as G from '../../shared/gfx.js';
import * as K from '../../shared/intervalkit.js';

function drop(parent, x, y, r, col) {
  const g = G.group(parent, '');
  G.mk(g, 'ellipse', { cx: x, cy: y + r * 2.1, rx: r * 2.3, ry: r * 0.55, fill: 'none', stroke: col, 'stroke-width': 1.6, opacity: 0.46 });
  G.mk(g, 'circle', { cx: x, cy: y, r, fill: col, opacity: 0.94 });
  G.mk(g, 'circle', { cx: x - r * 0.3, cy: y - r * 0.3, r: r * 0.32, fill: 'rgba(255,255,255,0.85)' });
  return g;
}

// box row with text; returns [{x,w,y}]
function boxes(parent, o) {
  const out = [];
  o.items.forEach((it, i) => {
    const x = o.x + i * (o.w + (o.gap === undefined ? 14 : o.gap));
    G.mk(parent, 'rect', { x, y: o.y, width: o.w, height: o.h, rx: 10, fill: it.fill || 'rgba(8,18,26,0.72)', stroke: it.col || K.LINE, 'stroke-width': 1.8, opacity: 0.96 });
    G.txt(parent, x + o.w / 2, o.y + o.h * 0.5 + (it.sub ? 0 : 8), it.label, { size: it.size || 24, fill: it.tc || K.INK, weight: it.weight || 400 });
    if (it.sub) G.txt(parent, x + o.w / 2, o.y + o.h - 10, it.sub, { size: 15, fill: K.DIM });
    out.push({ x, y: o.y, w: o.w, h: o.h });
  });
  return out;
}

function wavePath(parent, x0, x1, y0, amp, freq, col, jag) {
  const pts = [];
  const n = jag ? 46 : 70;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = x0 + (x1 - x0) * u;
    let off;
    if (jag) off = (i % 2 ? 1 : -1) * amp * (0.55 + 0.45 * Math.sin(u * 9.0));
    else off = Math.sin(u * freq * Math.PI * 2) * amp * (0.55 + 0.45 * Math.sin(u * Math.PI));
    pts.push({ x, y: y0 + off });
  }
  return G.growPath(parent, pts.map((p, i) => (i ? 'L ' : 'M ') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' '), col, 3.2, 0.95);
}

export function createShow(stage, tl, ps, focus) {
  stage.bloom.strength = 0.22;
  stage.bloom.radius = 0.68;
  stage.bloom.threshold = 0.95;
  stage.finalPass.uniforms.uWarm.value = 0.40;
  stage.finalPass.uniforms.uGrain.value = 0.028;
  stage.finalPass.uniforms.uVig.value = 0.34;
  stage.finalPass.uniforms.uScan.value = 0.04;

  const jz = createJiuzhai(stage.scene, { variant: 'falls' });
  jz.setPixelScale(stage.w / 1920);
  window.__jz = jz;

  const deck = createDeck(stage, tl, ps, focus, {
    endAt: (t) => ss(t, deck.L['s09-2'].t0 - 0.3, deck.L['s09-2'].t0 + 0.5)
  });
  const { L } = deck;
  const board = document.getElementById('scenes');
  let t_now = 0;
  const at = (id, d = 0.1, span = 0.55) => ss(t_now, L[id].t0 + d, L[id].t0 + d + span);

  // ============================================================ p1 : same waterfall, another angle
  const g1 = G.group(board, 'st1');
  const g1a = G.group(g1, 's1_fall');
  K.arc(g1a, 1320, 720, 1520, 540, -70, K.ICE, 3.0);
  K.arc(g1a, 1520, 720, 1320, 540, -70, K.GOLD, 3.0);
  drop(g1a, 1320, 736, 12, K.GOLD);
  drop(g1a, 1520, 524, 12, K.ICE);
  const g1b = G.group(g1, 's1_hint');
  K.tag(g1b, 1420, 840, '同一道瀑布 · 换一个角度看', K.WARM, 'middle', 26);

  // ============================================================ p2 : inversion (C—E -> E—C)
  const g2 = G.group(board, 'st2');
  const g2ex = G.group(g2, 's2_ex');
  const r2a = K.cells(g2ex, { x: 1010, y: 470, w: 80, h: 52, gap: 4, items: ['C', 'D', 'E'].map((n) => ({ label: n })) });
  G.dot(g2ex, 1050, 450, 7, K.GOLD, 3.0);
  G.dot(g2ex, 1218, 450, 7, K.ICE, 3.0);
  G.growPath(g2ex, 'M 1050 444 L 1050 412 L 1218 412 L 1218 444', K.GOLD, 2.8, 0.95);
  K.tag(g2ex, 1134, 390, 'C—E 大三度', K.GOLD, 'middle', 23);
  const r2b = K.cells(g2ex, { x: 1010, y: 660, w: 80, h: 52, gap: 4, items: ['E', 'D', 'C'].map((n) => ({ label: n })) });
  G.dot(g2ex, 1050, 730, 7, K.ICE, 3.0);
  G.dot(g2ex, 1218, 730, 7, K.GOLD, 3.0);
  G.growPath(g2ex, 'M 1050 736 L 1050 768 L 1218 768 L 1218 736', K.ICE, 2.8, 0.95);
  K.tag(g2ex, 1134, 806, 'E—C 小六度', K.ICE, 'middle', 23);
  const g2def = G.group(g2, 's2_def');
  G.mk(g2def, 'line', { x1: 960, y1: 590, x2: 1760, y2: 590, stroke: 'rgba(255,230,192,0.60)', 'stroke-width': 2, 'stroke-dasharray': '8 9' });
  K.tag(g2def, 1600, 556, '镜面 · 根音与冠音互换', K.WARM, 'start', 21);
  const g2nine = G.group(g2, 's2_nine');
  K.tag(g2nine, 1420, 420, '转位级数 = 9 − 原级数', K.WARM, 'middle', 24);
  K.tag(g2nine, 1420, 458, '9 − 3 = 6', K.SUB, 'middle', 22);
  const g2rule = G.group(g2, 's2_rule');
  K.tag(g2rule, 1420, 880, '纯转纯 · 大转小 · 增转减 · 协和性不变', K.GOLD, 'middle', 24);

  // ============================================================ p3 : inversion rules
  const g3 = G.group(board, 'st3');
  const g3p = G.group(g3, 's3_pairs');
  boxes(g3p, {
    x: 990, y: 450, w: 168, h: 64, gap: 16,
    items: [
      { label: '一 ↔ 八', tc: K.GOLD, col: 'rgba(255,207,143,0.65)' },
      { label: '二 ↔ 七', tc: K.GOLD, col: 'rgba(255,207,143,0.65)' },
      { label: '三 ↔ 六', tc: K.GOLD, col: 'rgba(255,207,143,0.65)' },
      { label: '四 ↔ 五', tc: K.GOLD, col: 'rgba(255,207,143,0.65)' }
    ]
  });
  K.tag(g3p, 1400, 560, '级数相加 = 9', K.WARM, 'middle', 24);
  const g3n = G.group(g3, 's3_nat');
  boxes(g3n, { x: 1010, y: 630, w: 190, h: 66, gap: 16, items: [{ label: '纯 ↔ 纯', tc: K.ICE, col: 'rgba(111,224,210,0.65)' }] });
  const g3r = G.group(g3, 's3_rule');
  boxes(g3r, {
    x: 1230, y: 630, w: 132, h: 66, gap: 12,
    items: [
      { label: '大 ↔ 小', tc: K.WARM, col: 'rgba(255,230,192,0.55)' },
      { label: '小 ↔ 大', tc: K.WARM, col: 'rgba(255,230,192,0.55)' },
      { label: '增 ↔ 减', tc: K.CORAL, col: 'rgba(255,143,122,0.65)' },
      { label: '减 ↔ 增', tc: K.CORAL, col: 'rgba(255,143,122,0.65)' }
    ]
  });
  K.tag(g3r, 1400, 748, '性质成对互换', K.SUB, 'middle', 23);

  // ============================================================ p4 : build an interval (D -> E -> E♭)
  const g4 = G.group(board, 'st4');
  const g4s1 = G.group(g4, 's4_step1');
  K.tag(g4s1, 1400, 392, '① 按级数写出音名', K.GOLD, 'middle', 26);
  const g4s2 = G.group(g4, 's4_step2');
  K.tag(g4s2, 1400, 436, '② 按音数调整升降号', K.WARM, 'middle', 26);
  const g4e1 = G.group(g4, 's4_ex1');
  const p4a = K.pillRow(g4e1, { x: 1180, y: 566, step: 150, r: 32, notes: ['D', 'E'], color: K.ICE });
  K.tag(g4e1, 1400, 494, 'D—E 大二度（2 半音）', K.SUB, 'middle', 23);
  const g4e2 = G.group(g4, 's4_ex2');
  const p4b = K.pillRow(g4e2, { x: 1180, y: 724, step: 150, r: 32, notes: ['D', 'E♭'], hi: [1], color: K.ICE });
  G.growPath(g4e2, 'M 1180 664 C 1230 620, 1270 620, 1330 664', K.CORAL, 2.6, 0.95);
  K.tag(g4e2, 1400, 652, 'E 降低半音 → 小二度（1 半音）', K.CORAL, 'middle', 23);

  // ============================================================ p5 : identify an interval
  const g5 = G.group(board, 'st5');
  const g5d = G.group(g5, 's5_deg');
  K.card(g5d, 990, 430, 420, 78, K.GOLD);
  G.txt(g5d, 1030, 480, '① 数音名 → 级数', { size: 26, fill: K.WARM, anchor: 'start', ls: 1 });
  const g5t = G.group(g5, 's5_tone');
  K.card(g5t, 990, 530, 420, 78, K.WARM);
  G.txt(g5t, 1030, 580, '② 数半音 → 音数', { size: 26, fill: K.WARM, anchor: 'start', ls: 1 });
  const g5n = G.group(g5, 's5_name');
  K.card(g5n, 990, 630, 420, 78, K.ICE);
  G.txt(g5n, 1030, 680, '③ 级数 + 音数 → 名称', { size: 26, fill: K.WARM, anchor: 'start', ls: 1 });
  const c5 = K.card(g5n, 1460, 494, 340, 168, K.GOLD);
  G.txt(c5, 1630, 550, 'C—E', { size: 36, fill: K.GOLD, weight: 600 });
  G.txt(c5, 1630, 594, '三度 · 4 半音', { size: 24, fill: K.SUB });
  G.txt(c5, 1630, 642, '→ 大三度', { size: 28, fill: K.WARM, weight: 600 });

  // ============================================================ p6 : enharmonic intervals
  const g6 = G.group(board, 'st6');
  const g6d = G.group(g6, 's6_def');
  K.tag(g6d, 1400, 392, '音响相同 · 写法不同 → 等音程', K.GOLD, 'middle', 27);
  const g6e1 = G.group(g6, 's6_ex1');
  const r6a = K.cells(g6e1, { x: 920, y: 566, w: 78, h: 54, gap: 4, items: ['C♯', 'D', 'E'].map((n) => ({ label: n, size: 21 })) });
  G.dot(g6e1, 959, 546, 7, K.CORAL, 3.0);
  G.dot(g6e1, 1123, 546, 7, K.ICE, 3.0);
  K.tag(g6e1, 1020, 500, 'C♯—E 小三度', K.ICE, 'middle', 23);
  const r6b = K.cells(g6e1, { x: 1290, y: 566, w: 78, h: 54, gap: 4, items: ['D♭', 'E'].map((n) => ({ label: n, size: 21 })) });
  G.dot(g6e1, 1329, 546, 7, K.CORAL, 3.0);
  G.dot(g6e1, 1411, 546, 7, K.CORAL, 3.0);
  K.tag(g6e1, 1360, 500, 'D♭—E 增二度', K.CORAL, 'middle', 23);
  K.tag(g6e1, 1246, 600, '=', K.WARM, 'middle', 46);
  const g6e2 = G.group(g6, 's6_ex2');
  K.tag(g6e2, 1400, 700, '听起来一样，名称却不一样', K.WARM, 'middle', 25);
  const g6u = G.group(g6, 's6_use');
  K.tag(g6u, 1400, 760, 'C♯—E 与 D♭—F♭ 同名不同写', K.SUB, 'middle', 22);
  K.tag(g6u, 1400, 806, '到底怎么写，要看调式', K.GOLD, 'middle', 24);

  // ============================================================ p7 : consonant intervals (three rings)
  const g7 = G.group(board, 'st7');
  const CX = 1360, CY = 648;
  const g7d = G.group(g7, 's7_def');
  K.tag(g7d, 1360, 382, '协和音程 · 听起来融在一起', K.GOLD, 'middle', 27);
  const g7e = G.group(g7, 's7_ext');
  G.ring(g7e, CX, CY, 74, 'rgba(255,207,143,0.85)', 2.4);
  K.tag(g7e, CX, CY - 4, '极完全', K.GOLD, 'middle', 21);
  K.tag(g7e, CX, CY + 22, '纯一 · 纯八', K.SUB, 'middle', 15);
  const g7p = G.group(g7, 's7_perf');
  G.ring(g7p, CX, CY, 142, 'rgba(255,230,192,0.75)', 2.4);
  K.tag(g7p, CX, CY - 86, '完全 · 纯四 纯五', K.WARM, 'middle', 20);
  const g7i = G.group(g7, 's7_imperf');
  G.ring(g7i, CX, CY, 208, 'rgba(111,224,210,0.75)', 2.4);
  K.tag(g7i, CX, CY + 182, '不完全 · 大小三 大小六', K.ICE, 'middle', 20);

  // ============================================================ p8 : dissonant intervals
  const g8 = G.group(board, 'st8');
  const g8d = G.group(g8, 's8_def');
  K.tag(g8d, 1400, 388, '不协和音程 · 拉扯、紧张', K.CORAL, 'middle', 27);
  wavePath(g8d, 1010, 1800, 760, 20, 3.2, 'rgba(255,143,122,0.55)', true);
  const g8s = G.group(g8, 's8_sec');
  boxes(g8s, {
    x: 1030, y: 460, w: 140, h: 64, gap: 14,
    items: [
      { label: '大二', tc: K.CORAL, col: 'rgba(255,143,122,0.65)' },
      { label: '小二', tc: K.CORAL, col: 'rgba(255,143,122,0.65)' },
      { label: '大七', tc: K.CORAL, col: 'rgba(255,143,122,0.65)' },
      { label: '小七', tc: K.CORAL, col: 'rgba(255,143,122,0.65)' }
    ]
  });
  const g8t = G.group(g8, 's8_tri');
  boxes(g8t, {
    x: 1170, y: 590, w: 160, h: 68, gap: 16,
    items: [
      { label: '增四', tc: K.WARM, col: 'rgba(255,143,122,0.85)' },
      { label: '减五', tc: K.WARM, col: 'rgba(255,143,122,0.85)' }
    ]
  });
  K.tag(g8t, 1580, 636, '三全音', K.CORAL, 'start', 26);
  K.tag(g8t, 1170, 704, '一切增减音程都不协和', K.DIM, 'start', 21);

  // ============================================================ p9 : recap water line
  const g9 = G.group(board, 'st9');
  G.growPath(g9, 'M 1000 660 Q 1360 610 1760 660', 'rgba(255,230,192,0.70)', 2.6, 0.9);
  [0, 1, 2].forEach((i) => G.ring(g9, 1380, 640, 120 + i * 54, 'rgba(255,207,143,' + (0.30 - i * 0.08) + ')', 1.8));

  // reveal every static stroke path (growPath starts with dashoffset = 1)
  board.querySelectorAll('path[pathLength]').forEach((el) => el.setAttribute('stroke-dashoffset', '0'));

  // ============================================================ update
  function update(t) {
    t_now = t;
    deck.update(t);
    const cam = stage.camera;
    cam.position.set(Math.sin(t * 0.05) * 2.0 - 2.0, 11.2 + Math.sin(t * 0.06) * 0.4, 60.0);
    cam.lookAt(-14, 18.0, -92);
    jz.update(t, { fade: ss(t, 0, 1.4) });
    stage.finalPass.uniforms.uTime.value = t;

    const p = deck.PG;
    const pa = (i) => ss(t, p['scene_' + i].start, p['scene_' + i].start + 0.45) * (1 - ss(t, p['scene_' + i].end - 0.2, p['scene_' + i].end + 0.3));

    G.setOp(g1, pa(1));
    if (pa(1) > 0.01) { G.setOp(g1a, at('s01-1', 0.15, 0.7)); G.setOp(g1b, at('s01-2')); }

    G.setOp(g2, pa(2));
    if (pa(2) > 0.01) {
      G.setOp(g2def, at('s02-1')); G.setOp(g2nine, at('s02-2'));
      G.setOp(g2ex, at('s02-3')); G.setOp(g2rule, at('s02-4'));
    }

    G.setOp(g3, pa(3));
    if (pa(3) > 0.01) { G.setOp(g3p, at('s03-1', 0.15, 0.7)); G.setOp(g3n, at('s03-2')); G.setOp(g3r, at('s03-3')); }

    G.setOp(g4, pa(4));
    if (pa(4) > 0.01) {
      G.setOp(g4s1, at('s04-1', 0.1, 0.5)); G.setOp(g4s2, at('s04-2', 0.1, 0.5));
      G.setOp(g4e1, at('s04-3')); G.setOp(g4e2, at('s04-4'));
    }

    G.setOp(g5, pa(5));
    if (pa(5) > 0.01) { G.setOp(g5d, at('s05-1')); G.setOp(g5t, at('s05-2')); G.setOp(g5n, at('s05-3')); }

    G.setOp(g6, pa(6));
    if (pa(6) > 0.01) {
      G.setOp(g6d, at('s06-1', 0.1, 0.6)); G.setOp(g6e1, at('s06-2'));
      G.setOp(g6e2, at('s06-3')); G.setOp(g6u, at('s06-4'));
    }

    G.setOp(g7, pa(7));
    if (pa(7) > 0.01) {
      G.setOp(g7d, at('s07-1', 0.1, 0.6)); G.setOp(g7e, at('s07-2'));
      G.setOp(g7p, at('s07-3')); G.setOp(g7i, at('s07-4'));
    }

    G.setOp(g8, pa(8));
    if (pa(8) > 0.01) { G.setOp(g8d, at('s08-1', 0.1, 0.6)); G.setOp(g8s, at('s08-2')); G.setOp(g8t, at('s08-3')); }

    G.setOp(g9, pa(9));
  }

  return { update };
}
