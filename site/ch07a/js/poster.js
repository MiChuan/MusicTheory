// ch07a poster: dawn terraced pools + the fourteen natural intervals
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
const jz = createJiuzhai(stage.scene, { variant: 'pools' });
jz.setPixelScale(W / 1920);
stage.camera.position.set(-2.0, 13.6, 38.0);
stage.camera.lookAt(14, 6.0, -70);
jz.update(12.0, { fade: 1 });
stage.bloom.strength = 0.24;
stage.bloom.radius = 0.70;
stage.bloom.threshold = 0.95;
stage.finalPass.uniforms.uWarm.value = 0.42;
stage.finalPass.uniforms.uGrain.value = 0.020;
stage.finalPass.uniforms.uVig.value = 0.34;
stage.finalPass.uniforms.uTime.value = 12.0;

const art = document.getElementById('art');
G.txt(art, 150, 1002, '十四种自然音程 · 基本音级之间', { size: 30, fill: K.WARM, anchor: 'start', ls: 3 });
G.txt(art, 1770, 1002, 'C 为根音为例', { size: 24, fill: K.DIM, anchor: 'end', ls: 2 });

const rows = [
  { y: 1112, lab: '纯', col: K.GOLD, items: ['纯一度', '纯四度', '纯五度', '纯八度'] },
  { y: 1204, lab: '大', col: K.WARM, items: ['大二度', '大三度', '大六度', '大七度'] },
  { y: 1296, lab: '小', col: K.ICE, items: ['小二度', '小三度', '小六度', '小七度'] }
];
rows.forEach((r) => {
  G.txt(art, 250, r.y + 9, r.lab, { size: 34, fill: r.col, anchor: 'end', ls: 2 });
  r.items.forEach((n, i) => {
    const x = 360 + i * 232;
    G.dot(art, x, r.y, 40, r.col, 1.2);
    G.txt(art, x, r.y + 8, n, { size: 20, fill: r.col, weight: 600 });
  });
});
['增四度', '减五度'].forEach((n, i) => {
  const x = 1470 + i * 200, y = 1204;
  G.dot(art, x, y, 40, K.CORAL, 1.2);
  G.txt(art, x, y + 8, n, { size: 20, fill: K.CORAL, weight: 600 });
});
G.txt(art, 1570, 1118, '增四 · 减五 = 三全音', { size: 23, fill: K.DIM });
G.txt(art, 1570, 1300, '自然音程，但不协和', { size: 22, fill: K.CORAL });

stage.composer.render();
window.__ready = true;
