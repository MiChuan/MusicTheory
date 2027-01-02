// ch06b poster: noon snow ridge + 15-key circle (major / relative minor)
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
const snow = createSnow(stage.scene, { variant: 'noon' });
snow.setPixelScale(W / 1920);
stage.camera.position.set(0.5, 21.0, 20.0);
stage.camera.lookAt(10, 22.0, -120);
snow.update(12.0, { fade: 1 });
stage.bloom.strength = 0.32;
stage.bloom.radius = 0.70;
stage.bloom.threshold = 0.94;
stage.finalPass.uniforms.uWarm.value = 0.16;
stage.finalPass.uniforms.uGrain.value = 0.020;
stage.finalPass.uniforms.uVig.value = 0.32;
stage.finalPass.uniforms.uTime.value = 12.0;

const art = document.getElementById('art');
const NAMES = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'C♯', 'C♭', 'G♭', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
const MINORS = ['a', 'e', 'b', 'f♯', 'c♯', 'g♯', 'd♯', 'a♯', 'a♭', 'e♭', 'b♭', 'f', 'c', 'g', 'd'];
const CX = 960, CY = 1055, R = 195;
G.ring(art, CX, CY, R, 'rgba(207,225,245,0.32)', 2.4);
for (let k = 0; k < 15; k++) {
  const a = (-90 + k * 24) * Math.PI / 180;
  const x = CX + R * Math.cos(a), y = CY + R * Math.sin(a);
  G.dot(art, x, y, k === 0 ? 10 : 6, k === 0 ? K.GOLD : (k <= 7 ? K.GOLD : K.ICE), 3.2);
  G.txt(art, CX + (R + 42) * Math.cos(a), CY + (R + 42) * Math.sin(a) + 8, NAMES[k], { size: 25, fill: k === 0 ? K.WARM : K.INK });
  G.txt(art, CX + (R + 42) * Math.cos(a), CY + (R + 42) * Math.sin(a) + 34, MINORS[k], { size: 20, fill: K.ICE });
}
G.txt(art, CX, CY - 8, 'C 大调', { size: 34, fill: K.GOLD, ls: 3 });
G.txt(art, CX, CY + 30, '↔', { size: 24, fill: K.DIM });
G.txt(art, CX, CY + 62, 'a 小调', { size: 28, fill: K.ICE, ls: 2 });
G.txt(art, 150, 1040, '同一调号', { size: 28, fill: K.WARM, anchor: 'start', ls: 3 });
G.txt(art, 150, 1080, '关系大小调 · 同音列', { size: 22, fill: K.DIM, anchor: 'start', ls: 2 });
G.txt(art, 150, 1180, '上行为大调 · 下行为关系小调', { size: 21, fill: K.DIM, anchor: 'start', ls: 1 });
G.txt(art, 1830, 1040, '同主音大小调', { size: 28, fill: K.WARM, anchor: 'end', ls: 3 });
G.txt(art, 1830, 1080, 'C 大调 ↔ c 小调', { size: 22, fill: K.DIM, anchor: 'end', ls: 2 });
G.txt(art, 1830, 1118, '调号差三个：♭E ♭A ♭B', { size: 21, fill: K.DIM, anchor: 'end', ls: 1 });

stage.composer.render();
window.__ready = true;
