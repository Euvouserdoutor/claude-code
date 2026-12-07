// Arte em pixel 180x320 (escala x6 = 1080x1920). Tudo é função pura do tempo t (segundos).
export const SW = 180;
export const SH = 320;
export const DURATION_S = 30;
type Ctx = CanvasRenderingContext2D;

const PAL = {
  bg: '#1B1A2E', grid: '#242345', ink: '#2A1A20', white: '#F4F1FF',
  skin: '#F2C2A0', skin2: '#E3A07E', skin3: '#C47E5E', hair: '#4A2F26',
  fat: '#F4DA7A', fat2: '#E9C455', muscle: '#B5473F', muscle2: '#8F332F',
  galea: '#F7E7E0', bone: '#EFE6CF', bone2: '#D8CBA8', marrow: '#E39A8C', marrow2: '#C97B73',
  brain: '#E8A8B8', brain2: '#C98499', vessel: '#9B2335', plate: '#FFD25A', plate2: '#FFF1A8',
  wbc: '#F1F0FA', wbc2: '#7B5EA7', mac: '#C9B6F0', mac2: '#8E73C9', rbc: '#D6354B', rbc2: '#9B2335',
  cup: '#5B5A7A', cup2: '#7C7BA0', cup3: '#3F3E5C', gold: '#FFD25A', cyan: '#5ADFFF',
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const prog = (t: number, a: number, d: number) => clamp((t - a) / d, 0, 1);
const eio = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const eout = (k: number) => 1 - Math.pow(1 - k, 3);
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function rgb(c: string) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mix(a: string, b: string, k: number) {
  const A = rgb(a), B = rgb(b);
  return '#' + [0, 1, 2].map((i) => Math.round(lerp(A[i], B[i], clamp(k, 0, 1))).toString(16).padStart(2, '0')).join('');
}
function kf(arr: number[][], t: number) {
  if (t <= arr[0][0]) return arr[0][1];
  for (let i = 1; i < arr.length; i++) if (t <= arr[i][0]) return lerp(arr[i - 1][1], arr[i][1], eio(prog(t, arr[i - 1][0], arr[i][0] - arr[i - 1][0])));
  return arr[arr.length - 1][1];
}
function kfc(arr: [number, string][], t: number) {
  if (t <= arr[0][0]) return arr[0][1];
  for (let i = 1; i < arr.length; i++) if (t <= arr[i][0]) return mix(arr[i - 1][1], arr[i][1], prog(t, arr[i - 1][0], arr[i][0] - arr[i - 1][0]));
  return arr[arr.length - 1][1];
}
const R = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function disc(c: Ctx, cx: number, cy: number, r: number, col: string) {
  c.fillStyle = col;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + r * 0.6) c.fillRect(Math.round(cx) + dx, Math.round(cy) + dy, 1, 1);
}

/* ---------------- fonte pixel 3x5 ---------------- */
const G: Record<string, string> = {
  A: '.#.#.####.##.#', B: '##.#.###.#.###.', C: '.###..#..#...##', D: '##.#.##.##.###.', E: '####..##.#..###', F: '####..##.#..#..',
  G: '.###..#.##.#.##', H: '#.##.####.##.#', I: '###.#..#..#.###', J: '..#..#..##.#.#.', K: '#.##.###.#.#.#.', L: '#..#..#..#..###',
  M: '#.#######.##.#', N: '##.#.##.##.##.#', O: '.#.#.##.##.#.#.', P: '##.#.###.#..#..', Q: '.#.#.##.###..##', R: '##.#.###.#.##.#',
  S: '.###...#...##.', T: '###.#..#..#..#.', U: '#.##.##.##.####', V: '#.##.##.##.#.#.', W: '#.##.#######.#', X: '#.##.#.#.#.##.#',
  Y: '#.##.#.#..#..#.', Z: '###..#.#.#..###',
  '0': '###.#.##.##.###', '1': '.#.##..#..#.###', '2': '##...#.#.#..###', '3': '##...#.#...###.', '4': '#.##.####..#..#',
  '5': '####..##...###.', '6': '.###..###.#.###', '7': '###..#.#..#..#.', '8': '###.#.####.####', '9': '###.#.###..###.',
  '.': '...........#..', ',': '..........#.#..', ':': '...#.....#....', '?': '##...#.#..?'.replace('?', '.') + '.#.', '!': '.#..#..#.....#.',
  '-': '...........###'.slice(0, 0) + '......###......', '>': '#...#...#.#.#..'.replace('#...#...#.#.#..', '#...#...#.#.#..'), '/': '..#..#.#.#..#..',
};
// formato: 5 linhas x 3 colunas, em sequência (15 caracteres); corrigimos os poucos casos irregulares abaixo
const GL: Record<string, string[]> = {};
const fix: Record<string, string[]> = {
  '?': ['##.', '..#', '.#.', '...', '.#.'], '!': ['.#.', '.#.', '.#.', '...', '.#.'], '-': ['...', '...', '###', '...', '...'],
  '>': ['#..', '.#.', '..#', '.#.', '#..'], '/': ['..#', '..#', '.#.', '#..', '#..'], '.': ['...', '...', '...', '...', '.#.'],
  ',': ['...', '...', '...', '.#.', '#..'], ':': ['...', '.#.', '...', '.#.', '...'],
};
(() => {
  const letters: Record<string, string[]> = {
    A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], C: ['.##', '#..', '#..', '#..', '.##'],
    D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'],
    G: ['.##', '#..', '#.#', '#.#', '.##'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
    J: ['..#', '..#', '..#', '#.#', '.#.'], K: ['#.#', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'],
    M: ['#.#', '###', '###', '#.#', '#.#'], N: ['##.', '#.#', '#.#', '#.#', '#.#'], O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
    P: ['##.', '#.#', '##.', '#..', '#..'], Q: ['.#.', '#.#', '#.#', '##.', '.##'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
    S: ['.##', '#..', '.#.', '..#', '##.'], T: ['###', '.#.', '.#.', '.#.', '.#.'], U: ['#.#', '#.#', '#.#', '#.#', '###'],
    V: ['#.#', '#.#', '#.#', '#.#', '.#.'], W: ['#.#', '#.#', '###', '###', '#.#'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
    Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], Z: ['###', '..#', '.#.', '#..', '###'],
    '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'], '2': ['##.', '..#', '.#.', '#..', '###'],
    '3': ['##.', '..#', '.#.', '..#', '##.'], '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '##.', '..#', '##.'],
    '6': ['.##', '#..', '###', '#.#', '###'], '7': ['###', '..#', '.#.', '.#.', '.#.'], '8': ['###', '#.#', '###', '#.#', '###'],
    '9': ['###', '#.#', '###', '..#', '##.'],
  };
  Object.assign(GL, letters, fix);
  void G;
})();

const ACC: Record<string, string> = { '́': 'acute', '̃': 'tilde', '̂': 'circ', '̧': 'ced' };
export function textW(s: string, sc: number) { const n = s.normalize('NFD').replace(/[̀-ͯ]/g, '').length; return n * 4 * sc - sc; }
export function text(c: Ctx, s: string, x: number, y: number, sc: number, col: string, align: 'l' | 'c' | 'r' = 'l', outline?: string) {
  const items: { ch: string; acc?: string }[] = [];
  for (const ch of s.normalize('NFD')) { if (ACC[ch]) items[items.length - 1].acc = ACC[ch]; else items.push({ ch }); }
  const w = items.length * 4 * sc - sc;
  let gx = align === 'c' ? Math.round(x - w / 2) : align === 'r' ? x - w : x;
  const draw = (ox: number, oy: number, color: string) => {
    let px = gx;
    for (const it of items) {
      const g = GL[it.ch];
      if (g) {
        c.fillStyle = color;
        for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (g[r][q] === '#') c.fillRect(px + q * sc + ox, y + r * sc + oy, sc, sc);
        if (it.acc === 'acute') c.fillRect(px + 2 * sc + ox, y - sc + oy, sc, sc);
        if (it.acc === 'tilde') { c.fillRect(px + ox, y - sc + oy, sc, sc); c.fillRect(px + 2 * sc + ox, y - sc + oy, sc, sc); }
        if (it.acc === 'circ') c.fillRect(px + sc + ox, y - sc + oy, sc, sc);
        if (it.acc === 'ced') c.fillRect(px + sc + ox, y + 5 * sc + oy, sc, sc);
      }
      px += 4 * sc;
    }
  };
  if (outline) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) draw(ox, oy, outline);
  draw(0, 0, col);
}

/* ---------------- fundo ---------------- */
function background(c: Ctx, t: number) {
  R(c, 0, 0, SW, SH, PAL.bg);
  const off = Math.floor(t * 3) % 16;
  for (let x = 0; x < SW; x += 16) R(c, x, 0, 1, SH, PAL.grid);
  for (let y = -16; y < SH; y += 16) R(c, 0, y + off, SW, 1, PAL.grid);
}

/* ---------------- cena de fora ---------------- */
const EDGE: number[][] = [[48, 90], [56, 102], [66, 114], [78, 124], [92, 131], [104, 134], [114, 131], [122, 132], [134, 139], [146, 148], [154, 150], [158, 146],
  [162, 138], [168, 136], [174, 138], [180, 140], [184, 136], [190, 134], [198, 132], [206, 138], [214, 136], [228, 128], [240, 112]];
function edgeX(y: number) {
  if (y <= EDGE[0][0]) return EDGE[0][1];
  for (let i = 1; i < EDGE.length; i++) if (y <= EDGE[i][0]) return lerp(EDGE[i - 1][1], EDGE[i][1], (y - EDGE[i - 1][0]) / (EDGE[i][0] - EDGE[i - 1][0]));
  return EDGE[EDGE.length - 1][1];
}
const OY = 20;
function headDx(t: number) {
  if (t < 0.5) return 0;
  if (t < 1.6) return eio(prog(t, 0.5, 1.1)) * 19;
  if (t < 2.0) return 19 - eout(prog(t, 1.6, 0.4)) * 7;
  return 12 * (1 - eio(prog(t, 2.0, 1.2)));
}
function drawHead(c: Ctx, dx: number, mark: number, bump: number, bumpCol: string) {
  const x0 = Math.round(dx);
  for (let y = 48; y <= 240; y++) {
    const ex = Math.round(edgeX(y));
    const sy = y + OY;
    for (let x = 18; x <= ex; x++) {
      let col = PAL.skin;
      if (y < 80 || (x < 62 && y < 150) || (x < 40 && y < 190)) col = PAL.hair;
      else if (x >= 62 && x <= 74 && y >= 118 && y <= 146) col = PAL.skin2;
      else if (y > 196 && x > 100) col = PAL.skin2;
      else if (y >= 100 && y <= 106 && x > 96) col = PAL.skin2;
      if (col === PAL.hair && y >= 70 && y < 80 && x > 108) col = (x + y) % 3 === 0 ? PAL.hair : PAL.skin;
      c.fillStyle = col; c.fillRect(x + x0, sy, 1, 1);
    }
    c.fillStyle = PAL.ink; c.fillRect(ex + 1 + x0, sy, 1, 1);
  }
  // pescoço e camisa
  R(c, 56 + x0, 240 + OY, 56, 40, PAL.skin2); R(c, 10 + x0, 280 + OY, 130, 40, '#3C6FA8'); R(c, 56 + x0, 276 + OY, 56, 6, '#2C5584');
  // testa: brilho
  R(c, 100 + x0, 84 + OY, 14, 2, '#F8D6BC'); R(c, 104 + x0, 88 + OY, 8, 2, '#F8D6BC');
  // sobrancelha e olho
  R(c, 100 + x0, 104 + OY, 20, 3, PAL.hair);
  R(c, 108 + x0, 112 + OY, 7, 4, PAL.white); R(c, 112 + x0, 112 + OY, 3, 4, PAL.ink); R(c, 107 + x0, 111 + OY, 9, 1, PAL.ink);
  // boca e narina
  R(c, 126 + x0, 176 + OY, 8, 2, PAL.skin3); R(c, 130 + x0, 158 + OY, 3, 2, PAL.skin3);
  // marca vermelha (após batida) e galo
  const bx = Math.round(edgeX(92)) + x0, by = 92 + OY;
  if (mark > 0) { R(c, bx - 2, by - 1, 3, 3, '#C3283C'); }
  if (bump > 0) { disc(c, bx - 1, by, Math.round(bump), bumpCol); }
}
function drawCupboard(c: Ctx) {
  R(c, 150, 66, 40, 46, PAL.cup); R(c, 150, 66, 40, 2, PAL.cup2); R(c, 150, 110, 40, 2, PAL.cup3);
  R(c, 149, 66, 1, 46, PAL.ink); R(c, 149, 112, 41, 1, PAL.ink);
  R(c, 168, 68, 1, 42, PAL.cup3); R(c, 160, 96, 3, 6, PAL.gold); R(c, 172, 96, 3, 6, PAL.gold);
}
export function hookCaption(c: Ctx, alpha = 1) {
  if (alpha <= 0) return;
  text(c, 'O QUE ACONTECE', 90, 38, 2, PAL.white, 'c', PAL.ink);
  text(c, 'NA SUA TESTA?', 90, 52, 2, PAL.gold, 'c', PAL.ink);
}
function drawOutside(c: Ctx, t: number, tt: number) {
  background(c, tt);
  drawCupboard(c);
  const shake = tt >= 1.6 && tt < 1.9 ? Math.round((hash(Math.floor(tt * 30)) - 0.5) * 4) : 0;
  c.save(); c.translate(shake, shake ? -shake : 0);
  const dx = headDx(tt);
  drawHead(c, dx, tt >= 1.75 && tt < 3.0 ? 1 : 0, 0, PAL.skin);
  c.restore();
  if (tt >= 1.6 && tt < 2.2) { // estrelas de impacto
    const k = prog(tt, 1.6, 0.5), cx = 150, cy = 112;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3, r0 = 4 + k * 8, r1 = r0 + 5 + 4 * (1 - k);
      c.fillStyle = i % 2 ? PAL.gold : PAL.white;
      for (let s = 0; s < 6; s++) c.fillRect(Math.round(cx + Math.cos(a) * lerp(r0, r1, s / 5)), Math.round(cy + Math.sin(a) * lerp(r0, r1, s / 5)), 1, 1);
    }
  }
  if (tt >= 1.65 && tt < 2.7) text(c, 'TOC!', 164, 128, 2, PAL.gold, 'c', PAL.ink);
  if (tt >= 1.6 && tt < 1.7) { c.globalAlpha = 0.6; R(c, 0, 0, SW, SH, PAL.white); c.globalAlpha = 1; }
  void t;
}

/* ---------------- corte transversal ---------------- */
const PX0 = 20, PX1 = 160, PCX = 90;
const SITES = [66, 90, 114];
const VESSELS = [58, 66, 74, 82, 90, 98, 106, 114, 122];
const poolKF = [[0, 0], [6.6, 0], [8.4, 4], [13, 4], [17, 26], [20.2, 26], [23.5, 18], [26.6, 0], [31, 0]];
const poolColKF: [number, string][] = [[0, '#C3283C'], [9, '#B02538'], [13, '#A02438'], [17, '#7E2A63'], [20.2, '#73368A'], [22.5, '#6C4AA6'],
  [24.2, '#5C62B0'], [25.2, '#86B04A'], [26.2, '#D9C84E'], [27, '#E9D9A8']];
const poolAt = (t: number) => kf(poolKF, t);
const poolColAt = (t: number) => kfc(poolColKF, t);
function poolProfile(p: number, x: number) { const u = (x - PCX) / 42; return Math.abs(u) >= 1 ? 0 : p * Math.sqrt(1 - u * u); }
function denT(t: number) { return eio(prog(t, 6.2, 0.35)) * 8 - eio(prog(t, 6.6, 0.35)) * 8; }
function dentProfile(d: number, x: number) { const u = (x - PCX) / 16; return Math.abs(u) >= 1 ? 0 : d * (1 - u * u); }

function drawSection(c: Ctx, t: number) {
  const p = poolAt(t), d = denT(t), pc = poolColAt(t);
  const reveal = t < 5.2 ? prog(t, 3.9, 1.3) : 1;
  const bottomReveal = 142 + reveal * 90;
  c.save(); c.beginPath(); c.rect(0, 0, SW, Math.ceil(bottomReveal) + 0); c.clip();
  const skinTint = mix(PAL.skin, pc, 0.3 * (p / 26));
  for (let x = PX0; x < PX1; x++) {
    const pp = poolProfile(p, x), dn = dentProfile(d, x);
    const top = 142 - pp + dn;
    R(c, x, top, 1, 8, skinTint);
    R(c, x, top, 1, 1, PAL.ink);
    const fa0 = top + 8, fa1 = 160 - pp;
    for (let y = fa0; y < fa1; y++) R(c, x, y, 1, 1, (x * 7 + y * 13) % 9 === 0 ? PAL.fat2 : PAL.fat);
    if (pp > 0) { R(c, x, 160 - pp, 1, pp, pc); R(c, x, 160 - pp, 1, 1, mix(pc, PAL.ink, 0.35)); }
    for (let y = 160; y < 168; y++) R(c, x, y, 1, 1, (x * 5 + y * 11) % 8 === 0 ? PAL.fat2 : PAL.fat);
    for (let y = 168; y < 184; y++) R(c, x, y, 1, 1, (y % 4 === 0 || (x + y * 3) % 17 === 0) ? PAL.muscle2 : PAL.muscle);
    R(c, x, 184, 1, 4, PAL.galea);
    R(c, x, 188, 1, 5, PAL.bone); R(c, x, 209, 1, 5, PAL.bone);
    for (let y = 193; y < 209; y++) R(c, x, y, 1, 1, (x * 3 + y * 7) % 5 < 2 ? PAL.marrow2 : PAL.marrow);
    R(c, x, 188, 1, 1, PAL.bone2); R(c, x, 213, 1, 1, PAL.bone2);
    for (let y = 214; y < 228; y++) R(c, x, y, 1, 1, ((x + (y >> 1)) % 7 < 2) ? PAL.brain2 : PAL.brain);
  }
  R(c, PX0 - 1, 142, 1, 86, PAL.ink); R(c, PX1, 142, 1, 86, PAL.ink); R(c, PX0 - 1, 228, PX1 - PX0 + 2, 1, PAL.ink);
  // vasos
  if (t < 17.5) {
    for (const vx of VESSELS) {
      const pp = poolProfile(p, vx), dn = dentProfile(d, vx);
      const y0 = 142 - pp + dn + 9, y1 = 160 - pp;
      const broken = t > 6.55 && SITES.includes(vx);
      const end = broken ? y1 - 3 : y1;
      if (end > y0) R(c, vx, y0, 1, end - y0, PAL.vessel);
      if (end > y0 + 3) { R(c, vx - 1, y0 + 2, 1, 1, PAL.vessel); R(c, vx + 1, y0 + 4, 1, 1, PAL.vessel); }
    }
  }
  c.restore();
  // objeto que bate
  if (t > 6.0 && t < 7.2) {
    const yb = 142 + d - 1, up = t > 6.62 ? eio(prog(t, 6.62, 0.5)) * 30 : (1 - eout(prog(t, 6.0, 0.5))) * 30;
    R(c, PCX - 14, yb - 22 - up, 28, 22, PAL.cup); R(c, PCX - 14, yb - 22 - up, 28, 2, PAL.cup2); R(c, PCX - 14, yb - 2 - up, 28, 2, PAL.cup3);
    R(c, PCX - 15, yb - 22 - up, 1, 22, PAL.ink); R(c, PCX + 14, yb - 22 - up, 1, 22, PAL.ink);
  }
  if (t >= 6.5 && t < 6.9) { // anel de choque
    const k = prog(t, 6.5, 0.4), r = 4 + k * 16;
    c.fillStyle = k < 0.5 ? PAL.white : PAL.gold;
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; c.fillRect(Math.round(PCX + Math.cos(a) * r * 1.4), Math.round(146 + Math.sin(a) * r * 0.7), 1, 1); }
  }
  // gotas dos vasos rompidos
  if (t >= 6.6 && t < 9.4) {
    for (let i = 0; i < 18; i++) {
      const site = SITES[i % 3], k = prog(t, 6.6 + (i % 6) * 0.05, 1.4 + hash(i) * 0.8);
      if (k <= 0 || k >= 1) continue;
      R(c, site + (hash(i + 5) - 0.5) * 18 * k, 160 - p + k * (6 + hash(i + 9) * 6), 1, 1, '#C3283C');
    }
  }
  // glóbulos vermelhos no galo
  if (t > 13.2 && t < 23.5) drawRBC(c, t, p);
  if (t > 9.2) drawPlatelets(c, t, p);
  if (t > 17.1 && t < 21.8) drawWBC(c, t, p);
  if (t > 20.3 && t < 24.8) drawMacs(c, t, p);
  // rótulos
  if (t > 4.4 && t < 9.0) {
    const a = prog(t, 4.4, 0.4) * (1 - prog(t, 8.4, 0.5));
    if (a > 0.5) {
      const L = PAL.ink;
      if (reveal > 0.2) text(c, 'PELE', 24, 143, 1, L);
      if (reveal > 0.45) text(c, 'GORDURA', 24, 152, 1, L);
      if (reveal > 0.62) text(c, 'MÚSCULO', 24, 173, 1, L);
      if (reveal > 0.75) { text(c, 'GALEA', 156, 173, 1, '#FFE9E0', 'r'); R(c, 150, 180, 1, 4, PAL.white); }
      if (reveal > 0.85) text(c, 'CRÂNIO', 24, 190, 1, L);
      if (reveal > 0.95) { text(c, 'MEDULA', 24, 200, 1, '#6B2F2B'); }
      if (reveal > 0.98) text(c, 'CÉREBRO', 24, 218, 1, '#6B2F43');
    }
  }
  if (t >= 6.6 && t < 9.0) { // destaque no osso
    const blink = Math.floor(t * 6) % 2 === 0;
    if (blink) { for (let x = PX0; x < PX1; x += 2) { R(c, x, 187, 1, 1, '#7CFFB0'); R(c, x + 1, 214, 1, 1, '#7CFFB0'); } }
  }
}
function drawRBC(c: Ctx, t: number, p: number) {
  const nn = 22, fadeIn = prog(t, 13.2, 1.5);
  for (let i = 0; i < nn; i++) {
    const u = (hash(i * 3) - 0.5) * 1.5, v = 0.15 + hash(i * 3 + 1) * 0.7;
    const te = 20.9 + (i % 11) * 0.2 + Math.floor(i / 11) * 0.1;
    if (t > te) continue;
    const x = PCX + u * 40 + Math.sin(t * 1.5 + i) * 1.5, pp = poolProfile(p, x);
    if (pp < 6 || fadeIn < hash(i + 40)) continue;
    let px = x, py = 160 - v * pp + Math.cos(t * 1.7 + i) * 1;
    if (t > te - 0.5 && t > 20.4) { // atraído pelo macrófago
      const m = macPos(t, i % 3, p), k = eio(prog(t, te - 0.5, 0.5));
      px = lerp(px, m[0], k); py = lerp(py, m[1], k);
    }
    disc(c, px, py, 1, PAL.rbc); R(c, px, py, 1, 1, PAL.rbc2);
  }
}
function drawPlatelets(c: Ctx, t: number, p: number) {
  const n = 15;
  for (let j = 0; j < n; j++) {
    const site = SITES[j % 3], t0 = 9.4 + j * 0.12, k = eio(prog(t, t0, 1.1));
    if (t < t0) continue;
    const sy = 160 - poolProfile(p, site);
    const fx = site + (hash(j * 5) - 0.5) * 11, fy = sy - 1 + (hash(j * 7) - 0.5) * 6;
    const sx0 = site + (hash(j * 11) - 0.5) * 8, sy0 = sy - 14 + hash(j) * 3;
    let x = lerp(sx0, fx, k) + Math.sin(t * 8 + j) * (1 - k) * 2, y = lerp(sy0, fy, k);
    if (k >= 1) { x += (hash(Math.floor(t * 6) + j) - 0.5) * 1.2; }
    R(c, x - 1, y - 1, 3, 3, PAL.plate); R(c, x - 1, y - 1, 1, 1, PAL.plate2);
  }
  if (t > 11.2) { // fibrina
    const k = prog(t, 11.2, 1.6);
    c.fillStyle = PAL.white;
    for (let s = 0; s < 3; s++) {
      const site = SITES[s], sy = 160 - poolProfile(p, site);
      for (let i = 0; i < Math.floor(14 * k); i++) {
        const a = hash(s * 31 + i) * Math.PI;
        c.fillRect(Math.round(site + Math.cos(a) * (i % 6) * 1.1), Math.round(sy - 1 + Math.sin(a * 2) * 3), 1, 1);
        c.fillRect(Math.round(site + Math.cos(a + 2) * (i % 5) * 1.3), Math.round(sy - 1 + Math.sin(a) * 3), 1, 1);
      }
    }
  }
}
function drawWBC(c: Ctx, t: number, p: number) {
  const fade = 1 - prog(t, 21.0, 0.8);
  if (fade <= 0) return;
  for (let j = 0; j < 8; j++) {
    const t0 = 17.2 + j * 0.28, k = eio(prog(t, t0, 1.3));
    if (t < t0) continue;
    const side = j % 2 ? 1 : -1, sx = side < 0 ? 22 : 158;
    const u = (hash(j * 9) - 0.5) * 1.3, v = 0.25 + hash(j * 13) * 0.5;
    const tx = PCX + u * 36, pp = poolProfile(p, tx), ty = 160 - v * pp + Math.sin(t * 2 + j) * 1.5;
    const x = lerp(sx, tx, k), y = lerp(160 - 6, ty, k) + Math.sin(k * 6 + j) * 3 * (1 - k);
    const r = fade < 0.5 ? 2 : 3;
    disc(c, x, y, r, PAL.wbc); disc(c, x + 1, y, 1, PAL.wbc2);
  }
}
function macPos(t: number, i: number, p: number): number[] {
  const bx = [66, 92, 116][i], v = [0.45, 0.6, 0.4][i];
  return [bx + Math.sin(t * 1.1 + i * 2) * 5, 160 - v * Math.max(p, 8) + Math.cos(t * 0.9 + i) * 2];
}
function drawMacs(c: Ctx, t: number, p: number) {
  const pop = eout(prog(t, 20.4, 0.7)) * (1 - prog(t, 24.0, 0.7));
  if (pop <= 0) return;
  for (let i = 0; i < 3; i++) {
    const [x, y] = macPos(t, i, p);
    let eating = false;
    for (let r = 0; r < 22; r++) { if (r % 3 !== i) continue; const te = 20.9 + (r % 11) * 0.2 + Math.floor(r / 11) * 0.1; if (t > te && t < te + 0.18) eating = true; }
    const r = Math.round((eating ? 7 : 6) * pop);
    disc(c, x, y, r, PAL.mac); disc(c, x, y - 1, Math.max(r - 3, 1), mix(PAL.mac, PAL.white, 0.35));
    R(c, x - 3, y - 2, 2, 2, PAL.ink); R(c, x + 2, y - 2, 2, 2, PAL.ink);
    if (eating) R(c, x - 2, y + 2, 5, 3, PAL.ink); else R(c, x - 2, y + 3, 5, 1, PAL.ink);
  }
}

/* ---------------- HUD ---------------- */
const STEPS = [6, 9.2, 13, 17, 20.2, 23.5, 27];
function timeLabel(t: number) {
  if (t < 6) return 'AGORA'; if (t < 9.2) return '0,001 S'; if (t < 13) return '5 MIN'; if (t < 17) return '25 MIN';
  if (t < 20.2) return '1 DIA'; if (t < 23.5) return '2 DIAS'; if (t < 27) return 'DIA 5 A 10'; return 'DIA 14';
}
function drawTimeHud(c: Ctx, t: number) {
  text(c, timeLabel(t), 90, 38, 2, PAL.cyan, 'c', PAL.ink);
  R(c, 20, 59, 140, 2, '#4A4980');
  let idx = 0; for (const b of STEPS) idx += eio(prog(t, b, 0.5));
  R(c, 20, 59, Math.round(idx * 20), 2, PAL.gold);
  for (let i = 0; i < 8; i++) R(c, 20 + i * 20 - 1, 57, 3, 6, i <= idx + 0.01 ? PAL.gold : '#4A4980');
}
function titles(t: number): [string, string, string?] {
  if (t < 6) return ['DENTRO DA TESTA', '5 CAMADAS PROTEGEM O CÉREBRO'];
  if (t < 9.2) return ['CRÂNIO INTACTO', 'SÓ OS VASOS PEQUENOS ROMPEM'];
  if (t < 13) return ['PLAQUETAS VEDAM', 'PEDAÇOS DE CÉLULAS TAMPAM O BURACO'];
  if (t < 17) return ['O GALO CRESCE', 'O SANGUE ACUMULA SOB A PELE'];
  if (t < 20.2) return ['DEFESA CHEGA', 'GLÓBULOS BRANCOS ENTRAM NO LOCAL'];
  if (t < 23.5) return ['MACRÓFAGOS LIMPAM', 'ELES COMEM HEMÁCIAS VELHAS'];
  if (t < 27) return ['A COR MUDA', 'ROXO > VERDE > AMARELO', 'O SANGUE SE DESFAZ AOS POUCOS'];
  return ['TESTA NOVA', 'SEM CICATRIZ: A PELE NÃO ABRIU'];
}
function drawTitles(c: Ctx, t: number, fromInside: boolean) {
  const [a, b, b2] = titles(t);
  text(c, a, 90, 68, 2, PAL.white, 'c', PAL.ink);
  if (b.includes('ROXO')) {
    const parts: [string, string][] = [['ROXO', '#A678E0'], [' > ', PAL.white], ['VERDE', '#86D04A'], [' > ', PAL.white], ['AMARELO', '#F2DC5A']];
    const total = parts.reduce((s, q) => s + textW(q[0], 1) + 1, -1);
    let x = Math.round(90 - total / 2);
    for (const [s, col] of parts) { text(c, s, x, 236, 1, col, 'l', PAL.ink); x += textW(s, 1) + 1; }
    if (b2) text(c, b2, 90, 246, 1, PAL.white, 'c', PAL.ink);
  } else {
    text(c, b, 90, 238, 1, PAL.white, 'c', PAL.ink);
  }
  void fromInside;
}

function drawInside(c: Ctx, t: number) {
  background(c, t);
  drawSection(c, t);
  drawTimeHud(c, t);
  drawTitles(c, t, true);
}

/* ---------------- composição final ---------------- */
function wipe(c: Ctx, k: number, drawB: () => void) {
  const h = Math.round(k * 160 / 8) * 8;
  if (h <= 0) return;
  c.save(); c.beginPath(); c.rect(0, 160 - h, SW, Math.min(2 * h, SH)); c.clip(); drawB(); c.restore();
  if (h < 160) { R(c, 0, 160 - h - 1, SW, 1, PAL.white); R(c, 0, 160 + h, SW, 1, PAL.white); }
}
export function draw(c: Ctx, t: number) {
  c.imageSmoothingEnabled = false;
  R(c, 0, 0, SW, SH, PAL.bg);
  const tIn = t - 3.2;
  if (t < 3.2) {
    drawOutside(c, t, t); hookCaption(c);
  } else if (t < 27.0) {
    if (t < 3.9) { drawOutside(c, t, Math.min(t, 3.19)); hookCaption(c); wipe(c, prog(t, 3.2, 0.7), () => drawInside(c, 3.9)); }
    else drawInside(c, t);
  } else {
    // saída: de volta à cena de fora (o fim emenda no primeiro quadro)
    drawInside(c, Math.min(t, 27.0));
    const outsideFrame = () => {
      drawOutside(c, 0, 0);
      if (t < 29.5) { drawTimeHud(c, t); const [a, b] = titles(t); text(c, a, 90, 68, 2, PAL.white, 'c', PAL.ink); text(c, b, 90, 238, 1, PAL.white, 'c', PAL.ink); }
      else hookCaption(c);
    };
    wipe(c, prog(t, 27.0, 0.7), outsideFrame);
  }
  void tIn;
}
