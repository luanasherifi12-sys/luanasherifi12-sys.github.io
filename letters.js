/* The letters L, U, A, N are not a font. Each one is a function that returns the points of its
   outline for any width and height, so the strokes stay solid while the letter stretches.

   w, h   the box in pixels
   k      0..1, moves the "joint" of the letter (follows the mouse)
   s, t   thickness of the vertical and horizontal strokes */
const clamp = (x, min = 0, max = 1) => Math.min(Math.max(x, min), max);
const mix = (a, b, p) => a + (b - a) * p;
const ease = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
const span = (p, from, to) => ease((p - from) / (to - from)); // 0..1 inside a part of the scroll

const thick = (w, h) => Math.min(w * 0.31, h * 0.36);

// Points of a half circle under y, from angle a to angle b
function bowl(cx, y, rx, ry, a, b) {
  return Array.from({ length: 41 }, (_, i) => {
    const angle = mix(a, b, i / 40);
    return [cx + rx * Math.cos(angle), y + ry * Math.sin(angle)];
  });
}
const LETTERS = {
  L(w, h, k, s, t) {
    t = Math.min(t * mix(1.5, 0.7, k), h * 0.8);
    return [[[0, 0], [s, 0], [s, h - t], [w, h - t], [w, h], [0, h]]];
  },
  U(w, h, k, s, t) {
    const r = clamp(mix(h * 0.6, t * 1.15, k), t * 1.15, h); // height of the round part
    const y = h - r;
    const inner = bowl(w / 2, y, Math.max(w / 2 - s, 0.1), Math.max(r - t, 0.1), 0, Math.PI);
    return [[[0, 0], ...bowl(w / 2, y, w / 2, r, Math.PI, 0), [w, 0], [w - s, 0], ...inner, [s, 0]]];
  },
  A(w, h, k, s, t) {
    const { lean, top, bar, barTop } = partsOfA(w, h, k, s, t);
    const at = (up) => [s + lean * up, h * (1 - up)];
    const right = ([x, y]) => [w - x, y];
    return [
      [[0, h], [lean, 0], [w - lean, 0], [w, h], [w - s, h], right(at(bar)), at(bar), [s, h]],
      [at(barTop), [w / 2, h * (1 - top)], right(at(barTop))],
    ];
  },
  N(w, h, k, s) {
    const m = mix(0.5, 0.95, k); // where the diagonal lands
    const g = s * 1.12;
    return [[[0, 0], [g, 0], [w - s, h * m], [w - s, 0], [w, 0], [w, h], [w - g, h], [s, h * (1 - m)], [s, h], [0, h]]];
  },
};
function partsOfA(w, h, k, s, t) {
  const lean = w / 2 - s * 0.55; // how far each leg leans in
  const top = (w / 2 - s) / lean; // height (0..1) where the inner edges meet
  const bar = clamp(mix(0.42, 0.06, k), 0.04, top - 0.3);
  return { lean, top, bar, barTop: Math.min(bar + (t * 0.5) / h, top - 0.12) };
}
// The point inside the A that you fly through
function holeOfA(w, h, k, s, t) {
  const { top, barTop } = partsOfA(w, h, k, s, t);
  return [w / 2, h * (1 - (barTop * 0.62 + top * 0.38))];
}
// Cut long edges into short ones, so a straight stroke can bend
function soften(points) {
  return points.flatMap(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    const n = Math.ceil(Math.hypot(nx - x, ny - y) / 16);
    return Array.from({ length: Math.max(n, 1) }, (_, j) => [mix(x, nx, j / n || 0), mix(y, ny, j / n || 0)]);
  });
}
// warp: a function that moves each point, used while a letter is pulled
function letter(type, w, h, k = 0.5, s = thick(w, h), t = thick(w, h), warp = null) {
  if (w < 2 || h < 2) return "";
  return LETTERS[type](w, h, clamp(k), s, t)
    .map((points) => (warp ? soften(points).map(warp) : points))
    .map((points) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`)
    .join("");
}
