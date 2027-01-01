// site/ch05b/js/show.js — 第五章中集《偏音与六声七声》：正午浅海 + 六声 / 七声 / 九个阶名
import { createSea } from '../../shared/sea.js';
import { createDeck, ss, lerp, rad } from '../../shared/deck.js';
import * as G from '../../shared/gfx.js';

const C = G.CORAL, T = G.TEAL, W = G.WARM, INK = G.INK;

export function createShow(stage, tl, ps, focus) {
  stage.bloom.strength = 0.34;
  stage.bloom.radius = 0.70;
  stage.bloom.threshold = 0.92;
  stage.finalPass.uniforms.uWarm.value = 0.55;
  stage.finalPass.uniforms.uGrain.value = 0.028;
  stage.finalPass.uniforms.uVig.value = 0.34;
  stage.finalPass.uniforms.uScan.value = 0.05;

  const sea = createSea(stage.scene, { variant: 'shallow' });
  sea.setPixelScale(stage.w / 1920);

  const deck = createDeck(stage, tl, ps, focus, {
    endAt: (t) => ss(t, deck.L['s08-2'].t0 - 0.4, deck.L['s08-2'].t0 + 0.4)
  });
  const { L } = deck;
  const board = document.getElementById('scenes');

  // ============================================================ p1 : five old reefs + two new (coral)
  const g1 = G.group(board, 'st1');
  const p1x = [0, 1, 2, 3, 4, 5, 6].map((k) => ({ x: 1090 + k * 116, y: 648 + [10, -8, 8, 0, -10, 6, -4][k] }));
  G.mk(g1, 'path', { d: G.wavePath(p1x), fill: 'none', stroke: 'rgba(127,227,208,0.35)', 'stroke-width': 2, 'stroke-dasharray': '6 12' });
  const r1 = p1x.map((p, k) => G.dot(g1, p.x, p.y, (k === 3 || k === 6) ? 11 : (k === 0 ? 13 : 9), (k === 3 || k === 6) ? C : (k === 0 ? W : T), 4.2));
  const r1l = p1x.map((p, k) => G.txt(g1, p.x, p.y + 46, k === 0 ? '宫' : (k === 3 ? '清角?' : (k === 6 ? '变宫?' : '')), { size: 24, fill: C }));

  // ============================================================ p2 : 5+1 six-note clusters
  const g2 = G.group(board, 'st2');
  function cluster6(y, name, order, coralIdx) {
    const gg = G.group(g2, '');
    G.txt(gg, 1070, y + 10, name, { size: 30, fill: W, anchor: 'end', ls: 2 });
    const xs = order.map((_, k) => 1130 + k * 92);
    const gd = xs.map((x, k) => G.dot(gg, x, y, k === coralIdx ? 10 : 8, k === coralIdx ? C : (k === 0 ? W : T), 3.8));
    const gl = xs.map((x, k) => G.txt(gg, x, y + 42, order[k], { size: 25, fill: k === coralIdx ? C : INK }));
    G.txt(gg, 1764, y + 10, '× 5', { size: 30, fill: W, anchor: 'start' });
    return { gg, gd, gl };
  }
  const cl2a = cluster6(330, '五声＋清角', ['宫', '商', '角', '清角', '徵', '羽'], 3);
  const cl2b = cluster6(510, '五声＋变宫', ['宫', '商', '角', '徵', '羽', '变宫'], 5);
  const sum2 = G.txt(g2, 1420, 650, '5 ＋ 5 ＝ 10 种六声调式', { size: 36, fill: W, weight: 500, ls: 2 });

  // ============================================================ p3 : two gaps in the five-ring
  const RING = { cx: 1420, cy: 560, r: 224 };
  const g3 = G.group(board, 'st3');
  G.ring(g3, RING.cx, RING.cy, RING.r, 'rgba(127,227,208,0.30)', 2);
  const r5 = G.ring5(RING.cx, RING.cy, RING.r);
  const d3 = r5.map((p, i) => G.dot(g3, p.x, p.y, i === 0 ? 12 : 9, i === 0 ? W : T, 4.0));
  const n3 = r5.map((p, i) => {
    const a = rad(p.a);
    return G.txt(g3, RING.cx + (RING.r + 48) * Math.cos(a), RING.cy + (RING.r + 48) * Math.sin(a) + 10, G.JIE[i], { size: 28, fill: i === 0 ? W : INK });
  });
  const new3 = [
    { a: 90, name: '清角' }, { a: 234, name: '变宫' }
  ].map((o) => {
    const a = rad(o.a);
    const x = RING.cx + RING.r * Math.cos(a);
    const y = RING.cy + RING.r * Math.sin(a);
    const d = G.dot(g3, x, y, 10, C, 4.2);
    const l = G.txt(g3, RING.cx + (RING.r + 48) * Math.cos(a), RING.cy + (RING.r + 48) * Math.sin(a) + 10, o.name, { size: 28, fill: C });
    return { d, l, x, y };
  });

  // ============================================================ p4 : 5 + 2 -> three classes
  const g4 = G.group(board, 'st4');
  const x4 = [0, 1, 2, 3, 4, 5, 6].map((k) => 1090 + k * 108);
  const d4 = x4.map((x, k) => G.dot(g4, x, 300, (k === 3 || k === 6) ? 11 : 9, (k === 3 || k === 6) ? C : (k === 0 ? W : T), 4.0));
  const l4 = x4.map((x, k) => G.txt(g4, x, 346, ['宫', '商', '角', '偏音', '徵', '羽', '偏音'][k], { size: 24, fill: (k === 3 || k === 6) ? C : INK }));
  const classes = ['清乐', '雅乐', '燕乐'].map((nm, i) => {
    const cx = 1180 + i * 240;
    const gg = G.group(g4, '');
    const rc = G.mk(gg, 'rect', { x: cx - 96, y: 470, width: 192, height: 96, rx: 14, fill: 'rgba(6,34,42,0.78)', stroke: 'rgba(255,158,128,0.45)', 'stroke-width': 2 });
    const t1 = G.txt(gg, cx, 516, nm, { size: 34, fill: W, weight: 500, ls: 2 });
    const t2 = G.txt(gg, cx, 550, '5 种', { size: 24, fill: 'rgba(216,238,240,0.85)' });
    return { gg, rc, t1, t2 };
  });
  const sum4 = G.txt(g4, 1420, 648, '三类 × 5 ＝ 15 种七声调式', { size: 34, fill: W, weight: 500, ls: 2 });

  // ============================================================ p5 : 清乐 / 雅乐 / 燕乐 rows
  const g5 = G.group(board, 'st5');
  const rows5 = [
    { y: 286, name: '清乐', items: ['宫', '商', '角', '清角', '徵', '羽', '变宫'], low: ['', '', '', 'F', '', '', 'B'] },
    { y: 520, name: '雅乐', items: ['宫', '商', '角', '变徵', '徵', '羽', '变宫'], low: ['', '', '', 'F♯', '', '', 'B'] },
    { y: 754, name: '燕乐', items: ['宫', '商', '角', '清角', '徵', '羽', '闰'], low: ['', '', '', 'F', '', '', 'B♭'] }
  ].map((r) => {
    const gg = G.group(g5, '');
    const cant = G.txt(gg, 1052, r.y + 10, r.name, { size: 32, fill: W, anchor: 'end', ls: 2 });
    const xs = r.items.map((_, k) => 1104 + k * 104);
    const ds = xs.map((x, k) => G.dot(gg, x, r.y, (k === 3 || k === 6) ? 10 : 8, (k === 3 || k === 6) ? C : (k === 0 ? W : T), 3.8));
    const ls = xs.map((x, k) => G.txt(gg, x, r.y + 42, r.items[k], { size: 24, fill: (k === 3 || k === 6) ? C : INK }));
    const low = xs.map((x, k) => r.low[k] ? G.txt(gg, x, r.y + 74, r.low[k], { size: 21, fill: 'rgba(255,190,165,0.9)' }) : null).filter(Boolean);
    return { gg, cant, ds, ls, low };
  });

  // ============================================================ p6 : nine names on the degree axis
  const g6 = G.group(board, 'st6');
  const NAMES9 = [
    { rm: 'Ⅰ', nm: '宫' }, { rm: 'Ⅱ', nm: '商' }, { rm: 'Ⅲ', nm: '角' }, { rm: 'Ⅳ', nm: '清角' },
    { rm: '♯Ⅳ', nm: '变徵' }, { rm: 'Ⅴ', nm: '徵' }, { rm: 'Ⅵ', nm: '羽' }, { rm: '♭Ⅶ', nm: '闰' }, { rm: 'Ⅶ', nm: '变宫' }
  ];
  const x6 = NAMES9.map((_, k) => 1080 + k * 92);
  const isPian = (k) => k === 3 || k === 4 || k === 7 || k === 8;
  G.mk(g6, 'line', { x1: 1040, y1: 560, x2: 1850, y2: 560, stroke: 'rgba(127,227,208,0.30)', 'stroke-width': 2, 'stroke-dasharray': '5 9' });
  const d6 = x6.map((x, k) => G.dot(g6, x, 560, isPian(k) ? 8.5 : (k === 0 ? 12 : 9.5), isPian(k) ? C : (k === 0 ? W : T), 4.0));
  const rm6 = x6.map((x, k) => G.txt(g6, x, 510, NAMES9[k].rm, { size: 26, fill: isPian(k) ? C : W, cls: 'rm' }));
  const nm6 = x6.map((x, k) => G.txt(g6, x, 616, NAMES9[k].nm, { size: 27, fill: isPian(k) ? C : INK }));
  G.txt(g6, 1420, 720, '正音 5 ＋ 偏音 4 ＝ 9 个阶名', { size: 32, fill: W, ls: 2 });

  // ============================================================ p7 : recap — four pian + three classes
  const g7 = G.group(board, 'st7');
  const p7x = [1230, 1380, 1530, 1680];
  const d7 = p7x.map((x, k) => G.dot(g7, x, 520, 11, C, 4.4));
  const l7 = p7x.map((x, k) => G.txt(g7, x, 574, G.PIAN[k], { size: 28, fill: C }));
  const cls7 = ['清乐', '雅乐', '燕乐'].map((nm, i) => {
    const gg = G.group(g7, '');
    G.mk(gg, 'rect', { x: 1186 + i * 170, y: 660, width: 150, height: 66, rx: 12, fill: 'rgba(6,34,42,0.78)', stroke: 'rgba(127,227,208,0.35)', 'stroke-width': 1.8 });
    G.txt(gg, 1261 + i * 170, 702, nm, { size: 28, fill: W });
    return gg;
  });

  // ============================================================ p8 : preview — a ring of berths
  const g8 = G.group(board, 'st8');
  const c8 = { x: 1430, y: 560 };
  G.ring(g8, c8.x, c8.y, 250, 'rgba(127,227,208,0.28)', 2.2, '5 10');
  const d8 = [];
  for (let k = 0; k < 15; k++) {
    const a = rad(-90 + k * 24);
    d8.push(G.dot(g8, c8.x + 250 * Math.cos(a), c8.y + 250 * Math.sin(a), k === 0 ? 10 : 6.5, k === 0 ? W : (k > 7 ? C : T), 3.6));
  }
  const r8 = G.ring(g8, c8.x, c8.y, 150, 'rgba(255,224,184,0.28)', 2, '4 8');
  const t8 = G.txt(g8, c8.x, c8.y - 4, '同宫 · 五度', { size: 32, fill: W, ls: 4 });

  // ============================================================ update
  function update(t) {
    deck.update(t);
    stage.camera.position.set(Math.sin(t * 0.05) * 0.3, 4.8 + 0.06 * Math.sin(t * 0.07), 14.0);
    stage.camera.lookAt(0, 0.8, -45);
    sea.update(t, { fade: ss(t, 0, 1.2) });
    stage.finalPass.uniforms.uTime.value = t;
    const p = deck.PG;

    // p1
    {
      const A = L['s01-1'];
      const a = ss(t, 0.05, 0.7) * (1 - ss(t, p.scene_1.end - 0.2, p.scene_1.end + 0.3));
      G.setOp(g1, a);
      r1.forEach((d, k) => {
        const isNew = k === 3 || k === 6;
        const ti = isNew ? A.t0 + 0.9 + (k === 3 ? 0 : 0.4) : 0.4 + k * 0.12;
        G.show(d.g, ss(t, ti, ti + 0.4));
        if (isNew) G.show(r1l[k], ss(t, ti + 0.3, ti + 0.75));
        d.scale(1 + 0.07 * Math.sin(t * 1.9 + k));
      });
    }
    // p2
    {
      const A = L['s02-1'], S = L['s02-2'], Tt = L['s02-3'];
      const a = ss(t, p.scene_2.start, p.scene_2.start + 0.45) * (1 - ss(t, p.scene_2.end - 0.2, p.scene_2.end + 0.3));
      G.setOp(g2, a);
      if (a > 0.01) {
        [cl2a, cl2b].forEach((cl, ci) => {
          const t0 = ci === 0 ? S.t0 + 0.1 : S.t0 + 1.5;
          G.show(cl.gg, ss(t, t0, t0 + 0.5));
          cl.gd.forEach((d, k) => d.scale(1 + 0.12 * Math.max(0, Math.sin((t - t0 - k * 0.12) * 2.2))));
        });
        G.show(sum2, ss(t, Tt.t0 + 0.2, Tt.t0 + 0.7));
      }
    }
    // p3
    {
      const A = L['s03-1'], B = L['s03-2'];
      const a = ss(t, p.scene_3.start, p.scene_3.start + 0.45) * (1 - ss(t, p.scene_3.end - 0.2, p.scene_3.end + 0.3));
      G.setOp(g3, a);
      if (a > 0.01) {
        const on = ss(t, A.t0 + 0.1, A.t0 + 0.7);
        d3.forEach((d, i) => { G.show(d.g, on); G.show(n3[i], on); });
        G.show(new3[0].d.g, ss(t, A.t0 + 0.9, A.t0 + 1.3));
        G.show(new3[0].l, ss(t, A.t0 + 1.1, A.t0 + 1.5));
        G.show(new3[1].d.g, ss(t, B.t0 + 0.3, B.t0 + 0.7));
        G.show(new3[1].l, ss(t, B.t0 + 0.5, B.t0 + 0.9));
        new3.forEach((q, i) => q.d.scale(1 + 0.12 * Math.sin(t * 2.4 + i * 1.5)));
      }
    }
    // p4
    {
      const A = L['s04-1'], Cc = L['s04-3'], Dd = L['s04-4'];
      const a = ss(t, p.scene_4.start, p.scene_4.start + 0.45) * (1 - ss(t, p.scene_4.end - 0.2, p.scene_4.end + 0.3));
      G.setOp(g4, a);
      if (a > 0.01) {
        const on = ss(t, A.t0 + 0.1, A.t0 + 0.6);
        d4.forEach((d, k) => { G.show(d.g, on); G.show(l4[k], on); });
        classes.forEach((cl, i) => {
          const ti = Cc.t0 + 0.1 + i * 0.45;
          G.show(cl.gg, ss(t, ti, ti + 0.42));
        });
        G.show(sum4, ss(t, Dd.t0 + 0.1, Dd.t0 + 0.6));
      }
    }
    // p5
    {
      const ids = ['s05-1', 's05-2', 's05-3'];
      const a = ss(t, p.scene_5.start, p.scene_5.start + 0.45) * (1 - ss(t, p.scene_5.end - 0.2, p.scene_5.end + 0.3));
      G.setOp(g5, a);
      if (a > 0.01) {
        rows5.forEach((r, i) => {
          const ti = L[ids[i]].t0 + 0.2;
          G.show(r.gg, ss(t, ti, ti + 0.55));
          r.ds.forEach((d, k) => d.scale(1 + 0.1 * Math.max(0, Math.sin((t - ti - k * 0.08) * 2.0))));
        });
      }
    }
    // p6
    {
      const A = L['s06-1'], B = L['s06-2'], Cc = L['s06-3'];
      const a = ss(t, p.scene_6.start, p.scene_6.start + 0.45) * (1 - ss(t, p.scene_6.end - 0.2, p.scene_6.end + 0.3));
      G.setOp(g6, a);
      if (a > 0.01) {
        d6.forEach((d, k) => {
          const zheng = !isPian(k);
          const ti = zheng ? A.t0 + 0.15 + k * 0.12 : (k <= 4 ? B.t0 + 0.15 + (k - 3) * 0.3 : Cc.t0 + 0.1 + (k - 7) * 0.3);
          const on = ss(t, ti, ti + 0.36);
          G.show(d.g, on); G.show(rm6[k], on); G.show(nm6[k], on);
          d.scale(1 + 0.1 * Math.sin(t * 2.0 + k * 0.7));
        });
      }
    }
    // p7
    {
      const A = L['s07-1'], B = L['s07-3'];
      const a = ss(t, p.scene_7.start, p.scene_7.start + 0.45) * (1 - ss(t, p.scene_7.end - 0.2, p.scene_7.end + 0.3));
      G.setOp(g7, a);
      if (a > 0.01) {
        d7.forEach((d, k) => {
          const on = ss(t, A.t0 + 0.1 + k * 0.16, A.t0 + 0.45 + k * 0.16);
          G.show(d.g, on); G.show(l7[k], on);
          d.scale(1 + 0.1 * Math.sin(t * 2.2 + k));
        });
        cls7.forEach((gg, i) => G.show(gg, ss(t, B.t0 + 0.05 + i * 0.2, B.t0 + 0.4 + i * 0.2)));
      }
    }
    // p8
    {
      const A = L['s08-1'];
      const a = ss(t, p.scene_8.start, p.scene_8.start + 0.45) * (1 - ss(t, p.scene_8.end - 0.1, p.scene_8.end + 0.2));
      G.setOp(g8, a);
      if (a > 0.01) {
        d8.forEach((d, k) => {
          const on = ss(t, A.t0 + 0.1 + k * 0.09, A.t0 + 0.4 + k * 0.09);
          G.show(d.g, on);
          d.scale(k === 0 ? 1 + 0.12 * Math.sin(t * 2.0) : 1);
        });
        G.show(r8, ss(t, A.t0 + 0.6, A.t0 + 1.2) * 0.9);
        G.show(t8, ss(t, A.t0 + 0.7, A.t0 + 1.3));
      }
    }
  }

  return { update };
}
