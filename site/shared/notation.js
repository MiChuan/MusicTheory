// site/shared/notation.js
// Single source of truth for music notation glyphs, pitch naming and staff layout.
// All names / glyph geometry follow docs/notation-standard.md
// (李重光《音乐理论基础》第二版 2022 + 中国音乐家协会通行规范).
//
// Coordinate system inside a staff group:
//   1 unit = 1 line spacing. y = 0 top line ... y = 4 bottom line.
//   pitch position p: p = 0 -> 1st line, p += 1 -> one half-step up (one space/line).
//   even p = line, odd p = space. p = 8 -> 5th line. ledger: p = -2 (下加一线), p = 10 (上加一线).

export const NS = 'http://www.w3.org/2000/svg';

export const STD = {
  version: '1.0',
  source: {
    book: '李重光《音乐理论基础（第二版）》，人民音乐出版社，2022-10，ISBN 978-7-103-06351-4',
    notation: '中国音乐家协会（音乐考级基本乐理）通行规范'
  },
  tokens: {
    amber: '#ffb45c',
    warm: '#fff1d6',
    ink: '#fff4e2',
    ok: '#8ff0b4',
    bad: '#ff6f4e',
    staff: 'rgba(255,205,140,0.78)',
    gap: 46
  },
  octaves: ['大字二组', '大字一组', '大字组', '小字组', '小字一组', '小字二组', '小字三组', '小字四组', '小字五组'],
  accidentals: {
    sharp: { sym: '♯', name: '升记号', semis: 1, spoken: '升' },
    flat: { sym: '♭', name: '降记号', semis: -1, spoken: '降' },
    dsharp: { sym: '×', name: '重升记号', semis: 2, spoken: '重升' },
    dflat: { sym: '♭♭', name: '重降记号', semis: -2, spoken: '重降' },
    natural: { sym: '♮', name: '还原记号', semis: 0, spoken: '还原' }
  },
  durations: [
    { id: 'w', name: '全音符', beats: 4, tails: 0, hollow: true, rest: '全休止符' },
    { id: 'h', name: '二分音符', beats: 2, tails: 0, hollow: true, rest: '二分休止符' },
    { id: 'q', name: '四分音符', beats: 1, tails: 0, hollow: false, rest: '四分休止符' },
    { id: '8', name: '八分音符', beats: 0.5, tails: 1, hollow: false, rest: '八分休止符' },
    { id: '16', name: '十六分音符', beats: 0.25, tails: 2, hollow: false, rest: '十六分休止符' },
    { id: '32', name: '三十二分音符', beats: 0.125, tails: 3, hollow: false, rest: '三十二分休止符' },
    { id: '64', name: '六十四分音符', beats: 0.0625, tails: 4, hollow: false, rest: '六十四分休止符' }
  ],
  clefs: {
    G: { name: 'G 谱号', alias: '高音谱号', line: 2 },
    F: { name: 'F 谱号', alias: '低音谱号', line: 4 },
    C3: { name: 'C 谱号', alias: '中音谱号', line: 3 },
    C4: { name: 'C 谱号', alias: '次中音谱号', line: 4 }
  },
  wusheng: {
    zheng: ['宫', '商', '角', '徵', '羽'],
    pian: ['清角', '变徵', '变宫', '闰'],
    imarks: { '清角': 'Ⅳ', '变徵': '♯Ⅳ', '变宫': 'Ⅶ', '闰': '♭Ⅶ' },
    six: { 清角: 5, 变宫: 5 },
    seven: { 清乐: ['清角', '变宫'], 雅乐: ['变徵', '变宫'], 燕乐: ['清角', '闰'] }
  },
  degrees: [
    { n: 1, roman: 'Ⅰ', name: '主音', stable: true, primary: true },
    { n: 2, roman: 'Ⅱ', name: '上主音', stable: false, primary: false },
    { n: 3, roman: 'Ⅲ', name: '中音', stable: true, primary: false },
    { n: 4, roman: 'Ⅳ', name: '下属音', stable: false, primary: true },
    { n: 5, roman: 'Ⅴ', name: '属音', stable: true, primary: true },
    { n: 6, roman: 'Ⅵ', name: '下中音', stable: false, primary: false },
    { n: 7, roman: 'Ⅶ', name: '导音', stable: false, primary: false }
  ]
};

// 大小调式（第六章起）：六种形式、15 大调 / 15 关系小调、特种自然大小调
STD.majorMinor = {
  forms: {
    '自然大调': { tonic: 'C', scale: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], changed: [], intervals: '全全半全全全半', feature: 'Ⅰ—Ⅲ 大三度' },
    '和声大调': { tonic: 'C', scale: ['C', 'D', 'E', 'F', 'G', 'A♭', 'B', 'C'], changed: [6], intervals: '全全半全全半增二', feature: '♭Ⅵ—Ⅶ 增二度' },
    '旋律大调': { tonic: 'C', up: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], down: ['C', 'B♭', 'A♭', 'G', 'F', 'E', 'D', 'C'], changed: [6, 7], feature: '上行同自然大调，下行降 Ⅵ Ⅶ' },
    '自然小调': { tonic: 'a', scale: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'A'], changed: [], intervals: '全半全全半全全', feature: 'Ⅰ—Ⅲ 小三度' },
    '和声小调': { tonic: 'a', scale: ['A', 'B', 'C', 'D', 'E', 'F', 'G♯', 'A'], changed: [7], intervals: '全半全全半增二半', feature: '♯Ⅶ 导音；♭Ⅵ—♯Ⅶ 增二度' },
    '旋律小调': { tonic: 'a', up: ['A', 'B', 'C', 'D', 'E', 'F♯', 'G♯', 'A'], down: ['A', 'G', 'F', 'E', 'D', 'C', 'B', 'A'], changed: [6, 7], feature: '上行升 Ⅵ Ⅶ，下行还原' }
  },
  keys: [
    { sig: '0', major: 'C', minor: 'a' },
    { sig: '1♯', major: 'G', minor: 'e' },
    { sig: '2♯', major: 'D', minor: 'b' },
    { sig: '3♯', major: 'A', minor: 'f♯' },
    { sig: '4♯', major: 'E', minor: 'c♯' },
    { sig: '5♯', major: 'B', minor: 'g♯' },
    { sig: '6♯', major: 'F♯', minor: 'd♯' },
    { sig: '7♯', major: 'C♯', minor: 'a♯' },
    { sig: '1♭', major: 'F', minor: 'd' },
    { sig: '2♭', major: 'B♭', minor: 'g' },
    { sig: '3♭', major: 'E♭', minor: 'c' },
    { sig: '4♭', major: 'A♭', minor: 'f' },
    { sig: '5♭', major: 'D♭', minor: 'b♭' },
    { sig: '6♭', major: 'G♭', minor: 'e♭' },
    { sig: '7♭', major: 'C♭', minor: 'a♭' }
  ],
  special: {
    major: [
      { name: '利底亚', change: '♯Ⅳ', about: '自然大调升高第四级' },
      { name: '混合利底亚', change: '♭Ⅶ', about: '自然大调降低第七级' }
    ],
    minor: [
      { name: '多利亚', change: '♯Ⅵ', about: '自然小调升高第六级' },
      { name: '弗里几亚', change: '♭Ⅱ', about: '自然小调降低第二级' },
      { name: '洛克里亚', change: '♭Ⅱ ♭Ⅴ', about: '自然小调降低第二、第五级' }
    ]
  },
  modes: [
    { tonic: 'C', name: '伊奥尼亚', change: '', equals: '自然大调' },
    { tonic: 'D', name: '多利亚', change: '♯Ⅵ', equals: '' },
    { tonic: 'E', name: '弗里几亚', change: '♭Ⅱ', equals: '' },
    { tonic: 'F', name: '利底亚', change: '♯Ⅳ', equals: '' },
    { tonic: 'G', name: '混合利底亚', change: '♭Ⅶ', equals: '' },
    { tonic: 'A', name: '爱奥利亚', change: '', equals: '自然小调' },
    { tonic: 'B', name: '洛克里亚', change: '♭Ⅱ ♭Ⅴ', equals: '' }
  ],
  whiteKeys: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  determine: [
    '看调号：一对关系大小调候选',
    '看临时变音记号：♯Ⅶ → 和声小调，♭Ⅵ → 和声大调',
    '看主音：首尾音 / 末音；主和弦：大三 → 大调，小三 → 小调',
    '几条线索合起来综合判断'
  ]
};

// 音程（第七章起）：自然音程 14 种、变化音程、转位、协和分类、等音程、调式中的音程
STD.intervals = {
  natural: [
    { name: '纯一度', sym: 'C—C', semis: 0, tones: '0', cat: '纯' },
    { name: '小二度', sym: 'C—D♭', semis: 1, tones: '½', cat: '小' },
    { name: '大二度', sym: 'C—D', semis: 2, tones: '1', cat: '大' },
    { name: '小三度', sym: 'C—E♭', semis: 3, tones: '1½', cat: '小' },
    { name: '大三度', sym: 'C—E', semis: 4, tones: '2', cat: '大' },
    { name: '纯四度', sym: 'C—F', semis: 5, tones: '2½', cat: '纯' },
    { name: '增四度', sym: 'F—B', semis: 6, tones: '3', cat: '增四（三全音）' },
    { name: '减五度', sym: 'B—F', semis: 6, tones: '3', cat: '减五（三全音）' },
    { name: '纯五度', sym: 'C—G', semis: 7, tones: '3½', cat: '纯' },
    { name: '小六度', sym: 'C—A♭', semis: 8, tones: '4', cat: '小' },
    { name: '大六度', sym: 'C—A', semis: 9, tones: '4½', cat: '大' },
    { name: '小七度', sym: 'C—B♭', semis: 10, tones: '5', cat: '小' },
    { name: '大七度', sym: 'C—B', semis: 11, tones: '5½', cat: '大' },
    { name: '纯八度', sym: 'C—C', semis: 12, tones: '6', cat: '纯' }
  ],
  chromatic: [
    { name: '增二度', sym: 'C—D♯', semis: 3 },
    { name: '减四度', sym: 'C—F♭', semis: 4 }
  ],
  inversionLevels: [
    { from: 1, to: 8 }, { from: 2, to: 7 }, { from: 3, to: 6 }, { from: 4, to: 5 },
    { from: 5, to: 4 }, { from: 6, to: 3 }, { from: 7, to: 2 }, { from: 8, to: 1 }
  ],
  inversionQuality: [
    { from: '纯', to: '纯' }, { from: '大', to: '小' }, { from: '小', to: '大' }, { from: '增', to: '减' }, { from: '减', to: '增' }
  ],
  consonance: {
    '极完全协和': ['纯一度', '纯八度'],
    '完全协和': ['纯四度', '纯五度'],
    '不完全协和': ['大三度', '小三度', '大六度', '小六度'],
    '不协和': ['大二度', '小二度', '大七度', '小七度', '增四度', '减五度']
  },
  enharmonic: [
    { a: 'C♯—E 小三度', b: 'D♭—E 增二度', same: '3 半音，名称不同' },
    { a: 'C♯—E 小三度', b: 'D♭—F♭ 小三度', same: '3 半音，名称相同' }
  ],
  modes: {
    major: ['大二', '大三', '纯四', '纯五', '大六', '大七', '纯八'],
    minorNatural: ['大二', '小三', '纯四', '纯五', '小六', '小七', '纯八'],
    minorHarmonic: ['大二', '小三', '纯四', '纯五', '小六', '大七', '纯八']
  },
  resolution: [
    { from: 'F—B 增四度', move: '向外扩大', to: 'E—C 小六度' },
    { from: 'B—F 减五度', move: '向内缩小', to: 'C—E 大三度' }
  ]
};

// 音程取数（第七章起）
export function naturalIntervals() { return STD.intervals.natural; }
export function intervalByName(name) {
  const it = STD.intervals.natural.find((x) => x.name === name);
  if (!it) throw new Error('bad interval: ' + name);
  return it;
}
export function consonanceGroups() { return STD.intervals.consonance; }
export function consonanceOf(name) {
  const c = STD.intervals.consonance;
  for (const k of Object.keys(c)) if (c[k].indexOf(name) >= 0) return k;
  return '不协和';
}
export function invertDegree(n) {
  const row = STD.intervals.inversionLevels.find((x) => x.from === n);
  if (!row) throw new Error('bad degree: ' + n);
  return row.to;
}
export function invertQuality(q) {
  const row = STD.intervals.inversionQuality.find((x) => x.from === q);
  if (!row) throw new Error('bad quality: ' + q);
  return row.to;
}
export function invertInterval(name) {
  const m = /^(纯|大|小|增|减)([一二三四五六七八])度$/.exec(name);
  if (!m) throw new Error('bad interval name: ' + name);
  const CN = '一二三四五六七八';
  const n = CN.indexOf(m[2]) + 1;
  return invertQuality(m[1]) + CN[invertDegree(n) - 1] + '度';
}
export function intervalModes(kind = 'major') { return STD.intervals.modes[kind]; }
export function intervalResolution() { return STD.intervals.resolution; }
export function enharmonicPairs() { return STD.intervals.enharmonic; }

// 大小调式取数（第六章起）
export function majorMinor() { return STD.majorMinor; }
export function majorMinorForm(name, dir = 'scale') {
  const f = STD.majorMinor.forms[name];
  if (!f) throw new Error('bad major/minor form: ' + name);
  return dir === 'up' || dir === 'down' ? f[dir] : f.scale;
}
export function keyTable() { return STD.majorMinor.keys; }
export function keyPair(sig) {
  const k = STD.majorMinor.keys.find((x) => x.sig === sig);
  if (!k) throw new Error('bad key signature: ' + sig);
  return k;
}
export function keySigOf(tonic) {
  const k = STD.majorMinor.keys.find((x) => x.major === tonic || x.minor === tonic);
  return k || null;
}
export function churchModes() { return STD.majorMinor.modes; }
export function specialModes(part = 'major') { return STD.majorMinor.special[part] || []; }

// 五声阶名（第五章起）
export function wuSheng(part = 'zheng') {
  return STD.wusheng[part] || STD.wusheng.zheng;
}
export function pianMark(name) {
  return STD.wusheng.imarks[name] || '';
}

// 调式音级（第四章起）：1..7 -> { roman, name, stable, primary }
export function degree(n) {
  const d = STD.degrees.find((x) => x.n === n);
  if (!d) throw new Error('bad degree: ' + n);
  return d;
}
export function degreeLabel(n, withName = true) {
  const d = degree(n);
  return withName ? d.roman + ' 级 · ' + d.name : d.roman;
}

const SUP = ['', '¹', '²', '³', '⁴', '⁵'];
const SUB = ['', '₁', '₂'];
const LETTERS = 'CDEFGAB';

// ---------------------------------------------------------------- DOM helpers
export function svgEl(tag, attrs = {}, parent = null) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) {
    if (attrs[k] === undefined || attrs[k] === null) continue;
    e.setAttribute(k, attrs[k]);
  }
  if (parent) parent.appendChild(e);
  return e;
}

export function setStyle(el, o) {
  if (o.o !== undefined) el.style.opacity = o.o.toFixed(3);
  if (o.tx !== undefined || o.ty !== undefined) {
    const tx = o.tx || 0;
    const ty = o.ty || 0;
    el.setAttribute('transform', (o.base || '') + ' translate(' + tx.toFixed(3) + ',' + ty.toFixed(3) + ')');
  }
}

// ---------------------------------------------------------------- pitch naming
// scientific octave: middle C = c¹ = C4. 大字组 C = C2, 大字二组 C = C0.
export function pitchLabel(letter, oct, acc = '') {
  const L = letter.toUpperCase();
  const l = letter.toLowerCase();
  if (oct >= 4) return acc + l + SUP[oct - 3];
  if (oct === 3) return acc + l;
  if (oct === 2) return acc + L;
  if (oct === 1) return acc + L + SUB[1];
  return acc + L + SUB[2];
}

export function parseNote(note) {
  // 'g4' -> { letter:'g', oct:4 }
  const m = /^([a-gA-G])(\d)$/.exec(note);
  if (!m) throw new Error('bad note: ' + note);
  return { letter: m[1], oct: parseInt(m[2], 10) };
}

export function stepOf(letter, oct) {
  return oct * 7 + LETTERS.indexOf(letter.toUpperCase());
}

// staff position p for a clef ('G' | 'F' | 'C3' | 'C4') and scientific octave
export function posFor(clef, note) {
  const { letter, oct } = typeof note === 'string' ? parseNote(note) : note;
  const step = stepOf(letter, oct);
  const midC = stepOf('C', 4); // c¹
  const g1 = stepOf('G', 4);
  const f3 = stepOf('F', 3); // 小字组 f
  switch (clef) {
    case 'G': return 2 + (step - g1);
    case 'F': return 6 + (step - f3);
    case 'C3': return 4 + (step - midC);
    case 'C4': return 6 + (step - midC);
    default: throw new Error('bad clef: ' + clef);
  }
}

export function namePos(clef, note, acc = '') {
  const { letter, oct } = parseNote(note);
  return { p: posFor(clef, note), label: pitchLabel(letter, oct, acc) };
}

export function yOf(p) { return 4 - 0.5 * p; }

// ---------------------------------------------------------------- glyph parts
const W = STD.tokens.warm;

export function accGlyph(kind, color = W) {
  const g = svgEl('g', { fill: 'none', stroke: color, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  if (kind === 'sharp') {
    svgEl('line', { x1: -0.22, y1: -0.92, x2: -0.22, y2: 0.92, 'stroke-width': 0.13 }, g);
    svgEl('line', { x1: 0.22, y1: -0.92, x2: 0.22, y2: 0.92, 'stroke-width': 0.13 }, g);
    svgEl('line', { x1: -0.44, y1: -0.24, x2: 0.44, y2: -0.46, 'stroke-width': 0.22 }, g);
    svgEl('line', { x1: -0.44, y1: 0.46, x2: 0.44, y2: 0.24, 'stroke-width': 0.22 }, g);
  } else if (kind === 'flat') {
    svgEl('line', { x1: -0.24, y1: -1.06, x2: -0.24, y2: 0.56, 'stroke-width': 0.14 }, g);
    svgEl('path', { d: 'M -0.24 0.12 C 0.08 -0.30, 0.46 -0.18, 0.42 0.14 C 0.38 0.44, 0.06 0.60, -0.24 0.66', 'stroke-width': 0.16 }, g);
  } else if (kind === 'dsharp') {
    svgEl('line', { x1: -0.34, y1: -0.36, x2: 0.34, y2: 0.36, 'stroke-width': 0.18 }, g);
    svgEl('line', { x1: -0.34, y1: 0.36, x2: 0.34, y2: -0.36, 'stroke-width': 0.18 }, g);
    for (const [x, y] of [[-0.3, -0.32], [0.3, -0.32], [-0.3, 0.32], [0.3, 0.32]]) {
      svgEl('rect', { x: x - 0.08, y: y - 0.08, width: 0.16, height: 0.16, fill: color, stroke: 'none' }, g);
    }
  } else if (kind === 'dflat') {
    const a = accGlyph('flat', color);
    a.setAttribute('transform', 'translate(-0.34,0) scale(0.9)');
    const b = accGlyph('flat', color);
    b.setAttribute('transform', 'translate(0.12,0) scale(0.9)');
    g.appendChild(a); g.appendChild(b);
  } else if (kind === 'natural') {
    svgEl('line', { x1: -0.2, y1: -0.98, x2: -0.2, y2: 0.44, 'stroke-width': 0.14 }, g);
    svgEl('line', { x1: 0.2, y1: -0.44, x2: 0.2, y2: 0.98, 'stroke-width': 0.14 }, g);
    svgEl('line', { x1: -0.2, y1: -0.26, x2: 0.2, y2: -0.46, 'stroke-width': 0.2 }, g);
    svgEl('line', { x1: -0.2, y1: 0.46, x2: 0.2, y2: 0.26, 'stroke-width': 0.2 }, g);
  }
  return g;
}

function accOffset(kind) {
  if (kind === 'dflat') return -1.7;
  return -1.5;
}

// ledger lines for position p at x; returns <g>
function ledgerGroup(x, p, color) {
  const g = svgEl('g', { stroke: color || STD.tokens.staff, 'stroke-width': 0.09 });
  if (p < 0) {
    for (let lp = -2; lp >= p - 0.01; lp -= 2) svgEl('line', { x1: x - 1.0, x2: x + 1.0, y1: yOf(lp), y2: yOf(lp) }, g);
  } else if (p > 8) {
    for (let lp = 10; lp <= p + 0.01; lp += 2) svgEl('line', { x1: x - 1.0, x2: x + 1.0, y1: yOf(lp), y2: yOf(lp) }, g);
  }
  return g;
}

// note glyph: returns <g> in staff coordinate space.
export function noteGlyph({ x, p, dur = 'q', up = null, dot = 0, acc = null, color = W, stem = true, flagColor = null }) {
  const g = svgEl('g', {});
  const y = yOf(p);
  g.appendChild(ledgerGroup(x, p, color === W ? STD.tokens.staff : color));
  const hollow = dur === 'w' || dur === 'h';
  const rx = dur === 'w' ? 0.70 : 0.62;
  const ry = dur === 'w' ? 0.42 : 0.44;
  svgEl('ellipse', {
    cx: 0, cy: 0, rx, ry,
    transform: 'translate(' + x.toFixed(3) + ',' + y.toFixed(3) + ') rotate(-21)',
    fill: hollow ? 'none' : color,
    stroke: color,
    'stroke-width': hollow ? (dur === 'w' ? 0.24 : 0.20) : 0.1
  }, g);

  let upDir = up;
  if (upDir === null) upDir = p < 4 ? true : p > 4 ? false : true;

  let stemTop = null;
  let stemBot = null;
  if (stem && dur !== 'w') {
    if (upDir) {
      stemTop = y - 3.5;
      svgEl('line', { x1: x + 0.56, y1: y - 0.06, x2: x + 0.56, y2: stemTop, stroke: color, 'stroke-width': 0.13 }, g);
    } else {
      stemBot = y + 3.5;
      svgEl('line', { x1: x - 0.56, y1: y + 0.06, x2: x - 0.56, y2: stemBot, stroke: color, 'stroke-width': 0.13 }, g);
    }
    const tails = dur === 'w' || dur === 'h' || dur === 'q' ? 0 : dur === '8' ? 1 : dur === '16' ? 2 : dur === '32' ? 3 : 4;
    if (tails > 0) {
      const fc = flagColor || color;
      for (let i = 0; i < tails; i++) {
        const d = upDir
          ? 'M 0 0 C 0.54 0.30, 0.74 0.82, 0.52 1.38 C 0.60 0.88, 0.34 0.56, 0 0.42 Z'
          : 'M 0 0 C 0.54 -0.30, 0.74 -0.82, 0.52 -1.38 C 0.60 -0.88, 0.34 -0.56, 0 -0.42 Z';
        const tx = upDir ? x + 0.56 : x - 0.56;
        const ty = upDir ? stemTop : stemBot;
        const off = upDir ? i * 0.46 : -i * 0.46;
        svgEl('path', { d, fill: fc, transform: 'translate(' + tx.toFixed(3) + ',' + (ty + off).toFixed(3) + ')' }, g);
      }
    }
  }

  for (let i = 0; i < dot; i++) {
    const dx = x + rx + 0.52 + i * 0.42;
    const dy = y + (p % 2 === 0 ? -0.5 : 0);
    svgEl('circle', { cx: dx, cy: dy, r: 0.155, fill: color }, g);
  }

  if (acc) {
    const a = accGlyph(acc, color);
    a.setAttribute('transform', 'translate(' + (x + accOffset(acc)).toFixed(3) + ',' + y.toFixed(3) + ')');
    g.appendChild(a);
  }
  return g;
}

// rest glyph: <g> in staff coords, positioned around middle line at column x
export function restGlyph({ x, dur = 'q', color = W }) {
  const g = svgEl('g', {});
  const fill = color;
  if (dur === 'w') {
    svgEl('rect', { x: x - 0.45, y: 1.0, width: 0.9, height: 0.46, fill }, g);
  } else if (dur === 'h') {
    svgEl('rect', { x: x - 0.45, y: 1.54, width: 0.9, height: 0.46, fill }, g);
  } else if (dur === 'q') {
    const X = x;
    svgEl('path', {
      d: 'M ' + (X - 0.22).toFixed(3) + ' 1.00 C ' + (X + 0.00).toFixed(3) + ' 1.08, ' + (X + 0.24).toFixed(3) + ' 1.28, ' + (X + 0.26).toFixed(3) + ' 1.52 L ' + (X - 0.26).toFixed(3) + ' 2.16 L ' + (X + 0.28).toFixed(3) + ' 2.62 C ' + (X + 0.10).toFixed(3) + ' 2.70, ' + (X - 0.10).toFixed(3) + ' 2.82, ' + (X - 0.22).toFixed(3) + ' 3.00',
      fill: 'none', stroke: color, 'stroke-width': 0.23, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }, g);
  } else {
    const k = dur === '8' ? 1 : dur === '16' ? 2 : dur === '32' ? 3 : 4;
    for (let i = 0; i < k; i++) {
      const dx = -0.40 + 0.10 * i;
      svgEl('circle', { cx: x + dx, cy: 1.44 + 0.37 * i, r: 0.14, fill }, g);
      svgEl('path', {
        d: 'M ' + (x + dx + 0.16).toFixed(3) + ' ' + (1.36 + 0.37 * i).toFixed(3) +
           ' C ' + (x + dx + 0.30).toFixed(3) + ' ' + (1.50 + 0.37 * i).toFixed(3) + ', ' +
           (x + dx + 0.38).toFixed(3) + ' ' + (1.74 + 0.37 * i).toFixed(3) + ', ' +
           (x + dx + 0.42).toFixed(3) + ' ' + (1.94 + 0.37 * i).toFixed(3),
        fill: 'none', stroke: color, 'stroke-width': 0.15, 'stroke-linecap': 'round'
      }, g);
    }
  }
  return g;
}

// clefs: g placed with anchor at (x, yOf(lineP))
export function clefGlyph(kind, x, lineP, color = W, scale = 1) {
  const g = svgEl('g', {
    transform: 'translate(' + x.toFixed(3) + ',' + yOf(lineP).toFixed(3) + ') scale(' + scale + ')',
    fill: 'none', stroke: color, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
  });
  if (kind === 'G') {
    svgEl('path', { d: 'M 0.50 1.16 C 0.30 1.62, -0.30 1.70, -0.55 1.42 C -0.72 1.22, -0.62 0.98, -0.42 1.02', 'stroke-width': 0.17 }, g);
    svgEl('path', { d: 'M 0.50 1.16 C 0.42 0.55, 0.38 -0.95, 0.30 -2.25 C 0.25 -3.05, 0.12 -3.72, -0.18 -3.62 C -0.48 -3.52, -0.56 -2.98, -0.34 -2.56', 'stroke-width': 0.17 }, g);
    svgEl('path', { d: 'M -0.34 -2.56 C -0.05 -2.02, 0.34 -1.28, 0.36 -0.36 C 0.38 0.34, 0.10 0.84, -0.34 0.82 C -0.80 0.80, -1.02 0.32, -0.86 -0.08 C -0.72 -0.44, -0.28 -0.56, 0.06 -0.40 C 0.38 -0.25, 0.48 0.10, 0.32 0.34 C 0.20 0.50, -0.02 0.48, -0.08 0.30', 'stroke-width': 0.17 }, g);
  } else if (kind === 'F') {
    svgEl('path', { d: 'M 0.60 -1.38 C 0.30 -1.78, -0.22 -1.62, -0.42 -1.16 C -0.66 -0.62, -0.30 -0.10, 0.22 0.14 C 0.60 0.32, 0.80 0.72, 0.70 1.08 C 0.60 1.42, 0.24 1.56, -0.06 1.48', 'stroke-width': 0.16 }, g);
    svgEl('circle', { cx: 0.62, cy: -1.44, r: 0.17, fill: color, stroke: 'none' }, g);
    svgEl('circle', { cx: 1.20, cy: -0.5, r: 0.12, fill: color, stroke: 'none' }, g);
    svgEl('circle', { cx: 1.20, cy: 0.5, r: 0.12, fill: color, stroke: 'none' }, g);
  } else {
    // C clef (C3: line 3, C4: line 4)
    svgEl('rect', { x: -0.56, y: -2.0, width: 0.22, height: 4.0, fill: color, stroke: 'none' }, g);
    svgEl('rect', { x: 0.34, y: -2.0, width: 0.22, height: 4.0, fill: color, stroke: 'none' }, g);
    svgEl('path', { d: 'M -0.56 -0.05 C -0.44 -0.95, -0.14 -1.42, 0.0 -1.86 C 0.14 -1.42, 0.44 -0.95, 0.56 -0.05', 'stroke-width': 0.22 }, g);
    svgEl('path', { d: 'M -0.56 0.05 C -0.44 0.95, -0.14 1.42, 0.0 1.86 C 0.14 1.42, 0.44 0.95, 0.56 0.05', 'stroke-width': 0.22 }, g);
  }
  return g;
}

// slur / tie arc between two points (staff coords). bulge in units (negative = up on screen)
export function arcPath(x1, y1, x2, y2, bulge = -0.8) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return 'M ' + x1.toFixed(3) + ' ' + y1.toFixed(3) + ' Q ' + mx.toFixed(3) + ' ' + (my + bulge * 2).toFixed(3) + ' ' + x2.toFixed(3) + ' ' + y2.toFixed(3);
}

export function slur(x1, y1, x2, y2, bulge = -0.8, color = W, width = 0.16) {
  return svgEl('path', { d: arcPath(x1, y1, x2, y2, bulge), fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' });
}

export function fermata(x, y, up = true, color = W, scale = 1) {
  // y anchor is the baseline of the half circle; up=true -> dome above
  const g = svgEl('g', { transform: 'translate(' + x.toFixed(3) + ',' + y.toFixed(3) + ') scale(' + scale + ')' });
  if (up) {
    svgEl('path', { d: 'M -0.68 0.02 A 0.68 0.62 0 0 1 0.68 0.02', fill: 'none', stroke: color, 'stroke-width': 0.16, 'stroke-linecap': 'round' }, g);
    svgEl('circle', { cx: 0, cy: -0.14, r: 0.14, fill: color }, g);
  } else {
    svgEl('path', { d: 'M -0.68 -0.02 A 0.68 0.62 0 0 0 0.68 -0.02', fill: 'none', stroke: color, 'stroke-width': 0.16, 'stroke-linecap': 'round' }, g);
    svgEl('circle', { cx: 0, cy: 0.14, r: 0.14, fill: color }, g);
  }
  return g;
}

export function articulation(kind, x, y, color = W, flip = false) {
  // kind: staccato | wedge | tenuto | tenutodot | accent | open
  const g = svgEl('g', { transform: 'translate(' + x.toFixed(3) + ',' + y.toFixed(3) + ')' + (flip ? ' scale(1,-1)' : '') });
  if (kind === 'staccato') {
    svgEl('circle', { cx: 0, cy: 0, r: 0.2, fill: color }, g);
  } else if (kind === 'wedge') {
    svgEl('path', { d: 'M -0.24 -0.3 L 0.24 -0.3 L 0 0.34 Z', fill: color }, g);
  } else if (kind === 'tenuto') {
    svgEl('line', { x1: -0.46, x2: 0.46, y1: 0, y2: 0, stroke: color, 'stroke-width': 0.17, 'stroke-linecap': 'round' }, g);
  } else if (kind === 'tenutodot') {
    svgEl('line', { x1: -0.46, x2: 0.46, y1: 0.26, y2: 0.26, stroke: color, 'stroke-width': 0.17, 'stroke-linecap': 'round' }, g);
    svgEl('circle', { cx: 0, cy: -0.24, r: 0.18, fill: color }, g);
  } else if (kind === 'accent') {
    svgEl('path', { d: 'M -0.42 -0.34 L 0.42 0 L -0.42 0.34', fill: 'none', stroke: color, 'stroke-width': 0.16, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  }
  return g;
}

// diagonal tremolo / repeat slashes between (x,y) and (x+len, y-?) ; n strokes
export function slashes(x, y, n, len = 1.1, gap = 0.34, color = W, width = 0.15) {
  const g = svgEl('g', {});
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * gap;
    svgEl('line', { x1: x + o, y1: y + len / 2, x2: x + o + len * 0.5, y2: y - len / 2, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, g);
  }
  return g;
}

export function arpeggio(x, y1, y2, color = W) {
  // vertical wavy line from y1 (top) to y2 (bottom)
  let d = '';
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const yy = y1 + (y2 - y1) * u;
    const xx = x + Math.sin(u * Math.PI * 2 * 4) * 0.17;
    d += (i ? ' L ' : 'M ') + xx.toFixed(3) + ' ' + yy.toFixed(3);
  }
  return svgEl('path', { d, fill: 'none', stroke: color, 'stroke-width': 0.16, 'stroke-linecap': 'round' });
}

export function glissArrow(x1, y1, x2, y2, color = W, width = 0.16) {
  const g = svgEl('g', { fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  svgEl('path', { d: arcPath(x1, y1, x2, y2, -0.55) }, g);
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const a1 = ang + 2.6;
  const a2 = ang - 2.6;
  const hl = 0.42;
  svgEl('path', { d: 'M ' + (x2 + Math.cos(a1) * hl).toFixed(3) + ' ' + (y2 + Math.sin(a1) * hl).toFixed(3) + ' L ' + x2.toFixed(3) + ' ' + y2.toFixed(3) + ' L ' + (x2 + Math.cos(a2) * hl).toFixed(3) + ' ' + (y2 + Math.sin(a2) * hl).toFixed(3) }, g);
  return g;
}

export function textAt(x, y, str, { size = 1.1, fill = W, anchor = 'middle', italic = false, weight = 500, family = "'Times New Roman', Georgia, serif" } = {}) {
  const t = svgEl('text', {
    x: x.toFixed(3), y: y.toFixed(3), 'font-size': size, fill, 'text-anchor': anchor,
    'font-family': family, 'font-weight': weight, 'font-style': italic ? 'italic' : 'normal'
  });
  t.textContent = str;
  return t;
}

// ---------------------------------------------------------------- Staff
export class Staff {
  // parent: svg <g>; opts: x, y (top line px), gap (px per unit), width (units), clef (G|F|C3|C4|null)
  constructor(parent, { x = 0, y = 0, gap = 46, width = 26, clef = null, lineColor = null, lineOpacity = 1, alpha = 0 } = {}) {
    this.gap = gap;
    this.width = width;
    this.clefId = clef;
    this.g = svgEl('g', { transform: 'translate(' + x + ',' + y + ') scale(' + gap + ')' }, parent);
    this.lines = svgEl('g', { stroke: lineColor || STD.tokens.staff, 'stroke-width': 0.07, opacity: lineOpacity }, this.g);
    for (let i = 0; i < 5; i++) svgEl('line', { x1: 0, x2: width, y1: i, y2: i }, this.lines);
    this.art = svgEl('g', {}, this.g);
    if (clef) this.clef(clef, 0.30);
  }
  y(p) { return yOf(p); }
  clef(kind, x = 0.30, lineP = null, color = W) {
    const lp = lineP === null ? (kind === 'G' ? 2 : kind === 'F' ? 6 : kind === 'C3' ? 4 : 6) : lineP;
    const c = clefGlyph(kind === 'C3' || kind === 'C4' ? 'C' : kind, x, lp, color);
    this.art.appendChild(c);
    return c;
  }
  barline(x, width = 0.09, color = STD.tokens.staff) {
    return svgEl('line', { x1: x, x2: x, y1: 0, y2: 4, stroke: color, 'stroke-width': width }, this.art);
  }
  note(opt) {
    const g = noteGlyph(opt);
    this.art.appendChild(g);
    return g;
  }
  rest(opt) {
    const g = restGlyph(opt);
    this.art.appendChild(g);
    return g;
  }
}

// pitch table helper: five lines and four spaces labels for a clef
export function clefTable(clefId) {
  const lines = { G: ['e4', 'g4', 'b4', 'd5', 'f5'], F: ['g2', 'b2', 'd3', 'f3', 'a3'], C3: ['f3', 'a3', 'c4', 'e4', 'g4'], C4: ['d3', 'f3', 'a3', 'c4', 'e4'] }[clefId];
  const spaces = { G: ['f4', 'a4', 'c5', 'e5'], F: ['a2', 'c3', 'e3', 'g3'], C3: ['g3', 'b3', 'd4', 'f4'], C4: ['e3', 'g3', 'b3', 'd4'] }[clefId];
  return { lines, spaces };
}
