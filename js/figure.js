// Низкополигональное тело по примеру пользователя: туловище 12 граней по кругу, руки и ноги 8.
// Размеры в метрах сняты с картинки (вид спереди и сбоку), рост 1,8. Строится левая половина и отражается.
const D = Math.PI / 180;
const ARM_DOWN = 35; // на сколько градусов руки опущены от горизонтали

function half() {
  const V = [], F = [];
  const add = (x, y, z) => V.push([x, y, z]) - 1;
  const loop = (a, b, skip = []) => a.forEach((_, i) => { const j = (i + 1) % a.length; if (!skip.includes(i)) F.push([a[i], a[j], b[j], b[i]]); });
  const strip = (a, b, skip = []) => { for (let i = 0; i + 1 < a.length; i++) if (!skip.includes(i)) F.push([a[i], a[i + 1], b[i + 1], b[i]]); };

  /* туловище и голова. Точки: перед, f1, f2, бок, b2, b1, спина */
  // [высота перед, f2, бок, спина], полуширина, перед z, спина z, бок z, доли f1/f2 по ширине, спина-ложбина
  const T = [
    { y: [1.020, 1.022, 1.040, 1.035], w: .155, f: .093, b: -.118, s: -.012, k: .68 },
    { y: [1.090, 1.090, 1.098, 1.100], w: .147, f: .098, b: -.096, s: -.004 },
    { y: [1.195, 1.192, 1.192, 1.195], w: .142, f: .104, b: -.086, s: .004 },
    { y: [1.272, 1.268, 1.268, 1.272], w: .157, f: .115, b: -.098, s: .004 },
    { y: [1.340, 1.350, 1.372, 1.345], w: .180, k: .84, f: .126, b: -.112, s: -.006 },
    { y: [1.398, 1.418, 1.430, 1.410], w: .188, k: .80, f: .117, b: -.118, s: -.012, hole: 1 },
    { y: [1.447, 1.476, 1.505, 1.478], w: .180, k: .80, f: .088, b: -.110, s: -.022 },
    { y: [1.484, 1.503, 1.526, 1.516], w: .118, f: .050, b: -.092, s: -.028 },
    { y: [1.506, 1.514, 1.534, 1.538], w: .061, f: .020, b: -.078, s: -.030 },
    { y: [1.538, 1.541, 1.553, 1.559], w: .046, f: .010, b: -.072, s: -.030 },
    { y: [1.570, 1.572, 1.580, 1.586], w: .044, f: .014, b: -.070, s: -.026 },
    { y: [1.584, 1.589, 1.606, 1.616], w: .052, f: .060, b: -.080, s: -.016 },
    { y: [1.600, 1.608, 1.632, 1.642], w: .064, f: .090, b: -.097, s: -.008 },
    { y: [1.644, 1.648, 1.662, 1.672], w: .075, f: .105, b: -.108, s: -.006 },
    { y: [1.688, 1.690, 1.698, 1.704], w: .081, f: .109, b: -.112, s: -.004 },
    { y: [1.728, 1.729, 1.733, 1.737], w: .083, f: .107, b: -.111, s: -.004 },
    { y: [1.766, 1.767, 1.769, 1.770], w: .077, f: .096, b: -.101, s: -.004 },
    { y: [1.796, 1.796, 1.795, 1.796], w: .058, f: .070, b: -.077, s: -.004 },
  ];
  const R = T.map(({ y, w, f, b, s, hole, k = .76 }, i) => {
    const head = i > 7, p = (x, yy, z) => add(x, yy, z), e = head ? [.50, .866, .87, .50] : [.38, k, .97, .70];
    const zf = q => s + (f - s) * q, zb = q => s + (b - s) * q;
    return [p(0, y[0], f), p(w * e[0], (y[0] * 2 + y[1]) / 3, zf(e[2])), p(w * e[1], y[1], zf(e[3])),
      hole ? null : p(w, y[2], s),
      p(w * e[1], (y[1] + y[3]) / 2, zb(e[3])), p(w * e[0], y[3], zb(head ? .87 : 1)), p(0, y[3], zb(head ? 1 : .93))];
  });
  for (let i = 0; i + 1 < R.length; i++) strip(R[i], R[i + 1], i === 4 || i === 5 ? [2, 3] : []);
  { // макушка: прямоугольная сетка 2 × 4
    const t = R[R.length - 1], m = [[1.812, .036], [1.817, -.004], [1.812, -.044]].map(([y, z]) => add(0, y, z));
    F.push([t[0], t[1], t[2], m[0]], [m[0], t[2], t[3], m[1]], [m[1], t[3], t[4], m[2]], [m[2], t[4], t[5], t[6]]);
  }

  /* пах */
  const [h0, h1, h2, hs, k2, k1, k0] = R[0];
  const g = [add(0, .950, .088), add(.026, .951, .086), add(.054, .957, .080)];
  const x = [add(0, .914, .056), add(.017, .913, .055), add(.034, .912, .050)];
  const m = [add(0, .906, -.010), add(.017, .905, -.010), add(.034, .903, -.010)];
  const u = [add(0, .915, -.062), add(.017, .913, -.066), add(.036, .908, -.070)];
  const q = [add(0, .958, -.090), add(.034, .952, -.116), add(.072, .950, -.118)];
  strip([h0, h1, h2], g); strip(g, x); strip(x, m); strip(m, u); strip(u, q); strip(q, [k0, k1, k2]);

  /* нога: 0° наружу, 90° вперёд; у стопы 90° — вверх */
  const ring = (cx, cy, cz, rx, rz, { tilt = 0, slope = 0, box = 1 } = {}) => [0, 45, 90, 135, 180, 225, 270, 315].map(d => {
    const c = Math.cos(d * D), s = Math.sin(d * D), k = d % 90 ? box : 1, f = s * rz * k;
    return add(cx + c * rx * k, Math.max(0, cy + f * Math.sin(tilt * D) + slope * c), cz + f * Math.cos(tilt * D));
  });
  let prev = [hs, h2, g[2], x[2], m[2], u[2], q[2], k2];
  for (const a of [
    [.099, .888, -.012, .080, .100, { slope: .022 }], [.103, .820, -.010, .084, .095, { slope: .006 }], [.102, .706, -.010, .076, .086], [.103, .616, -.014, .060, .072],
    [.105, .567, -.018, .050, .063], [.108, .510, -.024, .045, .059], [.112, .455, -.036, .044, .055], [.116, .397, -.050, .050, .058],
    [.119, .335, -.062, .051, .060], [.120, .290, -.063, .046, .054], [.122, .168, -.056, .032, .037], [.123, .126, -.054, .030, .034], [.123, .100, -.050, .031, .037],
    [.124, .064, -.040, .035, .056, { tilt: 38, box: 1.1 }], [.127, .047, .008, .038, .047, { tilt: 68, box: 1.15 }], [.130, .037, .048, .042, .037, { tilt: 86, box: 1.2 }],
    [.133, .028, .088, .044, .028, { tilt: 90, box: 1.25 }], [.135, .022, .120, .038, .021, { tilt: 90, box: 1.25 }],
  ]) { const r = ring(...a); loop(prev, r); prev = r; }
  const toe = add(.136, .021, .131);
  for (const i of [0, 2, 4, 6]) F.push([toe, prev[i], prev[i + 1], prev[(i + 2) % 8]]);

  /* рука: 0° вперёд, 90° вверх. Строится горизонтально, в конце поворачивается вниз от плеча */
  const armFrom = V.length;
  prev = [R[4][3], R[4][2], R[5][2], R[6][2], R[6][3], R[6][4], R[5][4], R[4][4]]; // −90, −45, 0, 45 … 225
  const arm = ([ax, ay, az, ry, rz, lean = 0]) => [-90, -45, 0, 45, 90, 135, 180, 225].map(d => add(ax + lean * Math.sin(d * D), ay + ry * Math.sin(d * D), az + rz * Math.cos(d * D)));
  for (const a of [
    [.199, 1.440, -.017, .070, .080, -.012], [.228, 1.446, -.022, .064, .065, -.008], [.264, 1.445, -.026, .053, .055, -.004], [.338, 1.446, -.029, .046, .048], [.376, 1.445, -.030, .043, .045], [.410, 1.445, -.030, .043, .045],
    [.466, 1.446, -.028, .043, .046], [.546, 1.444, -.024, .037, .041], [.622, 1.440, -.020, .029, .034], [.694, 1.434, -.017, .020, .028],
  ]) { const r = arm(a); loop(prev, r); prev = r; }

  /* кисть ладонью вниз: сверху 5 вершин, снизу 5 */
  const hand = ([ax, ay, th, w, bow]) => {
    const at = (i, sgn) => add(ax - bow * Math.abs(i - 1.7) ** 1.5, ay + sgn * th * (i % 4 ? 1 : .75), -.014 + w * (1 - i / 2));
    return { up: [0, 1, 2, 3, 4].map(i => at(i, 1)), dn: [0, 1, 2, 3, 4].map(i => at(i, -1)) };
  };
  const P = [[.728, 1.428, .017, .035, 0], [.762, 1.417, .015, .041, .001], [.792, 1.405, .012, .043, .003]].map(hand);
  const [b0, bf, sf, tf, t0, tb, sb, bb] = prev, p0 = P[0];
  F.push([sf, tf, p0.up[1], p0.up[0]], [tf, t0, p0.up[2], p0.up[1]], [t0, tb, p0.up[3], p0.up[2]], [tb, sb, p0.up[4], p0.up[3]],
    [bf, sf, p0.dn[0], p0.dn[1]], [b0, bf, p0.dn[1], p0.dn[2]], [bb, b0, p0.dn[2], p0.dn[3]], [sb, bb, p0.dn[3], p0.dn[4]],
    [sf, p0.up[0], p0.dn[0]], [sb, p0.dn[4], p0.up[4]]);
  for (let i = 0; i < 2; i++) {
    const a = P[i], b = P[i + 1];
    strip(a.up, b.up); strip(a.dn, b.dn); F.push([a.up[4], b.up[4], b.dn[4], a.dn[4]]);
    if (i) F.push([a.up[0], b.up[0], b.dn[0], a.dn[0]]);
  }
  const pull = (cur, steps) => {
    for (const [dx, dy, dz, k] of steps) {
      const c = [0, 1, 2].map(d => cur.reduce((s, i) => s + V[i][d], 0) / 4);
      const nx = cur.map(i => add(...[0, 1, 2].map(d => c[d] + (V[i][d] - c[d]) * k + [dx, dy, dz][d])));
      loop(cur, nx); cur = nx;
    }
    F.push(cur);
  };
  pull([P[0].up[0], P[1].up[0], P[1].dn[0], P[0].dn[0]], [[.012, -.006, .018, .72], [.018, -.009, .011, .85], [.016, -.007, .004, .7]]);
  const k = P[2];
  [[.026, .0035], [.029, .0010], [.027, -.0015], [.021, -.0040]].forEach(([l, z], i) =>
    pull([k.up[i], k.up[i + 1], k.dn[i + 1], k.dn[i]], [[l, -l * .42, z, .80], [l * .9, -l * .45, z, .85], [l * .55, -l * .3, z * .5, .6]]));
  for (let i = armFrom; i < V.length; i++) { // у плеча поворот нарастает плавно, чтобы сетка не сминалась
    const [x, y, z] = V[i], k = Math.min(1, Math.max(0, .3 + (x - .199) / .065 * .7)), a = -ARM_DOWN * k * D;
    const dx = x - .185, dy = y - 1.440;
    V[i] = [.185 + dx * Math.cos(a) - dy * Math.sin(a), 1.440 + dx * Math.sin(a) + dy * Math.cos(a), z];
  }
  return { V, F };
}

// все грани смотрят наружу: обходим соседей, затем проверяем знак объёма
function orient(V, faces) {
  const by = new Map(), id = (a, b) => a < b ? a + '_' + b : b + '_' + a;
  faces.forEach((f, n) => f.forEach((a, i) => { const k = id(a, f[(i + 1) % f.length]); by.has(k) ? by.get(k).push(n) : by.set(k, [n]); }));
  const seen = new Set([0]), todo = [0];
  const has = (f, a, b) => f.some((x, i) => x === a && f[(i + 1) % f.length] === b);
  while (todo.length) {
    const n = todo.pop(), f = faces[n];
    f.forEach((a, i) => { const b = f[(i + 1) % f.length]; for (const o of by.get(id(a, b))) if (!seen.has(o)) {
      if (has(faces[o], a, b)) faces[o].reverse(); seen.add(o); todo.push(o); } });
  }
  let vol = 0;
  for (const f of faces) for (let i = 1; i + 1 < f.length; i++) {
    const [a, b, c] = [f[0], f[i], f[i + 1]].map(k => V[k]);
    vol += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  if (vol < 0) faces.forEach(f => f.reverse());
}

/** Готовые массивы: position — вершины, solid — треугольники, lines — отрезки сетки. */
export function buildFigure() {
  const { V, F } = half();
  const out = V.slice(), map = V.map((p, i) => Math.abs(p[0]) < 1e-9 ? i : out.push([-p[0], p[1], p[2]]) - 1);
  const faces = [...F, ...F.map(f => f.map(i => map[i]).reverse())];
  orient(out, faces);
  const edges = new Set(faces.flatMap(f => f.map((a, i) => { const b = f[(i + 1) % f.length]; return a < b ? a + '_' + b : b + '_' + a; })));
  return { position: out.flat(), solid: faces.flatMap(f => f.slice(2).flatMap((_, i) => [f[0], f[i + 1], f[i + 2]])),
    lines: [...edges].flatMap(s => s.split('_').map(Number)) };
}
