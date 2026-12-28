import * as THREE from 'three';
import { createStage, NEON, ICE, WARM } from './stage.js';
import { makeString, makeTower, makeCloud, buildKeyTable } from './objects.js';

const canvas = document.getElementById('gl');
const W = canvas.width;
const H = canvas.height;

const stage = createStage(canvas, { w: W, h: H });
const { scene, camera, finalPass } = stage;

camera.fov = 36;
camera.updateProjectionMatrix();
camera.position.set(0.25, 2.05, 9.9);
camera.lookAt(0.15, 1.08, 0);

// ---------------------------------------------------------------- tower (3D entity) + wireframe ghost (line art)
const keys = buildKeyTable();
const tower = makeTower(keys);
tower.group.position.set(1.18, 0.06, -0.55);
tower.group.rotation.y = -1.0;
tower.group.scale.setScalar(0.98);
scene.add(tower.group);

const ghostGeo = new THREE.BoxGeometry(0.27, 0.12, 0.45);
const ghostMat = new THREE.MeshBasicMaterial({
  color: 0x9fffd2, wireframe: true, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending
});
const ghost = new THREE.InstancedMesh(ghostGeo, ghostMat, keys.length);
ghost.instanceMatrix = tower.mesh.instanceMatrix;
ghost.position.set(-0.07, 0.06, 0.05);
ghost.scale.setScalar(1.035);
tower.group.add(ghost);

const glow = [0.05, 0.07, 0.09, 0.17, 0.56, 0.28, 0.42, 0.24, 0.14];
tower.setGlow(glow, 0.0);
tower.guideMat.opacity = 0.28;

// highlight marker on c1
tower.mark.position.copy(tower.keyPos(60));
tower.mark.scale.setScalar(1.15);
tower.markMat.opacity = 0.95;
tower.markMat.color.set(ICE);

// ---------------------------------------------------------------- rings (line art orbits)
const ringMatA = new THREE.MeshBasicMaterial({ color: ICE, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
const ringMatB = new THREE.MeshBasicMaterial({ color: NEON, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
const ringGeo = new THREE.TorusGeometry(1, 0.006, 8, 220);
const rA = new THREE.Mesh(ringGeo, ringMatA);
rA.scale.setScalar(3.15);
rA.position.set(0.5, 1.35, -0.2);
rA.rotation.set(1.28, 0.0, 0.22);
scene.add(rA);
const rB = new THREE.Mesh(ringGeo, ringMatB);
rB.scale.setScalar(3.5);
rB.position.set(0.75, 1.6, -0.3);
rB.rotation.set(1.42, 0.12, -0.3);
scene.add(rB);

// ---------------------------------------------------------------- strings (energy waves)
const s1 = makeString({ color: NEON, length: 10.4, thick: 0.07 });
s1.mesh.position.set(0.3, 0.02, 2.6);
s1.mesh.rotation.z = -0.03;
s1.u.uAmp.value = 0.26;
s1.u.uMode.value = 3;
s1.u.uPhase.value = 0.85;
s1.u.uHarm.value.set(1, 0.34, 0.16, 0.08);
s1.u.uFade.value = 0.72;
scene.add(s1.mesh);

const s2 = makeString({ color: ICE, length: 8.6, thick: 0.045 });
s2.mesh.position.set(0.2, 3.18, -1.6);
s2.mesh.rotation.z = 0.04;
s2.u.uAmp.value = 0.2;
s2.u.uMode.value = 2;
s2.u.uPhase.value = 2.1;
s2.u.uHarm.value.set(1, 0.2, 0, 0);
s2.u.uFade.value = 0.5;
scene.add(s2.mesh);

// ---------------------------------------------------------------- dust
const dust = makeCloud(240, NEON);
dust.u.uMorph.value = 0.0;
dust.u.uLine.value = 0.0;
dust.u.uFade.value = 0.22;
dust.u.uSize.value = 0.7;
dust.u.uChaos.value = 0.6;
dust.u.uTime.value = 3.0;
dust.points.scale.setScalar(0.8);
dust.points.position.set(0.0, 1.65, -0.8);
scene.add(dust.points);

// ---------------------------------------------------------------- final grade
finalPass.uniforms.uTime.value = 12.0;
finalPass.uniforms.uScan.value = 1.0;
finalPass.uniforms.uGrain.value = 0.03;
finalPass.uniforms.uVig.value = 0.92;
finalPass.uniforms.uChroma.value = 0.8;
finalPass.uniforms.uFade.value = 1.0;
stage.bloom.strength = 0.56;
stage.bloom.radius = 0.72;
stage.renderer.toneMappingExposure = 0.96;

stage.composer.render();
window.__ready = true;
