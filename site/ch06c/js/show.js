// site/ch06c/js/show.js — 第六章下集《色彩与调性判断》：峰顶星暮极光 + 特种调式 / 明确调性
import { createSnow } from '../../shared/snow.js';
import { createDeck, ss, lerp, rad } from '../../shared/deck.js';
import * as G from '../../shared/gfx.js';
import * as K from '../../shared/snowkit.js';

const MODES = [
  { m: '伊奥尼亚', n: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], eq: '自然大调' },
  { m: '多利亚', n: ['D', 'E', 'F', 'G', 'A', 'B', 'C'], eq: '' },
  { m: '弗里几亚', n: ['E', 'F', 'G', 'A', 'B', 'C', 'D'], eq: '' },
  { m: '利底亚', n: ['F', 'G', 'A', 'B', 'C', 'D', 'E'], eq: '' },
  { m: '混合利底亚', n: ['G', 'A', 'B', 'C', 'D', 'E', 'F'], eq: '' },
  { m: '爱奥利亚', n: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], eq: '自然小调' },
  { m: '洛克里亚', n: ['B', 'C', 'D', 'E', 'F', 'G', 'A'], eq: '' }
];

export function createShow(stage, tl, ps, focus) {
  stage.bloom.strength = 0.38;
  stage.bloom.radius = 0.72;
  stage.bloom.threshold = 0.90;
  stage.finalPass.uniforms.uWarm.value = 0.0;
  stage.finalPass.uniforms.uGrain.value = 0.030;
  stage.finalPass.uniforms.uVig.value = 0.38;
  stage.finalPass.uniforms.uScan.value = 0.04;

  const snow = createSnow(stage.scene, { variant: 'aurora' });
  snow.setPixelScale(stage.w / 1920);
  window.__snow = snow;

  const deck = createDeck(stage, tl, ps, focus, {
    endAt: (t) => ss(t, deck.L['s09-3'].t0 - 0.4, deck.L['s09-3'].t0 + 0.4)
  });
  const { L } = deck;
  const board = document.getElementById('scenes');

  // ============================================================ p1 : peaks silhouette
  const g1 = G.group(board, 'st1');
  const gPeak = G.group(g1, 's1_peak');
  G.mk(gPeak, 'path', { d: 'M 1140 850 L 1280 670 L 1370 780 L 1460 620 L 1560 800 L 1660 700 L 1740 810 L 1820 720 L 1870 860', fill: 'none', stroke: 'rgba(143,208,255,0.55)', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const p1tag = K.tag(gPeak, 1220, 560, '群山 · 各有轮廓', K.ICE, 'start', 26);

  // ============================================================ p2 : four colours / applications
  const g2 = G.group(board, 'st2');
  const ribbons = [
    { id: 's2_major', y: 432, col: K.GOLD, lab: '自然大调 · 明亮开阔' },
    { id: 's2_minor', y: 532, col: '#a99cff', lab: '自然小调 · 柔和暗淡' },
    { id: 's2_harm', y: 632, col: K.CORAL, lab: '和声小调 · 紧 张' },
    { id: 's2_mel', y: 732, col: '#7fe0e8', lab: '旋律小调 · 流 畅' }
  ];
  ribbons.forEach((r, k) => {
    const grp = G.group(g2, r.id);
    K.tag(grp, 1112, r.y - 14, r.lab, r.col, 'start', 23);
    G.mk(grp, 'rect', { x: 1112, y: r.y, width: 700, height: 7, rx: 3.5, fill: r.col, opacity: 0.82 });
    const pts = [];
    for (let i = 0; i <= 28; i++) {
      const x = 1112 + i * 25;
      pts.push({ x: x, y: r.y + 34 + Math.sin(i * 0.72 + k * 1.3) * 15 * Math.sin(i * 0.18 + 0.6) });
    }
    G.mk(grp, 'path', { d: G.wavePath(pts), fill: 'none', stroke: r.col, 'stroke-width': 2.2, opacity: 0.62 });
  });

  // ============================================================ p3 : special natural major
  const g3 = G.group(board, 'st3');
  const row3a = K.pillRow(g3, { id: 's3_lyd', x: 1130, y: 576, step: 42, r: 19, notes: ['F', 'G', 'A', 'B', 'C', 'D', 'E', 'F'], hi: [3], color: K.GOLD });
  const cap3a = K.tag(row3a.g, 1112, 514, '利底亚 · 升高 Ⅳ 级', K.GOLD, 'start', 23);
  const row3b = K.pillRow(g3, { id: 's3_mix', x: 1130, y: 776, step: 42, r: 19, notes: ['G', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], hi: [6], color: K.GOLD });
  const cap3b = K.tag(row3b.g, 1112, 714, '混合利底亚 · 降低 Ⅶ 级', K.GOLD, 'start', 23);
  const g3ex = G.group(g3, 's3_ex');
  K.tag(g3ex, row3a.items[3].x, 540, '♯Ⅳ', K.CORAL, 'middle', 20);
  K.tag(g3ex, row3b.items[6].x, 740, '♭Ⅶ', K.ICE, 'middle', 20);
  const g3c = G.group(g3, 's3_color');
  K.tag(g3c, 1560, 660, '一个偏亮 · 一个偏醇厚', K.WARM, 'middle', 19);

  // ============================================================ p4 : special natural minor
  const g4 = G.group(board, 'st4');
  const row4a = K.pillRow(g4, { id: 's4_dor', x: 1130, y: 548, step: 40, r: 18, notes: ['D', 'E', 'F', 'G', 'A', 'B', 'C', 'D'], hi: [5], color: K.ICE });
  const cap4a = K.tag(row4a.g, 1112, 494, '多利亚 · 升高 Ⅵ 级', K.ICE, 'start', 22);
  const row4b = K.pillRow(g4, { id: 's4_phr', x: 1130, y: 688, step: 40, r: 18, notes: ['E', 'F', 'G', 'A', 'B', 'C', 'D', 'E'], hi: [1], color: K.ICE });
  const cap4b = K.tag(row4b.g, 1112, 634, '弗里几亚 · 降低 Ⅱ 级', K.ICE, 'start', 22);
  const row4c = K.pillRow(g4, { id: 's4_loc', x: 1130, y: 828, step: 40, r: 18, notes: ['B', 'C', 'D', 'E', 'F', 'G', 'A', 'B'], hi: [1, 4], color: K.ICE });
  const cap4c = K.tag(row4c.g, 1112, 774, '洛克里亚 · 降低 Ⅱ、Ⅴ 级', K.ICE, 'start', 22);
  const g4ex = G.group(g4, 's4_ex');
  K.tag(g4ex, 1500, 560, '同一组白键', K.WARM, 'start', 20);

  // ============================================================ p5 : seven modes grid
  const g5 = G.group(board, 'st5');
  const g5seven = G.group(g5, 's5_seven');
  K.tag(g5seven, 1112, 404, '同一组白键音 · 七个主音', K.GOLD, 'start', 22);
  const g5first = G.group(g5, 's5_first');
  const g5mid = G.group(g5, 's5_mid');
  MODES.forEach((md, r) => {
    const host = (r === 0 || r === 5) ? g5first : g5mid;
    const y = 456 + r * 46;
    md.n.forEach((n, j) => {
      const x = 1130 + j * 48;
      const first = j === 0;
      G.mk(host, 'circle', { cx: x, cy: y, r: 15, fill: first ? 'rgba(255,207,143,0.18)' : 'rgba(10,20,36,0.66)', stroke: first ? K.GOLD : 'rgba(207,225,245,0.32)', 'stroke-width': first ? 2.0 : 1.2 });
      G.txt(host, x, y + 5, n, { size: 14, fill: first ? K.WARM : K.INK });
    });
    const label = md.m + (md.eq ? ' = ' + md.eq : '');
    K.tag(host, 1470, y + 6, label, md.eq ? (r === 0 ? K.GOLD : K.ICE) : K.SUB, 'start', 20);
  });
  const g5fact = G.group(g5, 's5_fact');
  K.tag(g5fact, 1112, 800, '换了主峰 · 风景就变', K.WARM, 'start', 21);

  // ============================================================ p6 : step 1 - key signature
  const g6 = G.group(board, 'st6');
  const g6step = G.group(g6, 's6_step1');
  K.tag(g6step, 1112, 408, '第一步 · 看调号', K.GOLD, 'start', 24);
  const g6pair = G.group(g6, 's6_pair');
  const keys6 = [['0', 'C 大调 / a 小调'], ['1♯', 'G 大调 / e 小调'], ['1♭', 'F 大调 / d 小调']];
  keys6.forEach((kk, i) => {
    const y = 434 + i * 108;
    K.card(g6pair, 1112, y, 690, 88, K.ICE);
    G.txt(g6pair, 1168, y + 58, kk[0], { size: 38, fill: K.GOLD, weight: 600 });
    G.txt(g6pair, 1290, y + 58, '→  ' + kk[1], { size: 27, fill: K.INK, anchor: 'start' });
  });
  const g6reason = G.group(g6, 's6_reason');
  K.tag(g6reason, 1112, 792, '关系大小调共用同一个调号', K.SUB, 'start', 21);
  const g6rule = G.group(g6, 's6_rule');
  K.tag(g6rule, 1112, 836, '调号只给出一对候选', K.CORAL, 'start', 21);

  // ============================================================ p7 : step 2 - accidentals, tonic, chord
  const g7 = G.group(board, 'st7');
  const g7temp = G.group(g7, 's7_temp');
  K.card(g7temp, 1112, 420, 690, 128, K.CORAL);
  G.txt(g7temp, 1150, 472, '♯Ⅶ → 和声小调', { size: 26, fill: K.INK, anchor: 'start' });
  G.txt(g7temp, 1150, 520, '♭Ⅵ → 和声大调', { size: 26, fill: K.INK, anchor: 'start' });
  const g7tonic = G.group(g7, 's7_tonic');
  K.card(g7tonic, 1112, 566, 690, 86, K.GOLD);
  G.txt(g7tonic, 1150, 618, '首尾音 / 末音 → 主音', { size: 25, fill: K.INK, anchor: 'start' });
  const g7chord = G.group(g7, 's7_chord');
  K.card(g7chord, 1112, 670, 690, 122, K.ICE);
  G.txt(g7chord, 1150, 720, '主和弦：大三 → 大调', { size: 25, fill: K.INK, anchor: 'start' });
  G.txt(g7chord, 1150, 764, '小三 → 小调', { size: 25, fill: K.INK, anchor: 'start' });
  const g7total = G.group(g7, 's7_total');
  K.tag(g7total, 1112, 844, '几条线索合起来看', K.WARM, 'start', 22);

  // ============================================================ p8 : step 3 - worked example
  const g8 = G.group(board, 'st8');
  const g8case = G.group(g8, 's8_case');
  K.card(g8case, 1100, 436, 120, 86, K.GOLD);
  G.txt(g8case, 1160, 492, '1♯', { size: 36, fill: K.GOLD, weight: 600 });
  K.card(g8case, 1244, 436, 306, 86, K.ICE);
  G.txt(g8case, 1397, 490, 'G 大调 / e 小调', { size: 26, fill: K.INK });
  const g8check = G.group(g8, 's8_check');
  K.card(g8check, 1574, 436, 270, 86, K.GOLD);
  G.txt(g8check, 1709, 491, '结尾 G · G–B–D', { size: 21, fill: K.INK });
  const g8ans = G.group(g8, 's8_ans');
  K.card(g8ans, 1110, 586, 480, 100, K.GOLD);
  G.txt(g8ans, 1350, 650, 'G 大调', { size: 44, fill: K.GOLD, weight: 600 });
  const g8alt = G.group(g8, 's8_alt');
  K.card(g8alt, 1110, 750, 740, 92, K.CORAL);
  G.txt(g8alt, 1150, 806, '若含 ♯D · 结束在 e · E–G–B → e 和声小调', { size: 23, fill: K.INK, anchor: 'start' });

  // ============================================================ p9 : interval preview
  const g9 = G.group(board, 'st9');
  const g9next = G.group(g9, 's9_next');
  G.mk(g9next, 'line', { x1: 1260, y1: 520, x2: 1480, y2: 520, stroke: 'rgba(207,225,245,0.45)', 'stroke-width': 2 });
  G.dot(g9next, 1260, 520, 12, K.GOLD, 4.2);
  G.dot(g9next, 1480, 520, 12, K.ICE, 4.2);
  K.tag(g9next, 1370, 470, '两个音之间', K.WARM, 'middle', 22);
  K.tag(g9next, 1370, 584, '音 程', K.GOLD, 'middle', 30);

  // ============================================================ update
  function update(t) {
    deck.update(t);
    const cam = stage.camera;
    cam.position.set(Math.sin(t * 0.05) * 0.7, 33.0 + Math.sin(t * 0.07) * 0.18, 12.0);
    cam.lookAt(6, 30.0, -150);
    snow.update(t, { fade: ss(t, 0, 1.4) });
    stage.finalPass.uniforms.uTime.value = t;

    const p = deck.PG;
    // ---- p1
    {
      const a = ss(t, 0.05, 0.8) * (1 - ss(t, p.scene_1.end - 0.2, p.scene_1.end + 0.3));
      G.setOp(g1, a);
      G.show(p1tag, ss(t, 0.5, 1.0));
    }
    // ---- p2
    {
      const a = ss(t, p.scene_2.start, p.scene_2.start + 0.45) * (1 - ss(t, p.scene_2.end - 0.2, p.scene_2.end + 0.3));
      G.setOp(g2, a);
      if (a > 0.01) {
        ribbons.forEach((r, i) => {
          const key = ['s02-1', 's02-2', 's02-3', 's02-4'][i];
          G.show(g2.querySelector('#' + r.id), ss(t, L[key].t0 + 0.05, L[key].t0 + 0.55));
        });
      }
    }
    // ---- p3
    {
      const A = L['s03-1'], Bb = L['s03-2'], Cc = L['s03-3'], Dd = L['s03-4'];
      const a = ss(t, p.scene_3.start, p.scene_3.start + 0.45) * (1 - ss(t, p.scene_3.end - 0.2, p.scene_3.end + 0.3));
      G.setOp(g3, a);
      if (a > 0.01) {
        G.show(row3a.g, ss(t, A.t0 + 0.1, A.t0 + 0.6));
        G.show(row3b.g, ss(t, Bb.t0 + 0.1, Bb.t0 + 0.6));
        G.show(g3ex, ss(t, Cc.t0 + 0.3, Cc.t0 + 0.8));
        G.show(g3c, ss(t, Dd.t0 + 0.1, Dd.t0 + 0.6));
      }
    }
    // ---- p4
    {
      const A = L['s04-1'], Bb = L['s04-2'], Cc = L['s04-3'], Dd = L['s04-4'];
      const a = ss(t, p.scene_4.start, p.scene_4.start + 0.45) * (1 - ss(t, p.scene_4.end - 0.2, p.scene_4.end + 0.3));
      G.setOp(g4, a);
      if (a > 0.01) {
        G.show(row4a.g, ss(t, A.t0 + 0.1, A.t0 + 0.6));
        G.show(row4b.g, ss(t, Bb.t0 + 0.1, Bb.t0 + 0.6));
        G.show(row4c.g, ss(t, Cc.t0 + 0.1, Cc.t0 + 0.6));
        G.show(g4ex, ss(t, Dd.t0 + 0.1, Dd.t0 + 0.6));
      }
    }
    // ---- p5
    {
      const A = L['s05-1'], Bb = L['s05-2'], Cc = L['s05-3'], Dd = L['s05-4'];
      const a = ss(t, p.scene_5.start, p.scene_5.start + 0.45) * (1 - ss(t, p.scene_5.end - 0.2, p.scene_5.end + 0.3));
      G.setOp(g5, a);
      if (a > 0.01) {
        G.show(g5seven, ss(t, A.t0 + 0.1, A.t0 + 0.6));
        G.show(g5first, ss(t, Bb.t0 + 0.1, Bb.t0 + 0.7));
        G.show(g5mid, ss(t, Cc.t0 + 0.1, Cc.t0 + 0.7));
        G.show(g5fact, ss(t, Dd.t0 + 0.1, Dd.t0 + 0.6));
      }
    }
    // ---- p6
    {
      const A = L['s06-1'], Bb = L['s06-2'], Cc = L['s06-3'], Dd = L['s06-4'];
      const a = ss(t, p.scene_6.start, p.scene_6.start + 0.45) * (1 - ss(t, p.scene_6.end - 0.2, p.scene_6.end + 0.3));
      G.setOp(g6, a);
      if (a > 0.01) {
        G.show(g6step, ss(t, A.t0 + 0.05, A.t0 + 0.5));
        G.show(g6pair, ss(t, Bb.t0 + 0.1, Bb.t0 + 0.7));
        G.show(g6reason, ss(t, Cc.t0 + 0.1, Cc.t0 + 0.6));
        G.show(g6rule, ss(t, Dd.t0 + 0.1, Dd.t0 + 0.6));
      }
    }
    // ---- p7
    {
      const A = L['s07-1'], Bb = L['s07-2'], Cc = L['s07-3'], Dd = L['s07-4'];
      const a = ss(t, p.scene_7.start, p.scene_7.start + 0.45) * (1 - ss(t, p.scene_7.end - 0.2, p.scene_7.end + 0.3));
      G.setOp(g7, a);
      if (a > 0.01) {
        G.show(g7temp, ss(t, A.t0 + 0.1, A.t0 + 0.6));
        G.show(g7tonic, ss(t, Bb.t0 + 0.1, Bb.t0 + 0.6));
        G.show(g7chord, ss(t, Cc.t0 + 0.1, Cc.t0 + 0.6));
        G.show(g7total, ss(t, Dd.t0 + 0.1, Dd.t0 + 0.6));
      }
    }
    // ---- p8
    {
      const A = L['s08-1'], Bb = L['s08-2'], Cc = L['s08-3'], Dd = L['s08-4'];
      const a = ss(t, p.scene_8.start, p.scene_8.start + 0.45) * (1 - ss(t, p.scene_8.end - 0.2, p.scene_8.end + 0.3));
      G.setOp(g8, a);
      if (a > 0.01) {
        G.show(g8case, ss(t, A.t0 + 0.1, A.t0 + 0.6));
        G.show(g8check, ss(t, Bb.t0 + 0.1, Bb.t0 + 0.6));
        G.show(g8ans, ss(t, Cc.t0 + 0.05, Cc.t0 + 0.5));
        G.show(g8alt, ss(t, Dd.t0 + 0.1, Dd.t0 + 0.6));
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
