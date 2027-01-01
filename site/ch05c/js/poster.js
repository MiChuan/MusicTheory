// ch05c poster: cobalt sea + circle of fifths (15 gong systems)
import * as THREE from 'three';
import { createStage3 } from '../../shared/stage3.js';
import { createSea } from '../../shared/sea.js';
import * as G from '../../shared/gfx.js';

const canvas = document.getElementById('gl');
const W = canvas.width, H = canvas.height;
const stage = createStage3(canvas, { w: W, h: H });
const sea = createSea(stage.scene, { variant: 'deep' });
if (sea.atoll) sea.atoll.visible = false;
sea.setPixelScale(W / 1920);
stage.camera.position.set(0, 6.0, 16.4);
stage.camera.lookAt(0, 0.5, -50);
sea.update(12.0, { fade: 1 });
stage.bloom.strength = 0.42;
stage.bloom.radius = 0.72;
stage.bloom.threshold = 0.88;
stage.finalPass.uniforms.uWarm.value = 0.30;
stage.finalPass.uniforms.uGrain.value = 0.024;
stage.finalPass.uniforms.uVig.value = 0.42;
stage.finalPass.uniforms.uTime.value = 12.0;

const art = document.getElementById('art');
const CX = 960, CY = 950, R = 262;
G.ring(art, CX, CY, R, 'rgba(127,227,208,0.34)', 3);
const sharp = ['G', 'D', 'A', 'E', 'B', 'F♯', 'C♯'];
const flat = ['F', 'B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'C♭'];
for (let k = 0; k < 15; k++) {
  const a = ((-90 + k * 24) * Math.PI) / 180;
  const x = CX + R * Math.cos(a);
  const y = CY + R * Math.sin(a);
  let name, acc;
  if (k === 0) { name = 'C'; acc = '0'; }
  else if (k <= 7) { name = sharp[k - 1]; acc = String(k) + '♯'; }
  else { const i = 15 - k; name = flat[i - 1]; acc = String(i) + '♭'; }
  G.dot(art, x, y, k === 0 ? 16 : 11, k === 0 ? G.WARM : (k <= 7 ? G.TEAL : G.CORAL), 4.0);
  const lx = CX + (R + 88) * Math.cos(a);
  const ly = CY + (R + 74) * Math.sin(a);
  G.txt(art, lx, ly, name, { size: 38, fill: k === 0 ? G.WARM : G.INK, cls: 'rm' });
  G.txt(art, lx, ly + 32, acc, { size: 27, fill: k <= 7 ? 'rgba(255,224,184,0.92)' : 'rgba(255,190,165,0.94)' });
}
G.txt(art, CX, CY - 10, '调的五度循环', { size: 48, fill: G.WARM, ls: 6, weight: 500 });
G.txt(art, CX, CY + 42, '15 个宫系统 · 上行加升号 下行加降号', { size: 28, fill: 'rgba(232,246,246,0.86)', ls: 1 });
G.txt(art, 112, 690, '同宫系统：宫音相同 · 调号相同 · 音列相同', { size: 30, fill: G.INK, anchor: 'start', ls: 2 });
G.txt(art, 112, 734, '每个宫系统 5 个调式 —— 共 75 个调', { size: 26, fill: 'rgba(232,246,246,0.82)', anchor: 'start', ls: 1 });

stage.composer.render();
window.__ready = true;
