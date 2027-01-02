// ch06c poster: aurora summit + seven white-key modes grid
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
const snow = createSnow(stage.scene, { variant: 'aurora' });
snow.setPixelScale(W / 1920);
stage.camera.position.set(0.6, 32.0, 12.0);
stage.camera.lookAt(8, 33.0, -150);
snow.update(14.0, { fade: 1 });
stage.bloom.strength = 0.38;
stage.bloom.radius = 0.72;
stage.bloom.threshold = 0.90;
stage.finalPass.uniforms.uWarm.value = 0.0;
stage.finalPass.uniforms.uGrain.value = 0.022;
stage.finalPass.uniforms.uVig.value = 0.36;
stage.finalPass.uniforms.uTime.value = 14.0;

const art = document.getElementById('art');
const MODES = [
  { m: '伊奥尼亚 = 自然大调', n: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], c: K.GOLD },
  { m: '多利亚', n: ['D', 'E', 'F', 'G', 'A', 'B', 'C'], c: K.SUB },
  { m: '弗里几亚', n: ['E', 'F', 'G', 'A', 'B', 'C', 'D'], c: K.SUB },
  { m: '利底亚', n: ['F', 'G', 'A', 'B', 'C', 'D', 'E'], c: K.SUB },
  { m: '混合利底亚', n: ['G', 'A', 'B', 'C', 'D', 'E', 'F'], c: K.SUB },
  { m: '爱奥利亚 = 自然小调', n: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], c: K.ICE },
  { m: '洛克里亚', n: ['B', 'C', 'D', 'E', 'F', 'G', 'A'], c: K.SUB }
];
G.txt(art, 150, 992, '同一组白键音 · 七个主音 → 七种调式', { size: 28, fill: K.WARM, anchor: 'start', ls: 2 });
MODES.forEach((md, r) => {
  const y = 1056 + r * 44;
  md.n.forEach((n, j) => {
    const x = 170 + j * 64;
    const first = j === 0;
    G.mk(art, 'circle', { cx: x, cy: y, r: 19, fill: first ? 'rgba(255,207,143,0.18)' : 'rgba(8,16,32,0.68)', stroke: first ? K.GOLD : 'rgba(207,225,245,0.35)', 'stroke-width': first ? 2.4 : 1.4 });
    G.txt(art, x, y + 6, n, { size: 18, fill: first ? K.WARM : K.INK });
  });
  G.txt(art, 640, y + 8, md.m, { size: 25, fill: md.c, anchor: 'start', ls: 1 });
});
G.txt(art, 1830, 1040, '调的明确法', { size: 28, fill: K.WARM, anchor: 'end', ls: 3 });
G.txt(art, 1830, 1082, '调号 → 主音 → 临时变音', { size: 22, fill: K.DIM, anchor: 'end', ls: 1 });
G.txt(art, 1830, 1122, '主和弦：大三 → 大调 · 小三 → 小调', { size: 20, fill: K.DIM, anchor: 'end', ls: 1 });

stage.composer.render();
window.__ready = true;
