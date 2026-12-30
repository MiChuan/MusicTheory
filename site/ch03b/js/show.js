// Chapter 03 lower episode (ch03b): 记谱法 · 第 5–8 节
// 增长音值的补充记号 / 变音记号 / 省略记号 / 演奏法的记号. 180 s.
import * as THREE from 'three';
import { createOcean } from '../../shared/ocean.js';
import { createUI } from '../../shared/kit.js';
import {
  svgEl, Staff, yOf, clefGlyph, noteGlyph, restGlyph, accGlyph, textAt, slashes, articulation, slur, fermata, arpeggio, glissArrow
} from '../../shared/notation.js';
import { clamp, lerp, smooth, seg, win } from '../../js/util.js';

const W = 1920;
const H = 1080;
const A = '#ffb45c';
const WARM = '#fff1d6';

export function createShow(stage, tl) {
  const { scene, camera, finalPass } = stage;
  const ocean = createOcean(scene);
  const UI = createUI(tl);
  const { L, SG, label, place, card } = UI;
  const $ = (id) => document.getElementById(id);
  const scenes = $('scenes');

  // ------------------------------------------------------------ panel + helpers
  const panel = svgEl('g', {}, scenes);
  svgEl('rect', { x: 64, y: 200, width: 1444, height: 572, rx: 20, fill: 'rgba(6,20,26,0.66)', stroke: 'rgba(255,180,92,0.30)', 'stroke-width': 1.6 }, panel);
  svgEl('line', { x1: 100, y1: 201.2, x2: 1472, y2: 201.2, stroke: 'rgba(255,220,170,0.32)', 'stroke-width': 1 }, panel);
  svgEl('rect', { x: 64, y: 200, width: 12, height: 572, rx: 4, fill: 'rgba(255,180,92,0.55)' }, panel);

  function setOp(el, a) {
    const v = a <= 0.002 ? 0 : a > 1 ? 1 : a;
    if (el.__o === v) return;
    el.__o = v;
    el.style.opacity = v.toFixed(3);
    el.style.display = v === 0 ? 'none' : '';
  }
  function setTf(el, tf) {
    if (el.__tf === tf) return;
    el.__tf = tf;
    el.setAttribute('transform', tf);
  }
  function tfT(el, tx, ty, sc) {
    let s = 'translate(' + tx.toFixed(3) + ',' + ty.toFixed(3) + ')';
    if (sc !== undefined && sc !== 1) s += ' scale(' + sc.toFixed(3) + ')';
    setTf(el, s);
  }
  const w = (t, a, b, f = 0.3) => win(t, a, b, f);
  function barRect(parent, x, y, h, color) {
    return svgEl('rect', { x: x, y: y, width: 0, height: h, rx: 6, fill: color }, parent);
  }
  function setW(el, v) { const s = Math.max(0, v).toFixed(1); if (el.__w !== s) { el.__w = s; el.setAttribute('width', s); } }

  // staff configs
  const S1 = { x: 170, y: 300, gap: 56, width: 22.5 };
  const S2 = { x: 170, y: 330, gap: 56, width: 22.5 };
  const S3 = { x: 170, y: 310, gap: 52, width: 22.5 };
  const S3R = { x: 640, y: 340, gap: 48, width: 16 };
  const S4 = { x: 170, y: 300, gap: 54, width: 22.5 };

  // ============================================================ 01 开场
  const g01 = svgEl('g', {}, scenes);
  const st01 = new Staff(g01, { ...S1, clef: 'G' });
  const oN = st01.note({ x: 4.6, p: 2, dur: 'q' });
  const oSlots = [5.2, 9.0, 12.8, 16.6].map((x) => st01.note({ x, p: 2, dur: 'q' }));
  // marks on the four slots
  const oDot = svgEl('circle', { cx: 5.2 + 1.14, cy: yOf(2) - 0.5, r: 0.17, fill: WARM }, st01.art);
  const oSharp = accGlyph('sharp', WARM);
  oSharp.setAttribute('transform', 'translate(' + (9.0 - 1.5) + ',' + yOf(2) + ') scale(0.95)');
  st01.art.appendChild(oSharp);
  const o8va = svgEl('g', {}, st01.art);
  o8va.appendChild(textAt(12.35, -0.72, '8va', { size: 1.25, italic: true }));
  o8va.appendChild(svgEl('line', { x1: 12.0, x2: 14.2, y1: -0.5, y2: -0.5, stroke: WARM, 'stroke-width': 0.09, 'stroke-dasharray': '0.3 0.22' }));
  o8va.appendChild(svgEl('line', { x1: 14.2, x2: 14.2, y1: -0.5, y2: -0.12, stroke: WARM, 'stroke-width': 0.09 }));
  const oStac = svgEl('circle', { cx: 16.6, cy: yOf(2) + 0.82, r: 0.2, fill: WARM }, st01.art);
  const l01chip = label('下集 · 第 5–8 节', 'tag');
  const l01names = ['附点', '♯ 变音', '8va 移高八度', '断音'].map((s) => label(s, 'cap sm'));
  const l01x = oSlots.map((_, i) => 170 + 56 * [5.2, 9.0, 12.8, 16.6][i]);

  // ============================================================ 02 增长音值
  // --- 02a three kinds
  const g02a = svgEl('g', {}, scenes);
  const st02a = new Staff(g02a, { ...S2, clef: 'G' });
  st02a.note({ x: 4.0, p: 3, dur: 'q' });
  st02a.art.appendChild(svgEl('circle', { cx: 4.0 + 1.14, cy: yOf(3), r: 0.17, fill: A }, st02a.art));
  st02a.note({ x: 8.6, p: 2, dur: 'q' });
  st02a.note({ x: 10.2, p: 2, dur: 'q' });
  st02a.art.appendChild(slur(8.84, 3.66, 9.96, 3.66, 0.5, A));
  st02a.note({ x: 15.0, p: 3, dur: 'q' });
  st02a.art.appendChild(fermata(15.0, -1.32, true, A, 1.15));
  const l02a = ['附点', '延音线', '延长记号'].map((s) => label(s, 'cap'));
  const l02ax = [170 + 56 * 4.0, 170 + 56 * 9.4, 170 + 56 * 15.0];

  // --- 02b single dot
  const g02b = svgEl('g', {}, scenes);
  const st02b = new Staff(g02b, { ...S2, clef: 'G' });
  st02b.note({ x: 4.2, p: 3, dur: 'q' });
  const bDot = svgEl('circle', { cx: 4.2 + 1.15, cy: yOf(3), r: 0.17, fill: A }, st02b.art);
  const bBase = barRect(g02b, 405, 620, 26, 'rgba(255,241,214,0.28)');
  const bExt = barRect(g02b, 405, 620, 26, A);
  setW(bBase, 240);
  const l02bCap = label('附点 = 原时值 + 1/2', 'cap b');
  const l02b1 = label('1', 'val');
  const l02b2 = label('+ 1/2', 'val');
  const l02b3 = label('= 1.5', 'val');

  // --- 02c double dot + rest
  const g02c = svgEl('g', {}, scenes);
  const st02c = new Staff(g02c, { ...S2, clef: 'G' });
  const cNote = st02c.note({ x: 4.2, p: 3, dur: 'q' });
  const cRest = restGlyph({ x: 4.2, dur: 'q', color: A });
  st02c.art.appendChild(cRest);
  const cDot1 = svgEl('circle', { cx: 4.2 + 1.15, cy: yOf(3), r: 0.17, fill: A }, st02c.art);
  const cDot2 = svgEl('circle', { cx: 4.2 + 1.59, cy: yOf(3), r: 0.17, fill: A }, st02c.art);
  const cBase = barRect(g02c, 405, 620, 26, 'rgba(255,241,214,0.28)');
  const cE1 = barRect(g02c, 405, 620, 26, A);
  const cE2 = barRect(g02c, 405, 620, 26, 'rgba(255,220,170,0.75)');
  setW(cBase, 240);
  const l02cCap = label('双附点 = 原时值 + 3/4', 'cap b');
  const l02cRest = label('休止符同样适用', 'chip');
  const l02c1 = label('1', 'val');
  const l02c2 = label('+ 1/2', 'val');
  const l02c3 = label('+ 1/4', 'val');
  const l02c4 = label('= 1.75', 'val');

  // --- 02d tie
  const g02d = svgEl('g', {}, scenes);
  const st02d = new Staff(g02d, { ...S2, clef: 'G' });
  st02d.note({ x: 5.2, p: 2, dur: 'q' });
  st02d.note({ x: 7.0, p: 2, dur: 'q' });
  const dTie = slur(5.44, 3.64, 6.76, 3.64, 0.55, A);
  st02d.art.appendChild(dTie);
  const dBar1 = barRect(g02d, 540, 620, 26, 'rgba(255,241,214,0.34)');
  const dBar2 = barRect(g02d, 680, 620, 26, 'rgba(255,241,214,0.34)');
  setW(dBar1, 140); setW(dBar2, 140);
  const l02dCap = label('同音高 → 一个音 · 时值相加', 'cap b');
  const l02d1 = label('1', 'val');
  const l02d1b = label('1', 'val');
  const l02d2 = label('+ 1 = 2', 'val');

  // --- 02e tie side
  const g02e = svgEl('g', {}, scenes);
  const st02e = new Staff(g02e, { ...S2, clef: 'G' });
  st02e.note({ x: 4.6, p: 2, dur: 'q' });
  st02e.note({ x: 6.4, p: 2, dur: 'q' });
  st02e.art.appendChild(slur(4.86, 3.66, 6.14, 3.66, 0.62, A));
  st02e.note({ x: 11.6, p: 6, dur: 'q' });
  st02e.note({ x: 13.4, p: 6, dur: 'q' });
  st02e.art.appendChild(slur(11.86, yOf(6) - 0.66, 13.14, yOf(6) - 0.66, -0.62, A));
  const l02e1 = label('符干朝上 → 弧线在下', 'cap');
  const l02e2 = label('符干朝下 → 弧线在上', 'cap');
  const l02eCap = label('单声部：延音线写在符干反侧', 'cap b');

  // --- 02f fermata
  const g02f = svgEl('g', {}, scenes);
  const st02f = new Staff(g02f, { ...S2, clef: 'G' });
  st02f.note({ x: 6.0, p: 3, dur: 'q' });
  st02f.art.appendChild(fermata(6.0, -1.3, true, A, 1.25));
  const fBar = barRect(g02f, 506, 620, 26, A);
  const fBarBase = barRect(g02f, 506, 620, 26, 'rgba(255,241,214,0.26)');
  setW(fBarBase, 300);
  const l02fCap = label('延长记号 = 半圆 + 点 · 自由延长', 'cap b');

  // ============================================================ 03 变音记号
  // --- 03a five accidentals
  const g03a = svgEl('g', {}, scenes);
  const kinds = ['sharp', 'flat', 'dsharp', 'dflat', 'natural'];
  const accNames = ['升记号 ♯', '降记号 ♭', '重升记号 ×', '重降记号 ♭♭', '还原记号 ♮'];
  const accEff = ['+1 半音', '−1 半音', '+2 半音 = 全音', '−2 半音 = 全音', '还原'];
  const accGroups = kinds.map((k, i) => {
    const g = svgEl('g', {}, g03a);
    g.appendChild(accGlyph(k, WARM));
    g.setAttribute('transform', 'translate(' + (350 + i * 240) + ',430) scale(82)');
    return g;
  });
  const l03aNames = accNames.map((s) => label(s, 'cap'));
  const l03aEff = accEff.map((s) => label(s, 'val'));

  // --- 03b-d ruler + staff
  const g03r = svgEl('g', {}, scenes);
  const RX = 236, RW = 268, RH = 28, RY0 = 636;
  const ROWS = ['C', '♯C / ♭D', 'D', '♯D / ♭E', 'E', 'F', '♯F / ♭G', 'G', '♯G / ♭A', 'A', '♯A / ♭B', 'B', 'C′'];
  ROWS.forEach((nm, i) => {
    const cy = RY0 - i * RH;
    svgEl('rect', { x: RX, y: cy - 11, width: RW, height: 22, rx: 5, fill: i % 2 ? 'rgba(255,241,214,0.055)' : 'rgba(255,241,214,0.10)' }, g03r);
    svgEl('text', { x: RX + 14, y: cy + 7, 'font-size': 20.5, fill: 'rgba(255,240,218,0.94)', 'font-family': "Consolas, 'Times New Roman', serif" }, g03r).textContent = nm;
  });
  const marker = svgEl('g', {}, g03r);
  svgEl('rect', { x: RX - 7, y: -13, width: RW + 14, height: 26, rx: 7, fill: 'rgba(255,180,92,0.20)', stroke: A, 'stroke-width': 1.8 }, marker);
  const lRulerCap = label('半音格', 'cap sm');
  const st03r = new Staff(g03r, { ...S3R, clef: 'G' });
  const rn = {
    nat: st03r.note({ x: 5.2, p: 6, dur: 'q' }),
    sharp: st03r.note({ x: 5.2, p: 6, dur: 'q', acc: 'sharp' }),
    flat: st03r.note({ x: 5.2, p: 6, dur: 'q', acc: 'flat' }),
    dsharp: st03r.note({ x: 5.2, p: 6, dur: 'q', acc: 'dsharp' }),
    dflat: st03r.note({ x: 5.2, p: 6, dur: 'q', acc: 'dflat' })
  };
  const rRead = {
    base: label('d²　基准', 'cap b'),
    sharp: label('♯d² · 升高半音（+1）', 'cap b'),
    flat: label('♭d² · 降低半音（−1）', 'cap b'),
    dsharp: label('×d² · 升高全音（+2）', 'cap b'),
    dflat: label('♭♭d² · 降低全音（−2）', 'cap b'),
    nat: label('♮d² · 还原（回到 d²）', 'cap b')
  };
  // keyframes: [time, row]
  let rulerKeys = [];
  const l03rCap = label('', 'chip');

  // --- 03e key signature
  const g03e = svgEl('g', {}, scenes);
  const st03e = new Staff(g03e, { ...S3, clef: 'G' });
  const SHARP_POS = [[8, 1.85], [5, 2.45], [9, 3.05], [6, 3.65], [3, 4.25]];
  const sigSharps = SHARP_POS.map(([p, x]) => {
    const g = svgEl('g', {}, st03e.art);
    g.appendChild(accGlyph('sharp', A));
    g.setAttribute('transform', 'translate(' + x + ',' + yOf(p) + ') scale(0.92)');
    return g;
  });
  st03e.barline(15.2, 0.09);
  const kNotes = [
    st03e.note({ x: 7.0, p: 8, dur: 'q' }),
    st03e.note({ x: 9.4, p: 5, dur: 'q' }),
    st03e.note({ x: 11.8, p: 9, dur: 'q' }),
    st03e.note({ x: 17.2, p: 8, dur: 'q', color: A })
  ];
  const l03eCap = label('调号：谱号之后 · 对后面的同名音都有效', 'cap b');
  const l03e2 = label('越过小节线仍有效', 'cap sm');

  // --- 03f accidental in a bar
  const g03f = svgEl('g', {}, scenes);
  const st03f = new Staff(g03f, { ...S3, clef: 'G' });
  st03f.barline(8.6, 0.09);
  st03f.barline(15.6, 0.09);
  const fN1 = st03f.note({ x: 2.9, p: 2, dur: 'q' });
  const fN2 = st03f.note({ x: 5.0, p: 2, dur: 'q', acc: 'sharp', color: A });
  const fN3 = st03f.note({ x: 7.1, p: 2, dur: 'q', color: A });
  const fN4 = st03f.note({ x: 10.4, p: 2, dur: 'q' });
  const l03f1 = label('♯ 临时记号：本小节 · 同高度有效', 'cap');
  const l03f2 = label('越过小节线 → 复位', 'cap sm');

  // ============================================================ 04 省略记号
  // --- 04a long phrase + five tags
  const g04a = svgEl('g', {}, scenes);
  const st04a = new Staff(g04a, { ...S4, clef: 'G' });
  const pSeq = [2, 3, 4, 3, 2, 3, 4, 2, 3, 2];
  pSeq.forEach((p, i) => st04a.note({ x: 3.0 + i * 1.62, p, dur: 'q' }));
  const l04aTags = ['移高八度 8va', '重复八度 8', '长休止', '震音', '反复'].map((s) => label(s, 'tag'));

  // --- 04b 8va / 8vb
  const S4B = { x: 170, y: 320, gap: 52, width: 22.5 };
  const g04b = svgEl('g', {}, scenes);
  const st04b = new Staff(g04b, { ...S4B, clef: 'G' });
  const bX = [6.0, 7.7, 9.4];
  bX.forEach((x) => st04b.note({ x, p: 2, dur: 'q' }));
  const g8va = svgEl('g', {}, st04b.art);
  g8va.appendChild(textAt(4.85, -1.34, '8va', { size: 1.28, italic: true, fill: A }));
  g8va.appendChild(svgEl('line', { x1: 5.95, x2: 10.15, y1: -0.95, y2: -0.95, stroke: A, 'stroke-width': 0.09, 'stroke-dasharray': '0.3 0.22' }));
  g8va.appendChild(svgEl('line', { x1: 10.15, x2: 10.15, y1: -0.95, y2: -0.5, stroke: A, 'stroke-width': 0.09 }));
  const g8vb = svgEl('g', {}, st04b.art);
  g8vb.appendChild(textAt(4.85, 5.44, '8vb', { size: 1.28, italic: true, fill: A }));
  g8vb.appendChild(svgEl('line', { x1: 5.95, x2: 10.15, y1: 5.02, y2: 5.02, stroke: A, 'stroke-width': 0.09, 'stroke-dasharray': '0.3 0.22' }));
  g8vb.appendChild(svgEl('line', { x1: 10.15, x2: 10.15, y1: 5.02, y2: 4.58, stroke: A, 'stroke-width': 0.09 }));
  const l04b1 = label('移高八度：8va 在上方 · 虚线内全部移高', 'cap b');
  const l04b2 = label('移低八度：8vb 在下方 · 虚线内全部移低', 'cap b');

  // --- 04c repeated octave
  const S4C = { x: 170, y: 330, gap: 52, width: 22.5 };
  const g04c = svgEl('g', {}, scenes);
  const st04c = new Staff(g04c, { ...S4C, clef: 'G' });
  st04c.note({ x: 6.6, p: 2, dur: 'q' });
  const c8up = svgEl('g', {}, st04c.art);
  c8up.appendChild(textAt(6.32, -0.62, '8', { size: 1.35, italic: true, fill: A, weight: 600 }));
  c8up.appendChild(noteGlyph({ x: 8.4, p: 9, dur: 'q', color: A }));
  const c8dn = svgEl('g', {}, st04c.art);
  c8dn.appendChild(textAt(6.32, 7.06, '8', { size: 1.35, italic: true, fill: A, weight: 600 }));
  c8dn.appendChild(noteGlyph({ x: 8.4, p: -5, dur: 'q', color: A }));
  const l04c1 = label('8 在音符上方 → 高八度重复', 'cap b');
  const l04c2 = label('8 在音符下方 → 低八度重复', 'cap b');

  // --- 04d long rest
  const g04d = svgEl('g', {}, scenes);
  const st04d = new Staff(g04d, { ...S4, clef: 'G' });
  st04d.art.appendChild(svgEl('rect', { x: 7.0, y: 1.72, width: 2.4, height: 0.56, rx: 0.06, fill: WARM }, st04d.art));
  st04d.art.appendChild(textAt(8.2, 1.38, '3', { size: 1.7, italic: true, weight: 600 }));
  const l04dCap = label('长休止：第三线粗横块 + 小节数', 'cap b');
  const l04d2 = label('休止 3 小节', 'chip');

  // --- 04e tremolo
  const g04e = svgEl('g', {}, scenes);
  const st04e = new Staff(g04e, { ...S4, clef: 'G' });
  [4.6, 9.2, 13.8].forEach((x, i) => {
    st04e.note({ x, p: 3, dur: 'q', up: true });
    st04e.art.appendChild(slashes(x + 0.56, 0.7, i + 1, 1.15, 0.36, A, 0.17));
  });
  const l04eCap = label('震音：斜线数 ＝ 符尾数', 'cap b');
  const l04e = ['1 条 → 八分', '2 条 → 十六分', '3 条 → 三十二分'].map((s) => label(s, 'cap'));

  // --- 04f repeats (3 phases)
  const g04f = svgEl('g', {}, scenes);
  // phase 1: pattern repeat
  const f1 = svgEl('g', {}, g04f);
  const stf1 = new Staff(f1, { ...S4, clef: 'G' });
  [4.6, 5.8, 7.0].forEach((x) => stf1.note({ x, p: 3, dur: 'q' }));
  stf1.art.appendChild(slashes(5.8, 2.06, 3, 1.3, 0.34, A, 0.17));
  const l04f1 = label('音型重复：斜线 · 数目与符尾相同', 'cap');
  // phase 2: bar repeat
  const f2 = svgEl('g', {}, g04f);
  const stf2 = new Staff(f2, { ...S4, clef: 'G' });
  stf2.barline(4.4, 0.09); stf2.barline(8.6, 0.09); stf2.barline(12.8, 0.09);
  [5.4, 6.4, 7.4, 9.6, 10.6, 11.6].forEach((x) => stf2.note({ x, p: 2, dur: 'q' }));
  stf2.art.appendChild(svgEl('circle', { cx: 8.6, cy: 1.58, r: 0.13, fill: A }, stf2.art));
  stf2.art.appendChild(svgEl('circle', { cx: 8.6, cy: 2.42, r: 0.13, fill: A }, stf2.art));
  stf2.art.appendChild(svgEl('line', { x1: 8.44, y1: 2.82, x2: 8.76, y2: 1.18, stroke: A, 'stroke-width': 0.16 }, stf2.art));
  const l04f2 = label('小节重复：点 + 斜线 · 前两小节再奏一次', 'cap');
  // phase 3: section repeat
  const f3 = svgEl('g', {}, g04f);
  const stf3 = new Staff(f3, { ...S4, clef: 'G' });
  [6.4, 7.8, 9.2, 10.6].forEach((x, i) => stf3.note({ x, p: [2, 3, 4, 2][i], dur: 'q' }));
  [5.72, 5.96, 11.32, 11.56].forEach((x) => stf3.barline(x, 0.1));
  [[6.2, 1.58], [6.2, 2.42], [11.08, 1.58], [11.08, 2.42]].forEach(([x, y]) => stf3.art.appendChild(svgEl('circle', { cx: x, cy: y, r: 0.13, fill: A }, stf3.art)));
  const l04f3 = label('整段反复：‖:　:‖ · 记号以内重复', 'cap');

  // --- 04g squeeze
  const g04g = svgEl('g', {}, scenes);
  const st04g = new Staff(g04g, { ...S4, clef: 'G' });
  for (let b = 0; b < 8; b++) {
    st04g.barline(2.6 + b * 1.9, 0.07);
    st04g.note({ x: 3.2 + b * 1.9, p: [2, 3, 4, 3][b % 4], dur: 'q' });
  }
  const l04g = label('省纸 · 读谱更快', 'big');

  // ============================================================ 05 演奏法
  const S5 = { x: 170, y: 330, gap: 56, width: 22.5 };
  const g05a = svgEl('g', {}, scenes);
  const st05a = new Staff(g05a, { ...S5, clef: 'G' });
  st05a.note({ x: 3.0, p: 2, dur: 'q' }); st05a.note({ x: 4.7, p: 3, dur: 'q' });
  st05a.art.appendChild(slur(3.3, yOf(2) - 0.72, 4.4, yOf(3) - 0.72, -0.42, A));
  st05a.note({ x: 6.8, p: 3, dur: 'q' });
  st05a.art.appendChild(articulation('staccato', 6.8, yOf(3) + 0.82, A));
  st05a.note({ x: 9.2, p: 3, dur: 'q' });
  st05a.art.appendChild(articulation('tenuto', 9.2, yOf(3) + 0.9, A));
  st05a.note({ x: 12.0, p: 2, dur: 'q' }); st05a.note({ x: 13.8, p: 5, dur: 'q' });
  st05a.art.appendChild(glissArrow(12.42, 2.2, 13.45, 1.52, A));
  [0, 2, 4].forEach((p) => st05a.note({ x: 16.6, p, dur: 'q', stem: false }));
  st05a.art.appendChild(arpeggio(15.92, 0.2, 3.8, A));
  const l05a = ['连音', '断音', '保持音', '滑音', '琶音'].map((s) => label(s, 'cap'));
  const l05ax = [170 + 56 * 3.9, 170 + 56 * 6.8, 170 + 56 * 9.2, 170 + 56 * 12.9, 170 + 56 * 16.6];

  // 05b slur vs staccato
  const g05b = svgEl('g', {}, scenes);
  const st05b = new Staff(g05b, { ...S5, clef: 'G' });
  st05b.note({ x: 4.0, p: 2, dur: 'q' }); st05b.note({ x: 6.0, p: 4, dur: 'q' });
  st05b.art.appendChild(slur(4.3, yOf(2) - 0.72, 5.7, yOf(4) - 0.72, -0.5, A));
  st05b.note({ x: 11.4, p: 3, dur: 'q' }); st05b.note({ x: 13.0, p: 3, dur: 'q' });
  st05b.art.appendChild(articulation('staccato', 11.4, yOf(3) + 0.84, A));
  st05b.art.appendChild(articulation('staccato', 13.0, yOf(3) + 0.84, A));
  const l05b1 = label('连音：不同音高，奏得连贯', 'cap');
  const l05b2 = label('断音：短促、断开', 'cap');

  // 05c staccato three kinds
  const g05c = svgEl('g', {}, scenes);
  const st05c = new Staff(g05c, { ...S5, clef: 'G' });
  st05c.note({ x: 4.2, p: 3, dur: 'q' });
  st05c.art.appendChild(articulation('staccato', 4.2, yOf(3) + 0.84, A));
  st05c.note({ x: 8.4, p: 3, dur: 'q' });
  st05c.art.appendChild(articulation('wedge', 8.4, yOf(3) + 0.98, A));
  st05c.note({ x: 12.2, p: 3, dur: 'q' }); st05c.note({ x: 13.6, p: 3, dur: 'q' });
  st05c.art.appendChild(articulation('staccato', 12.2, yOf(3) + 0.84, A));
  st05c.art.appendChild(articulation('staccato', 13.6, yOf(3) + 0.84, A));
  st05c.art.appendChild(slur(12.46, yOf(3) - 0.66, 13.34, yOf(3) - 0.66, -0.45, A));
  const l05c = ['圆点：短促', '倒三角：更短', '圆点 + 弧线：半连'].map((s) => label(s, 'cap'));
  const l05cx = [170 + 56 * 4.2, 170 + 56 * 8.4, 170 + 56 * 12.9];

  // 05d tenuto two kinds
  const g05d = svgEl('g', {}, scenes);
  const st05d = new Staff(g05d, { ...S5, clef: 'G' });
  st05d.note({ x: 5.0, p: 3, dur: 'q' });
  st05d.art.appendChild(articulation('tenuto', 5.0, yOf(3) + 0.92, A));
  st05d.note({ x: 11.2, p: 3, dur: 'q' });
  st05d.art.appendChild(articulation('tenuto', 11.2, yOf(3) + 0.95, A));
  st05d.art.appendChild(svgEl('circle', { cx: 11.2, cy: yOf(3) + 1.52, r: 0.2, fill: A }, st05d.art));
  const l05d1 = label('短横：稍强奏，奏满时值', 'cap');
  const l05d2 = label('短横 + 圆点：各音稍分离', 'cap');

  // 05e arpeggio & gliss
  const g05e = svgEl('g', {}, scenes);
  const st05e = new Staff(g05e, { ...S5, clef: 'G' });
  [0, 2, 4].forEach((p) => st05e.note({ x: 6.2, p, dur: 'q', stem: false }));
  st05e.art.appendChild(arpeggio(5.5, 0.2, 3.8, A));
  st05e.note({ x: 11.6, p: 0, dur: 'q' });
  st05e.note({ x: 15.4, p: 6, dur: 'q' });
  st05e.art.appendChild(glissArrow(12.0, 3.1, 15.0, 0.62, A));
  const l05e1 = label('琶音：由下而上快速弹出', 'cap');
  const l05e2 = label('滑音：曲线加箭头，由一音滑向另一音', 'cap');

  // ------------------------------------------------------------ gulls
  const birdsSvg = $('birds');
  const gulls = [];
  for (let i = 0; i < 5; i++) {
    const g = svgEl('g', { stroke: '#ffd6a8', 'stroke-width': 2.6, fill: 'none', 'stroke-linecap': 'round' }, birdsSvg);
    svgEl('path', { d: 'M -24 5 Q -12 -10 0 0 Q 12 -10 24 5' }, g);
    gulls.push({ g, x0: 240 + i * 330, y0: 90 + (i % 3) * 42, s: 0.55 + (i % 2) * 0.22, sp: 14 + i * 5, ph: i * 1.3 });
  }

  // hide every scene layer until an updater switches it on
  Array.from(scenes.children).forEach((el) => { el.style.opacity = '0'; el.style.display = 'none'; });
  // hide sub-layers that start hidden
  [cRest, cDot1, cDot2, cE1, cE2, bExt, bDot, dTie, c8up, c8dn, g8va, g8vb, f1, f2, f3].forEach((el) => { el.style.opacity = '0'; });

  // camera keys
  const CAM = [
    [0, 0.0, 3.2, 15.0, 0, 0.0, -5],
    [30, -0.4, 3.15, 14.9, -0.2, 0.0, -5],
    [60, 0.4, 3.25, 15.0, 0.2, 0.0, -5],
    [90, -0.3, 3.15, 14.9, -0.15, 0.0, -5],
    [120, 0.35, 3.25, 15.0, 0.2, 0.0, -5],
    [150, -0.3, 3.2, 15.0, -0.15, 0.0, -5],
    [172, 0.0, 3.35, 15.4, 0.0, 0.06, -5],
    [180, 0.0, 3.8, 17.4, 0.0, 0.5, -5]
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

  // ============================================================ updaters
  function upd01(t) {
    const A1 = L.s01a, B1 = L.s01b, s1 = SG['01'];
    const on = w(t, 0.25, s1.t1 + 0.15, 0.45);
    setOp(g01, on);
    if (on > 0) {
      setOp(oN, smooth(seg(t, 0.5, 1.0)) * (1 - smooth(seg(t, B1.t0 - 0.3, B1.t0 + 0.2))));
      const slotOn = smooth(seg(t, B1.t0 - 0.1, B1.t0 + 0.5));
      oSlots.forEach((n, i) => setOp(n, slotOn * smooth(seg(t, B1.t0 + 0.15 + i * 0.2, B1.t0 + 0.5 + i * 0.2))));
      const marks = B1.t0 + 0.75;
      setOp(oDot, smooth(seg(t, marks, marks + 0.3)));
      setOp(oSharp, smooth(seg(t, marks + 0.35, marks + 0.65)));
      setOp(o8va, smooth(seg(t, marks + 0.7, marks + 1.0)));
      setOp(oStac, smooth(seg(t, marks + 1.05, marks + 1.35)));
    }
    place(l01chip, 300, 234, on > 0 ? smooth(seg(t, 0.4, 0.9)) * (1 - smooth(seg(t, B1.t0 - 0.2, B1.t0 + 0.3))) : 0);
    l01names.forEach((el, i) => place(el, l01x[i], 606, on > 0 && t > B1.t0 ? smooth(seg(t, B1.t0 + 0.9 + i * 0.3, B1.t0 + 1.2 + i * 0.3)) : 0));
  }

  function upd02(t) {
    const A2 = L.s02a, B2 = L.s02b, C2 = L.s02c, D2 = L.s02d, E2 = L.s02e, F2 = L.s02f, s2 = SG['02'];

    // 02a
    const onA = w(t, A2.t0 - 0.2, B2.t0 - 0.12, 0.4);
    setOp(g02a, onA);
    l02a.forEach((el, i) => place(el, l02ax[i], 612, onA > 0 ? smooth(seg(t, A2.t0 + 0.5 + i * 0.6, A2.t0 + 0.9 + i * 0.6)) : 0));

    // 02b single dot
    const onB = w(t, B2.t0 - 0.15, C2.t0 - 0.12, 0.4);
    setOp(g02b, onB);
    if (onB > 0) {
      const d = smooth(seg(t, B2.t0 + 1.1, B2.t0 + 1.5));
      setOp(bDot, d);
      const ext = smooth(seg(t, B2.t0 + 1.3, B2.t0 + 2.3));
      setOp(bExt, 1);
      setW(bExt, 120 * ext);
    }
    place(l02bCap, 620, 238, onB > 0 ? smooth(seg(t, B2.t0 + 0.4, B2.t0 + 0.9)) : 0);
    place(l02b1, 525, 672, onB > 0 ? smooth(seg(t, B2.t0 + 0.4, B2.t0 + 0.8)) : 0);
    place(l02b2, 705, 672, onB > 0 ? smooth(seg(t, B2.t0 + 1.4, B2.t0 + 1.8)) : 0);
    place(l02b3, 840, 672, onB > 0 ? smooth(seg(t, B2.t0 + 2.0, B2.t0 + 2.4)) : 0);

    // 02c double dot -> rest
    const onC = w(t, C2.t0 - 0.12, D2.t0 - 0.12, 0.4);
    setOp(g02c, onC);
    const tSwap = C2.t0 + (C2.t1 - C2.t0) * 0.56;
    if (onC > 0) {
      const sw = smooth(seg(t, tSwap, tSwap + 0.45));
      setOp(cNote, 1 - sw);
      setOp(cRest, sw);
      const d1 = smooth(seg(t, C2.t0 + 0.7, C2.t0 + 1.1));
      const d2 = smooth(seg(t, C2.t0 + 1.5, C2.t0 + 1.9));
      setOp(cDot1, d1);
      setOp(cDot2, d2);
      setOp(cE1, 1); setOp(cE2, 1);
      const e1 = smooth(seg(t, C2.t0 + 0.9, C2.t0 + 1.9));
      const e2 = smooth(seg(t, C2.t0 + 1.7, C2.t0 + 2.5));
      setW(cE1, 120 * e1);
      setW(cE2, 60 * e2);
      const cy = lerp(yOf(3), 2.02, sw).toFixed(3);
      cDot1.setAttribute('cy', cy); cDot2.setAttribute('cy', cy);
    }
    place(l02cCap, 620, 238, onC > 0 ? smooth(seg(t, C2.t0 + 0.4, C2.t0 + 0.9)) : 0);
    place(l02cRest, 1180, 238, onC > 0 && t > tSwap ? smooth(seg(t, tSwap + 0.1, tSwap + 0.5)) : 0);
    place(l02c1, 525, 672, onC > 0 ? smooth(seg(t, C2.t0 + 0.4, C2.t0 + 0.8)) : 0);
    place(l02c2, 705, 672, onC > 0 ? smooth(seg(t, C2.t0 + 1.0, C2.t0 + 1.4)) : 0);
    place(l02c3, 790, 672, onC > 0 ? smooth(seg(t, C2.t0 + 1.8, C2.t0 + 2.2)) : 0);
    place(l02c4, 870, 672, onC > 0 ? smooth(seg(t, C2.t0 + 2.4, C2.t0 + 2.8)) : 0);

    // 02d tie
    const onD = w(t, D2.t0 - 0.12, E2.t0 - 0.12, 0.4);
    setOp(g02d, onD);
    if (onD > 0) {
      const a = smooth(seg(t, D2.t0 + 0.6, D2.t0 + 1.1));
      setOp(dTie, a);
      const m = smooth(seg(t, D2.t0 + (D2.t1 - D2.t0) * 0.5, D2.t0 + (D2.t1 - D2.t0) * 0.5 + 0.9));
      setW(dBar1, 140 + 140 * m);
      setOp(dBar2, 1 - m);
    }
    place(l02dCap, 640, 238, onD > 0 ? smooth(seg(t, D2.t0 + 0.4, D2.t0 + 0.9)) : 0);
    place(l02d1, 610, 672, onD > 0 ? smooth(seg(t, D2.t0 + 0.5, D2.t0 + 0.9)) : 0);
    place(l02d1b, 750, 672, onD > 0 ? smooth(seg(t, D2.t0 + 0.6, D2.t0 + 1.0)) * (1 - smooth(seg(t, D2.t0 + (D2.t1 - D2.t0) * 0.5, D2.t0 + (D2.t1 - D2.t0) * 0.5 + 0.3))) : 0);
    place(l02d2, 680, 672, onD > 0 ? smooth(seg(t, D2.t0 + (D2.t1 - D2.t0) * 0.5 + 0.9, D2.t0 + (D2.t1 - D2.t0) * 0.5 + 1.3)) : 0);

    // 02e tie side
    const onE = w(t, E2.t0 - 0.12, F2.t0 - 0.12, 0.4);
    setOp(g02e, onE);
    place(l02e1, 480, 652, onE > 0 ? smooth(seg(t, E2.t0 + 0.7, E2.t0 + 1.2)) : 0);
    place(l02e2, 880, 252, onE > 0 ? smooth(seg(t, E2.t0 + 2.1, E2.t0 + 2.6)) : 0);
    place(l02eCap, 760, 612, onE > 0 ? smooth(seg(t, E2.t0 + 0.3, E2.t0 + 0.8)) : 0);

    // 02f fermata
    const onF = w(t, F2.t0 - 0.12, s2.t1 + 0.1, 0.4);
    setOp(g02f, onF);
    if (onF > 0) {
      const ext = 110 * (0.5 + 0.5 * Math.sin((t - F2.t0) * 2.2));
      setW(fBar, 200 + ext);
    }
    place(l02fCap, 1090, 246, onF > 0 ? smooth(seg(t, F2.t0 + 0.4, F2.t0 + 0.9)) : 0);

    // cards
    card('c-plus', w(t, A2.t0 + 0.05, A2.t1 + 0.15, 0.3));
    card('c-dot', w(t, B2.t0 + 0.05, B2.t1 + 0.1, 0.3));
    card('c-ddot', w(t, C2.t0 + 0.05, C2.t1 + 0.1, 0.3));
    card('c-tie', w(t, D2.t0 + 0.05, D2.t1 + 0.1, 0.3));
    card('c-tie2', w(t, E2.t0 + 0.05, E2.t1 + 0.1, 0.3));
    card('c-fermata', w(t, F2.t0 + 0.05, F2.t1 + 0.3, 0.3));
  }

  function upd03(t) {
    const A3 = L.s03a, B3 = L.s03b, C3 = L.s03c, D3 = L.s03d, E3 = L.s03e, F3 = L.s03f, s3 = SG['03'];

    // 03a five accidentals
    const onA = w(t, A3.t0 - 0.2, B3.t0 - 0.15, 0.4);
    setOp(g03a, onA);
    accGroups.forEach((g, i) => setOp(g, onA > 0 ? smooth(seg(t, A3.t0 + 0.3 + i * 0.5, A3.t0 + 0.85 + i * 0.5)) : 0));
    l03aNames.forEach((el, i) => place(el, 350 + i * 240, 524, onA > 0 ? smooth(seg(t, A3.t0 + 0.4 + i * 0.5, A3.t0 + 0.95 + i * 0.5)) : 0));
    l03aEff.forEach((el, i) => place(el, 350 + i * 240, 568, onA > 0 ? smooth(seg(t, A3.t0 + 0.55 + i * 0.5, A3.t0 + 1.1 + i * 0.5)) : 0));

    // 03b-d ruler
    const onR = w(t, B3.t0 - 0.2, E3.t0 - 0.15, 0.4);
    setOp(g03r, onR);
    if (onR > 0) {
      // keyframes computed per line
      const k = [];
      k.push([B3.t0 + 0.25, 2]);
      k.push([B3.t0 + 1.05, 3]);
      k.push([B3.t0 + (B3.t1 - B3.t0) * 0.66, 1]);
      k.push([C3.t0 + 0.25, 2]);
      k.push([C3.t0 + 0.95, 4]);
      k.push([C3.t0 + (C3.t1 - C3.t0) * 0.62, 0]);
      k.push([D3.t0 + 0.25, 3]);
      k.push([D3.t0 + (D3.t1 - D3.t0) * 0.58, 2]);
      let row = k[0][1];
      for (let i = 0; i < k.length - 1; i++) {
        if (t >= k[i][0]) {
          const u = smooth(seg(t, k[i][0], k[i + 1][0]));
          row = lerp(k[i][1], k[i + 1][1], u);
        }
      }
      tfT(marker, 0, RY0 - row * RH);

      // which readout / note
      const seq = [
        [B3.t0 + 0.25, B3.t0 + 1.05, 'base'],
        [B3.t0 + 1.05, B3.t0 + (B3.t1 - B3.t0) * 0.66, 'sharp'],
        [B3.t0 + (B3.t1 - B3.t0) * 0.66, C3.t0 + 0.25, 'flat'],
        [C3.t0 + 0.25, C3.t0 + 0.95, 'base'],
        [C3.t0 + 0.95, C3.t0 + (C3.t1 - C3.t0) * 0.62, 'dsharp'],
        [C3.t0 + (C3.t1 - C3.t0) * 0.62, D3.t0 + 0.25, 'dflat'],
        [D3.t0 + 0.25, D3.t0 + (D3.t1 - D3.t0) * 0.58, 'sharp'],
        [D3.t0 + (D3.t1 - D3.t0) * 0.58, s3.t1, 'nat']
      ];
      let ak = 'base';
      seq.forEach(([a, b, key]) => { if (t >= a && t < b) ak = key; });
      Object.keys(rn).forEach((key) => {
        const on = key === 'nat' ? (ak === 'base' || ak === 'nat') : ak === key;
        setOp(rn[key], on ? 1 : 0);
      });
      Object.keys(rRead).forEach((key) => place(rRead[key], 1010, 250, key === ak ? 1 : 0));
    }
    place(lRulerCap, RX + RW / 2, 664, onR > 0 ? 1 : 0);

    // 03e key signature
    const onE = w(t, E3.t0 - 0.15, F3.t0 - 0.12, 0.4);
    setOp(g03e, onE);
    if (onE > 0) {
      sigSharps.forEach((g, i) => setOp(g, smooth(seg(t, E3.t0 + 0.3 + i * 0.16, E3.t0 + 0.6 + i * 0.16))));
      const tn = E3.t0 + 1.5;
      kNotes.forEach((n, i) => setOp(n, smooth(seg(t, tn + i * 0.32, tn + 0.3 + i * 0.32))));
    }
    place(l03eCap, 700, 610, onE > 0 ? smooth(seg(t, E3.t0 + 0.4, E3.t0 + 0.9)) : 0);
    place(l03e2, 1120, 610, onE > 0 ? smooth(seg(t, E3.t0 + 2.4, E3.t0 + 2.9)) : 0);

    // 03f accidental in a bar
    const onF = w(t, F3.t0 - 0.15, s3.t1 + 0.15, 0.4);
    setOp(g03f, onF);
    if (onF > 0) {
      const tn = F3.t0 + 0.3;
      setOp(fN1, smooth(seg(t, tn, tn + 0.3)));
      setOp(fN2, smooth(seg(t, tn + 0.55, tn + 0.85)));
      setOp(fN3, smooth(seg(t, tn + 1.0, tn + 1.3)));
      setOp(fN4, smooth(seg(t, tn + 2.4, tn + 2.7)));
    }
    place(l03f1, 600, 610, onF > 0 ? smooth(seg(t, F3.t0 + 0.5, F3.t0 + 1.0)) : 0);
    place(l03f2, 1200, 610, onF > 0 ? smooth(seg(t, F3.t0 + 2.5, F3.t0 + 3.0)) : 0);

    card('c-acc', w(t, A3.t0 + 0.05, A3.t1 + 0.1, 0.3));
    card('c-acc2', w(t, B3.t0 + 0.05, B3.t1 + 0.1, 0.3));
    card('c-acc3', w(t, C3.t0 + 0.05, C3.t1 + 0.1, 0.3));
    card('c-nat', w(t, D3.t0 + 0.05, D3.t1 + 0.1, 0.3));
    card('c-key', w(t, E3.t0 + 0.05, E3.t1 + 0.1, 0.3));
    card('c-accid', w(t, F3.t0 + 0.05, F3.t1 + 0.2, 0.3));
  }

  function upd04(t) {
    const A4 = L.s04a, B4 = L.s04b, C4 = L.s04c, D4 = L.s04d, E4 = L.s04e, F4 = L.s04f, G4 = L.s04g, s4 = SG['04'];

    // 04a
    const onA = w(t, A4.t0 - 0.2, B4.t0 - 0.15, 0.4);
    setOp(g04a, onA);
    l04aTags.forEach((el, i) => place(el, 300 + i * 258, 250, onA > 0 ? smooth(seg(t, A4.t0 + 0.5 + i * 0.35, A4.t0 + 0.9 + i * 0.35)) : 0));

    // 04b 8va / 8vb
    const onB = w(t, B4.t0 - 0.15, C4.t0 - 0.12, 0.4);
    setOp(g04b, onB);
    const midB = B4.t0 + (B4.t1 - B4.t0) * 0.52;
    if (onB > 0) {
      setOp(g8va, smooth(seg(t, B4.t0 + 0.3, B4.t0 + 0.8)) * (1 - smooth(seg(t, midB - 0.15, midB + 0.15))));
      setOp(g8vb, smooth(seg(t, midB, midB + 0.35)));
    }
    place(l04b1, 950, 238, onB > 0 ? smooth(seg(t, B4.t0 + 0.4, B4.t0 + 0.9)) * (1 - smooth(seg(t, midB - 0.2, midB))) : 0);
    place(l04b2, 950, 696, onB > 0 ? smooth(seg(t, midB + 0.1, midB + 0.6)) : 0);

    // 04c repeated octave
    const onC = w(t, C4.t0 - 0.12, D4.t0 - 0.12, 0.4);
    setOp(g04c, onC);
    const midC = C4.t0 + (C4.t1 - C4.t0) * 0.52;
    if (onC > 0) {
      setOp(c8up, smooth(seg(t, C4.t0 + 0.55, C4.t0 + 0.95)) * (1 - smooth(seg(t, midC - 0.15, midC + 0.15))));
      setOp(c8dn, smooth(seg(t, midC, midC + 0.4)));
    }
    place(l04c1, 900, 238, onC > 0 ? smooth(seg(t, C4.t0 + 0.5, C4.t0 + 1.0)) * (1 - smooth(seg(t, midC - 0.2, midC))) : 0);
    place(l04c2, 900, 610, onC > 0 ? smooth(seg(t, midC + 0.1, midC + 0.6)) : 0);

    // 04d long rest
    const onD = w(t, D4.t0 - 0.12, E4.t0 - 0.12, 0.4);
    setOp(g04d, onD);
    place(l04dCap, 640, 238, onD > 0 ? smooth(seg(t, D4.t0 + 0.4, D4.t0 + 0.9)) : 0);
    place(l04d2, 760, 612, onD > 0 ? smooth(seg(t, D4.t0 + 1.2, D4.t0 + 1.7)) : 0);

    // 04e tremolo
    const onE = w(t, E4.t0 - 0.12, F4.t0 - 0.12, 0.4);
    setOp(g04e, onE);
    place(l04eCap, 640, 692, onE > 0 ? smooth(seg(t, E4.t0 + 0.4, E4.t0 + 0.9)) : 0);
    l04e.forEach((el, i) => place(el, 170 + 54 * [4.6, 9.2, 13.8][i], 612, onE > 0 ? smooth(seg(t, E4.t0 + 0.8 + i * 0.7, E4.t0 + 1.2 + i * 0.7)) : 0));

    // 04f repeats
    const onF = w(t, F4.t0 - 0.12, G4.t0 - 0.12, 0.4);
    setOp(g04f, onF);
    const p1 = [F4.t0 + 0.25, F4.t0 + 2.55];
    const p2 = [F4.t0 + 2.85, F4.t0 + 5.30];
    const p3 = [F4.t0 + 5.60, F4.t1 + 0.3];
    setOp(f1, onF > 0 ? w(t, p1[0], p1[1], 0.16) : 0);
    setOp(f2, onF > 0 ? w(t, p2[0], p2[1], 0.16) : 0);
    setOp(f3, onF > 0 ? w(t, p3[0], p3[1], 0.16) : 0);
    place(l04f1, 860, 612, onF > 0 ? w(t, p1[0] + 0.1, p1[1], 0.16) : 0);
    place(l04f2, 860, 612, onF > 0 ? w(t, p2[0] + 0.1, p2[1], 0.16) : 0);
    place(l04f3, 860, 612, onF > 0 ? w(t, p3[0] + 0.1, p3[1], 0.16) : 0);

    // 04g squeeze
    const onG = w(t, G4.t0 - 0.12, s4.t1 + 0.2, 0.4);
    setOp(g04g, onG);
    if (onG > 0) {
      const sq = smooth(seg(t, G4.t0 + 0.5, G4.t0 + 2.6));
      const sx = lerp(1.0, 0.66, sq);
      st04g.g.setAttribute('transform', 'translate(' + S4.x + ',' + S4.y + ') scale(' + (S4.gap * sx).toFixed(3) + ',' + S4.gap + ')');
    }
    place(l04g, 760, 244, onG > 0 ? smooth(seg(t, G4.t0 + 0.2, G4.t0 + 0.7)) : 0);

    card('c-abbr', w(t, A4.t0 + 0.05, A4.t1 + 0.15, 0.3));
    card('c-8va', w(t, B4.t0 + 0.05, B4.t1 + 0.1, 0.3));
    card('c-rep8', w(t, C4.t0 + 0.05, C4.t1 + 0.1, 0.3));
    card('c-rest', w(t, D4.t0 + 0.05, D4.t1 + 0.1, 0.3));
    card('c-trem', w(t, E4.t0 + 0.05, E4.t1 + 0.1, 0.3));
    card('c-repeat', w(t, F4.t0 + 0.05, F4.t1 + 0.25, 0.3));
  }

  function upd05(t) {
    const A5 = L.s05a, B5 = L.s05b, C5 = L.s05c, D5 = L.s05d, E5 = L.s05e, s5 = SG['05'];

    // 05a overview
    const onA = w(t, A5.t0 - 0.2, B5.t0 - 0.12, 0.4);
    setOp(g05a, onA);
    l05a.forEach((el, i) => place(el, l05ax[i], 620, onA > 0 ? smooth(seg(t, A5.t0 + 0.5 + i * 0.34, A5.t0 + 0.9 + i * 0.34)) : 0));

    // 05b
    const onB = w(t, B5.t0 - 0.12, C5.t0 - 0.12, 0.4);
    setOp(g05b, onB);
    place(l05b1, 470, 636, onB > 0 ? smooth(seg(t, B5.t0 + 0.5, B5.t0 + 1.0)) : 0);
    place(l05b2, 880, 636, onB > 0 ? smooth(seg(t, B5.t0 + (B5.t1 - B5.t0) * 0.52, B5.t0 + (B5.t1 - B5.t0) * 0.52 + 0.5)) : 0);

    // 05c
    const onC = w(t, C5.t0 - 0.12, D5.t0 - 0.12, 0.4);
    setOp(g05c, onC);
    l05c.forEach((el, i) => place(el, l05cx[i], 630, onC > 0 ? smooth(seg(t, C5.t0 + 0.5 + i * 0.75, C5.t0 + 0.9 + i * 0.75)) : 0));

    // 05d
    const onD = w(t, D5.t0 - 0.12, E5.t0 - 0.12, 0.4);
    setOp(g05d, onD);
    place(l05d1, 430, 640, onD > 0 ? smooth(seg(t, D5.t0 + 0.5, D5.t0 + 0.9)) : 0);
    place(l05d2, 920, 640, onD > 0 ? smooth(seg(t, D5.t0 + (D5.t1 - D5.t0) * 0.5, D5.t0 + (D5.t1 - D5.t0) * 0.5 + 0.5)) : 0);

    // 05e
    const onE = w(t, E5.t0 - 0.12, s5.t1 + 0.2, 0.4);
    setOp(g05e, onE);
    place(l05e1, 440, 646, onE > 0 ? smooth(seg(t, E5.t0 + 0.5, E5.t0 + 0.9)) : 0);
    place(l05e2, 1040, 646, onE > 0 ? smooth(seg(t, E5.t0 + (E5.t1 - E5.t0) * 0.5, E5.t0 + (E5.t1 - E5.t0) * 0.5 + 0.5)) : 0);

    card('c-play', w(t, A5.t0 + 0.05, A5.t1 + 0.15, 0.3));
    card('c-slur', w(t, B5.t0 + 0.05, B5.t1 + 0.1, 0.3));
    card('c-stac', w(t, C5.t0 + 0.05, C5.t1 + 0.1, 0.3));
    card('c-ten', w(t, D5.t0 + 0.05, D5.t1 + 0.1, 0.3));
    card('c-arp', w(t, E5.t0 + 0.05, s5.t1 + 0.2, 0.3));
  }

  // ------------------------------------------------------------ main update
  const endEl = $('endcard');
  const titleEl = $('title');

  function update(t) {
    ocean.update(t, { dawn: 1 });
    const c = camAt(t);
    camera.position.set(c[0], c[1], c[2]);
    camera.lookAt(c[3], c[4], c[5]);
    finalPass.uniforms.uTime.value = t;
    finalPass.uniforms.uFade.value = 1;

    gulls.forEach((g) => {
      const x = ((g.x0 + t * g.sp) % 2300) - 190;
      const y = g.y0 + Math.sin(t * 0.5 + g.ph) * 10 + Math.sin(t * 1.7 + g.ph) * 2.5;
      g.g.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') scale(' + g.s.toFixed(2) + ')');
      g.g.style.opacity = (0.5 + 0.18 * Math.sin(t * 0.9 + g.ph)).toFixed(2);
    });

    UI.clearLabels();
    UI.clearCards();
    UI.updateSub(t);
    UI.updateTC(t);
    if (titleEl) titleEl.style.opacity = '0';

    const pOn = w(t, 0.15, SG['05'].t1 + 0.25, 0.45);
    setOp(panel, pOn);

    upd01(t);
    upd02(t);
    upd03(t);
    upd04(t);
    upd05(t);

    const bc = (id, a, b) => card(id, w(t, a, b, 0.3), (1 - smooth(seg(t, a, a + 0.5))) * 16);
    bc('b-05', SG['02'].t0 + 0.05, L.s02a.t0 + 0.35);
    bc('b-06', SG['03'].t0 + 0.05, L.s03a.t0 + 0.45);
    bc('b-07', SG['04'].t0 + 0.05, L.s04a.t0 + 0.45);
    bc('b-08', SG['05'].t0 + 0.05, L.s05a.t0 + 0.45);

    const eA = w(t, L.s06a.t0 - 0.25, 999, 0.45);
    endEl.style.opacity = eA.toFixed(3);
    endEl.style.transform = 'translateY(' + ((1 - smooth(seg(t, L.s06a.t0 - 0.25, L.s06a.t0 + 0.4))) * 20).toFixed(1) + 'px)';
  }

  return { update };
}
