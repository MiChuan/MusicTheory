// ch05b poster: shallow sea + three seven-note rows (清乐 / 雅乐 / 燕乐)
import * as THREE from 'three';
import { createStage3 } from '../../shared/stage3.js';
import { createSea } from '../../shared/sea.js';
import * as G from '../../shared/gfx.js';

const canvas = document.getElementById('gl');
const W = canvas.width, H = canvas.height;
const stage = createStage3(canvas, { w: W, h: H });
const sea = createSea(stage.scene, { variant: 'shallow' });
sea.setPixelScale(W / 1920);
stage.camera.position.set(0, 5.2, 14.2);
stage.camera.lookAt(0, 0.9, -46);
sea.update(12.0, { fade: 1 });
stage.bloom.strength = 0.30;
stage.bloom.radius = 0.70;
stage.bloom.threshold = 0.93;
stage.finalPass.uniforms.uWarm.value = 0.55;
stage.finalPass.uniforms.uGrain.value = 0.022;
stage.finalPass.uniforms.uVig.value = 0.34;
stage.finalPass.uniforms.uTime.value = 12.0;

const art = document.getElementById('art');
const ROWS = [
  { y: 800, name: '清乐', items: ['宫', '商', '角', '清角', '徵', '羽', '变宫'], low: ['', '', '', 'F', '', '', 'B'] },
  { y: 1010, name: '雅乐', items: ['宫', '商', '角', '变徵', '徵', '羽', '变宫'], low: ['', '', '', 'F♯', '', '', 'B'] },
  { y: 1220, name: '燕乐', items: ['宫', '商', '角', '清角', '徵', '羽', '闰'], low: ['', '', '', 'F', '', '', 'B♭'] }
];
const X0 = 540, DX = 150;
G.txt(art, 112, 690, '五声 ＋ 两个偏音 → 清乐 · 雅乐 · 燕乐，各五种', { size: 30, fill: G.INK, anchor: 'start', ls: 2 });
G.txt(art, 1810, 690, '九个阶名：正音 5 ＋ 偏音 4', { size: 28, fill: G.WARM, anchor: 'end', ls: 1 });
ROWS.forEach((r) => {
  G.txt(art, X0 - 46, r.y + 12, r.name, { size: 44, fill: G.WARM, anchor: 'end', ls: 3 });
  r.items.forEach((nm, k) => {
    const x = X0 + k * DX;
    const pian = k === 3 || k === 6;
    G.dot(art, x, r.y, pian ? 13 : 10, pian ? G.CORAL : (k === 0 ? G.WARM : G.TEAL), 4.0);
    G.txt(art, x, r.y + 52, nm, { size: 32, fill: pian ? G.CORAL : G.INK });
    if (r.low[k]) G.txt(art, x, r.y + 90, r.low[k], { size: 27, fill: 'rgba(255,190,165,0.92)' });
  });
  G.mk(art, 'line', { x1: X0 - 36, y1: r.y + 120, x2: X0 + 6 * DX + 66, y2: r.y + 120, stroke: 'rgba(127,227,208,0.20)', 'stroke-width': 2 });
});

stage.composer.render();
window.__ready = true;
