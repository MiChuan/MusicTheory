// site/ch06a/js/show.js — 第六章上集《大调式与小调式》：山脚晨雾 + 六种形式与音级名称
import { createSnow } from '../../shared/snow.js';
import { createDeck, ss, lerp, rad } from '../../shared/deck.js';
import * as G from '../../shared/gfx.js';
import * as K from '../../shared/snowkit.js';

export function createShow(stage, tl, ps, focus) {
  stage.bloom.strength = 0.30;
  stage.bloom.radius = 0.72;
  stage.bloom.threshold = 0.94;
  stage.finalPass.uniforms.uWarm.value = 0.46;
  stage.finalPass.uniforms.uGrain.value = 0.030;
  stage.finalPass.uniforms.uVig.value = 0.36;
  stage.finalPass.uniforms.uScan.value = 0.05;

  const snow = createSnow(stage.scene, { variant: 'dawn' });
  snow.setPixelScale(stage.w / 1920);
  window.__snow = snow;

  const deck = createDeck(stage, tl, ps, focus, {
    endAt: (t) => ss(t, deck.L['s09-3'].t0 - 0.4, deck.L['s09-3'].t0 + 0.4)
  });
  const { L } = deck;
  const board = document.getElementById('scenes');

  // ============================================================ p1 : two slopes of one mountain
  const g1 = G.group(board, 'st1');
  const gSlope = G.group(g1, 's1_slope');
  G.mk(gSlope, 'path', { d: 'M 1120 880 L 1310 700 L 1470 620 L 1620 450 L 1810 392', fill: 'none', stroke: 'rgba(255,207,143,0.60)', 'stroke-width': 3, 'stroke-linecap': 'round' });
  G.mk(gSlope, 'path', { d: 'M 1120 880 L 1310 700 L 1470 620', fill: 'none', stroke: 'rgba(143,208,255,0.62)', 'stroke-width': 3, 'stroke-linecap': 'round' });
  const s1a = K.tag(gSlope, 1500, 470, '向阳坡 · 大调', K.GOLD, 'start', 28);
  const s1b = K.tag(gSlope, 1170, 820, '背阴坡 · 小调', K.ICE, 'start', 28);

  // ============================================================ p2 : natural major ladder (C)
  const g2 = G.group(board, 'st2');
  const gSteps = G.group(g2, 's2_steps');
  const st2 = K.ladder(gSteps, {
    x0: 1085, y0: 898, rw: 84, rh: 46, rise: 40,
    gaps: ['W', 'W', 'H', 'W', 'W', 'W', 'H'],
    notes: [{ n: 'C', d: 'Ⅰ' }, { n: 'D', d: 'Ⅱ' }, { n: 'E', d: 'Ⅲ' }, { n: 'F', d: 'Ⅳ' }, { n: 'G', d: 'Ⅴ' }, { n: 'A', d: 'Ⅵ' }, { n: 'B', d: 'Ⅶ' }, { n: 'C', d: 'Ⅰ' }]
  });
  const gThird = G.group(g2, 's2_third');
  const thirdArc = K.arc(gThird, st2[0].x, st2[0].y - 14, st2[2].x, st2[2].y - 14, -74, K.GOLD, 3.2);
  const thirdLbl = K.tag(gThird, (st2[0].x + st2[2].x) / 2 - 16, st2[2].y - 86, '大三度', K.GOLD, 'middle', 23);
  const gOct = G.group(g2, 's2_oct');
  const octLbl = K.tag(gOct, st2[7].x + 8, st2[7].y - 56, '高八度主音', K.WARM, 'start', 20);

  // ============================================================ p3 : harmonic major (A♭)
  const g3 = G.group(board, 'st3');
  const st3 = K.ladder(g3, {
    x0: 1085, y0: 898, rw: 84, rh: 46, rise: 40,
    gaps: ['W', 'W', 'H', 'W', 'H', { w: 'A', lab: '增' }, 'H'],
    notes: [{ n: 'C', d: 'Ⅰ' }, { n: 'D', d: 'Ⅱ' }, { n: 'E', d: 'Ⅲ' }, { n: 'F', d: 'Ⅳ' }, { n: 'G', d: 'Ⅴ' },
            { n: 'A♭', d: 'Ⅵ', dy: 20, hl: true, gid: 's3_flat6' }, { n: 'B', d: 'Ⅶ' }, { n: 'C', d: 'Ⅰ' }]
  });
  const gAug = G.group(g3, 's3_aug2');
  const augArc3 = K.arc(gAug, st3[5].x, st3[5].y - 14, st3[6].x, st3[6].y - 14, -62, K.CORAL, 3.0);
  const augLbl3 = K.tag(gAug, st3[5].x - 6, st3[6].y - 66, '增二度', K.CORAL, 'end', 22);

  // ============================================================ p4 : melodic major (up / down pills)
  const g4 = G.group(board, 'st4');
  const up4 = K.pillRow(g4, { id: 's4_up', x: 1112, y: 590, step: 42, r: 19, notes: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'] });
  const up4c = K.tag(up4.g, 1094, 524, '上行 · 同自然大调', K.GOLD, 'start', 22);
  const dn4 = K.pillRow(g4, { id: 's4_down', x: 1112, y: 760, step: 42, r: 19, notes: ['C', 'B♭', 'A♭', 'G', 'F', 'E', 'D', 'C'], hi: [1, 2], color: K.ICE });
  const dn4c = K.tag(dn4.g, 1094, 694, '下行 · 降低 Ⅵ、Ⅶ 级', K.CORAL, 'start', 22);

  // ============================================================ p5 : natural minor ladder (a)
  const g5 = G.group(board, 'st5');
  const gSteps5 = G.group(g5, 's5_steps');
  const st5 = K.ladder(gSteps5, {
    x0: 1085, y0: 898, rw: 84, rh: 46, rise: 40,
    gaps: ['H', 'W', 'W', 'H', 'W', 'W'],
    notes: [{ n: 'A', d: 'Ⅰ' }, { n: 'B', d: 'Ⅱ' }, { n: 'C', d: 'Ⅲ' }, { n: 'D', d: 'Ⅳ' }, { n: 'E', d: 'Ⅴ' }, { n: 'F', d: 'Ⅵ' }, { n: 'G', d: 'Ⅶ' }, { n: 'A', d: 'Ⅰ' }]
  });
  const gThird5 = G.group(g5, 's5_third');
  const third5 = K.arc(gThird5, st5[0].x, st5[0].y - 14, st5[2].x, st5[2].y - 14, -66, K.ICE, 3.0);
  const third5Lbl = K.tag(gThird5, (st5[0].x + st5[2].x) / 2 + 6, st5[2].y - 82, '小三度', K.ICE, 'middle', 22);
  const seven5 = K.tag(gThird5, st5[6].x + 6, st5[7].y - 58, 'Ⅶ—Ⅰ 全音', K.WARM, 'start', 19);

  // ============================================================ p6 : harmonic minor (G♯)
  const g6 = G.group(board, 'st6');
  const st6 = K.ladder(g6, {
    x0: 1085, y0: 898, rw: 84, rh: 46, rise: 40,
    gaps: ['W', 'H', 'W', 'W', 'H', { w: 'A', lab: '增' }, 'H'],
    notes: [{ n: 'A', d: 'Ⅰ' }, { n: 'B', d: 'Ⅱ' }, { n: 'C', d: 'Ⅲ' }, { n: 'D', d: 'Ⅳ' }, { n: 'E', d: 'Ⅴ' }, { n: 'F', d: 'Ⅵ' },
            { n: 'G♯', d: 'Ⅶ', dy: -18, hl: true, gid: 's6_sharp7', tag: '导音' }, { n: 'A', d: 'Ⅰ' }]
  });
  const gAug6 = G.group(g6, 's6_aug2');
  const augArc6 = K.arc(gAug6, st6[5].x, st6[5].y - 14, st6[6].x, st6[6].y - 14, -62, K.CORAL, 3.0);
  const augLbl6 = K.tag(gAug6, st6[5].x + 6, st6[6].y - 70, '增二度', K.CORAL, 'end', 22);

  // ============================================================ p7 : melodic minor (up / down pills)
  const g7 = G.group(board, 'st7');
  const up7 = K.pillRow(g7, { id: 's7_up', x: 1112, y: 590, step: 42, r: 19, notes: ['A', 'B', 'C', 'D', 'E', 'F♯', 'G♯', 'A'], hi: [5, 6], color: K.ICE });
  const up7c = K.tag(up7.g, 1094, 524, '上行 · 升高 Ⅵ、Ⅶ 级', K.CORAL, 'start', 22);
  const dn7 = K.pillRow(g7, { id: 's7_down', x: 1112, y: 760, step: 42, r: 19, notes: ['A', 'G', 'F', 'E', 'D', 'C', 'B', 'A'], color: K.ICE });
  const dn7c = K.tag(dn7.g, 1094, 694, '下行 · 还原', K.ICE, 'start', 22);

  // ============================================================ p8 : names of the seven degrees
  const g8 = G.group(board, 'st8');
  const gRom = G.group(g8, 's8_roman');
  const gLead = G.group(g8, 's8_lead');
  const romans = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ'];
  const names = ['主音', '上主音', '中音', '下属音', '属音', '下中音', '导音'];
  romans.forEach((r, i) => {
    const x = 1108 + i * 112, y = 468;
    G.txt(gRom, x, y, r, { size: 40, fill: i === 0 ? K.GOLD : K.INK, cls: 'rm' });
    G.txt(gRom, x, y + 46, names[i], { size: 23, fill: i === 6 ? K.ICE : K.SUB });
    G.mk(gRom, 'line', { x1: x - 44, y1: y + 68, x2: x + 44, y2: y + 68, stroke: 'rgba(207,225,245,0.25)', 'stroke-width': 1.6 });
  });
  const leadLbl = K.tag(gLead, 1742, 592, '升高半音 = 导音', K.CORAL, 'middle', 21);

  // ============================================================ p9 : six forms recap
  const g9 = G.group(board, 'st9');
  const cols = [
    { cap: '自然大调', y: 560, notes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], hi: [] },
    { cap: '和声大调', y: 560, notes: ['C', 'D', 'E', 'F', 'G', 'A♭', 'B'], hi: [5] },
    { cap: '旋律大调', y: 560, notes: ['C', 'D', 'E', 'F', 'G', 'A♭', 'B♭'], hi: [5, 6] },
    { cap: '自然小调', y: 730, notes: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], hi: [] },
    { cap: '和声小调', y: 730, notes: ['A', 'B', 'C', 'D', 'E', 'F', 'G♯'], hi: [6] },
    { cap: '旋律小调', y: 730, notes: ['A', 'B', 'C', 'D', 'E', 'F♯', 'G♯'], hi: [5, 6] }
  ];
  cols.forEach((c, i) => {
    const cx = 1190 + (i % 3) * 250;
    K.tag(g9, cx, c.y - 46, c.cap, i < 3 ? K.GOLD : K.ICE, 'middle', 20);
    c.notes.forEach((n, j) => {
      const x = cx + (j - 3) * 31;
      const h = c.hi.indexOf(j) >= 0;
      G.mk(g9, 'circle', { cx: x, cy: c.y, r: 15, fill: 'rgba(10,20,36,0.72)', stroke: h ? K.CORAL : 'rgba(207,225,245,0.35)', 'stroke-width': h ? 2.2 : 1.2 });
      G.txt(g9, x, c.y + 5, n, { size: n.length > 1 ? 12 : 14, fill: h ? K.CORAL : K.INK });
    });
  });

  // ============================================================ update
  function update(t) {
    deck.update(t);
    const cam = stage.camera;
    cam.position.set(Math.sin(t * 0.05) * 0.8, 6.6 + Math.sin(t * 0.07) * 0.15, 26.0);
    cam.lookAt(10, 13.5, -120);
    snow.update(t, { fade: ss(t, 0, 1.4) });
    stage.finalPass.uniforms.uTime.value = t;

    const p = deck.PG;
    // ---- p1
    {
      const a = ss(t, 0.05, 0.8) * (1 - ss(t, p.scene_1.end - 0.2, p.scene_1.end + 0.3));
      G.setOp(g1, a);
      G.show(s1a, ss(t, 0.5, 1.0));
      G.show(s1b, ss(t, 1.1, 1.6));
    }
    // ---- p2
    {
      const A = L['s02-1'], Cc = L['s02-3'], Dd = L['s02-4'];
      const a = ss(t, p.scene_2.start, p.scene_2.start + 0.45) * (1 - ss(t, p.scene_2.end - 0.2, p.scene_2.end + 0.3));
      G.setOp(g2, a);
      if (a > 0.01) {
        G.setOp(gSteps, ss(t, A.t0 + 0.1, A.t0 + 0.6));
        const p3 = ss(t, Cc.t0 + 0.15, Cc.t0 + 0.85);
        G.grow(thirdArc, p3);
        thirdArc.style.opacity = p3 > 0 ? '0.95' : '0';
        G.show(thirdLbl, ss(t, Cc.t0 + 0.55, Cc.t0 + 1.0));
        G.setOp(gOct, ss(t, Dd.t0 + 0.1, Dd.t0 + 0.6));
      }
    }
    // ---- p3
    {
      const A = L['s03-1'], Bb = L['s03-2'];
      const a = ss(t, p.scene_3.start, p.scene_3.start + 0.45) * (1 - ss(t, p.scene_3.end - 0.2, p.scene_3.end + 0.3));
      G.setOp(g3, a);
      if (a > 0.01) {
        const p2 = ss(t, A.t0 + 0.15, A.t0 + 0.8);
        G.grow(augArc3, p2);
        augArc3.style.opacity = p2 > 0 ? '0.95' : '0';
        G.show(augLbl3, ss(t, Bb.t0 + 0.1, Bb.t0 + 0.55));
      }
    }
    // ---- p4
    {
      const A = L['s04-1'], Bb = L['s04-2'];
      const a = ss(t, p.scene_4.start, p.scene_4.start + 0.45) * (1 - ss(t, p.scene_4.end - 0.2, p.scene_4.end + 0.3));
      G.setOp(g4, a);
      if (a > 0.01) {
        G.show(up4.g, ss(t, A.t0 + 0.1, A.t0 + 0.6));
        G.show(dn4.g, ss(t, Bb.t0 + 0.1, Bb.t0 + 0.6));
      }
    }
    // ---- p5
    {
      const A = L['s05-1'], Cc = L['s05-3'], Dd = L['s05-4'];
      const a = ss(t, p.scene_5.start, p.scene_5.start + 0.45) * (1 - ss(t, p.scene_5.end - 0.2, p.scene_5.end + 0.3));
      G.setOp(g5, a);
      if (a > 0.01) {
        G.setOp(gSteps5, ss(t, A.t0 + 0.1, A.t0 + 0.6));
        const p3 = ss(t, Cc.t0 + 0.15, Cc.t0 + 0.85);
        G.grow(third5, p3);
        third5.style.opacity = p3 > 0 ? '0.95' : '0';
        G.show(third5Lbl, ss(t, Cc.t0 + 0.55, Cc.t0 + 1.0));
        G.show(seven5, ss(t, Dd.t0 + 0.1, Dd.t0 + 0.55));
      }
    }
    // ---- p6
    {
      const A = L['s06-1'], Cc = L['s06-3'];
      const a = ss(t, p.scene_6.start, p.scene_6.start + 0.45) * (1 - ss(t, p.scene_6.end - 0.2, p.scene_6.end + 0.3));
      G.setOp(g6, a);
      if (a > 0.01) {
        const p2 = ss(t, Cc.t0 + 0.1, Cc.t0 + 0.75);
        G.grow(augArc6, p2);
        augArc6.style.opacity = p2 > 0 ? '0.95' : '0';
        G.show(augLbl6, ss(t, Cc.t0 + 0.35, Cc.t0 + 0.8));
      }
    }
    // ---- p7
    {
      const A = L['s07-1'], Bb = L['s07-2'];
      const a = ss(t, p.scene_7.start, p.scene_7.start + 0.45) * (1 - ss(t, p.scene_7.end - 0.2, p.scene_7.end + 0.3));
      G.setOp(g7, a);
      if (a > 0.01) {
        G.show(up7.g, ss(t, A.t0 + 0.1, A.t0 + 0.6));
        G.show(dn7.g, ss(t, Bb.t0 + 0.1, Bb.t0 + 0.6));
      }
    }
    // ---- p8
    {
      const A = L['s08-1'], Dd = L['s08-4'];
      const a = ss(t, p.scene_8.start, p.scene_8.start + 0.45) * (1 - ss(t, p.scene_8.end - 0.2, p.scene_8.end + 0.3));
      G.setOp(g8, a);
      if (a > 0.01) {
        G.setOp(gRom, ss(t, A.t0 + 0.1, A.t0 + 0.7));
        G.show(leadLbl, ss(t, Dd.t0 + 0.2, Dd.t0 + 0.7));
      }
    }
    // ---- p9
    {
      const a = ss(t, p.scene_9.start, p.scene_9.start + 0.45) * (1 - ss(t, p.scene_9.end - 0.2, p.scene_9.end + 0.3));
      G.setOp(g9, a);
    }
  }

  return { update };
}
