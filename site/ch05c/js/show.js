// site/ch05c/js/show.js — 第五章下集《同宫系统与五度循环》：深海蓝洞 + 环礁泊位 / 十五格五度环
import { createSea } from '../../shared/sea.js';
import { createDeck, ss, lerp, rad } from '../../shared/deck.js';
import * as G from '../../shared/gfx.js';

const C = G.CORAL, T = G.TEAL, W = G.WARM, INK = G.INK, CY = G.CYAN;

export function createShow(stage, tl, ps, focus) {
  stage.bloom.strength = 0.46;
  stage.bloom.radius = 0.72;
  stage.bloom.threshold = 0.86;
  stage.finalPass.uniforms.uWarm.value = 0.30;
  stage.finalPass.uniforms.uGrain.value = 0.030;
  stage.finalPass.uniforms.uVig.value = 0.42;
  stage.finalPass.uniforms.uScan.value = 0.05;

  const sea = createSea(stage.scene, { variant: 'deep' });
  sea.setPixelScale(stage.w / 1920);
  if (sea.atoll) sea.atoll.visible = false;

  const deck = createDeck(stage, tl, ps, focus, {
    endAt: (t) => ss(t, deck.L['s08-2'].t0 - 0.4, deck.L['s08-2'].t0 + 0.4)
  });
  const { L } = deck;
  const board = document.getElementById('scenes');

  const CX = 1430, CY = 560;

  // ============================================================ p1 : atoll berths + 15 ticks
  const g1 = G.group(board, 'st1');
  const c15 = G.circlePts(CX, CY, 268, 15, -90);
  G.ring(g1, CX, CY, 268, 'rgba(127,227,208,0.24)', 2, '5 11');
  const ticks1 = c15.map((p, k) => G.dot(g1, p.x, p.y, k === 0 ? 8 : 5, k === 0 ? W : T, 3.6));
  const berths1 = G.circlePts(CX, CY, 150, 5, -90).map((p) => G.dot(g1, p.x, p.y, 9, T, 4.0));
  const core1 = G.ring(g1, CX, CY, 66, 'rgba(255,224,184,0.55)', 2.4);

  // ============================================================ p2 : same-gong system (C)
  const g2 = G.group(board, 'st2');
  const sysNames = ['C 宫', 'D 商', 'E 角', 'G 徵', 'A 羽'];
  const b2 = G.circlePts(CX, CY, 232, 5, -90);
  G.ring(g2, CX, CY, 232, 'rgba(127,227,208,0.32)', 2.2);
  const d2 = b2.map((p, k) => G.dot(g2, p.x, p.y, k === 0 ? 13 : 10, k === 0 ? W : T, 4.2));
  const l2 = b2.map((p, k) => {
    const a = rad(-90 + k * 72);
    return G.txt(g2, CX + 290 * Math.cos(a), CY + 290 * Math.sin(a) + 10, sysNames[k], { size: 30, fill: k === 0 ? W : INK, cls: 'rm' });
  });
  const c2 = G.txt(g2, CX, CY - 6, '宫音 C', { size: 34, fill: W, ls: 3 });
  const c2b = G.txt(g2, CX, CY + 34, '一个宫音，五个调', { size: 23, fill: 'rgba(216,238,240,0.82)', ls: 2 });

  // ============================================================ p3 : two comparison cards
  const g3 = G.group(board, 'st3');
  function card3(x, title, rows, color) {
    const gg = G.group(g3, '');
    G.mk(gg, 'rect', { x, y: 236, width: 372, height: 470, rx: 18, fill: 'rgba(4,26,38,0.80)', stroke: 'rgba(127,227,208,0.34)', 'stroke-width': 2 });
    G.mk(gg, 'rect', { x, y: 236, width: 372, height: 6, rx: 3, fill: color });
    G.txt(gg, x + 28, 300, title, { size: 34, fill: W, anchor: 'start', weight: 500, ls: 2 });
    const els = rows.map((r, i) => {
      const y = 372 + i * 78;
      G.txt(gg, x + 32, y, r[0], { size: 26, fill: 'rgba(216,238,240,0.85)', anchor: 'start' });
      const v = G.txt(gg, x + 340, y, r[1], { size: 30, fill: r[2] ? W : C, anchor: 'end', weight: 500 });
      G.mk(gg, 'line', { x1: x + 28, y1: y + 24, x2: x + 344, y2: y + 24, stroke: 'rgba(127,227,208,0.16)', 'stroke-width': 1.4 });
      return v;
    });
    return { gg, els };
  }
  const ca = card3(1020, '同宫系统', [['宫音', '相同', 1], ['音列', '相同', 1], ['调号', '相同', 1], ['主音', '不同', 0]], T);
  const cb = card3(1432, '同主音调', [['主音', '相同', 1], ['宫音', '不同', 0], ['调号', '不同', 0], ['音阶', '不同', 0]], C);

  // ============================================================ p4 : sharp keys along the arc (G -> C♯)
  const g4 = G.group(board, 'st4');
  const sharp = ['G', 'D', 'A', 'E', 'B', 'F♯', 'C♯'];
  const g4c = G.circlePts(CX, CY, 236, 15, -90);
  const arc4 = g4c.slice(0, 8);
  G.mk(g4, 'path', { d: G.wavePath(arc4.map((p) => ({ x: p.x, y: p.y }))), fill: 'none', stroke: 'rgba(127,227,208,0.32)', 'stroke-width': 2, 'stroke-dasharray': '6 9' });
  const d4 = arc4.map((p, k) => G.dot(g4, p.x, p.y, k === 0 ? 13 : 10, k === 0 ? W : T, 4.2));
  const l4 = arc4.map((p, k) => {
    const a = rad(-90 + k * 24);
    const two = k === 0 ? 'C 宫' : sharp[k - 1] + ' 宫';
    const t1 = G.txt(g4, CX + 300 * Math.cos(a), CY + 300 * Math.sin(a) + 2, two, { size: 27, fill: k === 0 ? W : INK, cls: 'rm' });
    const t2 = G.txt(g4, CX + 300 * Math.cos(a), CY + 300 * Math.sin(a) + 32, (k === 0 ? '0' : String(k)) + '♯', { size: 23, fill: 'rgba(255,224,184,0.9)' });
    return { t1, t2 };
  });
  const c4 = G.txt(g4, CX, CY + 8, '宫音上行五度 → 升号 +1', { size: 28, fill: W, ls: 2 });

  // ============================================================ p5 : circle of fifths, 15 positions
  const g5 = G.group(board, 'st5');
  const R5 = 252;
  G.ring(g5, CX, CY, R5, 'rgba(127,227,208,0.26)', 2);
  const pos5 = [];
  for (let k = 0; k < 15; k++) {
    const a = rad(-90 + k * 24);
    const x = CX + R5 * Math.cos(a);
    const y = CY + R5 * Math.sin(a);
    const angDeg = -90 + k * 24;
    let name, acc;
    if (k === 0) { name = 'C'; acc = '0'; }
    else if (k <= 7) { name = sharp[k - 1]; acc = String(k) + '♯'; }
    else { const idx = 15 - k; name = ['F', 'B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'C♭'][idx - 1]; acc = String(idx) + '♭'; }
    const d = G.dot(g5, x, y, k === 0 ? 12 : 8, k === 0 ? W : (k <= 7 ? T : C), 3.8);
    const rad2 = rad(angDeg);
    const tx = CX + (R5 + 74) * Math.cos(rad2);
    const ty = CY + (R5 + 62) * Math.sin(rad2);
    const t1 = G.txt(g5, tx, ty, name, { size: 28, fill: k === 0 ? W : INK, cls: 'rm' });
    const t2 = G.txt(g5, tx, ty + 26, acc, { size: 21, fill: k <= 7 ? 'rgba(255,224,184,0.9)' : 'rgba(255,190,165,0.92)' });
    pos5.push({ d, t1, t2, k });
  }
  const c5a = G.txt(g5, CX, CY - 10, '调的五度循环', { size: 36, fill: W, weight: 500, ls: 4 });
  const c5b = G.txt(g5, CX, CY + 32, '15 个宫系统 · 上行升号 下行降号', { size: 22, fill: 'rgba(216,238,240,0.82)', ls: 1 });

  // ============================================================ p6 : three colour blobs + waveform
  const g6 = G.group(board, 'st6');
  function blob6(y, r, color, name, desc, shape) {
    const gg = G.group(g6, '');
    const halo = G.mk(gg, 'circle', { cx: 1240, cy: y, r: r * 3.2, fill: color, opacity: 0.16 });
    const h2 = G.mk(gg, 'circle', { cx: 1240, cy: y, r: r * 1.9, fill: color, opacity: 0.26 });
    const core = G.mk(gg, 'circle', { cx: 1240, cy: y, r, fill: '#f4fffb', opacity: 0.95 });
    const nm = G.txt(gg, 1360, y - 6, name, { size: 32, fill: color, anchor: 'start', ls: 2 });
    const ds = G.txt(gg, 1360, y + 30, desc, { size: 24, fill: 'rgba(216,238,240,0.86)', anchor: 'start', ls: 1 });
    // waveform ribbon
    let dd = '';
    const N = 54;
    for (let i = 0; i <= N; i++) {
      const x = 1530 + (i / N) * 300;
      let v;
      if (shape === 'bright') v = Math.abs(Math.sin(i * 0.55)) * (0.6 + 0.4 * Math.sin(i * 0.17));
      else if (shape === 'soft') v = Math.sin(i * 0.28) * 0.78;
      else v = Math.sin(i * 0.36) * 0.5 + 0.22 * Math.sin(i * 0.9);
      dd += (i ? ' L ' : 'M ') + x.toFixed(1) + ' ' + (y - v * 44).toFixed(1);
    }
    G.mk(gg, 'line', { x1: 1530, y1: y, x2: 1830, y2: y, stroke: 'rgba(159,230,255,0.18)', 'stroke-width': 1.4 }, gg);
    G.mk(gg, 'path', { d: dd, fill: 'none', stroke: color, 'stroke-width': 2.2, opacity: 0.9 });
    return { gg, halo, core };
  }
  const bl6 = [
    blob6(250, 30, W, '宫 · 徵', '明亮 开朗', 'bright'),
    blob6(540, 30, CY, '羽', '柔美 深沉', 'soft'),
    blob6(820, 24, 'rgba(120,160,220,0.9)', '商 · 角', '较少见', 'mid')
  ];

  // ============================================================ p7 : ring collapses into a halo band
  const g7 = G.group(board, 'st7');
  const ell7 = G.ellipsePts(1420, 790, 440, 74, 0, 31, 0, 360);
  const ell7p = G.mk(g7, 'path', { d: G.wavePath(ell7), fill: 'none', stroke: 'rgba(255,224,184,0.5)', 'stroke-width': 2.4 });
  const d7 = G.ellipsePts(1420, 790, 440, 74, 0, 15, 0, 360).map((p, k) => G.dot(g7, p.x, p.y, k === 0 ? 10 : 6, k === 0 ? W : T, 3.6));

  // ============================================================ p8 : fade for next chapter
  const g8 = G.group(board, 'st8');
  const c8 = { x: 1430, y: 620 };
  G.ring(g8, c8.x, c8.y, 300, 'rgba(127,227,208,0.22)', 2.4, '6 12');
  const d8 = G.circlePts(c8.x, c8.y, 300, 12, -90).map((p, k) => G.dot(g8, p.x, p.y, 6, k % 2 ? T : C, 3.6));
  const t8 = G.txt(g8, c8.x, c8.y - 6, '第六章', { size: 30, fill: W, ls: 6 });
  const t8b = G.txt(g8, c8.x, c8.y + 38, '大调式 · 小调式', { size: 34, fill: W, ls: 3 });

  // ============================================================ update
  function update(t) {
    deck.update(t);
    stage.camera.position.set(Math.sin(t * 0.05) * 0.3, 6.2 + 0.06 * Math.sin(t * 0.07), 16.5);
    stage.camera.lookAt(0, 0.4, -50);
    sea.update(t, { fade: ss(t, 0, 1.2) });
    stage.finalPass.uniforms.uTime.value = t;
    const p = deck.PG;

    // p1
    {
      const A = L['s01-1'];
      const a = ss(t, 0.05, 0.7) * (1 - ss(t, p.scene_1.end - 0.2, p.scene_1.end + 0.3));
      G.setOp(g1, a);
      ticks1.forEach((d, k) => {
        const ti = 0.4 + k * 0.06;
        G.show(d.g, ss(t, ti, ti + 0.4));
        d.scale(1 + 0.1 * Math.sin(t * 2.0 + k * 0.8));
      });
      berths1.forEach((d, k) => {
        const ti = A.t0 + 0.2 + k * 0.16;
        G.show(d.g, ss(t, ti, ti + 0.4));
      });
      G.show(core1, ss(t, 0.6, 1.2) * 0.8);
    }
    // p2
    {
      const A = L['s02-1'];
      const a = ss(t, p.scene_2.start, p.scene_2.start + 0.45) * (1 - ss(t, p.scene_2.end - 0.2, p.scene_2.end + 0.3));
      G.setOp(g2, a);
      if (a > 0.01) {
        G.show(c2, ss(t, A.t0, A.t0 + 0.5));
        G.show(c2b, ss(t, A.t0 + 1.4, A.t0 + 1.9));
        d2.forEach((d, k) => {
          const ti = A.t0 + 0.2 + k * 0.34;
          const on = ss(t, ti, ti + 0.4);
          G.show(d.g, on); G.show(l2[k], on);
          d.scale(1 + 0.1 * Math.max(0, Math.sin((t - ti) * 2.0)));
        });
      }
    }
    // p3
    {
      const A = L['s03-1'];
      const a = ss(t, p.scene_3.start, p.scene_3.start + 0.45) * (1 - ss(t, p.scene_3.end - 0.2, p.scene_3.end + 0.3));
      G.setOp(g3, a);
      if (a > 0.01) {
        G.show(ca.gg, ss(t, A.t0, A.t0 + 0.5));
        G.show(cb.gg, ss(t, A.t0 + 1.6, A.t0 + 2.1));
      }
    }
    // p4
    {
      const A = L['s04-1'];
      const a = ss(t, p.scene_4.start, p.scene_4.start + 0.45) * (1 - ss(t, p.scene_4.end - 0.2, p.scene_4.end + 0.3));
      G.setOp(g4, a);
      if (a > 0.01) {
        G.show(c4, ss(t, A.t0, A.t0 + 0.6));
        d4.forEach((d, k) => {
          const ti = A.t0 + 0.2 + k * 0.38;
          const on = ss(t, ti, ti + 0.4);
          G.show(d.g, on); G.show(l4[k].t1, on); G.show(l4[k].t2, on);
          d.scale(1 + 0.12 * Math.max(0, Math.sin((t - ti) * 2.0)));
        });
      }
    }
    // p5
    {
      const A = L['s05-1'], B = L['s05-2'], D = L['s05-4'];
      const a = ss(t, p.scene_5.start, p.scene_5.start + 0.45) * (1 - ss(t, p.scene_5.end - 0.2, p.scene_5.end + 0.3));
      G.setOp(g5, a);
      if (a > 0.01) {
        G.show(c5a, ss(t, A.t0, A.t0 + 0.6));
        G.show(c5b, ss(t, A.t0 + 1.2, A.t0 + 1.8));
        pos5.forEach((o) => {
          const k = o.k;
          let ti;
          if (k === 0) ti = A.t0 + 0.15;
          else if (k <= 7) ti = B.t0 + 0.15 + (k - 1) * 0.28;
          else ti = D.t0 + 0.2 + (k - 8) * 0.30;
          const on = ss(t, ti, ti + 0.35);
          G.show(o.d.g, on); G.show(o.t1, on); G.show(o.t2, on);
          o.d.scale(k === 0 ? 1 + 0.1 * Math.sin(t * 2.0) : 1 + 0.12 * Math.max(0, Math.sin((t - ti) * 2.0)));
        });
      }
    }
    // p6
    {
      const A = L['s06-1'], B = L['s06-2'], Cc = L['s06-3'];
      const a = ss(t, p.scene_6.start, p.scene_6.start + 0.45) * (1 - ss(t, p.scene_6.end - 0.2, p.scene_6.end + 0.3));
      G.setOp(g6, a);
      if (a > 0.01) {
        G.show(bl6[0].gg, ss(t, A.t0 + 0.2, A.t0 + 0.7));
        G.show(bl6[1].gg, ss(t, A.t0 + 1.9, A.t0 + 2.4));
        G.show(bl6[2].gg, ss(t, B.t0 + 1.1, B.t0 + 1.6));
        bl6.forEach((b, i) => {
          const s = 1 + 0.06 * Math.sin(t * 1.8 + i * 1.4);
          b.halo.setAttribute('r', (b.core.getAttribute('r') * 3.2 * s).toFixed(1));
        });
      }
    }
    // p7
    {
      const A = L['s07-1'];
      const a = ss(t, p.scene_7.start, p.scene_7.start + 0.45) * (1 - ss(t, p.scene_7.end - 0.2, p.scene_7.end + 0.3));
      G.setOp(g7, a);
      if (a > 0.01) {
        const on = ss(t, A.t0, A.t0 + 0.8);
        G.show(ell7p, on);
        d7.forEach((d, k) => {
          const t1 = A.t0 + 0.1 + k * 0.07;
          G.show(d.g, ss(t, t1, t1 + 0.4));
        });
      }
    }
    // p8
    {
      const A = L['s08-1'];
      const a = ss(t, p.scene_8.start, p.scene_8.start + 0.45) * (1 - ss(t, p.scene_8.end - 0.1, p.scene_8.end + 0.2));
      G.setOp(g8, a);
      if (a > 0.01) {
        G.show(t8, ss(t, A.t0, A.t0 + 0.6));
        G.show(t8b, ss(t, A.t0 + 0.6, A.t0 + 1.2));
        d8.forEach((d, k) => { G.show(d.g, ss(t, A.t0 + 0.1 + k * 0.08, A.t0 + 0.45 + k * 0.08)); });
      }
    }
  }

  return { update };
}
