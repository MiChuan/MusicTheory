// ch07b poster: noon waterfall + inversion rules and consonance rings
import * as THREE from 'three';
import { createStage3 } from '../../shared/stage3.js';
import { createJiuzhai } from '../../shared/jiuzhai.js';
import * as G from '../../shared/gfx.js';
import * as K from '../../shared/intervalkit.js';

const canvas = document.getElementById('gl');
const W = canvas.width, H = canvas.height;
const stage = createStage3(canvas, { w: W, h: H });
stage.camera.aspect = W / H;
stage.camera.updateProjectionMatrix();
const jz = createJiuzhai(stage.scene, { variant: 'falls' });
jz.setPixelScale(W / 1920);
stage.camera.position.set(-2.0, 11.6, 62.0);
stage.camera.lookAt(-12, 18.0, -92);
jz.update(12.0, { fade: 1 });
stage.bloom.strength = 0.20;
stage.bloom.radius = 0.68;
stage.bloom.threshold = 0.95;
stage.finalPass.uniforms.uWarm.value = 0.40;
stage.finalPass.uniforms.uGrain.value = 0.020;
stage.finalPass.uniforms.uVig.value = 0.34;
stage.finalPass.uniforms.uTime.value = 12.0;

const art = document.getElementById('art');
// consonance rings
G.txt(art, 150, 990, '协和音程 · 三档', { size: 30, fill: K.WARM, anchor: 'start', ls: 3 });
const CX = 470, CY = 1160;
G.ring(art, CX, CY, 58, 'rgba(255,207,143,0.88)', 3.0);
G.txt(art, CX, CY - 4, '极完全', { size: 24, fill: K.GOLD });
G.txt(art, CX, CY + 24, '纯一 · 纯八', { size: 18, fill: K.SUB });
G.ring(art, CX, CY, 118, 'rgba(255,230,192,0.78)', 3.0);
G.txt(art, CX, CY - 68, '完全 · 纯四 纯五', { size: 22, fill: K.WARM });
G.ring(art, CX, CY, 180, 'rgba(111,224,210,0.78)', 3.0);
G.txt(art, CX, CY + 132, '不完全 · 大小三 大小六', { size: 21, fill: K.ICE });

const X = 900;
G.txt(art, X, 1018, '转位：级数 9 − 原级数，性质成对互换', { size: 28, fill: K.GOLD, anchor: 'start', ls: 2 });
const lv = ['一 ↔ 八', '二 ↔ 七', '三 ↔ 六', '四 ↔ 五'];
lv.forEach((s, i) => {
  const x = X + i * 210, y = 1056;
  G.mk(art, 'rect', { x, y, width: 190, height: 66, rx: 10, fill: 'rgba(8,18,26,0.74)', stroke: 'rgba(255,207,143,0.62)', 'stroke-width': 2 });
  G.txt(art, x + 95, y + 43, s, { size: 27, fill: K.GOLD });
});
const ql = ['纯 ↔ 纯', '大 ↔ 小', '增 ↔ 减'];
ql.forEach((s, i) => {
  const x = X + i * 278, y = 1170;
  G.mk(art, 'rect', { x, y, width: 258, height: 68, rx: 10, fill: 'rgba(8,18,26,0.74)', stroke: 'rgba(111,224,210,0.55)', 'stroke-width': 2 });
  G.txt(art, x + 129, y + 44, s, { size: 27, fill: K.ICE });
});
G.txt(art, X, 1292, '不协和：大二 小二 大七 小七 · 三全音（增四 减五）', { size: 23, fill: K.CORAL, anchor: 'start', ls: 1 });
G.txt(art, X, 1332, '等音程：音响相同、写法不同（C♯—E ↔ D♭—E）', { size: 21, fill: K.DIM, anchor: 'start', ls: 1 });

stage.composer.render();
window.__ready = true;
