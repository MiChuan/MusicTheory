// site/ch05a/js/show.js — 第五章上集《五声调式》：晨光碧海 + 五声环 / 五度链 / 同主音调
import { createSea } from '../../shared/sea.js';
import { createDeck, ss, lerp, rad } from '../../shared/deck.js';
import * as G from '../../shared/gfx.js';

const C = G.CORAL, T = G.TEAL, W = G.WARM, CY = G.CYAN, INK = G.INK;

export function createShow(stage, tl, ps, focus) {
  stage.bloom.strength = 0.32;
  stage.bloom.radius = 0.70;
  stage.bloom.threshold = 0.94;
  stage.finalPass.uniforms.uWarm.value = 0.62;
  stage.finalPass.uniforms.uGrain.value = 0.030;
  stage.finalPass.uniforms.uVig.value = 0.36;
  stage.finalPass.uniforms.uScan.value = 0.06;

  const sea = createSea(stage.scene, { variant: 'dawn' });
  sea.setPixelScale(stage.w / 1920);
  window.__sea = sea;

  const deck = createDeck(stage, tl, ps, focus, {
    endAt: (t) => ss(t, deck.L['s08-2'].t0 - 0.4, deck.L['s08-2'].t0 + 0.4)
  });
  const { L } = deck;
  const board = document.getElementById('scenes');

  // ============================================================ p1 : five reefs on an arc
  const g1 = G.group(board, 'st1');
  const arcPts = G.ellipsePts(1400, 620, 340, 150, 0, 5, 200, -220);
  G.mk(g1, 'path', { d: G.wavePath(arcPts), fill: 'none', stroke: 'rgba(127,227,208,0.35)', 'stroke-width': 2, 'stroke-dasharray': '6 12' });
  const reefs1 = arcPts.map((p, i) => G.dot(g1, p.x, p.y, i === 0 ? 15 : 10, i === 0 ? W : T, 4.4));

  // ============================================================ p2 : circle of fifths -> five-note scale
  const g2 = G.group(board, 'st2');
  const fifths = [0, 1, 2, 3, 4].map((i) => ({ x: 1056 + i * 78, y: 624 - i * 58 }));
  const chainNames = ['宫', '徵', '商', '羽', '角'];
  const gCha = G.group(g2, 's2_fifths');
  G.mk(gCha, 'path', { d: G.wavePath(fifths), fill: 'none', stroke: 'rgba(255,224,184,0.45)', 'stroke-width': 2.4 });
  const chainDots = fifths.map((p, i) => G.dot(gCha, p.x, p.y, 9, W, 4.0));
  const chainLbl = fifths.map((p, i) => G.txt(gCha, p.x - 26, p.y + 8, chainNames[i], { size: 26, fill: W, anchor: 'end' }));
  G.txt(gCha, 1140, 350, '纯五度 ×5', { size: 22, fill: 'rgba(255,224,184,0.8)', ls: 2 });
  const gSca = G.group(g2, 's2_scale');
  const scaPts = [0, 1, 2, 3, 4].map((i) => ({ x: 1340 + i * 108, y: 612 - i * 26 }));
  G.mk(gSca, 'path', { d: G.wavePath(scaPts), fill: 'none', stroke: 'rgba(127,227,208,0.4)', 'stroke-width': 2.2, 'stroke-dasharray': '5 9' });
  const scaDots = scaPts.map((p, i) => G.dot(gSca, p.x, p.y, i === 0 ? 12 : 9, i === 0 ? W : T, 4.2));
  const scaNames = scaPts.map((p, i) => G.txt(gSca, p.x, p.y + 44, G.JIE[i], { size: 30, fill: i === 0 ? W : INK }));
  const scaSols = scaPts.map((p, i) => G.txt(gSca, p.x, p.y + 78, G.SOLFEGE[i], { size: 22, fill: 'rgba(216,238,240,0.8)' }));

  // ============================================================ p3 : ring of five, 宫—角 major third
  const RING = { cx: 1420, cy: 560, r: 232 };
  const r5 = G.ring5(RING.cx, RING.cy, RING.r);
  const g3 = G.group(board, 'st3');
  const gRing = G.group(g3, 's3_ring');
  G.ring(gRing, RING.cx, RING.cy, RING.r, 'rgba(127,227,208,0.30)', 2.2);
  const dots3 = r5.map((p, i) => G.dot(gRing, p.x, p.y, i === 0 ? 13 : 10, i === 0 ? W : T, 4.4));
  const names3 = r5.map((p, i) => {
    const a = rad(p.a);
    return G.txt(gRing, RING.cx + (RING.r + 56) * Math.cos(a), RING.cy + (RING.r + 56) * Math.sin(a) + 10, G.JIE[i], { size: 30, fill: i === 0 ? W : INK });
  });
  const chordLbls = ['大二', '大二', '小三', '大二', '小三'];
  const mids = [-54, 18, 90, 162, 234];
  const degLbl = mids.map((d, i) => {
    const a = rad(d);
    return G.txt(gRing, RING.cx + RING.r * 0.56 * Math.cos(a), RING.cy + RING.r * 0.56 * Math.sin(a) + 8, chordLbls[i], { size: 23, fill: i === 2 ? C : 'rgba(216,238,240,0.82)' });
  });
  const gBig = G.group(g3, 's3_big3');
  const bigLine = G.growPath(gBig, 'M ' + r5[0].x.toFixed(1) + ' ' + r5[0].y.toFixed(1) + ' L ' + r5[2].x.toFixed(1) + ' ' + r5[2].y.toFixed(1), W, 3.4);
  const bigTxt = G.txt(gBig, RING.cx, RING.cy - 4, '宫 — 角', { size: 28, fill: W, cls: 'rm', ls: 2 });
  const bigTxt2 = G.txt(gBig, RING.cx, RING.cy + 32, '唯一大三度', { size: 24, fill: W, ls: 2 });

  // ============================================================ p4 : five modes cycle on the same ring
  const g4 = G.group(board, 'st4');
  const g4ring = G.group(g4, 's4_five');
  G.ring(g4ring, RING.cx, RING.cy, RING.r, 'rgba(127,227,208,0.26)', 2);
  const d4 = G.ring5(RING.cx, RING.cy, RING.r).map((p, i) => G.dot(g4ring, p.x, p.y, 10, T, 4.2));
  const n4 = G.ring5(RING.cx, RING.cy, RING.r).map((p, i) => {
    const a = rad(p.a);
    return G.txt(g4ring, RING.cx + (RING.r + 56) * Math.cos(a), RING.cy + (RING.r + 56) * Math.sin(a) + 10, G.JIE[i], { size: 30, fill: INK });
  });
  const halo4 = G.ring(g4ring, 0, 0, 44, W, 3.2);
  const modeNames = ['C 宫调式', 'D 商调式', 'E 角调式', 'G 徵调式', 'A 羽调式'];
  const modeTxt = G.txt(g4ring, RING.cx, RING.cy - 4, modeNames[0], { size: 40, fill: W, weight: 500, ls: 3 });
  const modeSub = G.txt(g4ring, RING.cx, RING.cy + 40, '以 C 为宫', { size: 24, fill: 'rgba(216,238,240,0.82)', ls: 2 });
  const r5b = G.ring5(RING.cx, RING.cy, RING.r);

  // ============================================================ p5 : same tonic, five modes (mini rings)
  const g5 = G.group(board, 'st5');
  const g5c = G.group(g5, 's5_same');
  const cStar = G.dot(g5c, 1420, 560, 14, W, 4.6);
  G.txt(g5c, 1420, 560 - 56, '主音 C', { size: 30, fill: W, cls: 'rm', ls: 2 });
  const mini = G.circlePts(1420, 560, 258, 5, -90);
  const miniNames = ['C 宫', 'C 商', 'C 角', 'C 徵', 'C 羽'];
  const minis = mini.map((m, k) => {
    const pts = G.ring5(m.x, m.y, 62);
    const gg = G.group(g5c, '');
    G.ring(gg, m.x, m.y, 62, 'rgba(127,227,208,0.32)', 1.8, '4 6');
    const dd = pts.map((p, i) => G.dot(gg, p.x, p.y, i === 0 ? 7.5 : 5.5, i === 0 ? W : T, 3.8));
    const lb = G.txt(gg, m.x, m.y + 104, miniNames[k], { size: 27, fill: INK, ls: 1 });
    // 主音 sits on the (k+1)-th star of this ring: mark it with a warm ring
    const sp = pts[k];
    const hr = G.ring(gg, sp.x, sp.y, 15, W, 2.6);
    return { gg, dd, lb, hr, sp };
  });

  // ============================================================ p6 : tonic + upper/lower fifth + third
  const g6 = G.group(board, 'st6');
  const g6s = G.group(g6, 's6_support');
  const line6 = [0, 1, 2, 3, 4].map((i) => ({ x: 1248 + i * 132, y: 600 }));
  G.mk(g6s, 'path', { d: G.wavePath(line6), fill: 'none', stroke: 'rgba(127,227,208,0.34)', 'stroke-width': 2, 'stroke-dasharray': '5 9' });
  const d6 = line6.map((p, i) => G.dot(g6s, p.x, p.y, i === 0 ? 13 : 9, i === 0 ? W : T, 4.2));
  const n6 = line6.map((p, i) => G.txt(g6s, p.x, p.y + 44, G.JIE[i], { size: 28, fill: i === 0 ? W : INK }));
  const halo6 = G.ring(g6s, line6[0].x, line6[0].y, 34, W, 3);
  const halo6b = G.ring(g6s, line6[0].x, line6[0].y, 52, W, 2);
  const arcUp = G.growPath(g6s, G.quadPath(line6[0].x, line6[0].y - 16, (line6[0].x + line6[3].x) / 2, 420, line6[3].x, line6[3].y - 16), W, 2.8);
  const upTxt = G.txt(g6s, (line6[0].x + line6[3].x) / 2, 470, '上五度 · 徵', { size: 26, fill: W, ls: 2 });
  const ghost6 = G.dot(g6s, 1096, 676, 9, W, 3.8);
  const arcDn = G.growPath(g6s, G.quadPath(line6[0].x, line6[0].y + 16, 1130, 760, 1096, 686), W, 2.6);
  const dnTxt = G.txt(g6s, 1122, 806, '下五度 · 徵（低八度）', { size: 24, fill: W, ls: 1 });
  const stepTxt = G.txt(g6s, (line6[2].x + line6[3].x) / 2, 676, '小三度也是级进', { size: 23, fill: C, ls: 1 });

  // ============================================================ p7 : recap wave
  const g7 = G.group(board, 'st7');
  const w7 = [0, 1, 2, 3, 4].map((i) => ({ x: 330 + i * 320, y: 800 + [8, -14, 8, -16, 6][i] }));
  G.mk(g7, 'path', { d: G.wavePath(w7), fill: 'none', stroke: 'rgba(127,227,208,0.5)', 'stroke-width': 2.6 });
  const d7 = w7.map((p, i) => G.dot(g7, p.x, p.y, i === 0 ? 12 : 9, i === 0 ? W : T, 4.2));
  const n7 = w7.map((p, i) => G.txt(g7, p.x, p.y + 46, G.JIE[i], { size: 30, fill: i === 0 ? W : INK }));
  const s7 = w7.map((p, i) => G.txt(g7, p.x, p.y - 34, G.SOLFEGE[i], { size: 22, fill: 'rgba(216,238,240,0.72)' }));

  // ============================================================ p8 : seven dots next episode (two new reefs)
  const g8 = G.group(board, 'st8');
  const w8 = [];
  for (let i = 0; i < 7; i++) w8.push({ x: 236 + i * 236, y: 796 + [8, -12, 8, 2, -10, 6, -4][i] });
  G.mk(g8, 'path', { d: G.wavePath(w8), fill: 'none', stroke: 'rgba(127,227,208,0.4)', 'stroke-width': 2.4 });
  const order8 = ['宫', '商', '角', '清角', '徵', '羽', '变宫'];
  const d8 = w8.map((p, i) => G.dot(g8, p.x, p.y, i === 0 ? 11 : 9, (i === 3 || i === 6) ? C : (i === 0 ? W : T), 4.2));
  const n8 = w8.map((p, i) => G.txt(g8, p.x, p.y + 46, order8[i], { size: 28, fill: (i === 3 || i === 6) ? C : (i === 0 ? W : INK) }));

  // ============================================================ update
  function update(t) {
    deck.update(t);
    stage.camera.position.set(Math.sin(t * 0.05) * 0.3, 5.6 + 0.08 * Math.sin(t * 0.07), 15.0);
    stage.camera.lookAt(0, 1.0, -45);
    sea.update(t, { fade: ss(t, 0, 1.2) });
    stage.finalPass.uniforms.uTime.value = t;

    const p = deck.PG;
    // ---- p1
    {
      const A = L['s01-1'];
      const a = ss(t, 0.05, 0.7) * (1 - ss(t, p.scene_1.end - 0.2, p.scene_1.end + 0.3));
      G.setOp(g1, a);
      reefs1.forEach((d, i) => {
        G.show(d.g, ss(t, 0.5 + i * 0.22, 1.1 + i * 0.22));
        d.scale(1 + 0.08 * Math.sin(t * 1.8 + i * 1.2));
      });
    }
    // ---- p2
    {
      const A = L['s02-1'], Cc = L['s02-3'];
      const a = ss(t, p.scene_2.start, p.scene_2.start + 0.45) * (1 - ss(t, p.scene_2.end - 0.2, p.scene_2.end + 0.3));
      G.setOp(g2, a);
      if (a > 0.01) {
        chainDots.forEach((d, i) => {
          const ti = A.t0 + 0.35 + i * 0.42;
          G.show(d.g, ss(t, ti, ti + 0.34));
          G.show(chainLbl[i], ss(t, ti, ti + 0.34));
        });
        scaDots.forEach((d, i) => {
          const ti = Cc.t0 + 0.25 + i * 0.2;
          G.show(d.g, ss(t, ti, ti + 0.3));
          G.show(scaNames[i], ss(t, ti, ti + 0.3));
          G.show(scaSols[i], ss(t, ti + 0.1, ti + 0.4));
        });
      }
    }
    // ---- p3
    {
      const A = L['s03-1'], Dd = L['s03-3'];
      const a = ss(t, p.scene_3.start, p.scene_3.start + 0.45) * (1 - ss(t, p.scene_3.end - 0.2, p.scene_3.end + 0.3));
      G.setOp(g3, a);
      if (a > 0.01) {
        dots3.forEach((d, i) => {
          const ti = A.t0 + 0.25 + i * 0.22;
          const on = ss(t, ti, ti + 0.32);
          G.show(d.g, on); G.show(names3[i], on);
        });
        degLbl.forEach((l, i) => {
          const ti = A.t0 + 1.2 + i * 0.2;
          G.show(l, ss(t, ti, ti + 0.4));
        });
        const gp = ss(t, Dd.t0 + 0.25, Dd.t0 + 1.05);
        G.grow(bigLine, gp);
        bigLine.style.opacity = gp > 0 ? '0.95' : '0';
        G.show(bigTxt, ss(t, Dd.t0 + 0.9, Dd.t0 + 1.35));
        G.show(bigTxt2, ss(t, Dd.t0 + 1.05, Dd.t0 + 1.5));
      }
    }
    // ---- p4
    {
      const A = L['s04-1'];
      const a = ss(t, p.scene_4.start, p.scene_4.start + 0.45) * (1 - ss(t, p.scene_4.end - 0.2, p.scene_4.end + 0.3));
      G.setOp(g4, a);
      if (a > 0.01) {
        const on0 = ss(t, A.t0 + 0.2, A.t0 + 0.7);
        d4.forEach((d, i) => { G.show(d.g, on0); G.show(n4[i], on0); });
        const el = Math.max(0, t - (A.t0 + 0.5));
        const idx = Math.min(4, Math.floor(el / 1.35));
        modeTxt.textContent = modeNames[idx];
        modeTxt.setAttribute('fill', idx === 0 ? W : INK);
        G.show(modeTxt, on0); G.show(modeSub, on0);
        const mp = r5b[idx];
        halo4.setAttribute('cx', mp.x);
        halo4.setAttribute('cy', mp.y);
        halo4.setAttribute('r', (42 + 6 * Math.sin(t * 3.0)).toFixed(1));
        G.show(halo4, on0);
        d4.forEach((d, i) => d.scale(i === idx ? 1.28 : 1));
      }
    }
    // ---- p5
    {
      const A = L['s05-1'];
      const a = ss(t, p.scene_5.start, p.scene_5.start + 0.45) * (1 - ss(t, p.scene_5.end - 0.2, p.scene_5.end + 0.3));
      G.setOp(g5, a);
      if (a > 0.01) {
        G.show(cStar.g, ss(t, A.t0 + 0.1, A.t0 + 0.6));
        cStar.scale(1 + 0.07 * Math.sin(t * 2.0));
        minis.forEach((m, k) => {
          const ti = A.t0 + 0.5 + k * 0.5;
          G.show(m.gg, ss(t, ti, ti + 0.45));
          G.show(m.hr, ss(t, ti + 0.3, ti + 0.65));
        });
      }
    }
    // ---- p6
    {
      const A = L['s06-1'];
      const a = ss(t, p.scene_6.start, p.scene_6.start + 0.45) * (1 - ss(t, p.scene_6.end - 0.2, p.scene_6.end + 0.3));
      G.setOp(g6, a);
      if (a > 0.01) {
        const on = ss(t, A.t0 + 0.1, A.t0 + 0.6);
        d6.forEach((d, i) => { G.show(d.g, on); G.show(n6[i], on); });
        halo6.setAttribute('r', (34 + 4 * Math.sin(t * 2.4)).toFixed(1));
        G.show(halo6, on); G.show(halo6b, on * 0.5);
        const p1 = ss(t, A.t0 + 0.9, A.t0 + 1.6);
        G.grow(arcUp, p1);
        arcUp.style.opacity = p1 > 0 ? '0.95' : '0';
        G.show(upTxt, ss(t, A.t0 + 1.3, A.t0 + 1.75));
        G.show(ghost6.g, ss(t, A.t0 + 1.9, A.t0 + 2.3));
        const p2 = ss(t, A.t0 + 2.0, A.t0 + 2.7);
        G.grow(arcDn, p2);
        arcDn.style.opacity = p2 > 0 ? '0.95' : '0';
        G.show(dnTxt, ss(t, A.t0 + 2.4, A.t0 + 2.85));
        G.show(stepTxt, ss(t, A.t0 + 4.2, A.t0 + 4.7));
      }
    }
    // ---- p7
    {
      const A = L['s07-1'];
      const a = ss(t, p.scene_7.start, p.scene_7.start + 0.45) * (1 - ss(t, p.scene_7.end - 0.2, p.scene_7.end + 0.3));
      G.setOp(g7, a);
      if (a > 0.01) {
        d7.forEach((d, i) => {
          const on = ss(t, A.t0 - 0.1 + i * 0.12, A.t0 + 0.3 + i * 0.12);
          G.show(d.g, on); G.show(n7[i], on); G.show(s7[i], on);
          d.scale(i === 0 ? 1 + 0.1 * Math.sin(t * 2.2) : 1);
        });
      }
    }
    // ---- p8
    {
      const A = L['s08-1'];
      const a = ss(t, p.scene_8.start, p.scene_8.start + 0.45) * (1 - ss(t, p.scene_8.end - 0.1, p.scene_8.end + 0.2));
      G.setOp(g8, a);
      if (a > 0.01) {
        d8.forEach((d, i) => {
          const ti = A.t0 + 0.1 + i * 0.16;
          const on = ss(t, ti, ti + 0.34);
          G.show(d.g, on); G.show(n8[i], on);
          if (i === 3 || i === 6) d.scale(1 + 0.14 * Math.sin(t * 2.4 + i));
        });
      }
    }
  }

  return { update };
}
