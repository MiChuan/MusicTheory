// ch07c poster: dusk mirror lake + resolution of dissonant intervals
import * as THREE from 'three';
import { createStage3 } from '../../shared/stage3.js';
import { createJiuzhai } from '../../shared/jiuzhai.js';
import * as G from '../../shared/gfx.js';
import * as K from '../../shared/intervalkit.js';

function drop(parent, x, y, r, col) {
  G.mk(parent, 'ellipse', { cx: x, cy: y + r * 2.0, rx: r * 2.2, ry: r * 0.5, fill: 'none', stroke: col, 'stroke-width': 2, opacity: 0.45 });
  G.mk(parent, 'circle', { cx: x, cy: y, r, fill: col, opacity: 0.95 });
  G.mk(parent, 'circle', { cx: x - r * 0.3, cy: y - r * 0.3, r: r * 0.32, fill: 'rgba(255,255,255,0.85)' });
}

const canvas = document.getElementById('gl');
const W = canvas.width, H = canvas.height;
const stage = createStage3(canvas, { w: W, h: H });
stage.camera.aspect = W / H;
stage.camera.updateProjectionMatrix();
const jz = createJiuzhai(stage.scene, { variant: 'mirror' });
jz.setPixelScale(W / 1920);
stage.camera.position.set(0.0, 10.2, 46.0);
stage.camera.lookAt(4, 8.4, -120);
jz.update(12.0, { fade: 1 });
stage.bloom.strength = 0.28;
stage.bloom.radius = 0.72;
stage.bloom.threshold = 0.94;
stage.finalPass.uniforms.uWarm.value = 0.44;
stage.finalPass.uniforms.uGrain.value = 0.020;
stage.finalPass.uniforms.uVig.value = 0.36;
stage.finalPass.uniforms.uTime.value = 12.0;

const art = document.getElementById('art');
G.txt(art, 150, 986, '解决：不协和音程 → 协和音程', { size: 30, fill: K.WARM, anchor: 'start', ls: 3 });

// left: augmented fourth expands
drop(art, 400, 1096, 20, K.CORAL);
drop(art, 660, 1096, 20, K.CORAL);
K.arc(art, 420, 1076, 640, 1076, -88, K.CORAL, 3.4);
G.txt(art, 530, 1042, 'F—B 增四度', { size: 26, fill: K.CORAL });
drop(art, 310, 1272, 22, K.ICE);
drop(art, 750, 1272, 22, K.GOLD);
K.arc(art, 332, 1250, 728, 1250, -70, K.ICE, 3.4);
G.txt(art, 530, 1200, 'E—C 小六度', { size: 26, fill: K.ICE });
G.txt(art, 530, 1346, '增扩大', { size: 30, fill: K.GOLD, weight: 600, ls: 3 });

// right: diminished fifth contracts
drop(art, 1040, 1096, 20, K.CORAL);
drop(art, 1260, 1096, 20, K.CORAL);
K.arc(art, 1060, 1076, 1240, 1076, -88, K.CORAL, 3.4);
G.txt(art, 1150, 1042, 'B—F 减五度', { size: 26, fill: K.CORAL });
drop(art, 1110, 1272, 22, K.GOLD);
drop(art, 1210, 1272, 22, K.GOLD);
K.arc(art, 1130, 1250, 1190, 1250, -50, K.GOLD, 3.4);
G.txt(art, 1160, 1200, 'C—E 大三度', { size: 26, fill: K.GOLD });
G.txt(art, 1150, 1346, '减缩小', { size: 30, fill: K.GOLD, weight: 600, ls: 3 });

// right column notes
G.txt(art, 1500, 1086, '稳定音程：由 Ⅰ Ⅲ Ⅴ 构成', { size: 25, fill: K.GOLD, anchor: 'start', ls: 1 });
G.txt(art, 1500, 1144, '协和 ≠ 稳定', { size: 30, fill: K.ICE, anchor: 'start', ls: 2 });
G.txt(art, 1500, 1196, 'C—A 大六度：协和但不稳定', { size: 23, fill: K.SUB, anchor: 'start', ls: 1 });
G.txt(art, 1500, 1264, '不稳定音级走向最近的稳定音级', { size: 21, fill: K.DIM, anchor: 'start', ls: 1 });

stage.composer.render();
window.__ready = true;
