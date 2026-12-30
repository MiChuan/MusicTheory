// Chapter 03 lower-episode poster: sunset coast + a staff gallery of marks (dot, tie, fermata, sharp, 8va).
import * as THREE from 'three';
import { createStage3 } from '../../shared/stage3.js';
import { createOcean } from '../../shared/ocean.js';
import { svgEl, Staff, yOf, noteGlyph, accGlyph, textAt, slur, fermata, articulation } from '../../shared/notation.js';

const canvas = document.getElementById('gl');
const W = canvas.width;
const H = canvas.height;
const stage = createStage3(canvas, { w: W, h: H });
const ocean = createOcean(stage.scene);
ocean.update(17.5, { dawn: 1 });
stage.camera.position.set(0, 3.1, 17.0);
stage.camera.lookAt(-10.4, 0.9, -6.0);
stage.bloom.strength = 0.52;
stage.finalPass.uniforms.uGrain.value = 0.026;
stage.finalPass.uniforms.uVig.value = 0.38;

const art = document.getElementById('art');
const labelsEl = document.getElementById('labels');

function lab(html, cls, x, y, w) {
  const ww = w || 320;
  const el = document.createElement('div');
  el.className = 'pl ' + (cls || '');
  el.innerHTML = html.replace(/[¹²³⁴⁵]/g, (m) => '<sup>' + m + '</sup>');
  el.style.left = (x - ww / 2) + 'px';
  el.style.top = (y - 40) + 'px';
  el.style.width = ww + 'px';
  labelsEl.appendChild(el);
  return el;
}

// ---------------------------------------------------------------- board
svgEl('rect', { x: 96, y: 452, width: 1728, height: 552, rx: 22, fill: 'rgba(6,20,26,0.72)', stroke: 'rgba(255,180,92,0.34)', 'stroke-width': 1.8 }, art);
svgEl('line', { x1: 140, y1: 453.4, x2: 1782, y2: 453.4, stroke: 'rgba(255,220,170,0.34)', 'stroke-width': 1.1 }, art);
svgEl('rect', { x: 96, y: 452, width: 14, height: 552, rx: 5, fill: 'rgba(255,180,92,0.62)' }, art);

const S = { x: 180, y: 574, gap: 52, width: 29.2 };
const st = new Staff(art, { ...S, clef: 'G' });
const A = '#ffb45c';
const WARM = '#fff1d6';

// group 1: dotted quarter
st.note({ x: 3.9, p: 3, dur: 'q', up: true });
st.art.appendChild(svgEl('circle', { cx: 3.9 + 1.15, cy: yOf(3), r: 0.17, fill: WARM }, st.art));

// group 2: tie across two same-pitch notes
st.note({ x: 8.6, p: 2, dur: 'q' });
st.note({ x: 10.0, p: 2, dur: 'q' });
st.art.appendChild(slur(8.82, 3.66, 9.78, 3.66, 0.52, A));

// group 3: fermata
st.note({ x: 14.4, p: 3, dur: 'q' });
st.art.appendChild(fermata(14.4, -1.34, true, A, 1.15));

// group 4: sharp + note
st.note({ x: 19.8, p: 2, dur: 'q', acc: 'sharp' });

// group 5: 8va bracket over two notes
st.note({ x: 25.2, p: 2, dur: 'q' });
st.note({ x: 26.6, p: 2, dur: 'q' });
st.art.appendChild(textAt(24.05, -1.34, '8va', { size: 1.28, italic: true, fill: A }));
st.art.appendChild(svgEl('line', { x1: 25.0, x2: 27.3, y1: -0.98, y2: -0.98, stroke: A, 'stroke-width': 0.09, 'stroke-dasharray': '0.3 0.22' }));
st.art.appendChild(svgEl('line', { x1: 27.3, x2: 27.3, y1: -0.98, y2: -0.52, stroke: A, 'stroke-width': 0.09 }));

// column labels
const LX = [3.9, 9.3, 14.4, 19.6, 25.9];
const LNAME = ['附点', '延音线', '延长记号', '♯ 变音记号', '8va 移高八度'];
const LSUB = ['原时值 + 1/2', '同音高 · 时值相加', '自由延长', '升高半音', '虚线内全部移高'];
for (let i = 0; i < LX.length; i++) {
  lab('<b>' + LNAME[i] + '</b><i>' + LSUB[i] + '</i>', '', S.x + S.gap * LX[i], 858);
}

// captions
lab('断音三种：圆点 · 倒三角 · 圆点＋弧线　·　保持音两种：短横 · 短横＋圆点', 'cap', 560, 958, 900);
lab('省略记号：8va · 8 · 长休止 · 震音 · 反复', 'cap', 1440, 958, 620);

// ---------------------------------------------------------------- render
stage.composer.render();
window.__ready = true;
