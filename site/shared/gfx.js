// site/shared/gfx.js
// Small SVG helper kit for the chapter-05 sea scenes (and posters).
export const INK = '#eaf7f6';
export const TEAL = '#7fe3d0';
export const WARM = '#ffe0b8';
export const CORAL = '#ff9e80';
export const CYAN = '#9fe6ff';
export const DIMT = 'rgba(216,238,240,0.74)';
export const DEEP = '#0a2a38';

export const JIE = ['宫', '商', '角', '徵', '羽'];
export const SOLFEGE = ['do', 're', 'mi', 'sol', 'la'];
export const PIAN = ['清角', '变徵', '变宫', '闰'];

export function group(parent, id) {
  const g = parent.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'g');
  if (id) g.setAttribute('id', id);
  parent.appendChild(g);
  g.__o = -1;
  return g;
}

export function mk(parent, tag, attrs = {}, text) {
  const el = parent.ownerDocument.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs) {
    if (attrs[k] === undefined || attrs[k] === null) continue;
    el.setAttribute(k, attrs[k]);
  }
  if (text !== undefined) el.textContent = text;
  parent.appendChild(el);
  return el;
}

export function setOp(g, a) {
  const v = a <= 0.002 ? 0 : a > 1 ? 1 : Math.round(a * 1000) / 1000;
  if (g.__o !== v) { g.__o = v; g.style.opacity = v === 0 ? '0' : String(v); }
}
export function show(el, a) {
  const v = a <= 0.002 ? 0 : a > 1 ? 1 : Math.round(a * 1000) / 1000;
  if (el.__o !== v) { el.__o = v; el.style.opacity = String(v); }
}

export function txt(parent, x, y, str, o = {}) {
  const el = mk(parent, 'text', {
    x, y,
    'font-size': o.size || 26,
    fill: o.fill || INK,
    'text-anchor': o.anchor || 'middle',
    'font-weight': o.weight || 400,
    'letter-spacing': o.ls === undefined ? 1 : o.ls
  }, str);
  if (o.cls) el.setAttribute('class', o.cls);
  return el;
}

// glowing dot: halo circle + core circle
export function dot(parent, x, y, r, color, halo = 4.2) {
  const g = mk(parent, 'g', {});
  const h = mk(g, 'circle', { cx: x, cy: y, r: r * halo, fill: color, opacity: 0.20 });
  const h2 = mk(g, 'circle', { cx: x, cy: y, r: r * halo * 0.55, fill: color, opacity: 0.30 });
  const c = mk(g, 'circle', { cx: x, cy: y, r, fill: '#f2fffb' });
  const s = mk(g, 'circle', { cx: x, cy: y, r: r * 0.55, fill: color, opacity: 0.85 });
  return {
    g, h, h2, c,
    scale(k) {
      if (k === 1) { g.removeAttribute('transform'); return; }
      g.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + k.toFixed(3) + ') translate(' + (-x) + ' ' + (-y) + ')');
    }
  };
}

export function ring(parent, cx, cy, r, color, width = 2, dash = null) {
  const a = { cx, cy, r, fill: 'none', stroke: color, 'stroke-width': width };
  if (dash) a['stroke-dasharray'] = dash;
  return mk(parent, 'circle', a);
}

export function ellipsePts(cx, cy, rx, ry, rotDeg, n, startDeg = 0, sweep = 360) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const d = startDeg + (sweep * i) / (n === 1 ? 1 : (sweep === 360 ? n : n - 1));
    const a = (d * Math.PI) / 180;
    const x = rx * Math.cos(a);
    const y = ry * Math.sin(a);
    const r = (rotDeg * Math.PI) / 180;
    out.push({ x: cx + x * Math.cos(r) - y * Math.sin(r), y: cy + x * Math.sin(r) + y * Math.cos(r) });
  }
  return out;
}

export function circlePts(cx, cy, r, n, startDeg = -90) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = ((startDeg + (360 * i) / n) * Math.PI) / 180;
    out.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), a: startDeg + (360 * i) / n });
  }
  return out;
}

export function quadPath(x1, y1, cx, cy, x2, y2) {
  return 'M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Q ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1);
}

// stroke-grow path: give pathLength=1 and dasharray "1 1"
export function growPath(parent, d, color, width, opacity = 0.95) {
  return mk(parent, 'path', {
    d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round',
    pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, opacity
  });
}
export function grow(path, p) {
  path.setAttribute('stroke-dashoffset', (1 - Math.min(1, Math.max(0, p))).toFixed(4));
}

export function chip(parent, x, y, w, h, color) {
  const g = mk(parent, 'g', {});
  mk(g, 'rect', { x, y, width: w, height: h, rx: 8, fill: 'rgba(5,24,32,0.78)', stroke: 'rgba(127,227,208,0.32)', 'stroke-width': 1.6 });
  mk(g, 'rect', { x, y, width: 5, height: h, rx: 2, fill: color });
  return g;
}

// five-degree ring layout: 宫 at top, then 商 角 徵 羽 clockwise
export function ring5(cx, cy, r, startDeg = -90) {
  const names = ['宫', '商', '角', '徵', '羽'];
  return circlePts(cx, cy, r, 5, startDeg).map((p, i) => ({ ...p, name: names[i], idx: i }));
}

// polyline through points
export function wavePath(pts) {
  return pts.map((p, i) => (i ? 'L ' : 'M ') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ');
}
