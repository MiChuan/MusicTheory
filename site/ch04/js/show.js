// site/ch04/js/show.js
// Chapter 04 (Mode overview): night-sky stage + 9 slides driven by page-script.json / timeline.json / focus.json.
import { createSpace } from '../../shared/space.js';
import { createUI } from '../../shared/kit.js';
import { svgEl, degree } from '../../shared/notation.js';

const AMBER = '#ffcf8a';
const BLUE = '#9fe6ff';
const VIOLET = '#b79bff';
const WARM = '#ffe9c9';
const WHITE = '#fff6e8';
const DIM = 'rgba(255,236,208,0.74)';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const seg = (t, a, b) => clamp01((t - a) / Math.max(1e-4, b - a));
const ss = (t, a, b) => smooth(seg(t, a, b));
const lerp = (a, b, p) => a + (b - a) * p;
const rad = (d) => (d * Math.PI) / 180;

export function createShow(stage, tl, ps, focus) {
  const scene = stage.scene;
  const camera = stage.camera;

  // ------------------------------------------------------------ look
  stage.bloom.strength = 0.62;
  stage.bloom.radius = 0.72;
  stage.bloom.threshold = 0.78;
  stage.finalPass.uniforms.uWarm.value = 0.12;
  stage.finalPass.uniforms.uGrain.value = 0.034;
  stage.finalPass.uniforms.uVig.value = 0.42;
  stage.finalPass.uniforms.uScan.value = 0.10;

  const space = createSpace(scene, { pixelScale: stage.w / 1920 });
  space.setPixelScale(stage.w / 1920);

  // ------------------------------------------------------------ UI kit
  const { L, label, place, updateSub, updateTC } = createUI(tl);

  // ------------------------------------------------------------ pages (DOM text column)
  const pagesEl = document.getElementById('pages');
  const pageEls = {};
  const elDefs = {};
  ps.scenes.forEach((sc) => {
    const pg = document.createElement('div');
    pg.className = 'page';
    pg.id = 'pg_' + sc.id;
    const pane = document.createElement('div');
    pane.className = 'pane';
    pg.appendChild(pane);
    sc.elements.forEach((e) => {
      const el = document.createElement('div');
      el.className = 'el';
      el.id = e.id;
      el.style.left = e.left + 'px';
      el.style.top = e.top + 'px';
      el.style.width = e.width + 'px';
      el.style.minHeight = '10px';
      el.innerHTML = e.html;
      pg.appendChild(el);
      elDefs[e.id] = { el, def: e, page: sc.id };
    });
    pagesEl.appendChild(pg);
    pageEls[sc.id] = { el: pg, id: sc.id };
  });

  // page windows & line cues
  const focusLines = {};
  focus.lines.forEach((f) => { focusLines[f.id] = f; });
  const pages = focus.pages.map((p, i) => {
    const first = L[p.lines[0]];
    const start = i === 0 ? 0 : first.t0 - 0.55;
    return { ...p, start, end: 180, first: p.lines[0] };
  });
  for (let i = 0; i < pages.length; i++) pages[i].end = i + 1 < pages.length ? pages[i + 1].start : 180;
  const PG = {};
  pages.forEach((p) => { PG[p.id] = p; });

  // reveal times for each element
  const revealAt = {};
  pages.forEach((p) => {
    const targeted = {};
    p.lines.forEach((lid) => {
      const f = focusLines[lid];
      (f.targets || []).forEach((tg) => { if (!targeted[tg]) targeted[tg] = L[lid].t0 - 0.14; });
    });
    const sc = ps.scenes.find((s) => s.id === p.id);
    let k = 0;
    sc.elements.forEach((e) => {
      if (targeted[e.id] !== undefined) {
        revealAt[e.id] = targeted[e.id];
      } else {
        revealAt[e.id] = p.start + 0.22 + k * 0.16;
        k++;
      }
    });
  });

  // ------------------------------------------------------------ svg stage helpers
  const scenes = document.getElementById('scenes');
  function group(id) {
    const g = svgEl('g', { id }, scenes);
    g.__o = -1;
    return g;
  }
  function setOp(g, a) {
    const v = a <= 0.002 ? 0 : a > 1 ? 1 : Math.round(a * 1000) / 1000;
    if (g.__o !== v) { g.__o = v; g.style.opacity = v === 0 ? '0' : String(v); }
  }
  function starDot(parent, x, y, r, grad, core = WHITE, haloK = 4.4) {
    const g = svgEl('g', {}, parent);
    const halo = svgEl('circle', { cx: x, cy: y, r: r * haloK, fill: 'url(#' + grad + ')' }, g);
    const c = svgEl('circle', { cx: x, cy: y, r: r, fill: core }, g);
    return {
      g, halo, c, x, y, r,
      scale(s) {
        if (s === 1) { g.removeAttribute('transform'); return; }
        g.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + s.toFixed(3) + ') translate(' + (-x) + ' ' + (-y) + ')');
      }
    };
  }
  function txt(parent, x, y, str, o = {}) {
    const el = svgEl('text', {
      x, y,
      'font-size': o.size || 26,
      fill: o.fill || WHITE,
      'text-anchor': o.anchor || 'middle',
      'font-weight': o.weight || 400,
      'letter-spacing': o.ls === undefined ? 1 : o.ls,
      opacity: o.op === undefined ? 1 : o.op
    }, parent);
    if (o.cls) el.setAttribute('class', o.cls);
    el.textContent = str;
    return el;
  }
  function ellPt(cx, cy, rx, ry, rotDeg, phiDeg) {
    const p = rad(phiDeg);
    const x = rx * Math.cos(p);
    const y = ry * Math.sin(p);
    const a = rad(rotDeg);
    return { x: cx + x * Math.cos(a) - y * Math.sin(a), y: cy + x * Math.sin(a) + y * Math.cos(a) };
  }
  function drawOn(path, p) {
    // path must have pathLength="1" and stroke-dasharray="1 1"
    path.setAttribute('stroke-dashoffset', (1 - clamp01(p)).toFixed(4));
  }
  function quadArc(x1, y1, x2, y2, bulge) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const L2 = Math.hypot(dx, dy) || 1;
    const nx = -dy / L2;
    const ny = dx / L2;
    const cx = mx + nx * bulge;
    const cy = my + ny * bulge;
    return { d: 'M ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' Q ' + cx.toFixed(2) + ' ' + cy.toFixed(2) + ' ' + x2.toFixed(2) + ' ' + y2.toFixed(2), cx, cy };
  }

  // ============================================================ PAGE 1 : title / sky centre
  const g1 = group('st1');
  const C1 = { x: 1400, y: 500 };
  svgEl('ellipse', { cx: C1.x, cy: C1.y, rx: 410, ry: 132, fill: 'none', stroke: 'rgba(255,207,138,0.30)', 'stroke-width': 1.6, 'stroke-dasharray': '3 12', transform: 'rotate(-16 ' + C1.x + ' ' + C1.y + ')' }, g1);
  svgEl('ellipse', { cx: C1.x, cy: C1.y, rx: 262, ry: 84, fill: 'none', stroke: 'rgba(159,230,255,0.26)', 'stroke-width': 1.6, 'stroke-dasharray': '2 10', transform: 'rotate(-16 ' + C1.x + ' ' + C1.y + ')' }, g1);
  const comp1 = [];
  [[410, 132, -16, 28], [410, 132, -16, 132], [410, 132, -16, 218], [410, 132, -16, 302],
   [262, 84, -16, 62], [262, 84, -16, 172], [262, 84, -16, 288]].forEach((p, i) => {
    const q = ellPt(C1.x, C1.y, p[0], p[1], p[2], p[3]);
    comp1.push(starDot(g1, q.x, q.y, 4.6 + (i % 3) * 0.9, i % 2 ? 'gWarm' : 'gWhite'));
  });
  const big1 = starDot(g1, C1.x, C1.y, 15, 'gAmber');
  const ring1 = svgEl('circle', { cx: C1.x, cy: C1.y, r: 36, fill: 'none', stroke: 'rgba(255,207,138,0.55)', 'stroke-width': 2 }, g1);
  txt(g1, C1.x, C1.y + 74, '主音', { size: 30, fill: AMBER, op: 0.92 });

  // ============================================================ PAGE 2 : mode = stars around a centre
  const g2 = group('st2');
  const C2 = { x: 1450, y: 500 };
  const ringStars = [];
  const ringAng = [-90, -38, 14, 64, 118, 170, 224];
  const ringRad = [232, 204, 238, 212, 232, 198, 226];
  for (let i = 0; i < 7; i++) {
    const a = rad(ringAng[i]);
    ringStars.push({ x: C2.x + Math.cos(a) * ringRad[i], y: C2.y + Math.sin(a) * ringRad[i] * 0.84 });
  }
  const ringLines = [];
  for (let i = 0; i < 7; i++) {
    const a = ringStars[i];
    const b = ringStars[(i + 1) % 7];
    ringLines.push(svgEl('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: 'rgba(159,230,255,0.42)', 'stroke-width': 2, 'stroke-dasharray': '7 9' }, g2));
  }
  const grav2 = [];
  [0, 2, 5].forEach((i) => {
    const s = ringStars[i];
    const g = svgEl('g', {}, g2);
    svgEl('line', { x1: s.x, y1: s.y, x2: C2.x, y2: C2.y, stroke: 'rgba(255,207,138,0.24)', 'stroke-width': 1.6 }, g);
    grav2.push(g);
  });
  const star2 = ringStars.map((p, i) => starDot(g2, p.x, p.y, 6.4 + (i % 2), i % 3 === 0 ? 'gBlue' : 'gWhite'));
  const centre2 = starDot(g2, C2.x, C2.y, 14, 'gAmber');
  const ring2 = svgEl('circle', { cx: C2.x, cy: C2.y, r: 34, fill: 'none', stroke: 'rgba(255,207,138,0.6)', 'stroke-width': 2.4 }, g2);
  const ring2b = svgEl('circle', { cx: C2.x, cy: C2.y, r: 44, fill: 'none', stroke: 'rgba(255,207,138,0.45)', 'stroke-width': 2 }, g2);
  const lblMain2 = txt(g2, C2.x, C2.y - 60, '主音', { size: 30, fill: AMBER });

  // ============================================================ PAGE 3 : scale ladders (C -> a)
  const g3 = group('st3');
  function makeLadder(parent, hue, mainFill, tagColor, tagText, dx, dy) {
    const grp = svgEl('g', { transform: 'translate(' + dx + ' ' + dy + ')' }, parent);
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const x = 1240 + i * 60;
      const y = 742 - i * 56;
      pts.push({ x, y });
    }
    const segs = [];
    for (let i = 0; i < 7; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      segs.push(svgEl('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: hue, 'stroke-width': 1.8, opacity: 0.35 }, grp));
    }
    const dots = pts.map((p, i) => starDot(grp, p.x, p.y, i === 0 ? 11 : 7, i === 0 ? mainFill : (i % 2 ? 'gWhite' : hue === BLUE ? 'gBlue' : 'gWarm')));
    const tag = txt(grp, 1240, 800, tagText, { size: 34, fill: tagColor, anchor: 'start', weight: 500, ls: 2 });
    const cap = txt(grp, 1240, 836, '从主音到主音，逐级升高', { size: 22, fill: DIM, anchor: 'start', ls: 1 });
    return { grp, pts, segs, dots, tag, cap };
  }
  const ladC = makeLadder(g3, AMBER, 'gAmber', AMBER, 'C 大调', 0, 0);
  const ladA = makeLadder(g3, BLUE, 'gBlue', BLUE, 'a 小调', 26, 62);

  // ============================================================ arc geometry shared by page 4 & 5
  const AC = { cx: 1440, cy: 640, R: 310 };
  function arcPt(k) {
    const th = rad(180 - (k * 180) / 7);
    return { x: AC.cx + AC.R * Math.cos(th), y: AC.cy - AC.R * Math.sin(th) };
  }
  const AP = [];
  for (let k = 0; k <= 7; k++) AP.push(arcPt(k));

  // ============================================================ PAGE 4 : seven degrees on the arc
  const g4 = group('st4');
  svgEl('path', { d: 'M ' + AP[0].x.toFixed(1) + ' ' + AP[0].y.toFixed(1) + ' A ' + AC.R + ' ' + AC.R + ' 0 0 1 ' + AP[7].x.toFixed(1) + ' ' + AP[7].y.toFixed(1), fill: 'none', stroke: 'rgba(159,230,255,0.22)', 'stroke-width': 2, 'stroke-dasharray': '4 10' }, g4);
  const deg4 = [];
  for (let d = 1; d <= 7; d++) {
    const P = AP[d - 1];
    const info = degree(d);
    const r = d === 1 ? 12 : (d === 4 || d === 5 ? 10 : 8);
    const grad = d === 1 ? 'gAmber' : (d === 4 || d === 5 ? 'gBlue' : 'gWhite');
    const core = d === 1 ? '#fff6e8' : (d === 4 || d === 5 ? '#eafaff' : WHITE);
    const s = starDot(g4, P.x, P.y, r, grad, core, 4.6);
    // outward direction from arc centre
    const dx = (P.x - AC.cx) / AC.R;
    const dy = (P.y - AC.cy) / AC.R;
    const lx = P.x + dx * 64;
    const ly = P.y + dy * 64;
    const roman = txt(g4, lx, ly - 6, info.roman, { size: 32, fill: d === 1 ? AMBER : WHITE, cls: 'rm' });
    const name = txt(g4, lx, ly + 26, info.name, { size: 25, fill: d === 1 || d === 4 || d === 5 ? WARM : DIM });
    const ring = svgEl('circle', { cx: P.x, cy: P.y, r: r + 13, fill: 'none', stroke: d === 1 ? AMBER : (d === 4 || d === 5 ? BLUE : 'rgba(255,246,232,0.5)'), 'stroke-width': 2 }, g4);
    deg4.push({ d, s, roman, name, ring, P });
  }
  const oct4 = svgEl('circle', { cx: AP[7].x, cy: AP[7].y, r: 7, fill: 'none', stroke: 'rgba(255,207,138,0.7)', 'stroke-width': 2, 'stroke-dasharray': '4 4' }, g4);
  const octLbl = txt(g4, AP[7].x + 8, AP[7].y + 44, '回到主音 · 高八度', { size: 21, fill: DIM });
  // support triangle arcs 1-5, 5-4, 4-1
  const tri = [];
  {
    const p1 = AP[0], p4 = AP[3], p5 = AP[4];
    const pushOut = (mx, my, dist) => {
      const dx = mx - AC.cx;
      const dy = my - AC.cy;
      const l = Math.hypot(dx, dy) || 1;
      return { x: mx + (dx / l) * dist, y: my + (dy / l) * dist };
    };
    const c15 = pushOut((p1.x + p5.x) / 2, (p1.y + p5.y) / 2, 92);
    const c54 = pushOut((p5.x + p4.x) / 2, (p5.y + p4.y) / 2, 86);
    const c41 = pushOut((p4.x + p1.x) / 2, (p4.y + p1.y) / 2, 92);
    const mk = (a, b, c, col) => svgEl('path', {
      d: 'M ' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' Q ' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1),
      fill: 'none', stroke: col, 'stroke-width': 3.4, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1'
    }, g4);
    tri.push(mk(p1, p5, c15, AMBER));
    tri.push(mk(p5, p4, c54, BLUE));
    tri.push(mk(p4, p1, c41, AMBER));
  }
  const triLbl1 = txt(g4, 0, 0, '上方五度', { size: 23, fill: AMBER, op: 0 });
  const triLbl2 = txt(g4, 0, 0, '下方五度', { size: 23, fill: AMBER, op: 0 });
  {
    const p1 = AP[0], p4 = AP[3], p5 = AP[4];
    const m15 = { x: 1438, y: 236 };
    const m14 = { x: 1352, y: 520 };
    triLbl1.setAttribute('x', m15.x);
    triLbl1.setAttribute('y', m15.y);
    triLbl2.setAttribute('x', m14.x);
    triLbl2.setAttribute('y', m14.y);
  }

  // ============================================================ PAGE 5 : stable / unstable
  const g5 = group('st5');
  svgEl('path', { d: 'M ' + AP[0].x.toFixed(1) + ' ' + AP[0].y.toFixed(1) + ' A ' + AC.R + ' ' + AC.R + ' 0 0 1 ' + AP[7].x.toFixed(1) + ' ' + AP[7].y.toFixed(1), fill: 'none', stroke: 'rgba(159,230,255,0.20)', 'stroke-width': 2, 'stroke-dasharray': '4 10' }, g5);
  const deg5 = [];
  for (let d = 1; d <= 7; d++) {
    const P = AP[d - 1];
    const stable = d === 1 || d === 3 || d === 5;
    const r = d === 1 ? 11 : stable ? 9 : 6.6;
    const s = starDot(g5, P.x, P.y, r, d === 1 ? 'gAmber' : stable ? 'gBlue' : 'gWhite', d === 1 ? '#fff6e8' : stable ? '#eafaff' : WHITE, 4.4);
    const dx = (P.x - AC.cx) / AC.R;
    const dy = (P.y - AC.cy) / AC.R;
    const roman = txt(g5, P.x + dx * 46, P.y + dy * 46 + 9, degree(d).roman, { size: 26, fill: stable ? BLUE : 'rgba(255,236,208,0.75)', cls: 'rm' });
    const ring = svgEl('circle', { cx: P.x, cy: P.y, r: 24, fill: 'none', stroke: BLUE, 'stroke-width': 3 }, g5);
    const ringOut = svgEl('circle', { cx: P.x, cy: P.y, r: 38, fill: 'none', stroke: 'rgba(159,230,255,0.6)', 'stroke-width': 2 }, g5);
    deg5.push({ d, stable, s, roman, ring, ringOut, P });
  }
  // arcs: unstable k -> stable k'
  const resolve = [[1, 0], [3, 2], [5, 4], [6, 7]];
  const grav5 = [];
  resolve.forEach(([ka, kb]) => {
    const a = AP[ka];
    const b = AP[kb];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = mx - AC.cx;
    const dy = my - AC.cy;
    const l = Math.hypot(dx, dy) || 1;
    const ctrl = { x: mx + (dx / l) * 56, y: my + (dy / l) * 56 };
    const col = kb === 7 ? AMBER : BLUE;
    const path = svgEl('path', {
      d: 'M ' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' Q ' + ctrl.x.toFixed(1) + ' ' + ctrl.y.toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1),
      fill: 'none', stroke: col, 'stroke-width': 3.2, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1'
    }, g5);
    // arrow head near target
    const ang = Math.atan2(b.y - ctrl.y, b.x - ctrl.x);
    const tipp = { x: b.x - Math.cos(ang) * 17, y: b.y - Math.sin(ang) * 17 };
    const base = { x: tipp.x - Math.cos(ang) * 15, y: tipp.y - Math.sin(ang) * 15 };
    const px = -Math.sin(ang) * 6.5;
    const py = Math.cos(ang) * 6.5;
    const head = svgEl('path', {
      d: 'M ' + tipp.x.toFixed(1) + ' ' + tipp.y.toFixed(1) + ' L ' + (base.x + px).toFixed(1) + ' ' + (base.y + py).toFixed(1) + ' L ' + (base.x - px).toFixed(1) + ' ' + (base.y - py).toFixed(1) + ' Z',
      fill: col
    }, g5);
    grav5.push({ path, head, a, b, ctrl });
  });
  // labels for tendency / resolution
  const labTend = txt(g5, 0, 0, '倾向', { size: 26, fill: BLUE, weight: 500, op: 0, ls: 2 });
  const labRes = txt(g5, 0, 0, '解决', { size: 26, fill: AMBER, weight: 500, op: 0, ls: 2 });
  {
    const a = AP[1], b = AP[0];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = mx - AC.cx;
    const dy = my - AC.cy;
    const l = Math.hypot(dx, dy) || 1;
    labTend.setAttribute('x', (mx + (dx / l) * 96).toFixed(1));
    labTend.setAttribute('y', (my + (dy / l) * 96).toFixed(1));
    // resolution label near VII -> I(octave) target
    labRes.setAttribute('x', (AP[7].x + 6).toFixed(1));
    labRes.setAttribute('y', (AP[7].y + 46).toFixed(1));
  }

  // ============================================================ PAGE 6 : stable vs primary, two rows
  const g6 = group('st6');
  const G6 = { x0: 1170, dx: 98, y1: 432, y2: 652 };
  const rows6 = [];
  txt(g6, 1118, G6.y1 + 8, '稳定音级', { size: 22, fill: BLUE, anchor: 'end', op: 0.95 });
  txt(g6, 1118, G6.y2 + 8, '正音级', { size: 22, fill: AMBER, anchor: 'end', op: 0.95 });
  for (let d = 1; d <= 7; d++) {
    const x = G6.x0 + (d - 1) * G6.dx;
    const stable = d === 1 || d === 3 || d === 5;
    const primary = d === 1 || d === 4 || d === 5;
    const num1 = txt(g6, x, G6.y1 - 48, degree(d).roman, { size: 28, fill: stable ? BLUE : 'rgba(255,236,208,0.62)', cls: 'rm' });
    const num2 = txt(g6, x, G6.y2 + 66, degree(d).roman, { size: 28, fill: primary ? AMBER : 'rgba(255,236,208,0.55)', cls: 'rm' });
    // row1 circle
    const c1 = svgEl('circle', { cx: x, cy: G6.y1, r: 20, fill: stable ? 'rgba(159,230,255,0.28)' : 'rgba(159,230,255,0.05)', stroke: stable ? BLUE : 'rgba(159,230,255,0.32)', 'stroke-width': stable ? 3 : 2 }, g6);
    const r1 = svgEl('circle', { cx: x, cy: G6.y1, r: 32, fill: 'none', stroke: 'rgba(159,230,255,0.55)', 'stroke-width': 2 }, g6);
    const s1 = svgEl('circle', { cx: x, cy: G6.y1, r: 4.5, fill: stable ? '#eafaff' : 'rgba(159,230,255,0.45)' }, g6);
    // row2 rounded square
    const q2 = svgEl('rect', { x: x - 19, y: G6.y2 - 19, width: 38, height: 38, rx: 8, fill: primary ? 'rgba(255,207,138,0.26)' : 'rgba(255,207,138,0.05)', stroke: primary ? AMBER : 'rgba(255,207,138,0.30)', 'stroke-width': primary ? 3 : 2 }, g6);
    const r2 = svgEl('circle', { cx: x, cy: G6.y2, r: 32, fill: 'none', stroke: 'rgba(255,207,138,0.5)', 'stroke-width': 2 }, g6);
    const s2 = svgEl('circle', { cx: x, cy: G6.y2, r: 4.5, fill: primary ? '#fff3dd' : 'rgba(255,207,138,0.42)' }, g6);
    rows6.push({ d, x, stable, primary, num1, num2, c1, r1, s1, q2, r2, s2 });
  }
  function connector6(col, color) {
    const g = svgEl('g', {}, g6);
    const x = G6.x0 + (col - 1) * G6.dx;
    svgEl('line', { x1: x, y1: G6.y1 + 40, x2: x, y2: G6.y2 - 44, stroke: color, 'stroke-width': 2.6, 'stroke-dasharray': '7 7', pathLength: 1 }, g);
    // double arrow ends
    svgEl('path', { d: 'M ' + (x - 8) + ' ' + (G6.y1 + 54) + ' L ' + x + ' ' + (G6.y1 + 40) + ' L ' + (x + 8) + ' ' + (G6.y1 + 54), fill: 'none', stroke: color, 'stroke-width': 2.6 }, g);
    svgEl('path', { d: 'M ' + (x - 8) + ' ' + (G6.y2 - 58) + ' L ' + x + ' ' + (G6.y2 - 44) + ' L ' + (x + 8) + ' ' + (G6.y2 - 58), fill: 'none', stroke: color, 'stroke-width': 2.6 }, g);
    return g;
  }
  const conn4 = connector6(4, VIOLET);
  const conn3 = connector6(3, VIOLET);

  // ============================================================ PAGE 7 : melody + bass orbits
  const g7 = group('st7');
  const C7 = { x: 1450, y: 520 };
  const C7b = { x: 1450, y: 584 };
  const orbM = { rx: 300, ry: 118, rot: -12 };
  const orbA = { rx: 214, ry: 88, rot: 14 };
  const orbB = { rx: 214, ry: 88, rot: -28 };
  function orbitLine(o, col, dash) {
    const a = { cx: C7.x, cy: C7.y, rx: o.rx, ry: o.ry, fill: 'none', stroke: col, 'stroke-width': 2.4, transform: 'rotate(' + o.rot + ' ' + C7.x + ' ' + C7.y + ')' };
    if (dash) a['stroke-dasharray'] = dash;
    return svgEl('ellipse', a, g7);
  }
  const lineM = orbitLine(orbM, AMBER, null);
  const lineA = orbitLine(orbA, BLUE, null);
  const lineB = orbitLine(orbB, BLUE, '8 10');
  const melPhi = [196, 238, 280, 322, 4, 46];
  const mel7 = melPhi.map((ph) => {
    const p = ellPt(C7.x, C7.y, orbM.rx, orbM.ry, orbM.rot, ph);
    return { ...starDot(g7, p.x, p.y, 7, 'gAmber'), ph };
  });
  const bassAPhi = [160, 250, 340];
  const bassA7 = bassAPhi.map((ph) => {
    const p = ellPt(C7.x, C7.y, orbA.rx, orbA.ry, orbA.rot, ph);
    return { ...starDot(g7, p.x, p.y, 8, 'gBlue', '#eafaff'), ph };
  });
  const bassBPhi = [150, 240, 330];
  const bassB7 = bassBPhi.map((ph) => {
    const p = ellPt(C7.x, C7.y, orbB.rx, orbB.ry, orbB.rot, ph);
    return { ...starDot(g7, p.x, p.y, 8, 'gBlue', '#eafaff'), ph };
  });
  const cStarA = starDot(g7, C7.x, C7.y, 13, 'gAmber');
  const cStarB = starDot(g7, C7b.x, C7b.y, 11, 'gBlue', '#eafaff');
  const cRingA = svgEl('circle', { cx: C7.x, cy: C7.y, r: 40, fill: 'none', stroke: 'rgba(255,207,138,0.5)', 'stroke-width': 2.2 }, g7);
  const cRingB = svgEl('circle', { cx: C7b.x, cy: C7b.y, r: 36, fill: 'none', stroke: 'rgba(159,230,255,0.55)', 'stroke-width': 2.2 }, g7);
  // side tags
  const tag7M = svgEl('g', {}, g7);
  svgEl('rect', { x: 1076, y: 352, width: 4, height: 34, fill: AMBER }, tag7M);
  txt(tag7M, 1092, 378, '旋律', { size: 27, fill: AMBER, anchor: 'start', ls: 3 });
  const tag7B = svgEl('g', {}, g7);
  svgEl('rect', { x: 1076, y: 700, width: 4, height: 34, fill: BLUE }, tag7B);
  txt(tag7B, 1092, 726, '低音', { size: 27, fill: BLUE, anchor: 'start', ls: 3 });
  function makeChip(parent, x, y, label, col) {
    const g = svgEl('g', {}, parent);
    svgEl('rect', { x, y, width: 222, height: 50, rx: 6, fill: 'rgba(8,14,34,0.78)', stroke: 'rgba(159,230,255,0.25)', 'stroke-width': 1.4 }, g);
    svgEl('rect', { x, y, width: 4, height: 50, fill: col }, g);
    txt(g, x + 18, y + 34, label, { size: 25, fill: col, anchor: 'start', ls: 1 });
    return g;
  }
  const chipA = makeChip(g7, 1332, 150, 'A · C 大调低音', AMBER);
  const chipB = makeChip(g7, 1574, 150, 'B · a 小调低音', BLUE);

  // ============================================================ PAGE 8 : three small constellations
  const g8 = group('st8');
  function block8(y, title, cap, col) {
    const blk = svgEl('g', {}, g8);
    txt(blk, 1120, y - 6, title, { size: 36, fill: col, anchor: 'start', weight: 500, ls: 2 });
    txt(blk, 1120, y + 28, cap, { size: 23, fill: DIM, anchor: 'start', ls: 1 });
    const ic = svgEl('g', {}, blk);
    const rb = svgEl('g', {}, blk);
    return { blk, ic, rb };
  }
  const b8a = block8(232, '大调', '明朗 · 开阔', WARM);
  const b8b = block8(524, '小调', '柔和 · 暗淡', BLUE);
  const b8c = block8(816, '五声', '质朴 · 宁静', AMBER);
  // major: wide arch
  {
    const P = [[1296, 300], [1380, 190], [1478, 168], [1580, 286]];
    const d = P.map((p, i) => (i ? 'L ' : 'M ') + p[0] + ' ' + p[1]).join(' ');
    svgEl('path', { d, fill: 'none', stroke: WARM, 'stroke-width': 2.4, opacity: 0.85 }, b8a.ic);
    P.forEach((p, i) => starDot(b8a.ic, p[0], p[1], i === 2 ? 7 : 6, 'gWarm'));
  }
  // minor: converging low arc
  {
    const P = [[1296, 690], [1386, 640], [1476, 628], [1566, 668]];
    // shift up to block y 524: use relative offsets instead
    const c = { x: 1430, y: 524 };
    const pts = P.map((p) => ({ x: p[0], y: p[1] - 180 }));
    svgEl('path', { d: 'M ' + pts[0].x + ' ' + pts[0].y + ' Q ' + c.x + ' ' + (c.y + 78) + ' ' + pts[3].x + ' ' + pts[3].y, fill: 'none', stroke: BLUE, 'stroke-width': 2.4, opacity: 0.85 }, b8b.ic);
    pts.forEach((p, i) => starDot(b8b.ic, p.x, p.y, i === 1 ? 7 : 5.6, 'gBlue', '#eafaff'));
  }
  // pentatonic: five stars on a ring, no semitone pairs
  {
    const c = { x: 1432, y: 816 };
    const pts = [];
    for (let i = 0; i < 5; i++) {
      const a = rad(-90 + i * 72);
      pts.push({ x: c.x + Math.cos(a) * 74, y: c.y + Math.sin(a) * 68 });
    }
    svgEl('path', { d: pts.map((p, i) => (i ? 'L ' : 'M ') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ') + ' Z', fill: 'none', stroke: AMBER, 'stroke-width': 2.4, opacity: 0.85 }, b8c.ic);
    pts.forEach((p, i) => starDot(b8c.ic, p.x, p.y, i === 0 ? 8 : 6, 'gAmber'));
  }
  // waveform ribbons
  function ribbon(g, yc, amp, steps, col, shape) {
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const x = 1640 + (i / steps) * 190;
      let v;
      if (shape === 'major') v = Math.pow(Math.abs(Math.sin(i * 0.62)), 0.7) * (0.75 + 0.25 * Math.sin(i * 0.2));
      else if (shape === 'minor') v = Math.sin(i * 0.30) * 0.78;
      else v = Math.sin(i * 0.40) * 0.62 + 0.18 * Math.sin(i * 0.9);
      d += (i ? ' L ' : 'M ') + x.toFixed(1) + ' ' + (yc - v * amp).toFixed(1);
    }
    svgEl('line', { x1: 1640, y1: yc, x2: 1830, y2: yc, stroke: 'rgba(159,230,255,0.18)', 'stroke-width': 1.4 }, g.rb);
    svgEl('path', { d, fill: 'none', stroke: col, 'stroke-width': 2, opacity: 0.85 }, g.rb);
  }
  ribbon(b8a, 238, 46, 64, WARM, 'major');
  ribbon(b8b, 530, 46, 72, BLUE, 'minor');
  ribbon(b8c, 822, 46, 72, AMBER, 'penta');

  // ============================================================ PAGE 9 : closing star band
  const g9 = group('st9');
  const NB = 26;
  const band = [];
  for (let i = 0; i < NB; i++) {
    const x = 230 + (i / (NB - 1)) * 1460;
    const y = 792 + 16 * Math.sin(i * 0.70) + 8 * Math.sin(i * 1.83 + 0.6);
    band.push({ x, y });
  }
  const bandPath = svgEl('path', {
    d: band.map((p, i) => (i ? 'L ' : 'M ') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' '),
    fill: 'none', stroke: 'rgba(255,207,138,0.55)', 'stroke-width': 2.2, pathLength: 1, 'stroke-dasharray': '1 1'
  }, g9);
  const bandPath2 = svgEl('path', {
    d: band.map((p, i) => (i ? 'L ' : 'M ') + p.x.toFixed(1) + ' ' + (p.y + 15).toFixed(1)).join(' '),
    fill: 'none', stroke: 'rgba(159,230,255,0.22)', 'stroke-width': 1.6, pathLength: 1, 'stroke-dasharray': '1 1'
  }, g9);
  const bandStars = band.map((p, i) => starDot(g9, p.x, p.y, 3.2 + (i % 4) * 1.1, i % 3 === 0 ? 'gAmber' : (i % 3 === 1 ? 'gWhite' : 'gWarm')));

  // ============================================================ camera path
  const CAM = [
    [0, 0.0, 0.55, 15.6],
    [11, 0.6, 0.25, 14.5],
    [57, -0.4, 0.30, 13.7],
    [115, 0.35, 0.22, 13.1],
    [134, -0.45, 0.36, 12.7],
    [165, 0.25, 0.46, 12.3],
    [180, 0.0, 0.62, 13.4]
  ];
  function camAt(t) {
    let i = 0;
    while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
    const a = CAM[i];
    const b = CAM[i + 1];
    const p = smooth(seg(t, a[0], b[0]));
    return [lerp(a[1], b[1], p), lerp(a[2], b[2], p), lerp(a[3], b[3], p)];
  }

  function kf(t, keys, f = 0.45) {
    let v = keys[0][1];
    for (let i = 1; i < keys.length; i++) v = lerp(v, keys[i][1], ss(t, keys[i][0] - f, keys[i][0] + f));
    return v;
  }

  // ============================================================ update
  function update(t) {
    updateSub(t);
    updateTC(t);

    // --- camera & space
    const c = camAt(t);
    camera.position.set(c[0], c[1], c[2]);
    camera.lookAt(0, 0.15, 0);
    space.update(t, { dawn: 1, stars: 1, dust: 0.42 + 0.10 * Math.sin(t * 0.35), yaw: t * 0.0045 });
    stage.finalPass.uniforms.uTime.value = t;

    // --- page text column
    const endA = ss(t, L['s09-2'].t0 - 0.35, L['s09-2'].t0 + 0.35);
    pages.forEach((p) => {
      const a = (p.id === 'scene_1' ? 1 : ss(t, p.start - 0.3, p.start + 0.2)) * (1 - ss(t, p.end - 0.2, p.end + 0.25));
      const pe = pageEls[p.id].el;
      const pa = Math.round(a * (p.id === 'scene_9' ? 1 - 0.9 * endA : 1) * 1000) / 1000;
      if (pe.__o !== pa) { pe.__o = pa; pe.style.opacity = pa === 0 ? '0' : String(pa); }
      if (a > 0.003) {
        // active line -> spotlight targets
        let activeTargets = null;
        for (let i = 0; i < p.lines.length; i++) {
          const l = L[p.lines[i]];
          if (t >= l.t0 - 0.1 && t <= l.t1 + 0.28) {
            const f = focusLines[l.id];
            if (f.targets && f.targets.length) activeTargets = f.targets;
            break;
          }
        }
        const sc = ps.scenes.find((s) => s.id === p.id);
        sc.elements.forEach((e) => {
          const d = elDefs[e.id];
          const ra = revealAt[e.id];
          let ea = ss(t, ra, ra + 0.42);
          let scale = 1;
          if (ea > 0) {
            const reveal = 1 - ss(t, ra, ra + 0.5);
            scale = 1;
            const ty = (1 - ea) * 14;
            d.el.style.transform = 'translateY(' + ty.toFixed(1) + 'px)';
          }
          let f = 1;
          let spot = false;
          if (activeTargets) {
            spot = activeTargets.indexOf(e.id) >= 0;
            f = spot ? 1 : 0.52;
          }
          const fin = ea * f * (p.id === 'scene_9' ? 1 - 0.92 * endA : 1);
          d.el.style.opacity = fin <= 0.003 ? '0' : fin.toFixed(3);
          if (d.el.__spot !== spot) { d.el.__spot = spot; d.el.classList.toggle('spot', spot); }
        });
      }
    });

    // --- title page stage (0 - 11)
    {
      const p = PG.scene_1;
      const a = ss(t, 0.0, 0.45) * (1 - ss(t, p.end - 0.15, p.end + 0.35));
      setOp(g1, a);
      if (a > 0) {
        const t0 = 0.35;
        big1.g.style.opacity = ss(t, t0, t0 + 1.1).toFixed(3);
        big1.scale(1 + 0.06 * Math.sin(t * 1.5));
        ring1.setAttribute('r', (36 + 5 * Math.sin(t * 1.5 + 0.6)).toFixed(2));
        ring1.style.opacity = (0.35 + 0.35 * ss(t, t0 + 0.2, t0 + 1.2)).toFixed(3);
        comp1.forEach((s, i) => {
          const ti = 0.9 + i * 0.16;
          s.g.style.opacity = ss(t, ti, ti + 0.6).toFixed(3);
          s.scale(0.92 + 0.12 * Math.sin(t * 1.1 + i * 1.7));
        });
      }
    }

    // --- page 2 (scene_2)
    {
      const p = PG.scene_2;
      const A = L['s02-1'], B = L['s02-2'], C = L['s02-3'];
      const a = ss(t, p.start, p.start + 0.45) * (1 - ss(t, p.end - 0.15, p.end + 0.3));
      setOp(g2, a);
      if (a > 0) {
        centre2.g.style.opacity = ss(t, A.t0 - 0.35, A.t0 + 0.25).toFixed(3);
        ring2.style.opacity = (0.35 * ss(t, A.t0 - 0.2, A.t0 + 0.4)).toFixed(3);
        ring2b.style.opacity = (0.20 * ss(t, A.t0 - 0.2, A.t0 + 0.4)).toFixed(3);
        lblMain2.style.opacity = ss(t, B.t0 + 0.3, B.t0 + 0.8).toFixed(3);
        const dimC = 1 - 0.42 * ss(t, C.t0 - 0.1, C.t0 + 0.45);
        ringStars.forEach((s, i) => {
          const ti = A.t0 + 0.55 + i * 0.34;
          const o = ss(t, ti, ti + 0.45) * dimC;
          star2[i].g.style.opacity = o.toFixed(3);
          star2[i].scale(1 + 0.10 * Math.sin(t * 1.8 + i * 1.1));
          const lit = ss(t, ti, ti + 0.5);
          ringLines[i].style.opacity = (0.0 + 0.9 * lit * dimC).toFixed(3);
        });
        grav2.forEach((g, i) => { g.style.opacity = (0.85 * ss(t, B.t0 + 0.6 + i * 0.18, B.t0 + 1.2 + i * 0.18) * dimC).toFixed(3); });
        // pulse on "主音" line
        const pulse = t >= B.t0 && t <= C.t0 + 0.4 ? (0.5 + 0.5 * Math.sin((t - B.t0) * 4.4)) : 0;
        const pr = 34 + 26 * ((t * 0.62) % 1);
        ring2.setAttribute('r', pr.toFixed(2));
        ring2.style.opacity = ((0.55 * (1 - ((t * 0.62) % 1)) * (t >= B.t0 - 0.2 ? 1 : 0.4)) + 0.25).toFixed(3);
        ring2b.setAttribute('r', (44 + 4 * pulse).toFixed(2));
        centre2.scale(1 + 0.06 * Math.sin(t * 2.1) + 0.05 * pulse);
      }
    }

    // --- page 3 (scene_3)
    {
      const p = PG.scene_3;
      const A = L['s03-1'], B = L['s03-2'], C = L['s03-3'], D = L['s03-4'];
      const a = ss(t, p.start, p.start + 0.45) * (1 - ss(t, p.end - 0.15, p.end + 0.3));
      setOp(g3, a);
      if (a > 0) {
        // C ladder appears with line A, leaves when B starts
        const bOn3 = ss(t, B.t0 + 0.1, B.t0 + 0.8);
        const cOn = ss(t, A.t0 + 0.1, A.t0 + 0.5) * (1 - 0.90 * bOn3);
        ladC.tag.style.opacity = (1 - bOn3).toFixed(3);
        ladC.cap.style.opacity = (1 - bOn3).toFixed(3);
        ladC.grp.style.opacity = cOn.toFixed(3);
        ladC.dots.forEach((s, i) => {
          const ti = A.t0 + 0.35 + i * 0.2;
          s.g.style.opacity = ss(t, ti, ti + 0.3).toFixed(3);
          s.scale(1 + 0.10 * Math.sin(t * 2.0 + i * 0.7));
        });
        ladC.segs.forEach((s, i) => { s.style.opacity = (0.45 * ss(t, A.t0 + 0.5 + i * 0.2, A.t0 + 0.85 + i * 0.2)).toFixed(3); });
        // a ladder appears at B
        const aOn = ss(t, B.t0 + 0.25, B.t0 + 0.85);
        ladA.grp.style.opacity = aOn.toFixed(3);
        ladA.dots.forEach((s, i) => {
          const ti = B.t0 + 0.35 + i * 0.12;
          s.g.style.opacity = ss(t, ti, ti + 0.3).toFixed(3);
          s.scale(1 + 0.10 * Math.sin(t * 2.0 + i * 0.7 + 1.3));
        });
        ladA.segs.forEach((s, i) => { s.style.opacity = (0.5 * ss(t, B.t0 + 0.45 + i * 0.12, B.t0 + 0.8 + i * 0.12)).toFixed(3); });
        const dPulse = t >= D.t0 ? 0.5 + 0.5 * Math.sin((t - D.t0) * 3.0) : 0;
        ladA.tag.style.opacity = (0.82 + 0.18 * dPulse).toFixed(3);
      }
    }

    // --- page 4 (scene_4)
    {
      const p = PG.scene_4;
      const A = L['s04-1'], B = L['s04-2'], C = L['s04-3'], D = L['s04-4'];
      const a = ss(t, p.start, p.start + 0.45) * (1 - ss(t, p.end - 0.15, p.end + 0.3));
      setOp(g4, a);
      if (a > 0) {
        deg4.forEach((o, i) => {
          const ti = A.t0 + 0.35 + i * 0.26;
          const on = ss(t, ti, ti + 0.36);
          o.s.g.style.opacity = on.toFixed(3);
          o.roman.style.opacity = on.toFixed(3);
          o.ring.style.opacity = (on * 0.28).toFixed(3);
          let na = 0;
          if (o.d <= 4) {
            const t2 = B.t0 + 0.3 + (o.d - 1) * 0.40;
            na = ss(t, t2, t2 + 0.4);
            if (o.d < 4) na *= 1 - 0.35 * ss(t, t2 + 0.5, t2 + 0.9);
          } else {
            const t3 = C.t0 + 0.3 + (o.d - 5) * 0.38;
            na = ss(t, t3, t3 + 0.4);
          }
          o.name.style.opacity = na.toFixed(3);
          // active degree pulse
          let pl = 0;
          if (o.d <= 4) pl = Math.max(0, 1 - Math.abs((t - (B.t0 + 0.45 + (o.d - 1) * 0.40)) / 0.36));
          else pl = Math.max(0, 1 - Math.abs((t - (C.t0 + 0.45 + (o.d - 5) * 0.38)) / 0.36));
          const triOn = ss(t, D.t0 + 0.2, D.t0 + 0.9);
          const inTri = o.d === 1 || o.d === 4 || o.d === 5;
          o.s.scale(1 + 0.16 * pl + (inTri ? 0.14 * triOn * (0.6 + 0.4 * Math.sin(t * 3.2)) : 0));
          o.ring.style.opacity = Math.min(1, on * 0.28 + (inTri ? 0.7 * triOn : 0) + 0.5 * pl).toFixed(3);
          o.ring.style.stroke = o.d === 1 ? AMBER : (o.d === 4 || o.d === 5 ? BLUE : (inTri ? AMBER : 'rgba(255,246,232,0.5)'));
        });
        // octave ghost
        oct4.style.opacity = (ss(t, A.t0 + 2.1, A.t0 + 2.6) * 0.85).toFixed(3);
        octLbl.style.opacity = (ss(t, D.t0 + 0.8, D.t0 + 1.4) * 0.9).toFixed(3);
        // support arcs
        const d0 = D.t0 + 0.45;
        tri.forEach((path, i) => {
          const pr = ss(t, d0 + i * 0.42, d0 + i * 0.42 + 0.8);
          drawOn(path, pr);
          path.style.opacity = pr > 0 ? '0.95' : '0';
        });
        triLbl1.style.opacity = (ss(t, d0 + 1.1, d0 + 1.6) * 0.95).toFixed(3);
        triLbl2.style.opacity = (ss(t, d0 + 1.7, d0 + 2.2) * 0.95).toFixed(3);
      }
    }

    // --- page 5 (scene_5)
    {
      const p = PG.scene_5;
      const A = L['s05-1'], B = L['s05-2'];
      const a = ss(t, p.start, p.start + 0.42) * (1 - ss(t, p.end - 0.15, p.end + 0.3));
      setOp(g5, a);
      if (a > 0) {
        deg5.forEach((o, i) => {
          const ti = p.start + 0.15 + i * 0.09;
          const on = ss(t, ti, ti + 0.35);
          o.s.g.style.opacity = on.toFixed(3);
          o.roman.style.opacity = on.toFixed(3);
          if (o.stable) {
            const ts = A.t0 + 0.35 + [0, 0, 0.42, 0, 0.84, 0, 0][o.d];
            const rOn = ss(t, ts, ts + 0.45);
            const pump = 1 + 0.06 * Math.sin(t * 2.4 + o.d);
            o.ring.style.opacity = (rOn * 0.95).toFixed(3);
            o.ring.setAttribute('r', (24 * pump).toFixed(2));
            if (o.d === 1) {
              o.ringOut.style.opacity = (rOn * 0.65 * (0.7 + 0.3 * Math.sin(t * 2.2))).toFixed(3);
            } else {
              o.ringOut.style.opacity = '0';
            }
            o.s.scale(pump);
          } else {
            o.ring.style.opacity = '0';
            o.ringOut.style.opacity = '0';
            const fl = 0.86 + 0.14 * Math.sin(t * 3.1 + i);
            o.s.scale(fl);
          }
        });
        // gravity arcs
        const b0 = B.t0 + 0.35;
        grav5.forEach((g, i) => {
          const p0 = b0 + i * 0.52;
          const pr = ss(t, p0, p0 + 0.62);
          drawOn(g.path, pr);
          g.path.style.opacity = pr > 0 ? '0.92' : '0';
          g.head.style.opacity = ss(t, p0 + 0.5, p0 + 0.78).toFixed(3);
        });
        labTend.style.opacity = ss(t, b0 + 0.5, b0 + 1.0).toFixed(3);
        labRes.style.opacity = ss(t, b0 + 2.3, b0 + 2.8).toFixed(3);
      }
    }

    // --- page 6 (scene_6)
    {
      const p = PG.scene_6;
      const A = L['s06-1'], B = L['s06-2'], C = L['s06-3'];
      const a = ss(t, p.start, p.start + 0.42) * (1 - ss(t, p.end - 0.15, p.end + 0.3));
      setOp(g6, a);
      if (a > 0) {
        rows6.forEach((o, i) => {
          const t1 = A.t0 + 0.25 + i * 0.12;
          const t2 = A.t0 + 1.25 + i * 0.12;
          const o1 = ss(t, t1, t1 + 0.34);
          const o2 = ss(t, t2, t2 + 0.34);
          o.c1.style.opacity = o1.toFixed(3);
          o.s1.style.opacity = o1.toFixed(3);
          o.num1.style.opacity = o1.toFixed(3);
          o.q2.style.opacity = o2.toFixed(3);
          o.s2.style.opacity = o2.toFixed(3);
          o.num2.style.opacity = o2.toFixed(3);
          o.r1.style.opacity = o.stable ? (o1 * 0.55).toFixed(3) : '0';
          o.r2.style.opacity = o.primary ? (o2 * 0.5).toFixed(3) : '0';
          // cross highlight on degrees 3 and 4
          const isCross = o.d === 3 || o.d === 4;
          let pl = 0;
          if (isCross) {
            const tc = o.d === 4 ? B.t0 + 0.15 : B.t0 + 0.85;
            pl = Math.max(0, 1 - Math.abs((t - (tc + 0.25)) / 0.45));
            const tc3 = C.t0 + 0.35 + (o.d === 4 ? 0 : 0.28);
            pl = Math.max(pl, Math.max(0, 1 - Math.abs((t - (tc3 + 0.2)) / 0.5)));
          }
          const pump = 1 + 0.08 * pl;
          o.r1.setAttribute('r', ((o.stable ? 32 : 24) * pump).toFixed(2));
          o.r2.setAttribute('r', ((o.primary ? 32 : 24) * pump).toFixed(2));
          if (isCross) {
            o.r1.style.opacity = Math.max(o.stable ? o1 * 0.55 : o1 * 0.7 * ss(t, B.t0, B.t0 + 0.4), 0.15 + 0.85 * pl).toFixed(3);
            o.r2.style.opacity = Math.max(o.primary ? o2 * 0.5 : o2 * 0.7 * ss(t, B.t0, B.t0 + 0.4), 0.15 + 0.85 * pl).toFixed(3);
            o.r1.style.stroke = o.d === 4 ? VIOLET : BLUE;
            o.r2.style.stroke = o.d === 3 ? VIOLET : AMBER;
          }
        });
        conn4.style.opacity = ss(t, B.t0 + 0.2, B.t0 + 0.6).toFixed(3);
        conn3.style.opacity = ss(t, B.t0 + 0.9, B.t0 + 1.3).toFixed(3);
      }
    }

    // --- page 7 (scene_7)
    {
      const p = PG.scene_7;
      const A = L['s07-1'], B = L['s07-2'], C = L['s07-3'];
      const a = ss(t, p.start, p.start + 0.42) * (1 - ss(t, p.end - 0.15, p.end + 0.3));
      setOp(g7, a);
      if (a > 0) {
        const b3 = ss(t, C.t0 - 0.1, C.t0 + 0.7);
        // melody orbit + notes (visible from line A)
        const mOn = ss(t, A.t0 - 0.1, A.t0 + 0.5);
        lineM.style.opacity = (mOn * 0.9).toFixed(3);
        const flashAt = (t0, step, i) => Math.max(0, 1 - Math.abs((t - (t0 + 0.35 + i * step + 0.2)) / 0.4));
        mel7.forEach((s, i) => {
          const ti = A.t0 + 0.3 + i * 0.26;
          const on = ss(t, ti, ti + 0.32);
          const fl = Math.max(flashAt(A.t0, 0.42, i), flashAt(B.t0, 0.36, i), flashAt(C.t0, 0.36, i));
          s.g.style.opacity = on.toFixed(3);
          s.scale(1 + 0.35 * fl);
        });
        // bass A (from line B)
        const aOn = ss(t, B.t0 - 0.1, B.t0 + 0.55) * (1 - 0.72 * b3);
        lineA.style.opacity = (aOn * 0.95).toFixed(3);
        bassA7.forEach((s, i) => {
          const ti = B.t0 + 0.3 + i * 0.34;
          s.g.style.opacity = (ss(t, ti, ti + 0.32) * (1 - b3)).toFixed(3);
          const fl = flashAt(B.t0, 0.34, i);
          s.scale(1 + 0.3 * fl);
        });
        // bass B (from line C)
        const bOn = b3;
        lineB.style.opacity = (bOn * 0.95).toFixed(3);
        bassB7.forEach((s, i) => {
          const ti = C.t0 + 0.25 + i * 0.34;
          s.g.style.opacity = (ss(t, ti, ti + 0.32)).toFixed(3);
          const fl = flashAt(C.t0, 0.34, i);
          s.scale(1 + 0.3 * fl);
        });
        // centre star: amber at C, blue shifted at C7b after line C
        cStarA.g.style.opacity = (1 - 0.9 * b3).toFixed(3);
        cStarA.g.setAttribute('transform', 'translate(' + (C7b.x - C7.x) * b3 + ' ' + (C7b.y - C7.y) * b3 + ')');
        cRingA.style.opacity = (0.5 * (1 - b3) * (0.7 + 0.3 * Math.sin(t * 2.0))).toFixed(3);
        cStarB.g.style.opacity = b3.toFixed(3);
        cStarB.scale(1 + 0.08 * Math.sin(t * 2.3));
        cRingB.style.opacity = (0.55 * b3 * (0.7 + 0.3 * Math.sin(t * 2.1))).toFixed(3);
        tag7M.style.opacity = mOn.toFixed(3);
        tag7B.style.opacity = Math.max(aOn, bOn).toFixed(3);
        chipA.style.opacity = (ss(t, B.t0, B.t0 + 0.5) * (1 - 0.62 * b3)).toFixed(3);
        chipB.style.opacity = ss(t, C.t0, C.t0 + 0.5).toFixed(3);
      }
    }

    // --- page 8 (scene_8)
    {
      const p = PG.scene_8;
      const l2 = L['s08-2'], l3 = L['s08-3'], l4 = L['s08-4'], l5 = L['s08-5'];
      const a = ss(t, p.start, p.start + 0.45) * (1 - ss(t, p.end - 0.15, p.end + 0.3));
      setOp(g8, a);
      if (a > 0) {
        const k1 = [[0, 0.42], [l2.t0, 1.0], [l4.t0, 0.52], [l5.t0 + 0.15, 0.84]];
        const k2 = [[0, 0.42], [l2.t0, 0.88], [l4.t0, 0.48], [l5.t0 + 0.15, 0.80]];
        const k3 = [[0, 0.42], [l2.t0, 0.24], [l3.t0, 1.0], [l4.t0, 0.6], [l5.t0 + 0.15, 0.86]];
        const a1 = kf(t, k1), a2 = kf(t, k2), a3 = kf(t, k3);
        b8a.blk.style.opacity = a1.toFixed(3);
        b8b.blk.style.opacity = a2.toFixed(3);
        b8c.blk.style.opacity = a3.toFixed(3);
        // slow shimmer on stars / ribbons
        b8a.rb.setAttribute('transform', 'translate(0 ' + (2.5 * Math.sin(t * 1.3)).toFixed(2) + ')');
        b8b.rb.setAttribute('transform', 'translate(0 ' + (2.5 * Math.sin(t * 1.1 + 1.0)).toFixed(2) + ')');
        b8c.rb.setAttribute('transform', 'translate(0 ' + (2.5 * Math.sin(t * 0.9 + 2.0)).toFixed(2) + ')');
      }
    }

    // --- page 9 (scene_9) + endcard
    {
      const p = PG.scene_9;
      const A = L['s09-1'];
      const a = ss(t, p.start, p.start + 0.4) * (1 - 0.72 * endA);
      setOp(g9, a);
      if (a > 0) {
        const pr = ss(t, A.t0 + 0.3, A.t0 + 2.6);
        drawOn(bandPath, pr);
        bandPath.style.opacity = '0.95';
        drawOn(bandPath2, ss(t, A.t0 + 0.8, A.t0 + 3.1));
        bandPath2.style.opacity = '0.9';
        bandStars.forEach((s, i) => {
          const p_i = i / (NB - 1);
          const on = ss(pr, p_i - 0.06, p_i + 0.06);
          s.g.style.opacity = on.toFixed(3);
          s.scale(1 + 0.18 * Math.sin(t * 1.7 + i * 0.9));
        });
      }
    }

    // --- endcard
    const ec = document.getElementById('endcard');
    const ea = ss(t, L['s09-2'].t0 - 0.35, L['s09-2'].t0 + 0.4);
    ec.style.opacity = (ea * 0.97).toFixed(3);
    ec.style.transform = 'translateY(' + ((1 - ea) * 16).toFixed(1) + 'px)';
  }

  return { update };
}
