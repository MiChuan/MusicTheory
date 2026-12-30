// Chapter 03 upper episode (ch03a): 记谱法 · 第 1–4 节
// 音符与休止符 / 五线谱 / 音符与休止符的写法 / 谱号. 180 s.
import * as THREE from 'three';
import { createOcean } from '../../shared/ocean.js';
import { createUI } from '../../shared/kit.js';
import {
  svgEl, Staff, yOf, clefGlyph, noteGlyph, restGlyph, textAt
} from '../../shared/notation.js';
import { clamp, lerp, smooth, seg, win } from '../../js/util.js';

const W = 1920;
const H = 1080;
const AMBER = '#ffb45c';
const WARM = '#fff1d6';
const STAFFC = 'rgba(255,205,140,0.78)';

const SUP = ['¹', '²', '³', '⁴', '⁵'];

export function createShow(stage, tl) {
  const { scene, camera, finalPass } = stage;
  const ocean = createOcean(scene);
  const UI = createUI(tl);
  const { L, SG, label, place, card, setText } = UI;
  const $ = (id) => document.getElementById(id);
  const scenes = $('scenes');

  // ------------------------------------------------------------ panel
  const panel = svgEl('g', {}, scenes);
  svgEl('rect', {
    x: 64, y: 200, width: 1444, height: 572, rx: 20,
    fill: 'rgba(6,20,26,0.66)', stroke: 'rgba(255,180,92,0.30)', 'stroke-width': 1.6
  }, panel);
  svgEl('line', { x1: 100, y1: 201.2, x2: 1472, y2: 201.2, stroke: 'rgba(255,220,170,0.32)', 'stroke-width': 1 }, panel);
  svgEl('rect', { x: 64, y: 200, width: 12, height: 572, rx: 4, fill: 'rgba(255,180,92,0.55)' }, panel);

  // ------------------------------------------------------------ opening scene 01 / 02a shared staff
  const S2A = { x: 128, y: 286, gap: 48, width: 27.5 };
  const g02a = svgEl('g', {}, scenes);
  const st02a = new Staff(g02a, { ...S2A, clef: 'G' });
  const nOpen = st02a.note({ x: 8.4, p: 3, dur: 'q' });
  const n02a = st02a.note({ x: 4.2, p: 4, dur: 'q' });
  const r02a = st02a.rest({ x: 8.4, dur: 'q' });
  const l02note = label('音符', 'chip');
  const l02rest = label('休止符', 'chip');
  const l02open = label('乐谱留下它', 'cap sm');

  // ------------------------------------------------------------ 02c 只管长短
  const g02c = svgEl('g', {}, scenes);
  const st02c = new Staff(g02c, { ...S2A, clef: 'G' });
  const cNotes = [
    { x: 5.2, p: 2, lab: 'g¹' },
    { x: 9.2, p: 4, lab: 'b¹' },
    { x: 13.2, p: 6, lab: 'd²' }
  ].map((o) => ({ ...o, g: st02c.note({ x: o.x, p: o.p, dur: 'q' }), el: label(o.lab, 'nm'), xpx: S2A.x + S2A.gap * o.x }));
  const cHalf = st02c.note({ x: 19.2, p: 4, dur: 'h' });
  const lCshape = label('形状不变 · 位置变 → 音高变', 'cap b');
  const lCtime = label('四分 → 二分：位置不变，时值变', 'cap b');

  // ------------------------------------------------------------ 02d 七级时值阶梯
  const g02d = svgEl('g', {}, scenes);
  const SB = { x: 128, y: 236, gap: 44, width: 31 };
  const SB2 = { x: 128, y: 446, gap: 44, width: 31 };
  const stD1 = new Staff(g02d, { ...SB, clef: 'G' });
  const stD2 = new Staff(g02d, { ...SB2 });
  const DURS = ['w', 'h', 'q', '8', '16', '32', '64'];
  const DCOL = [3.2, 7.4, 11.6, 15.8, 20.0, 24.2, 28.4];
  const DNAME = ['全音符', '二分音符', '四分音符', '八分音符', '十六分音符', '三十二分音符', '六十四分音符'];
  const DBEAT = ['4', '2', '1', '½', '¼', '⅛', '1/16'];
  const DTAIL = [0, 0, 0, 1, 2, 3, 4];
  const DBAR = [30, 24, 19, 14, 10, 6, 3];
  const dCols = DURS.map((dur, i) => {
    const u = DCOL[i];
    const nw = svgEl('g', {}, stD1.art);
    nw.appendChild(noteGlyph({ x: u, p: 4, dur }));
    const rw = svgEl('g', {}, stD2.art);
    rw.appendChild(restGlyph({ x: u, dur }));
    const bar = svgEl('rect', { x: 128 + 44 * u - 5, y: 414, width: 10, height: DBAR[i], rx: 3, fill: AMBER, opacity: 0.55 }, g02d);
    const lab = label('<b>' + DNAME[i] + '</b><i>' + DBEAT[i] + ' 拍 · 符尾 ' + DTAIL[i] + '</i>', 'col');
    return { nw, rw, bar, lab, xpx: 128 + 44 * u };
  });
  const lDcap = label('2 : 1 · 每下一级，时值减半', 'cap b');
  const lDcap2 = label('休止符 · 同样的台阶', 'cap sm');

  // ------------------------------------------------------------ 02f 换算
  const g02f = svgEl('g', {}, scenes);
  const SF1 = { x: 140, y: 300, gap: 46, width: 26 };
  const SF2 = { x: 140, y: 500, gap: 46, width: 26 };
  const stF1 = new Staff(g02f, { ...SF1, clef: 'G' });
  const stF2 = new Staff(g02f, { ...SF2 });
  const fW = stF1.note({ x: 3.4, p: 4, dur: 'w' });
  const fEq1 = textAt(6.9, 2.7, '=', { size: 1.9 });
  stF1.art.appendChild(fEq1);
  const fH1 = stF1.note({ x: 9.4, p: 4, dur: 'h' });
  const fH2 = stF1.note({ x: 12.6, p: 4, dur: 'h' });
  const fR = stF2.rest({ x: 3.9, dur: 'q' });
  const fEq2 = textAt(6.9, 2.7, '=', { size: 1.9 });
  stF2.art.appendChild(fEq2);
  const fE1 = stF2.rest({ x: 9.8, dur: '8' });
  const fE2 = stF2.rest({ x: 12.7, dur: '8' });
  const lFtop = label('1 个全音符 ＝ 2 个二分音符', 'cap');
  const lFbot = label('1 个四分休止符 ＝ 2 个八分休止符', 'cap');

  // ------------------------------------------------------------ 03 五线谱
  const S3 = { x: 170, y: 300, gap: 56, width: 22.5 };
  const g03a = svgEl('g', {}, scenes);
  const st03a = new Staff(g03a, { ...S3, lineOpacity: 0 });
  const waveG = svgEl('g', { fill: 'none', stroke: '#ffcf8a', 'stroke-width': 3.4, 'stroke-linecap': 'round' }, g03a);
  for (let i = 0; i < 5; i++) {
    let d = '';
    for (let x = 0; x <= 1260; x += 14) {
      const y = S3.y + i * S3.gap + Math.sin(x / 40 + i * 0.95) * 13 * Math.sin(Math.PI * x / 1260 + 0.18);
      d += (x ? ' L ' : 'M ') + (S3.x + x) + ' ' + y.toFixed(1);
    }
    svgEl('path', { d }, waveG);
  }

  const g03b = svgEl('g', {}, scenes);
  const st03b = new Staff(g03b, { ...S3, clef: 'G' });
  const PITCH9 = ['e¹', 'f¹', 'g¹', 'a¹', 'b¹', 'c²', 'd²', 'e²', 'f²'];
  const bNotes = PITCH9.map((nm, i) => {
    const u = 2.4 + i * 2.2;
    return { g: st03b.note({ x: u, p: i, dur: 'q' }), el: label(nm, 'nm'), xpx: S3.x + S3.gap * u };
  });
  const lineNames = ['第一线', '第二线', '第三线', '第四线', '第五线'].map((s, i) => ({ el: label(s, 'cap sm'), y: S3.y + i * S3.gap, x: 124 }));
  const spaceNames = ['一间', '二间', '三间', '四间'].map((s, i) => ({ el: label(s, 'cap sm'), y: S3.y + (i + 0.5) * S3.gap, x: 1466 }));

  const S3C = { x: 170, y: 352, gap: 52, width: 25 };
  const g03c = svgEl('g', {}, scenes);
  const st03c = new Staff(g03c, { ...S3C, clef: 'G' });
  const cLed = [
    { x: 3.4, p: -2, lab: '下加一线 · c¹', ly: 664 },
    { x: 6.6, p: -4, lab: '下加二线 · a', ly: 722 },
    { x: 11.2, p: 10, lab: '上加一线 · a²', ly: 260 }
  ].map((o) => ({ ...o, g: st03c.note({ x: o.x, p: o.p, dur: 'q' }), el: label(o.lab, 'cap'), xpx: S3C.x + S3C.gap * o.x }));
  const lLedChip = label('下加一间 d¹　·　上加一间 g²', 'chip');

  const S3D = { x: 300, y: 330, gap: 72, width: 13.5 };
  const g03d = svgEl('g', {}, scenes);
  const st03d = new Staff(g03d, { ...S3D, clef: 'G' });
  const dLine = st03d.note({ x: 4.2, p: 4, dur: 'q' });
  const dSpace = st03d.note({ x: 9.6, p: 3, dur: 'q' });
  const lD1 = label('在线上 · 线穿过符头中心', 'cap');
  const lD2 = label('在间内 · 符头夹在两线之间', 'cap');

  const g03e = svgEl('g', {}, scenes);
  const st03e = new Staff(g03e, { ...S3, clef: 'G' });
  const eN = st03e.note({ x: 9, p: 2, dur: 'q' });
  const lE = label('g¹', 'nm');
  const lEcap = label('先定线 · 再认音', 'big');

  // ------------------------------------------------------------ 04 写法
  const S4 = { x: 140, y: 330, gap: 60, width: 22 };
  const g04a = svgEl('g', {}, scenes);
  const st04a = new Staff(g04a, { ...S4 });
  const partHead = svgEl('g', {}, st04a.art);
  partHead.appendChild(svgEl('ellipse', { cx: 6, cy: 2.5, rx: 0.68, ry: 0.48, fill: WARM, transform: 'rotate(-21 6 2.5)' }));
  const partStem = svgEl('g', {}, st04a.art);
  partStem.appendChild(svgEl('line', { x1: 6.58, y1: 2.44, x2: 6.58, y2: -1.0, stroke: WARM, 'stroke-width': 0.14 }));
  const partFlag = svgEl('g', {}, st04a.art);
  partFlag.appendChild(svgEl('path', { d: 'M 6.58 -1.0 C 7.12 -0.70, 7.32 -0.18, 7.10 0.38 C 7.18 -0.12, 6.92 -0.44, 6.58 -0.58 Z', fill: WARM }));
  const lPa = label('符头', 'chip');
  const lPb = label('符干', 'chip');
  const lPc = label('符尾', 'chip');

  const S4B = { x: 140, y: 312, gap: 54, width: 24 };
  const g04b = svgEl('g', {}, scenes);
  const st04b = new Staff(g04b, { ...S4B });
  const B4 = [
    { dur: 'h', nm: '二分音符', tail: 0, x: 3.0 },
    { dur: 'q', nm: '四分音符', tail: 0, x: 6.4 },
    { dur: '8', nm: '八分音符', tail: 1, x: 9.8 },
    { dur: '16', nm: '十六分音符', tail: 2, x: 13.2 },
    { dur: '32', nm: '三十二分音符', tail: 3, x: 16.6 },
    { dur: '64', nm: '六十四分音符', tail: 4, x: 20.0 }
  ].map((o) => ({
    ...o, g: st04b.note({ x: o.x, p: 3, dur: o.dur, up: true }),
    el: label('<b>' + o.nm + '</b><i>符尾 ' + o.tail + '</i>', 'col'),
    xpx: S4B.x + S4B.gap * o.x
  }));

  const S4C = { x: 170, y: 330, gap: 56, width: 22.5 };
  const g04cd = svgEl('g', {}, scenes);
  const st04c = new Staff(g04cd, { ...S4C });
  svgEl('line', { x1: 0, x2: 22.5, y1: 2, y2: 2, stroke: AMBER, 'stroke-width': 0.10, opacity: 0.55 }, st04c.art);
  const cAbove = st04c.note({ x: 4.4, p: 6, dur: 'q' });
  const cBelow = st04c.note({ x: 10.6, p: 2, dur: 'q' });
  const cOnU = st04c.note({ x: 16.2, p: 4, dur: 'q', up: true });
  const cOnD = st04c.note({ x: 18.9, p: 4, dur: 'q', up: false });
  const lCabove = label('三线以上 → 符干朝下，写在左边', 'cap');
  const lCbelow = label('三线以下 → 符干朝上，写在右边', 'cap');
  const lCon = label('恰在三线上 → 上下均可', 'cap');

  const S4E = { x: 140, y: 330, gap: 60, width: 22 };
  const g04e = svgEl('g', {}, scenes);
  const st04e = new Staff(g04e, { ...S4E });
  const eFlagN = st04e.note({ x: 4.4, p: 3, dur: '8', up: true });
  const eDotN = st04e.note({ x: 12.4, p: 4, dur: 'q', up: true });
  const eDot = svgEl('circle', { cx: 12.4 + 1.10, cy: 2.0, r: 0.17, fill: WARM }, st04e.art);
  const lEflag = label('符尾在符干右边，弯向符头', 'cap');
  const lEbad = label('✕ 附点不记在线上', 'cap bad');
  const lEok = label('✓ 附点写在右边的间内', 'cap ok');

  const S4F = { x: 140, y: 330, gap: 54, width: 24 };
  const g04f = svgEl('g', {}, scenes);
  const st04f = new Staff(g04f, { ...S4F });
  svgEl('rect', { x: -0.6, y: 1.30, width: 25.2, height: 1.40, fill: 'rgba(255,180,92,0.10)' }, st04f.art);
  svgEl('line', { x1: -0.6, x2: 24.6, y1: 1.30, y2: 1.30, stroke: 'rgba(255,180,92,0.5)', 'stroke-width': 0.05, 'stroke-dasharray': '0.3 0.25' }, st04f.art);
  svgEl('line', { x1: -0.6, x2: 24.6, y1: 2.70, y2: 2.70, stroke: 'rgba(255,180,92,0.5)', 'stroke-width': 0.05, 'stroke-dasharray': '0.3 0.25' }, st04f.art);
  const fRests = DURS.map((dur, i) => st04f.rest({ x: 3.0 + i * 2.85, dur }));
  const lF = label('休止符 · 永远靠近第三线', 'cap b');

  const S4G = { x: 170, y: 350, gap: 56, width: 22.5 };
  const g04g = svgEl('g', {}, scenes);
  const st04g = new Staff(g04g, { ...S4G, clef: 'G' });
  const gUp = [4.4, 6.6, 8.8, 11.0].map((u) => st04g.note({ x: u, p: 6, dur: 'q', up: true }));
  const gDn = [4.4, 6.6, 8.8, 11.0].map((u) => st04g.note({ x: u, p: 2, dur: 'q', up: false }));
  const lGup = label('高声部 → 符干朝上', 'cap');
  const lGdn = label('低声部 → 符干朝下', 'cap');

  // ------------------------------------------------------------ 05 谱号
  const g05 = svgEl('g', {}, scenes);
  const st05 = new Staff(g05, { ...S3 });
  const hl2 = svgEl('line', { x1: 0, x2: 22.5, y1: 3, y2: 3, stroke: AMBER, 'stroke-width': 0.12 }, st05.art);
  const hl4 = svgEl('line', { x1: 0, x2: 22.5, y1: 1, y2: 1, stroke: AMBER, 'stroke-width': 0.12 }, st05.art);
  const hl3 = svgEl('line', { x1: 0, x2: 22.5, y1: 2, y2: 2, stroke: AMBER, 'stroke-width': 0.12 }, st05.art);
  const wrapG = svgEl('g', {}, st05.art); wrapG.appendChild(clefGlyph('G', 0.34, 2));
  const wrapF = svgEl('g', {}, st05.art); wrapF.appendChild(clefGlyph('F', 0.30, 6));
  const wrapC = svgEl('g', {}, st05.art); wrapC.appendChild(clefGlyph('C', 0.44, 4));
  const wrapC4 = svgEl('g', {}, st05.art); wrapC4.appendChild(clefGlyph('C', 0.44, 6));
  const n05 = st05.note({ x: 8.2, p: 2, dur: 'q', up: true });
  const lQ = label('?', 'big');
  const lReadG = label('g¹', 'big');
  const lLineG = label('第二线 ＝ g¹', 'chip');
  const lLineF = label('第四线 ＝ f', 'chip');
  const lLineC3 = label('第三线 ＝ c¹', 'chip');
  const lLineC4 = label('第四线 ＝ c¹', 'chip');
  const tabDefs = [
    ['G', '线 1→5：e¹ g¹ b¹ d² f²', '间 1→4：f¹ a¹ c² e²'],
    ['F', '线 1→5：大字组 G、B、d、f、a', '间 1→4：大字组 A、c、e、g'],
    ['C3', '线 1→5：f a c¹ e¹ g¹', '间 1→4：g b d¹ f¹'],
    ['C4', '线 1→5：d f a c¹ e¹', '间 1→4：e g b d¹']
  ];
  const tabs = {};
  tabDefs.forEach(([k, a, b]) => { tabs[k] = [label(a, 'cap sm'), label(b, 'cap sm')]; });
  const eRead = [
    label('g¹', 'big'),
    label('大字组 B', 'big'),
    label('小字组 a', 'big'),
    label('小字组 f', 'big')
  ];
  const lSame = label('同一条第二线 · 换谱号 → 换音高', 'cap b');

  // ------------------------------------------------------------ 06 收束
  const lEndTitle = label('上集 · 记谱法（一）', 'big');
  const pillarNames = ['音符与休止符', '五线谱', '写法', '谱号'];
  const pillars = pillarNames.map((s) => label(s, 'chip'));

  // ------------------------------------------------------------ gulls
  const birdsSvg = $('birds');
  const gulls = [];
  for (let i = 0; i < 5; i++) {
    const g = svgEl('g', { stroke: '#ffd6a8', 'stroke-width': 2.6, fill: 'none', 'stroke-linecap': 'round' }, birdsSvg);
    svgEl('path', { d: 'M -24 5 Q -12 -10 0 0 Q 12 -10 24 5' }, g);
    gulls.push({ g, x0: 160 + i * 320, y0: 92 + (i % 3) * 44, s: 0.55 + (i % 2) * 0.22, sp: 15 + i * 5, ph: i * 1.7 });
  }

  // initially hide every scene layer; the per-segment updaters switch them on
  Array.from(scenes.children).forEach((el) => { el.style.opacity = '0'; el.style.display = 'none'; });

  // ------------------------------------------------------------ helpers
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
  const w = (t, a, b, f = 0.3) => win(t, a, b, f);

  // camera keys: [t, px, py, pz, lx, ly, lz]
  const CAM = [
    [0, 0.0, 4.15, 18.6, 0, 1.3, -6],
    [2.8, 0.0, 3.35, 15.6, 0, 0.08, -5],
    [8, 0.3, 3.2, 15.0, 0, 0.0, -5],
    [26, -0.5, 3.12, 14.8, -0.3, 0.0, -5],
    [52, 0.4, 3.25, 15.1, 0.2, 0.0, -5],
    [80, -0.4, 3.15, 15.0, -0.2, 0.0, -5],
    [110, 0.45, 3.28, 15.0, 0.25, 0.0, -5],
    [140, -0.35, 3.18, 14.9, -0.2, 0.0, -5],
    [168, 0.0, 3.3, 15.4, 0.0, 0.05, -5],
    [180, 0.0, 3.75, 17.2, 0.0, 0.5, -5]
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

  // ------------------------------------------------------------ update: 01 / 02
  function upd02(t) {
    const A = L.s02a, B = L.s02b, C = L.s02c, D = L.s02d, E = L.s02e, F = L.s02f;

    // --- opening staff + 02a
    const onA = w(t, 3.85, C.t0 - 0.12, 0.45);
    setOp(g02a, onA);
    if (onA > 0) {
      setOp(nOpen, smooth(seg(t, 4.1, 4.8)) * (1 - smooth(seg(t, A.t0 - 0.2, A.t0 + 0.4))));
      setOp(n02a, smooth(seg(t, B.t0 - 0.25, B.t0 + 0.35)));
      setOp(r02a, smooth(seg(t, B.t0 + 0.5, B.t0 + 1.05)));
    }
    place(l02open, 128 + 48 * 8.4, 286 + 48 * 2.5 + 96, onA > 0 ? smooth(seg(t, 4.5, 5.1)) * (1 - smooth(seg(t, A.t0 - 0.3, A.t0 + 0.2))) : 0);
    place(l02note, 128 + 48 * 4.2, 528, onA > 0 ? smooth(seg(t, B.t0 + 0.25, B.t0 + 0.75)) : 0);
    place(l02rest, 128 + 48 * 8.4, 528, onA > 0 ? smooth(seg(t, B.t0 + 0.9, B.t0 + 1.4)) : 0);

    // --- 02c
    const onC = w(t, C.t0 - 0.12, D.t0 - 0.1, 0.4);
    setOp(g02c, onC);
    if (onC > 0) {
      cNotes.forEach((n, i) => {
        const a = smooth(seg(t, C.t0 + 0.3 + i * 0.55, C.t0 + 0.62 + i * 0.55));
        setOp(n.g, a);
      });
      setOp(cHalf, smooth(seg(t, C.t0 + (C.t1 - C.t0) * 0.62, C.t0 + (C.t1 - C.t0) * 0.62 + 0.45)));
    }
    cNotes.forEach((n, i) => place(n.el, n.xpx, 524, onC > 0 ? smooth(seg(t, C.t0 + 0.3 + i * 0.55, C.t0 + 0.62 + i * 0.55)) : 0));
    place(lCshape, 720, 232, onC > 0 ? smooth(seg(t, C.t0 + 0.4, C.t0 + 0.9)) : 0);
    place(lCtime, 1236, 524, onC > 0 ? smooth(seg(t, C.t0 + (C.t1 - C.t0) * 0.62, C.t0 + (C.t1 - C.t0) * 0.62 + 0.45)) : 0);

    // --- 02d ladder
    const onD = w(t, D.t0 - 0.2, F.t0 + 0.1, 0.35);
    setOp(g02d, onD);
    const t0 = D.t0 + 1.0;
    const step = clamp((E.t0 - t0) / 7.2, 0.3, 0.62);
    const hi = Math.floor(seg(t, E.t0 + 0.25, E.t1 - 0.35) * 7);
    dCols.forEach((c, i) => {
      let a = 0;
      if (onD > 0) {
        const ap = t0 + i * step;
        a = smooth(seg(t, ap, ap + 0.3));
        const onE = t >= E.t0 && t <= E.t1;
        let dim = 1;
        if (onE && i < hi) dim = 0.55;
        const ty = (1 - a) * 0.42;
        setOp(c.nw, a * dim); setTf(c.nw, 'translate(0,' + ty.toFixed(3) + ')');
        setOp(c.rw, a * dim); setTf(c.rw, 'translate(0,' + ty.toFixed(3) + ')');
        setOp(c.bar, a * (onE ? (i === hi ? 1.0 : 0.5) : 0.55));
      } else {
        setOp(c.nw, 0); setOp(c.rw, 0); setOp(c.bar, 0);
      }
      place(c.lab, c.xpx, 660, a);
    });
    place(lDcap, 640, 726, onD > 0 ? smooth(seg(t, D.t0 + 0.4, D.t0 + 0.9)) : 0);
    place(lDcap2, 1236, 726, onD > 0 ? smooth(seg(t, E.t0 + 0.3, E.t0 + 0.8)) : 0);

    // --- 02f compare
    const onF = w(t, F.t0 - 0.1, F.t1 + 1.7, 0.35);
    setOp(g02f, onF);
    if (onF > 0) {
      const mid = F.t0 + (F.t1 - F.t0) * 0.55;
      setOp(fW, smooth(seg(t, F.t0 + 0.3, F.t0 + 0.75)));
      setOp(fEq1, smooth(seg(t, F.t0 + 0.7, F.t0 + 1.0)));
      setOp(fH1, smooth(seg(t, F.t0 + 0.95, F.t0 + 1.3)));
      setOp(fH2, smooth(seg(t, F.t0 + 1.25, F.t0 + 1.6)));
      setOp(fR, smooth(seg(t, mid, mid + 0.45)));
      setOp(fEq2, smooth(seg(t, mid + 0.35, mid + 0.65)));
      setOp(fE1, smooth(seg(t, mid + 0.6, mid + 0.95)));
      setOp(fE2, smooth(seg(t, mid + 0.9, mid + 1.25)));
    }
    place(lFtop, 1080, 392, onF > 0 ? smooth(seg(t, F.t0 + 0.5, F.t0 + 1.0)) : 0);
    place(lFbot, 1080, 592, onF > 0 ? smooth(seg(t, F.t0 + (F.t1 - F.t0) * 0.55 + 0.2, F.t0 + (F.t1 - F.t0) * 0.55 + 0.7)) : 0);

    // cards
    card('c-def', w(t, A.t0 + 0.1, A.t1 + 0.15, 0.3));
    card('c-symbol', w(t, B.t0 - 0.1, C.t0 - 0.05, 0.3));
    card('c-shape', w(t, C.t0 + 0.1, D.t0 - 0.08, 0.3));
    card('c-ladder', w(t, D.t0 + 0.1, E.t1 + 0.25, 0.3));
    card('c-eq', w(t, F.t0 + 0.1, F.t1 + 1.9, 0.3));
  }

  // ------------------------------------------------------------ update: 03
  function upd03(t) {
    const A = L.s03a, B = L.s03b, C = L.s03c, D = L.s03d, E = L.s03e;
    const s03 = SG['03'];

    const onA = w(t, s03.t0 - 0.15, B.t0 - 0.12, 0.4);
    setOp(g03a, onA);
    if (onA > 0) {
      const e = smooth(seg(t, A.t0 + 0.5, A.t0 + 2.2));
      setOp(waveG, 0.95 * (1 - smooth(seg(t, A.t0 + 0.5, A.t0 + 2.4))));
      st03a.lines.style.opacity = smooth(seg(t, A.t0 + 0.7, A.t0 + 2.3)).toFixed(3);
      setTf(st03a.g, 'translate(' + S3.x + ',' + S3.y + ') scale(' + S3.gap + ',' + (S3.gap * lerp(0.84, 1, e)).toFixed(3) + ')');
    }

    const onB = w(t, B.t0 - 0.1, C.t0 - 0.08, 0.4);
    setOp(g03b, onB);
    if (onB > 0) {
      const t0 = B.t0 + 0.3;
      const step = clamp((C.t0 - t0 - 0.3) / 9, 0.28, 0.6);
      bNotes.forEach((n, i) => {
        const a = smooth(seg(t, t0 + i * step, t0 + i * step + 0.28));
        setOp(n.g, a);
        place(n.el, n.xpx, 574, a);
      });
      lineNames.forEach((n) => place(n.el, n.x, n.y, smooth(seg(t, B.t0 + 0.15, B.t0 + 0.6))));
      spaceNames.forEach((n) => place(n.el, n.x, n.y, smooth(seg(t, B.t0 + 0.15, B.t0 + 0.6))));
    } else {
      lineNames.forEach((n) => place(n.el, 0, 0, 0));
      spaceNames.forEach((n) => place(n.el, 0, 0, 0));
      bNotes.forEach((n) => place(n.el, 0, 0, 0));
    }

    const onC = w(t, C.t0 - 0.1, D.t0 - 0.1, 0.4);
    setOp(g03c, onC);
    if (onC > 0) {
      cLed.forEach((n, i) => {
        const a = smooth(seg(t, C.t0 + 0.35 + i * 0.85, C.t0 + 0.7 + i * 0.85));
        setOp(n.g, a);
        place(n.el, n.xpx, n.ly, a);
      });
      place(lLedChip, 1150, 250, smooth(seg(t, C.t0 + 1.6, C.t0 + 2.1)));
    } else {
      cLed.forEach((n) => place(n.el, 0, 0, 0));
      place(lLedChip, 0, 0, 0);
    }

    const onD = w(t, D.t0 - 0.1, E.t0 - 0.1, 0.4);
    setOp(g03d, onD);
    if (onD > 0) {
      const a1 = smooth(seg(t, D.t0 + 0.35, D.t0 + 0.8));
      const a2 = smooth(seg(t, D.t0 + 2.2, D.t0 + 2.65));
      setOp(dLine, a1); setOp(dSpace, a2);
      place(lD1, 602, 684, a1);
      place(lD2, 991, 684, a2);
    } else { place(lD1, 0, 0, 0); place(lD2, 0, 0, 0); }

    const onE = w(t, E.t0 - 0.1, s03.t1 + 0.2, 0.4);
    setOp(g03e, onE);
    if (onE > 0) {
      const a = smooth(seg(t, E.t0 + 0.25, E.t0 + 0.8));
      setOp(eN, a);
      place(lE, S3.x + S3.gap * 9, 574, a);
      place(lEcap, 790, 236, smooth(seg(t, E.t0 + 0.8, E.t0 + 1.3)));
    } else { place(lE, 0, 0, 0); place(lEcap, 0, 0, 0); }

    card('c-staff', w(t, A.t0 - 0.05, A.t1 + 0.15, 0.3));
    card('c-ledger', w(t, C.t0 + 0.1, C.t1 + 0.2, 0.3));
    card('c-pos', w(t, D.t0 + 0.1, D.t0 + 2.0, 0.3));
    card('c-cd', w(t, E.t0 + 0.1, s03.t1 + 0.15, 0.3));
  }

  // ------------------------------------------------------------ update: 04
  function upd04(t) {
    const A = L.s04a, B = L.s04b, C = L.s04c, D = L.s04d, E = L.s04e, F = L.s04f, G = L.s04g;
    const s04 = SG['04'];

    // --- 04a anatomy
    const onA = w(t, A.t0 - 0.15, A.t1 + 0.15, 0.4);
    setOp(g04a, onA);
    if (onA > 0) {
      const e = smooth(seg(t, A.t0 + 0.9, A.t0 + 1.6)) * (1 - smooth(seg(t, A.t0 + 2.3, A.t0 + 3.0)));
      setTf(partHead, 'translate(' + (-1.6 * e).toFixed(3) + ',' + (0.55 * e).toFixed(3) + ')');
      setTf(partStem, 'translate(0,' + (-0.9 * e).toFixed(3) + ')');
      setTf(partFlag, 'translate(' + (1.5 * e).toFixed(3) + ',' + (-0.65 * e).toFixed(3) + ')');
      const la = smooth(seg(t, A.t0 + 0.9, A.t0 + 1.5));
      const lf = 1 - smooth(seg(t, A.t0 + 2.3, A.t0 + 2.85));
      place(lPa, 372, 552, la * lf);
      place(lPb, 640, 250, la * lf);
      place(lPc, 690, 330, la * lf);
    } else { place(lPa, 0, 0, 0); place(lPb, 0, 0, 0); place(lPc, 0, 0, 0); }

    // --- 04b hollow/solid + flags
    const onB = w(t, B.t0 - 0.15, C.t0 - 0.1, 0.4);
    setOp(g04b, onB);
    if (onB > 0) {
      const t0 = B.t0 + 0.35;
      const step = clamp((B.t1 - t0 - 0.5) / 6, 0.28, 0.62);
      B4.forEach((n, i) => {
        const a = smooth(seg(t, t0 + i * step, t0 + i * step + 0.3));
        setOp(n.g, a);
        place(n.el, n.xpx, 578, a);
      });
    } else B4.forEach((n) => place(n.el, 0, 0, 0));

    // --- 04cd stem direction
    const onC = w(t, C.t0 - 0.1, E.t0 - 0.12, 0.4);
    setOp(g04cd, onC);
    if (onC > 0) {
      const aA = smooth(seg(t, C.t0 + 0.5, C.t0 + 0.9));
      const aB = smooth(seg(t, D.t0 + 0.3, D.t0 + 0.7));
      const aOn1 = smooth(seg(t, D.t0 + (D.t1 - D.t0) * 0.55, D.t0 + (D.t1 - D.t0) * 0.55 + 0.35));
      const aOn2 = smooth(seg(t, D.t0 + (D.t1 - D.t0) * 0.62, D.t0 + (D.t1 - D.t0) * 0.62 + 0.35));
      setOp(cAbove, aA); place(lCabove, 470, 246, aA);
      setOp(cBelow, aB); place(lCbelow, 786, 620, aB);
      setOp(cOnU, aOn1); setOp(cOnD, aOn2);
      place(lCon, 1215, 222, smooth(seg(t, D.t0 + (D.t1 - D.t0) * 0.7, D.t0 + (D.t1 - D.t0) * 0.7 + 0.4)));
    } else {
      place(lCabove, 0, 0, 0); place(lCbelow, 0, 0, 0); place(lCon, 0, 0, 0);
    }

    // --- 04e flag & dot
    const onE = w(t, E.t0 - 0.1, F.t0 - 0.12, 0.4);
    setOp(g04e, onE);
    if (onE > 0) {
      const aF = smooth(seg(t, E.t0 + 0.3, E.t0 + 0.75));
      const aD = smooth(seg(t, E.t0 + 1.0, E.t0 + 1.45));
      setOp(eFlagN, aF);
      setOp(eDotN, aD);
      setOp(eDot, aD);
      place(lEflag, 560, 236, aF);
      const tMove = E.t0 + (E.t1 - E.t0) * 0.58;
      const mv = smooth(seg(t, tMove, tMove + 0.55));
      eDot.setAttribute('cy', lerp(2.0, 1.5, mv).toFixed(3));
      eDot.setAttribute('fill', mv > 0.55 ? AMBER : WARM);
      place(lEbad, 1240, 452, aD * (1 - smooth(seg(t, tMove - 0.05, tMove + 0.25))));
      place(lEok, 1240, 468, smooth(seg(t, tMove + 0.25, tMove + 0.65)));
    } else {
      place(lEflag, 0, 0, 0); place(lEbad, 0, 0, 0); place(lEok, 0, 0, 0);
    }

    // --- 04f rests near middle line
    const onF = w(t, F.t0 - 0.1, G.t0 - 0.12, 0.4);
    setOp(g04f, onF);
    if (onF > 0) {
      fRests.forEach((r, i) => setOp(r, smooth(seg(t, F.t0 + 0.3 + i * 0.16, F.t0 + 0.56 + i * 0.16))));
      place(lF, 820, 250, smooth(seg(t, F.t0 + 0.3, F.t0 + 0.8)));
    } else place(lF, 0, 0, 0);

    // --- 04g multi-voice
    const onG = w(t, G.t0 - 0.1, s04.t1 + 0.2, 0.4);
    setOp(g04g, onG);
    if (onG > 0) {
      gUp.forEach((n, i) => { setOp(n, smooth(seg(t, G.t0 + 0.3 + i * 0.2, G.t0 + 0.58 + i * 0.2))); setOp(gDn[i], smooth(seg(t, G.t0 + 0.4 + i * 0.2, G.t0 + 0.68 + i * 0.2))); });
      place(lGup, 1160, 250, smooth(seg(t, G.t0 + 0.3, G.t0 + 0.8)));
      place(lGdn, 1160, 660, smooth(seg(t, G.t0 + 0.5, G.t0 + 1.0)));
    } else { place(lGup, 0, 0, 0); place(lGdn, 0, 0, 0); }

    card('c-anatomy', w(t, A.t0 + 0.05, A.t1 + 0.15, 0.3));
    card('c-stem', w(t, C.t0 + 0.1, D.t1 + 0.2, 0.3));
    card('c-flag', w(t, E.t0 + 0.1, E.t1 + 0.2, 0.3));
    card('c-rest', w(t, F.t0 + 0.1, F.t1 + 0.15, 0.3));
    card('c-voice', w(t, G.t0 + 0.1, G.t1 + 0.3, 0.3));
  }

  // ------------------------------------------------------------ update: 05
  function upd05(t) {
    const A = L.s05a, B = L.s05b, C = L.s05c, D = L.s05d, E = L.s05e;
    const s05 = SG['05'];
    const on = w(t, A.t0 - 0.2, s05.t1 + 0.25, 0.45);
    setOp(g05, on);
    if (on <= 0) {
      [lQ, lReadG, lLineG, lLineF, lLineC3, lLineC4, lSame, ...eRead].forEach((l) => place(l, 0, 0, 0));
      Object.values(tabs).forEach((p) => { place(p[0], 0, 0, 0); place(p[1], 0, 0, 0); });
      return;
    }
    const xRead = 629;
    const yRead = 556;

    // note on line 2: visible 05a-05b and 05e
    const aN = Math.max(smooth(seg(t, A.t0 + 0.6, A.t0 + 1.1)) * (1 - smooth(seg(t, C.t0 - 0.3, C.t0 + 0.15))),
      smooth(seg(t, E.t0 + 0.2, E.t0 + 0.6)));
    setOp(n05, aN);

    // 05a: question mark
    place(lQ, xRead, yRead, aN * (1 - smooth(seg(t, B.t0 + 0.9, B.t0 + 1.3))) * (t < B.t0 + 1.3 ? 1 : 0));

    // G clef (05b and 05e phase 0)
    const dropG = 1 - smooth(seg(t, B.t0 + 0.15, B.t0 + 0.95));
    const onG = Math.max(w(t, B.t0 + 0.15, C.t0 - 0.4, 0.28), 0);
    let gOp = onG;
    let c4Op = 0;
    let ph = -1;
    // 05e phases
    if (t >= E.t0) {
      const p = clamp((t - (E.t0 + 0.35)) / (E.t1 - 0.25 - (E.t0 + 0.35)));
      ph = Math.min(3, Math.floor(p * 4));
    }
    if (ph >= 0) {
      const gate = smooth(seg(t, E.t0 + 0.1, E.t0 + 0.45));
      gOp = ph === 0 ? gate : 0;
      c4Op = ph === 3 ? gate : 0;
    }
    setOp(wrapG, Math.max(gOp, t < C.t0 ? onG : 0));
    setTf(wrapG, 'translate(0,' + (-1.8 * (t < C.t0 ? dropG : 0)).toFixed(3) + ')');

    // F clef (05c and 05e phase 1)
    const dropF = 1 - smooth(seg(t, C.t0 + 0.2, C.t0 + 1.0));
    const onF = w(t, C.t0 + 0.2, D.t0 - 0.35, 0.28);
    let fOp = onF;
    if (ph === 1) fOp = smooth(seg(t, E.t0 + 0.1, E.t0 + 0.45));
    setOp(wrapF, fOp);
    setTf(wrapF, 'translate(0,' + (-1.8 * (t < D.t0 ? dropF : 0)).toFixed(3) + ')');

    // C clef (05d: line3 -> line4 ; 05e phase 2)
    const tMove = D.t0 + (D.t1 - D.t0) * 0.55;
    const cMove = smooth(seg(t, tMove, tMove + 0.65));
    let cOp = w(t, D.t0 + 0.2, E.t0 - 0.35, 0.28);
    if (ph === 2) cOp = smooth(seg(t, E.t0 + 0.1, E.t0 + 0.45));
    setOp(wrapC, cOp);
    setTf(wrapC, 'translate(0,' + (-1.0 * (t < E.t0 ? cMove : 0)).toFixed(3) + ')');
    setOp(wrapC4, c4Op);

    // highlights
    const hl2Op = Math.max(w(t, B.t0 + 0.25, C.t0 - 0.35, 0.25) * 0.8, ph === 0 ? 0.55 : 0);
    const hl4Op = Math.max(w(t, C.t0 + 0.25, D.t0 - 0.35, 0.25) * 0.8, t >= E.t0 ? ((ph === 1 || ph === 3) ? 0.55 : 0) : 0);
    const hl3Op = Math.max(w(t, D.t0 + 0.25, tMove, 0.2) * 0.8, 0);
    setOp(hl2, hl2Op);
    setOp(hl4, hl4Op);
    setOp(hl3, hl3Op);

    // readouts
    place(lReadG, xRead, yRead, w(t, B.t0 + 1.0, C.t0 - 0.35, 0.25) * aN);
    place(lQ, xRead, yRead, s05 && t >= A.t0 + 0.9 && t < B.t0 + 0.95 ? aN * (1 - smooth(seg(t, B.t0 + 0.75, B.t0 + 0.95))) : 0);

    // line labels
    place(lLineG, 1290, S3.y + S3.gap * 3, w(t, B.t0 + 0.9, C.t0 - 0.35, 0.25));
    place(lLineF, 1290, S3.y + S3.gap * 1, w(t, C.t0 + 1.0, D.t0 - 0.35, 0.25));
    place(lLineC3, 1290, S3.y + S3.gap * 2, w(t, D.t0 + 1.0, tMove + 0.1, 0.25));
    place(lLineC4, 1290, S3.y + S3.gap * 1, w(t, tMove + 0.7, E.t0 - 0.3, 0.25));

    // tables
    const tabOn = (key, a, b) => {
      const al = w(t, a, b, 0.3);
      place(tabs[key][0], 800, 634, al);
      place(tabs[key][1], 800, 682, al);
    };
    tabOn('G', B.t0 + 0.5, C.t0 - 0.35);
    tabOn('F', C.t0 + 0.5, D.t0 - 0.35);
    tabOn('C3', D.t0 + 0.5, tMove + 0.2);
    tabOn('C4', tMove + 0.7, E.t0 - 0.3);

    // 05e cycle readouts
    if (ph >= 0) {
      const g = smooth(seg(t, E.t0 + 0.35, E.t0 + 0.65));
      eRead.forEach((l, i) => place(l, xRead, yRead, i === ph ? g : 0));
    } else eRead.forEach((l) => place(l, 0, 0, 0));
    place(lSame, 700, 236, w(t, E.t0 + 0.2, s05.t1 + 0.1, 0.3));

    card('c-clef', w(t, A.t0 + 0.1, A.t1 + 0.15, 0.3));
    card('c-g', w(t, B.t0 - 0.05, C.t0 - 0.08, 0.3));
    card('c-f', w(t, C.t0 + 0.05, D.t0 - 0.08, 0.3));
    card('c-c', w(t, D.t0 + 0.05, E.t0 - 0.1, 0.3));
    card('c-same', w(t, E.t0 + 0.05, s05.t1 + 0.15, 0.3));
  }

  // ------------------------------------------------------------ update: 06
  function upd06(t) {
    const A = L.s06a, B = L.s06b, s06 = SG['06'];
    const aT = smooth(seg(t, A.t0 - 0.3, A.t0 + 0.4)) * (1 - smooth(seg(t, B.t0 - 0.35, B.t0 + 0.1)));
    place(lEndTitle, 960, 300, aT);
    pillars.forEach((el, i) => place(el, 330 + i * 420, 470, aT * smooth(seg(t, A.t0 + 0.2 + i * 0.25, A.t0 + 0.6 + i * 0.25))));
  }

  // ------------------------------------------------------------ main update
  const titleEl = $('title');
  const endEl = $('endcard');

  function update(t) {
    // ocean
    const dawn = t < 3.0 ? lerp(0.22, 1, smooth(seg(t, 0.0, 2.4))) : 1;
    ocean.update(t, { dawn });

    // camera
    const c = camAt(t);
    camera.position.set(c[0], c[1], c[2]);
    camera.lookAt(c[3], c[4], c[5]);

    // post
    finalPass.uniforms.uTime.value = t;
    finalPass.uniforms.uFade.value = smooth(seg(t, 0.0, 0.8)).toFixed(3);

    // gulls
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

    // title
    const tA = w(t, 0.35, 4.0, 0.5);
    titleEl.style.opacity = tA.toFixed(3);
    titleEl.style.transform = 'translateY(' + ((1 - smooth(seg(t, 0.35, 1.2))) * 24).toFixed(1) + 'px) scale(' + lerp(0.98, 1, smooth(seg(t, 0.35, 1.4))).toFixed(4) + ')';

    // panel
    const pOn = w(t, 3.85, SG['05'].t1 + 0.3, 0.45);
    setOp(panel, pOn);

    // segments
    upd02(t);
    upd03(t);
    upd04(t);
    upd05(t);
    upd06(t);

    // bigcaps
    const bc = (id, a, b) => card(id, w(t, a, b, 0.3), (1 - smooth(seg(t, a, a + 0.5))) * 16);
    bc('b-02', SG['02'].t0 + 0.05, L.s02a.t0 + 0.35);
    bc('b-03', SG['03'].t0 + 0.05, L.s03a.t0 + 0.45);
    bc('b-04', SG['04'].t0 + 0.05, L.s04a.t0 + 0.45);
    bc('b-05', SG['05'].t0 + 0.05, L.s05a.t0 + 0.45);

    // end card
    const eA = w(t, L.s06b.t0 - 0.15, 999, 0.45);
    endEl.style.opacity = eA.toFixed(3);
    endEl.style.transform = 'translateY(' + ((1 - smooth(seg(t, L.s06b.t0 - 0.15, L.s06b.t0 + 0.5))) * 20).toFixed(1) + 'px)';
  }

  return { update };
}
