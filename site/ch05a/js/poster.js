// ch05a poster: dawn sea + five-note ring with the unique major third 宫—角
import * as THREE from 'three';
import { createStage3 } from '../../shared/stage3.js';
import { createSea } from '../../shared/sea.js';
import * as G from '../../shared/gfx.js';

const canvas = document.getElementById('gl');
const W = canvas.width, H = canvas.height;
const stage = createStage3(canvas, { w: W, h: H });
const sea = createSea(stage.scene, { variant: 'dawn' });
const K = W / 1920;
sea.setPixelScale(K);
stage.camera.position.set(0, 5.4, 15.2);
stage.camera.lookAt(0, 1.1, -46);
sea.update(12.0, { fade: 1 });
stage.bloom.strength = 0.30;
stage.bloom.radius = 0.70;
stage.bloom.threshold = 0.94;
stage.finalPass.uniforms.uWarm.value = 0.62;
stage.finalPass.uniforms.uGrain.value = 0.022;
stage.finalPass.uniforms.uVig.value = 0.34;
stage.finalPass.uniforms.uTime.value = 12.0;

const art = document.getElementById('art');
const CX = 960, CY = 1030, R = 250;
G.ring(art, CX, CY, R, 'rgba(127,227,208,0.34)', 3);
const pts = G.ring5(CX, CY, R);
// 宫—角 major third
G.mk(art, 'line', { x1: pts[0].x, y1: pts[0].y, x2: pts[2].x, y2: pts[2].y, stroke: G.WARM, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.95 });
pts.forEach((p, i) => {
  G.dot(art, p.x, p.y, i === 0 ? 17 : 13, i === 0 ? G.WARM : G.TEAL, 4.6);
  const a = (p.a * Math.PI) / 180;
  G.txt(art, CX + (R + 70) * Math.cos(a), CY + (R + 70) * Math.sin(a) + 12, G.JIE[i], { size: 44, fill: i === 0 ? G.WARM : G.INK });
});
const mids = [-54, 18, 90, 162, 234];
['大二', '大二', '小三', '大二', '小三'].forEach((t, i) => {
  const a = (mids[i] * Math.PI) / 180;
  G.txt(art, CX + R * 0.74 * Math.cos(a), CY + R * 0.74 * Math.sin(a) + 10, t, { size: 30, fill: i === 2 ? G.CORAL : 'rgba(232,246,246,0.86)' });
});
G.txt(art, CX, CY - 8, '宫 — 角', { size: 40, fill: G.WARM, ls: 4 });
G.txt(art, CX, CY + 38, '唯一大三度', { size: 32, fill: G.WARM, ls: 3 });
// legend
G.txt(art, 112, 690, '宫 do · 商 re · 角 mi · 徵 sol · 羽 la', { size: 30, fill: G.INK, anchor: 'start', ls: 2 });
G.txt(art, 112, 734, '无半音 · 无三整音 · 小三度也按级进', { size: 26, fill: 'rgba(232,246,246,0.82)', anchor: 'start', ls: 1 });
G.txt(art, 1810, 690, 'C 宫系统：C 宫 · D 商 · E 角 · G 徵 · A 羽', { size: 28, fill: G.WARM, anchor: 'end', ls: 1 });

stage.composer.render();
window.__ready = true;
