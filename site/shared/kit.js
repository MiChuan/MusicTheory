// site/shared/kit.js
// Shared DOM helpers for chapter 03 episodes: subtitles, timecode, labels, cards.
export function createUI(tl) {
  const $ = (id) => document.getElementById(id);
  const L = {};
  const SG = {};
  tl.lines.forEach((l) => { L[l.id] = l; });
  tl.segments.forEach((s) => { SG[s.id] = s; });

  const labelsEl = $('labels');
  const subEl = $('sub');
  const subTxt = $('subTxt');
  const tcEl = $('tc');

  const labels = [];
  function label(html, cls = '') {
    const el = document.createElement('div');
    el.className = 'lbl ' + cls;
    el.innerHTML = html.replace(/[¹²³⁴⁵]/g, (m) => '<sup>' + m + '</sup>').replace(/[₁₂]/g, (m) => '<sub>' + m + '</sub>');
    el.style.opacity = '0';
    labelsEl.appendChild(el);
    labels.push(el);
    return el;
  }
  function clearLabels() {
    for (let i = 0; i < labels.length; i++) {
      if (labels[i].__on) { labels[i].style.opacity = '0'; labels[i].__on = false; }
    }
  }
  function place(el, x, y, alpha, scale = 1, dx = 0, dy = 0) {
    if (alpha <= 0.002) {
      if (el.__on) { el.style.opacity = '0'; el.__on = false; }
      return;
    }
    el.__on = true;
    el.style.opacity = alpha > 1 ? '1' : alpha.toFixed(3);
    el.style.transform = 'translate(' + (x + dx).toFixed(1) + 'px,' + (y + dy).toFixed(1) + 'px) translate(-50%,-50%) scale(' + scale.toFixed(3) + ')';
  }

  const cards = Array.from(document.querySelectorAll('.card, .bigcap'));
  function clearCards() {
    for (let i = 0; i < cards.length; i++) {
      if (cards[i].__on) { cards[i].style.opacity = '0'; cards[i].__on = false; }
    }
  }
  function card(id, alpha, ty = 0, scale = 1) {
    const el = $(id);
    if (!el) return;
    if (alpha <= 0.003) {
      if (el.__on) { el.style.opacity = '0'; el.__on = false; }
      return;
    }
    el.__on = true;
    el.style.opacity = alpha > 1 ? '1' : alpha.toFixed(3);
    el.style.transform = 'translateY(' + ty.toFixed(1) + 'px)' + (scale !== 1 ? ' scale(' + scale.toFixed(4) + ')' : '');
  }
  function setText(el, html) {
    if (el.__html !== html) { el.__html = html; el.innerHTML = html; }
  }
  function toggleClass(el, cls, on) {
    const k = '__c_' + cls;
    if (el[k] !== on) { el[k] = on; el.classList.toggle(cls, on); }
  }

  function splitSub(text) {
    const n = text.length;
    if (n <= 32) return [text];
    const marks = '；。，：';
    let best = -1;
    let bestD = 1e9;
    for (let i = 0; i < n - 1; i++) {
      if (marks.indexOf(text[i]) >= 0 && i >= 10 && i <= n - 10) {
        const dd = Math.abs(i - n / 2);
        if (dd < bestD) { bestD = dd; best = i; }
      }
    }
    if (best < 0) return [text];
    return [text.slice(0, best + 1), text.slice(best + 1)];
  }

  function updateSub(t) {
    let cur = null;
    for (let i = 0; i < tl.lines.length; i++) {
      const l = tl.lines[i];
      if (t >= l.t0 - 0.05 && t <= l.t1 + 0.25) { cur = l; break; }
    }
    if (cur) {
      if (subTxt.dataset.id !== cur.id) {
        subTxt.dataset.id = cur.id;
        const parts = splitSub(cur.text);
        subTxt.classList.toggle('two', parts.length > 1);
        subTxt.innerHTML = parts.map((x) => '<span class="ln">' + x + '</span>').join('');
        const n = cur.text.length;
        subTxt.style.fontSize = parts.length > 1 ? '' : (n > 36 ? '30px' : (n > 32 ? '34px' : ''));
      }
      const a = Math.min(1, Math.max(0, (t - cur.t0 + 0.12) / 0.18)) * Math.min(1, Math.max(0, (cur.t1 + 0.22 - t) / 0.18));
      subEl.style.opacity = a.toFixed(3);
    } else {
      subEl.style.opacity = '0';
    }
  }

  function updateTC(t) {
    const s = Math.max(0, Math.min(tl.duration, t));
    const mm = Math.floor(s / 60);
    const ss = Math.floor(s % 60);
    const txt = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss + ' / 03:00';
    if (tcEl.__txt !== txt) { tcEl.__txt = txt; tcEl.textContent = txt; }
  }

  return { $, L, SG, labels, label, clearLabels, place, cards, clearCards, card, setText, toggleClass, updateSub, updateTC };
}

// python-style round for progress
export function mr(p) { return Math.floor(p * 30 + 1e-6) / 30; }
