// Chapter 04 poster: night-sky stage + seven-degree arc with support triangle.
import * as THREE from 'three';
import { createStage3 } from '../../shared/stage3.js';
import { createSpace } from '../../shared/space.js';
import { svgEl, degree } from '../../shared/notation.js';

const canvas = document.getElementById('gl');
const W = canvas.width;
const H = canvas.height;
const stage = createStage3(canvas, { w: W, h: H });
const space = createSpace(stage.scene, { pixelScale: W / 1920 });
space.setPixelScale(W / 1920);
space.update(14.0, { dawn: 1, stars: 1, dust: 0.46, yaw: 0.62 });
stage.camera.position.set(0.2, 0.75, 14.4);
stage.camera.lookAt(0, 0.15, 0);
stage.bloom.strength = 0.70;
stage.bloom.radius = 0.74;
stage.bloom.threshold = 0.76;
stage.finalPass.uniforms.uWarm.value = 0.12;
stage.finalPass.uniforms.uGrain.value = 0.026;
stage.finalPass.uniforms.uVig.value = 0.40;
stage.finalPass.uniforms.uTime.value = 14.0;

const art = document.getElementById('art');
const AMBER = '#ffcf8a';
const BLUE = '#9fe6ff';
const WHITE = '#fff6e8';
const WARM = '#ffe9c9';

const rad = (d) => (d * Math.PI) / 180;
function txt(x, y, str, o = {}) {
  const el = svgEl('text', {
    x, y, 'font-size': o.size || 26, fill: o.fill || WHITE,
    'text-anchor': o.anchor || 'middle', 'font-weight': o.weight || 400,
    'letter-spacing': o.ls === undefined ? 1 : o.ls, opacity: o.op === undefined ? 1 : o.op
  }, art);
  if (o.cls) el.setAttribute('class', o.cls);
  el.textContent = str;
  return el;
}
function starDot(x, y, r, grad, core = WHITE, haloK = 4.4) {
  const g = svgEl('g', {}, art);
  svgEl('circle', { cx: x, cy: y, r: r * haloK, fill: 'url(#' + grad + ')' }, g);
  svgEl('circle', { cx: x, cy: y, r, fill: core }, g);
  return g;
}

// ---------------------------------------------------------------- arc of seven degrees
const AC = { cx: 980, cy: 892, R: 352 };
const AP = [];
for (let k = 0; k <= 7; k++) {
  const th = rad(180 - (k * 180) / 7);
  AP.push({ x: AC.cx + AC.R * Math.cos(th), y: AC.cy - AC.R * Math.sin(th) });
}
// faint guide arc
svgEl('path', {
  d: 'M ' + AP[0].x.toFixed(1) + ' ' + AP[0].y.toFixed(1) + ' A ' + AC.R + ' ' + AC.R + ' 0 0 1 ' + AP[7].x.toFixed(1) + ' ' + AP[7].y.toFixed(1),
  fill: 'none', stroke: 'rgba(159,230,255,0.24)', 'stroke-width': 2, 'stroke-dasharray': '4 11'
}, art);

for (let d = 1; d <= 7; d++) {
  const P = AP[d - 1];
  const info = degree(d);
  const r = d === 1 ? 14 : (d === 4 || d === 5 ? 11 : 8.6);
  const grad = d === 1 ? 'gA' : (d === 4 || d === 5 ? 'gB' : 'gW');
  const core = d === 1 ? '#fff6e8' : (d === 4 || d === 5 ? '#eafaff' : WHITE);
  starDot(P.x, P.y, r, grad, core, 4.8);
  const dx = (P.x - AC.cx) / AC.R;
  const dy = (P.y - AC.cy) / AC.R;
  const lx = P.x + dx * 70;
  const ly = P.y + dy * 70;
  txt(lx, ly - 6, info.roman, { size: 42, fill: d === 1 ? AMBER : WHITE, cls: 'rm' });
  txt(lx, ly + 34, info.name, { size: 31, fill: d === 1 || d === 4 || d === 5 ? WARM : 'rgba(255,236,208,0.82)', ls: 2 });
}
// octave ghost
svgEl('circle', { cx: AP[7].x, cy: AP[7].y, r: 8, fill: 'none', stroke: 'rgba(255,207,138,0.75)', 'stroke-width': 2.4, 'stroke-dasharray': '5 5' }, art);
txt(AP[7].x + 8, AP[7].y + 52, '回到主音 · 高八度', { size: 25, fill: 'rgba(255,236,208,0.74)', ls: 1 });

// support triangle  I - V - IV - I
const p1 = AP[0], p4 = AP[3], p5 = AP[4];
function pushOut(mx, my, dist) {
  const dx = mx - AC.cx;
  const dy = my - AC.cy;
  const l = Math.hypot(dx, dy) || 1;
  return { x: mx + (dx / l) * dist, y: my + (dy / l) * dist };
}
const c15 = pushOut((p1.x + p5.x) / 2, (p1.y + p5.y) / 2, 100);
const c54 = pushOut((p5.x + p4.x) / 2, (p5.y + p4.y) / 2, 92);
const c41 = pushOut((p4.x + p1.x) / 2, (p4.y + p1.y) / 2, 100);
function arc(a, b, c, col) {
  svgEl('path', {
    d: 'M ' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' Q ' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1),
    fill: 'none', stroke: col, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.95
  }, art);
}
arc(p1, p5, c15, AMBER);
arc(p5, p4, c54, BLUE);
arc(p4, p1, c41, AMBER);

// ---------------------------------------------------------------- legend block (left)
const LX = 150;
const LY = 560;
svgEl('rect', { x: LX - 26, y: LY - 44, width: 5, height: 214, fill: 'rgba(255,207,138,0.75)' }, art);
txt(LX, LY - 6, '稳定音级', { size: 30, fill: BLUE, anchor: 'start', ls: 3 });
txt(LX + 176, LY - 6, 'Ⅰ  Ⅲ  Ⅴ', { size: 34, fill: BLUE, anchor: 'start', cls: 'rm', ls: 6 });
txt(LX, LY + 44, '正音级', { size: 30, fill: AMBER, anchor: 'start', ls: 3 });
txt(LX + 176, LY + 44, 'Ⅰ  Ⅳ  Ⅴ', { size: 34, fill: AMBER, anchor: 'start', cls: 'rm', ls: 6 });
txt(LX, LY + 94, 'Ⅳ 正而不稳', { size: 30, fill: '#d9ccff', anchor: 'start', ls: 2 });
txt(LX, LY + 138, 'Ⅲ 稳而副', { size: 30, fill: '#d9ccff', anchor: 'start', ls: 2 });
txt(LX - 26, LY + 196, '两套分类，各看一件事', { size: 24, fill: 'rgba(255,236,208,0.74)', anchor: 'start', ls: 2 });

// ---------------------------------------------------------------- decorative constellation (upper right, faint)
{
  const c = { x: 1656, y: 772 };
  const pts = [];
  for (let i = 0; i < 7; i++) {
    const a = rad(-90 + i * 51.43);
    pts.push({ x: c.x + Math.cos(a) * 96, y: c.y + Math.sin(a) * 80 });
  }
  const g = svgEl('g', { opacity: 0.42 }, art);
  for (let i = 0; i < 7; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % 7];
    svgEl('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: 'rgba(159,230,255,0.55)', 'stroke-width': 1.6, 'stroke-dasharray': '6 8' }, g);
  }
  pts.forEach((p, i) => {
    svgEl('circle', { cx: p.x, cy: p.y, r: 22, fill: 'url(#gW)' }, g);
    svgEl('circle', { cx: p.x, cy: p.y, r: 3.6, fill: WHITE }, g);
  });
  svgEl('circle', { cx: c.x, cy: c.y, r: 56, fill: 'url(#gA)' }, g);
  svgEl('circle', { cx: c.x, cy: c.y, r: 7.5, fill: '#fff6e8' }, g);
  txt(c.x, c.y + 92, '主音', { size: 27, fill: AMBER, ls: 4, op: 0.9 });
}

// ---------------------------------------------------------------- render
stage.composer.render();
window.__ready = true;
