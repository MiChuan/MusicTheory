import { createStage } from './stage.js';
import { createShow } from './show.js';

const W = 1920;
const H = 1080;
const params = new URLSearchParams(location.search);
const RENDER = params.has('render');

const frame = document.getElementById('frame');
const canvas = document.getElementById('gl');

function fit() {
  if (RENDER) return;
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  frame.style.transform = 'translate(-50%,-50%) scale(' + s.toFixed(4) + ')';
}
fit();
window.addEventListener('resize', fit);

const stage = createStage(canvas, { w: W, h: H });
const tl = await (await fetch('data/timeline.json')).json();
const show = createShow(stage, tl);

window.__ready = false;

if (RENDER) {
  window.__seek = (t) => {
    show.update(t);
    stage.composer.render();
  };
  window.__info = { frames: Math.round(tl.duration * tl.fps), fps: tl.fps, duration: tl.duration };
  window.__seek(0);
  window.__ready = true;
} else {
  // preview loop (space = play/pause, arrows = seek)
  const audios = tl.lines.map((l) => {
    const a = new Audio('../assets/audio/narration/' + l.id + '.mp3');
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
