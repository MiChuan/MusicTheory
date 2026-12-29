// Chapter 02 poster: reuse the film world in a fixed hero composition.
import * as THREE from 'three';
import {
  PAL, makeSky, makeGround, makeGrass, makeDust, makeArc, makeArcRays, makeSteps, makeBeam
} from './objects.js';
import { createStage } from './stage.js';
import { clamp } from '../../js/util.js';

const canvas = document.getElementById('gl');
const W = canvas.width;
const H = canvas.height;

const stage = createStage(canvas, { w: W, h: H });
const { scene, camera } = stage;

const sky = makeSky();
scene.add(sky.mesh);
const ground = makeGround();
scene.add(ground.mesh);
const grass = makeGrass(22000);
scene.add(grass.mesh);
const dust = makeDust(700);
scene.add(dust.points);

scene.add(new THREE.HemisphereLight(0xbcd8ff, 0x3f5a2a, 0.75));
const sun = new THREE.DirectionalLight(0xffd9a8, 2.4);
sun.position.set(-8, 7, -5);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xffe4c0, 0.9);
fill.position.set(4, 5, 9);
scene.add(fill);

// world state (fixed moment, late morning)
sky.u.uDawn.value = 1;
sky.u.uTime.value = 14.0;
sky.u.uSunDir.value.set(-0.42, 0.165, -0.9).normalize();
ground.u.uDawn.value = 1;
ground.u.uTime.value = 14.0;
grass.u.uDawn.value = 1;
grass.u.uTime.value = 14.0;
grass.u.uWind.value = 0.85;
dust.u.uTime.value = 9.0;
dust.u.uFade.value = 0.8;

// camera: classic cover framing, horizon around mid-height
camera.position.set(0.15, 2.0, 10.4);
camera.lookAt(0.15, 2.0, -1.0);
camera.updateMatrixWorld(true);

// ---------------------------------------------------------------- arc (12-step light ladder)
const arcR = 3.0;
const arcPos = new THREE.Vector3(0.55, 1.62, -2.2);
const arc = makeArc(arcR, 0.24);
arc.group.position.copy(arcPos);
arc.group.scale.x = -1;
scene.add(arc.group);
for (let i = 0; i < 12; i++) {
  arc.mats[i].opacity = 0.92;
  arc.mats[i].color.setHex(0xffa845);
  arc.ticks[i].material.opacity = 0.55;
}
arc.ticks[12].material.opacity = 0.55;
arc.ends[0].u.uFade.value = 0.95;
arc.ends[1].u.uFade.value = 0.95;
arc.ends[0].mesh.scale.setScalar(0.9);
arc.ends[1].mesh.scale.setScalar(0.9);
const arcRays = makeArcRays(arc, arcPos, true);
scene.add(arcRays.group);
arcRays.rays.forEach((r) => { r.u.uFade.value = 0.40; });
arc.group.updateMatrixWorld(true);

// ---------------------------------------------------------------- 24-step staircase
const steps = makeSteps();
steps.group.position.set(-0.55, 0, 0.55);
steps.group.scale.setScalar(0.62);
scene.add(steps.group);
for (let i = 0; i < 24; i++) steps.steps[i].mat.opacity = 0.18;
// natural semitone E-F (steps 4,5) lit like the film
const stepTop = (i) => new THREE.Vector3(
  -0.55 + steps.steps[i].x * 0.62,
  steps.steps[i].h * 0.62 + 0.015,
  0.55 + steps.steps[i].z * 0.62
);
steps.steps[4].mat.opacity = 0.95;
steps.steps[5].mat.opacity = 0.95;
const bNatH = makeBeam(0xffc47a, true);
bNatH.setEnds(stepTop(4), stepTop(5), 0.15);
bNatH.u.uFade.value = 0.95;
scene.add(bNatH.mesh);
// a second quiet bridge: whole tone do-re (0 -> 2)
steps.steps[0].mat.opacity = 0.55;
steps.steps[2].mat.opacity = 0.55;
const bNatW = makeBeam(0xffc47a, true);
bNatW.setEnds(stepTop(0), stepTop(2), 0.13);
bNatW.u.uFade.value = 0.6;
scene.add(bNatW.mesh);

// ---------------------------------------------------------------- DOM labels
const labelsEl = document.getElementById('labels');
function mk(html, cls) {
  const el = document.createElement('div');
  el.className = 'pl ' + cls;
  el.innerHTML = html;
  labelsEl.appendChild(el);
  return el;
}
const _v = new THREE.Vector3();
function place(el, pos, dx = 0, dy = 0) {
  _v.copy(pos).project(camera);
  el.style.left = ((_v.x * 0.5 + 0.5) * 1920 + dx).toFixed(1) + 'px';
  el.style.top = ((-_v.y * 0.5 + 0.5) * 1080 + dy).toFixed(1) + 'px';
  el.style.transform = 'translate(-50%,-50%)';
  el.style.opacity = '1';
}

const NOTE = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NAT = [0, 2, 4, 5, 7, 9, 11];
for (let k = 0; k < 7; k++) {
  const a = arc.mids[NAT[k]].a;
  _v.set(Math.cos(a) * (arcR + 0.62), Math.sin(a) * (arcR + 0.62), 0);
  arc.group.localToWorld(_v);
  const el = mk(NOTE[k], 'plain');
  place(el, _v);
  el.style.fontSize = '34px';
}
// endpoint names
[['c¹', 0], ['c²', 1]].forEach(([txt, i]) => {
  _v.copy(arc.ends[i].mesh.position);
  arc.group.localToWorld(_v);
  const el = mk(txt, '');
  place(el, _v, i === 0 ? -66 : -40, i === 0 ? 24 : 32);
  el.style.fontSize = '30px';
});
// half-step tag
(() => {
  const a = arc.mids[4].a;
  _v.set(Math.cos(a) * (arcR - 1.05), Math.sin(a) * (arcR - 1.05), 0);
  arc.group.localToWorld(_v);
  const el = mk('半音 ×1.0595', '');
  place(el, _v, 0, 0);
  el.style.fontSize = '23px';
})();
// staircase tag
(() => {
  const p = stepTop(5);
  const el = mk('自然半音 · E–F', '');
  place(el, p, 170, -40);
  el.style.fontSize = '23px';
})();

// ---------------------------------------------------------------- render
function frame() {
  stage.composer.render();
}
frame();
window.__ready = true;
