// Chapter 03 upper-episode poster: sunset coast + staff ladder of seven note values.
import * as THREE from 'three';
import { createStage3 } from '../../shared/stage3.js';
import { createOcean } from '../../shared/ocean.js';
import { svgEl, Staff, yOf, noteGlyph, clefGlyph, textAt } from '../../shared/notation.js';

const canvas = document.getElementById('gl');
const W = canvas.width;
const H = canvas.height;
const stage = createStage3(canvas, { w: W, h: H });
const ocean = createOcean(stage.scene);
ocean.update(14.0, { dawn: 1 });
stage.camera.position.set(0, 3.1, 17.0);
stage.camera.lookAt(-10.4, 0.9, -6.0);
stage.bloom.strength = 0.52;
stage.finalPass.uniforms.uGrain.value = 0.026;
stage.finalPass.uniforms.uVig.value = 0.38;

const art = document.getElementById('art');
const labelsEl = document.getElementById('labels');

function lab(html, cls, x, y) {
  const el = document.createElement('div');
  el.className = 'pl ' + (cls || '');
  el.innerHTML = html.replace(/[¹²³⁴⁵]/g, (m) => '<sup>' + m + '</sup>');
  el.style.left = (x - 150) + 'px';
  el.style.top = (y - 40) + 'px';
  el.style.width = '300px';
  labelsEl.appendChild(el);
  return el;
}

// ---------------------------------------------------------------- board
svgEl('rect', { x: 96, y: 452, width: 1728, height: 552, rx: 22, fill: 'rgba(6,20,26,0.72)', stroke: 'rgba(255,180,92,0.34)', 'stroke-width': 1.8 }, art);
svgEl('line', { x1: 140, y1: 453.4, x2: 1782, y2: 453.4, stroke: 'rgba(255,220,170,0.34)', 'stroke-width': 1.1 }, art);
svgEl('rect', { x: 96, y: 452, width: 14, height: 552, rx: 5, fill: 'rgba(255,180,92,0.62)' }, art);

const S = { x: 180, y: 574, gap: 52, width: 29.2 };
const st = new Staff(art, { ...S, clef: 'G' });
const DURS = ['w', 'h', 'q', '8', '16', '32', '64'];
const NAMES = ['全音符', '二分音符', '四分音符', '八分音符', '十六分音符', '三十二分音符', '六十四分音符'];
const BEATS = ['4 拍', '2 拍', '1 拍', '½ 拍', '¼ 拍', '⅛ 拍', '1/16 拍'];
const TAILS = [0, 0, 0, 1, 2, 3, 4];
const X = [3.7, 7.7, 11.7, 15.7, 19.7, 23.7, 27.7];
for (let i = 0; i < 7; i++) {
  st.note({ x: X[i], p: 3, dur: DURS[i], up: true });
}
// accent halo under each column (bar of relative duration)
X.forEach((x, i) => {
  const h = [46, 36, 28, 21, 15, 10, 6][i];
  svgEl('rect', { x: S.x + S.gap * x - 5, y: 764, width: 10, height: h, rx: 3, fill: 'rgba(255,180,92,0.75)' }, art);
  lab('<b>' + NAMES[i] + '</b><i>' + BEATS[i] + ' · 符尾 ' + TAILS[i] + '</i>', '', S.x + S.gap * x, 858);
});

// caption inside the board top band
lab('七级时值　·　相邻两级 2 : 1　·　休止符走同样的台阶', 'cap', 960, 496);
// left-bottom note
lab('以四分音符 = 1：4 · 2 · 1 · ½ · ¼ · ⅛ · 1/16', 'cap', 520, 960);

// ---------------------------------------------------------------- render
stage.composer.render();
window.__ready = true;
