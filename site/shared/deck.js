// site/shared/deck.js
// Generic slide deck engine for lessons built from page-script.json + focus.json + timeline.json.
// Handles: the DOM text column (1000x562.5 design coords scaled x1.92), per-page fades,
// spotlight (dim non-targets, accent bar on targets), subtitles, timecode and end card.
import { createUI } from './kit.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const seg = (t, a, b) => clamp01((t - a) / Math.max(1e-4, b - a));
export const ss = (t, a, b) => smooth(seg(t, a, b));
export const lerp = (a, b, p) => a + (b - a) * p;
export const rad = (d) => (d * Math.PI) / 180;

export function createDeck(stage, tl, ps, focus, opts = {}) {
  const ui = createUI(tl);
  const { L } = ui;

  const pagesEl = document.getElementById('pages');
  const pageEls = {};
  const elDefs = {};
  ps.scenes.forEach((sc) => {
    const pg = document.createElement('div');
    pg.className = 'page';
    pg.id = 'pg_' + sc.id;
    const pane = document.createElement('div');
    pane.className = 'pane';
    pg.appendChild(pane);
    sc.elements.forEach((e) => {
      const el = document.createElement('div');
      el.className = 'el';
      el.id = e.id;
      el.style.left = e.left + 'px';
      el.style.top = e.top + 'px';
      el.style.width = e.width + 'px';
      el.innerHTML = e.html;
      pg.appendChild(el);
      elDefs[e.id] = { el, def: e, page: sc.id };
    });
    pagesEl.appendChild(pg);
    pageEls[sc.id] = { el: pg, id: sc.id };
  });

  const focusLines = {};
  focus.lines.forEach((f) => { focusLines[f.id] = f; });
  const pages = focus.pages.map((p, i) => {
    const first = L[p.lines[0]];
    const start = i === 0 ? 0 : first.t0 - 0.55;
    return { ...p, start, end: 180, first: p.lines[0] };
  });
  for (let i = 0; i < pages.length; i++) pages[i].end = i + 1 < pages.length ? pages[i + 1].start : 180;
  const PG = {};
  pages.forEach((p) => { PG[p.id] = p; });

  const revealAt = {};
  pages.forEach((p) => {
    const targeted = {};
    p.lines.forEach((lid) => {
      const f = focusLines[lid];
      (f.targets || []).forEach((tg) => { if (!targeted[tg]) targeted[tg] = L[lid].t0 - 0.14; });
    });
    const sc = ps.scenes.find((s) => s.id === p.id);
    let k = 0;
    sc.elements.forEach((e) => {
      if (targeted[e.id] !== undefined) revealAt[e.id] = targeted[e.id];
      else { revealAt[e.id] = p.start + 0.22 + k * 0.16; k++; }
    });
  });

  const endcard = document.getElementById('endcard');
  const lastPage = pages[pages.length - 1].id;
  const endAt = opts.endAt || (() => 0);

  function update(t) {
    ui.updateSub(t);
    ui.updateTC(t);
    const endA = endAt(t);

    pages.forEach((p) => {
      const a = (p.id === 'scene_1' ? 1 : ss(t, p.start - 0.3, p.start + 0.2)) * (1 - ss(t, p.end - 0.2, p.end + 0.25));
      const pe = pageEls[p.id].el;
      const pa = Math.round(a * (p.id === lastPage ? 1 - 0.9 * endA : 1) * 1000) / 1000;
      if (pe.__o !== pa) { pe.__o = pa; pe.style.opacity = pa === 0 ? '0' : String(pa); }
      if (a > 0.003) {
        let activeTargets = null;
        for (let i = 0; i < p.lines.length; i++) {
          const l = L[p.lines[i]];
          if (t >= l.t0 - 0.1 && t <= l.t1 + 0.28) {
            const f = focusLines[l.id];
            if (f.targets && f.targets.length) activeTargets = f.targets;
            break;
          }
        }
        const sc = ps.scenes.find((s) => s.id === p.id);
        sc.elements.forEach((e) => {
          const d = elDefs[e.id];
          const ra = revealAt[e.id];
          const ea = ss(t, ra, ra + 0.42);
          if (ea > 0) {
            const ty = (1 - ea) * 14;
            if (d.__ty !== ty) { d.__ty = ty; d.el.style.transform = 'translateY(' + ty.toFixed(1) + 'px)'; }
          }
          let f = 1;
          let spot = false;
          if (activeTargets) {
            spot = activeTargets.indexOf(e.id) >= 0;
            f = spot ? 1 : 0.52;
          }
          const fin = ea * f * (p.id === lastPage ? 1 - 0.92 * endA : 1);
          const op = fin <= 0.003 ? 0 : Math.round(fin * 1000) / 1000;
          if (d.__op !== op) { d.__op = op; d.el.style.opacity = String(op); }
          if (d.__spot !== spot) { d.__spot = spot; d.el.classList.toggle('spot', spot); }
        });
      }
    });

    if (endcard) {
      endcard.style.opacity = (endA * 0.97).toFixed(3);
      endcard.style.transform = 'translateY(' + ((1 - endA) * 16).toFixed(1) + 'px)';
    }
    return endA;
  }

  return { ui, L, l: L, label: ui.label, place: ui.place, pages, PG, pageEls, elDefs, focusLines, revealAt, update };
}
