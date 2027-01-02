// site/shared/intervalkit.js
// Small SVG toolkit for the chapter-07 interval scenes (rulers, note pills, arcs, cards, dots).
import * as G from './gfx.js';

export const GOLD = '#ffcf8f';
export const ICE = '#6fe0d2';
export const CORAL = '#ff8f7a';
export const INK = '#f4f8ff';
export const SUB = '#cfe1f5';
export const WARM = '#ffe6c0';
export const DIM = 'rgba(207,225,245,0.78)';
export const LINE = 'rgba(207,225,245,0.26)';
export const PANEL = 'rgba(8,18,26,0.74)';

// quadratic arc with a bulge (negative bulge = arch upward for left->right chords)
export function arc(parent, x1, y1, x2, y2, bulge, color, width = 3) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / L) * bulge, cy = my + (dx / L) * bulge;
  return G.growPath(parent, G.quadPath(x1, y1, cx, cy, x2, y2), color, width);
}

// horizontal ruler of cells. items: [{ label, fill, stroke, text, sub }]
// returns [{ g, x, y, w, h, label }]
export function cells(parent, o) {
  const w = o.w === undefined ? 82 : o.w;
  const h = o.h === undefined ? 54 : o.h;
  const gap = o.gap === undefined ? 4 : o.gap;
  const out = [];
  o.items.forEach((it, i) => {
    const x = o.x + i * (w + gap);
    const g = it.gid ? G.group(parent, it.gid) : parent;
    const fill = it.fill || 'rgba(10,22,30,0.66)';
    const stroke = it.stroke || 'rgba(207,225,245,0.30)';
    G.mk(g, 'rect', { x, y: o.y, width: w, height: h, rx: 6, fill, stroke, 'stroke-width': it.sw || 1.4, opacity: it.op === undefined ? 0.95 : it.op });
    const lbl = G.txt(g, x + w / 2, o.y + h * 0.5 + (it.sub ? 0 : 7), it.label, { size: it.size || 24, fill: it.tc || INK, weight: it.weight || 400 });
    if (it.sub) G.txt(g, x + w / 2, o.y + h - 9, it.sub, { size: 14, fill: DIM });
    out.push({ g, x, y: o.y, w, h, label: it.label, rect: null });
  });
  return out;
}

// row of note pills (for melodic / harmonic figures)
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
    const t = G.txt(g, x, o.y + 7, n, { size: n.length > 2 ? 14 : 19, fill: col, weight: h ? 600 : 400 });
    items.push({ c, t, x, y: o.y, hl: h });
  });
  return { g, items };
}

// row of dots (natural-interval lights). items: [{ label, color }]
export function dots(parent, o) {
  const r = o.r || 27;
  const step = o.step || 58;
  const g = o.id ? G.group(parent, o.id) : parent;
  const out = [];
  o.items.forEach((it, i) => {
    const x = o.x + i * step;
    const c = G.dot(g, x, o.y, r, it.color || GOLD, 1.8);
    const t = G.txt(g, x, o.y + 7, it.label, { size: it.size || 21, fill: GOLD, weight: 600 });
    const s = it.sub ? G.txt(g, x, o.y + r + 26, it.sub, { size: 16, fill: it.color || SUB }) : null;
    out.push({ dot: c, t, s, x, y: o.y, r });
  });
  return { g, out };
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
