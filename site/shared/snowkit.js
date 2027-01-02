// site/shared/snowkit.js
// Small SVG toolkit for the chapter-06 snow scenes (ladders, pills, key circles, arcs).
import * as G from './gfx.js';

export const GOLD = '#ffcf8f';
export const ICE = '#8fd0ff';
export const CORAL = '#ff9a86';
export const INK = '#f4f8ff';
export const SUB = '#cfe1f5';
export const WARM = '#ffe6c0';
export const DIM = 'rgba(207,225,245,0.78)';
export const LINE = 'rgba(207,225,245,0.26)';
export const PANEL = 'rgba(10,20,36,0.74)';

export const D2R = Math.PI / 180;

// quadratic arc with a bulge (negative bulge = arch upward for left->right chords)
export function arc(parent, x1, y1, x2, y2, bulge, color, width = 3) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / L) * bulge, cy = my + (dx / L) * bulge;
  return G.growPath(parent, G.quadPath(x1, y1, cx, cy, x2, y2), color, width);
}

// ascending scale ladder ("staircase") on the slope.
// notes: [{ n:'C', d:'Ⅰ', dy:0, hl:false, gid:'s3_flat6', tag:'导音' }]
// gaps:  'W' whole | 'H' half | { w:'H'|'W'|'A', lab:'半'|'全'|'增'|'' } (A = augmented, wider)
export function ladder(parent, o) {
  const rw = o.rw === undefined ? 84 : o.rw;
  const rh = o.rh === undefined ? 46 : o.rh;
  const rise = o.rise === undefined ? 40 : o.rise;
  const last = o.last === undefined ? 44 : o.last;
  const barH = o.barH === undefined ? 5 : o.barH;
  const n = o.notes.length;
  const gapAt = (i) => {
    const g0 = o.gaps[i] === undefined ? 'W' : o.gaps[i];
    if (typeof g0 === 'string') return { w: g0, lab: g0 === 'H' ? '半' : '全' };
    return { w: g0.w || 'W', lab: g0.lab === undefined ? (g0.w === 'H' ? '半' : '全') : g0.lab };
  };
  const steps = [];
  let x = o.x0;
  let prevY = null;
  for (let i = 0; i < n; i++) {
    const s = o.notes[i];
    const y = o.y0 - i * rise + (s.dy || 0);
    const gcur = i < n - 1 ? gapAt(i) : null;
    const w = gcur ? (gcur.w === 'H' ? rh : (gcur.w === 'A' ? rw + 14 : rw)) : last;
    const host = s.gid ? G.group(parent, s.gid) : parent;
    if (i > 0) {
      const y1 = Math.min(prevY, y + barH), y2 = Math.max(prevY, y + barH);
      G.mk(host, 'line', { x1: x, y1: y1, x2: x, y2: y2, stroke: LINE, 'stroke-width': 2 });
      const gp = gapAt(i - 1);
      const nearHl = s.hl || s.tag || o.notes[i - 1].hl || o.notes[i - 1].tag;
      if (gp.lab && !nearHl) G.txt(host, x - 6, y - 36, gp.lab, { size: 15, fill: gp.w === 'A' ? CORAL : DIM, anchor: 'end' });
    }
    G.mk(host, 'rect', { x: x, y: y, width: w, height: barH, rx: 2.5, fill: s.hl ? CORAL : 'rgba(244,248,255,0.70)', opacity: s.hl ? 0.95 : 0.72 });
    const dot = G.dot(host, x, y, s.hl ? 6.5 : 5, s.hl ? CORAL : (i === 0 ? GOLD : ICE), 3.6);
    const nm = G.txt(host, x + w / 2, y - 16, s.n, { size: s.hl ? 25 : 23, fill: s.hl ? CORAL : (i === 0 ? WARM : INK), weight: s.hl ? 600 : 400 });
    const dg = G.txt(host, x + w / 2, y + 30, s.d || '', { size: 17, fill: DIM });
    if (s.tag) G.txt(host, x + w / 2, y - 46, s.tag, { size: 18, fill: CORAL });
    steps.push({ g: host, dot, nm, dg, x, y, w });
    prevY = y;
    x += w;
  }
  return steps;
}

// row of note pills (for melodic forms / mode rows)
export function pillRow(parent, o) {
  const r = o.r || 21;
  const step = o.step || 62;
  const g = o.id ? G.group(parent, o.id) : parent;
  const items = [];
  const hi = o.hi || [];
  o.notes.forEach((n, i) => {
    const x = o.x + i * step;
    const h = hi.indexOf(i) >= 0;
    const col = h ? CORAL : (o.color || (i === 0 ? GOLD : ICE));
    const c = G.mk(g, 'circle', { cx: x, cy: o.y, r, fill: PANEL, stroke: col, 'stroke-width': h ? 2.6 : 1.8 });
    const t = G.txt(g, x, o.y + 7, n, { size: n.length > 2 ? 15 : 19, fill: col, weight: h ? 600 : 400 });
    items.push({ c, t, x, y: o.y, hl: h });
  });
  return { g, items };
}

// 15-cell circle of fifths; k = 0 (C, top), 1..7 clockwise sharps, 8..14 flats
export function keyCircle(parent, o) {
  const g = G.group(parent, o.id || '');
  const subs = {
    zero: G.group(g, o.zeroId || ''),
    sharp: G.group(g, o.sharpId || ''),
    flat: G.group(g, o.flatId || '')
  };
  G.ring(g, o.cx, o.cy, o.r, 'rgba(207,225,245,0.20)', 1.6);
  const cells = [];
  const rr = o.r + (o.off || 36);
  for (let k = 0; k < 15; k++) {
    const a = (-90 + k * 24) * D2R;
    const x = o.cx + o.r * Math.cos(a), y = o.cy + o.r * Math.sin(a);
    const host = k === 0 ? subs.zero : (k <= 7 ? subs.sharp : subs.flat);
    const c = G.dot(host, x, y, k === 0 ? 6.5 : 4.5, k === 0 ? GOLD : (k <= 7 ? GOLD : ICE), 3.0);
    const lb = G.txt(host, o.cx + rr * Math.cos(a), o.cy + rr * Math.sin(a) + 6, o.names[k], { size: 18, fill: k === 0 ? WARM : INK });
    cells.push({ k, x, y, c, lb, host });
  }
  return { g, subs, cells };
}

// rounded translucent card
export function card(parent, x, y, w, h, color, fill) {
  const g = G.group(parent, '');
  G.mk(g, 'rect', { x, y, width: w, height: h, rx: 10, fill: fill || PANEL, stroke: color, 'stroke-width': 1.6, opacity: 0.96 });
  G.mk(g, 'rect', { x, y: y + 10, width: 5, height: h - 20, rx: 2.5, fill: color });
  return g;
}

// small inline tag (text only)
export function tag(parent, x, y, str, color, anchor = 'start', size = 21) {
  return G.txt(parent, x, y, str, { size, fill: color, anchor, ls: 1 });
}
