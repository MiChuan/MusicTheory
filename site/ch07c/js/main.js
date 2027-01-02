import { createStage3 } from '../../shared/stage3.js';
import { createShow } from './show.js';

const W = 1920;
const H = 1080;
const params = new URLSearchParams(location.search);
const RENDER = params.has('render');
const OUT_W = RENDER ? Math.max(W, parseInt(params.get('w') || '1920', 10)) : W;
const K = OUT_W / W;

const frame = document.getElementById('frame');
const ui = document.getElementById('ui');
const canvas = document.getElementById('gl');

if (RENDER) {
  canvas.width = OUT_W;
  canvas.height = Math.round(OUT_W * 9 / 16);
  document.documentElement.style.width = OUT_W + 'px';
  document.documentElement.style.height = Math.round(OUT_W * 9 / 16) + 'px';
  document.body.style.width = OUT_W + 'px';
  document.body.style.height = Math.round(OUT_W * 9 / 16) + 'px';
  frame.style.left = '0';
  frame.style.top = '0';
  frame.style.transformOrigin = '0 0';
  frame.style.transform = 'scale(' + K + ')';
} else {
  function fit() {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    frame.style.transform = 'translate(-50%,-50%) scale(' + s.toFixed(4) + ')';
  }
  fit();
  window.addEventListener('resize', fit);
}

const stage = createStage3(canvas, { w: OUT_W, h: Math.round(OUT_W * 9 / 16) });
const [tl, ps, focus] = await Promise.all([
  fetch('data/timeline.json').then((r) => r.json()),
  fetch('data/page-script.json').then((r) => r.json()),
  fetch('data/focus.json').then((r) => r.json())
]);
const show = createShow(stage, tl, ps, focus);

window.__ready = false;

if (RENDER) {
  window.__seek = (t) => {
    show.update(t);
    stage.composer.render();
  };
  window.__info = { frames: Math.round(tl.duration * tl.fps), fps: tl.fps, duration: tl.duration, outW: OUT_W };
  window.__seek(0);
  window.__ready = true;
} else {
  const audios = tl.lines.map((l) => {
    const a = new Audio('../../assets/audio/ch07c/narration/' + l.id + '.mp3');
    a.preload = 'auto';
    return a;
  });
  let playing = false;
  let offset = 0;
  let startedAt = 0;
  const now = () => performance.now() / 1000;

  function syncAudio(t, on) {
    tl.lines.forEach((l, i) => {
      const a = audios[i];
      if (!on) {
        if (!a.paused) a.pause();
        return;
      }
      if (t >= l.t0 && t <= l.t1 + 0.15) {
        const want = t - l.t0;
        if (a.paused || Math.abs(a.currentTime - want) > 0.35) {
          a.currentTime = Math.max(0, want);
          const p = a.play();
          if (p && p.catch) p.catch(() => {});
        }
      } else if (!a.paused) {
        a.pause();
      }
    });
  }

  function tick() {
    let t;
    if (playing) {
      t = offset + (now() - startedAt);
      if (t >= tl.duration) {
        playing = false;
        offset = 0;
        t = 0;
        syncAudio(0, false);
      } else {
        syncAudio(t, true);
      }
    } else {
      t = offset;
    }
    show.update(t);
    stage.composer.render();
    requestAnimationFrame(tick);
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      if (playing) {
        offset = offset + (now() - startedAt);
        playing = false;
        syncAudio(0, false);
      } else {
        startedAt = now();
        playing = true;
      }
    } else if (e.key === 'ArrowRight') {
      offset = Math.min(tl.duration - 1, offset + 5);
      if (playing) startedAt = now();
    } else if (e.key === 'ArrowLeft') {
      offset = Math.max(0, offset - 5);
      if (playing) startedAt = now();
    }
  });
  window.__setT = (t) => {
    offset = t;
    if (playing) startedAt = now();
  };
  tick();
}

window.__ui = ui;
window.__show = show;
