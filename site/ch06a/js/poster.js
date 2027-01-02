// ch06a poster: dawn snow mountain + six forms of major / minor scale
import * as THREE from 'three';
import { createStage3 } from '../../shared/stage3.js';
import { createSnow } from '../../shared/snow.js';
import * as G from '../../shared/gfx.js';
import * as K from '../../shared/snowkit.js';

const canvas = document.getElementById('gl');
const W = canvas.width, H = canvas.height;
const stage = createStage3(canvas, { w: W, h: H });
stage.camera.aspect = W / H;
stage.camera.updateProjectionMatrix();
const snow = createSnow(stage.scene, { variant: 'dawn' });
snow.setPixelScale(W / 1920);
stage.camera.position.set(2.0, 6.8, 26.0);
stage.camera.lookAt(8, 17.0, -120);
snow.update(12.0, { fade: 1 });
stage.bloom.strength = 0.30;
stage.bloom.radius = 0.72;
stage.bloom.threshold = 0.94;
stage.finalPass.uniforms.uWarm.value = 0.46;
stage.finalPass.uniforms.uGrain.value = 0.020;
stage.finalPass.uniforms.uVig.value = 0.34;
stage.finalPass.uniforms.uTime.value = 12.0;

const art = document.getElementById('art');
const cols = [
  { cap: '自然大调', y: 1100, notes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], hi: [] },
  { cap: '和声大调', y: 1100, notes: ['C', 'D', 'E', 'F', 'G', 'A♭', 'B'], hi: [5] },
  { cap: '旋律大调', y: 1100, notes: ['C', 'D', 'E', 'F', 'G', 'A♭', 'B♭'], hi: [5, 6] },
  { cap: '自然小调', y: 1290, notes: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], hi: [] },
  { cap: '和声小调', y: 1290, notes: ['A', 'B', 'C', 'D', 'E', 'F', 'G♯'], hi: [6] },
  { cap: '旋律小调', y: 1290, notes: ['A', 'B', 'C', 'D', 'E', 'F♯', 'G♯'], hi: [5, 6] }
];
cols.forEach((c, i) => {
  const cx = 420 + (i % 3) * 520;
  K.tag(art, cx, c.y - 62, c.cap, i < 3 ? K.GOLD : K.ICE, 'middle', 27);
  c.notes.forEach((n, j) => {
    const x = cx + (j - 3) * 40;
    const h = c.hi.indexOf(j) >= 0;
    G.mk(art, 'circle', { cx: x, cy: c.y, r: 19, fill: 'rgba(8,16,32,0.72)', stroke: h ? K.CORAL : 'rgba(207,225,245,0.4)', 'stroke-width': h ? 2.6 : 1.5 });
    G.txt(art, x, c.y + 6, n, { size: n.length > 1 ? 15 : 18, fill: h ? K.CORAL : K.INK });
  });
});
G.txt(art, 150, 992, '六种大小调形式', { size: 30, fill: K.WARM, anchor: 'start', ls: 3 });
G.txt(art, 1830, 992, 'C 大调 / a 小调为例', { size: 24, fill: K.DIM, anchor: 'end', ls: 2 });

stage.composer.render();
window.__ready = true;
