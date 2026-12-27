/* Language, the stretching name, travelling between letters, and the scroll stages.
   The letters themselves are in letters.js, project demos in projects.js, the lab in games.js. */
const EMAIL = ""; // a public contact address; the button stays hidden while this is empty

const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const mouse = matchMedia("(hover: hover) and (pointer: fine)");
const $ = (id) => document.getElementById(id);
const all = (selector, from = document) => [...from.querySelectorAll(selector)];
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode: just don't save */ } },
};

/* ---------- Language: Albanian lives in the HTML, English in data-en ---------- */
let lang = store.get("lang") === "en" ? "en" : "sq";
const t = (sq, en) => (lang === "en" ? en : sq);
const onLanguage = []; // functions that redraw text made in JavaScript
const translatable = all("[data-en]");
translatable.forEach((el) => { el.dataset.sq = el.textContent; });
function setLang(next) {
  lang = next;
  root.lang = lang;
  translatable.forEach((el) => { el.textContent = el.dataset[lang]; });
  all("[data-lang]").forEach((button) => {
    button.textContent = t("EN", "SQ");
    button.setAttribute("aria-label", t("Switch to English", "Kalo në shqip"));
  });
  all("[data-cv]").forEach((link) => { link.href = t("Luana-Sherifi-CV.pdf", "Luana-Sherifi-CV-EN.pdf"); });
  store.set("lang", lang);
  onLanguage.forEach((redraw) => redraw());
}
all("[data-lang]").forEach((button) => button.addEventListener("click", () => setLang(t("en", "sq"))));

/* ---------- One loop. Every part registers an update and runs only while visible ---------- */
const parts = [];
const watcher = new IntersectionObserver((entries) => entries.forEach((e) => {
  const part = parts.find((p) => p.el === e.target);
  if (part) part.visible = e.isIntersecting;
}), { rootMargin: "10%" });
function animate(el, update) {
  const part = { el, update, visible: false };
  parts.push(part);
  watcher.observe(el);
}
let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.25);
  last = now;
  for (const part of parts) if (part.visible) part.update(dt, now / 1000);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- The name: five columns on springs. The mouse pulls them wide, and a grip bends them ---------- */
const PAD = 14;
const isPhone = () => innerWidth <= 800; // the same breakpoint as in style.css
let rem = 16;
const readRem = () => { rem = parseFloat(getComputedStyle(root).fontSize); }; // bigger when the visitor chose bigger text
addEventListener("resize", readRem);
readRem();
const LABEL = () => (isPhone() ? 8 : 2.9) * rem; // room for the chapter name under the letter

function makeWord(el, { intro = false, rise = () => 1 } = {}) {
  const cols = all(".col", el).map((a, i) => ({ a, i, svg: a.querySelector("svg"), path: a.querySelector("path"), type: a.dataset.letter, size: 1, speed: 0, joint: 0.5, bend: { x: 0, y: 0, vx: 0, vy: 0, at: 0.4 } }));
  let pull = null; // where the mouse is, 0..1
  let jointGoal = 0.5;
  let born = 0;
  let plucked = !intro;
  let held = null; // the letter being pulled: { col, x, y, dx, dy }
  if (intro && !calm.matches) cols.forEach((c, i) => { c.size = i ? 0 : 1; });
  const far = () => held && Math.hypot(held.dx, held.dy) > 12; // a real pull, not a click

  el.addEventListener("pointerdown", (e) => {
    const col = cols.find((c) => c.a === e.target.closest(".col"));
    if (!col || calm.matches) return;
    held = { col, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    const box = col.a.getBoundingClientRect();
    col.bend.at = clamp((e.clientY - box.top) / box.height);
  });
  addEventListener("pointermove", (e) => { if (held) { held.dx = e.clientX - held.x; held.dy = e.clientY - held.y; } });
  addEventListener("pointerup", () => { setTimeout(() => { held = null; }); }); // after the click event, so a pull is not a click
  addEventListener("pointercancel", () => { held = null; });
  el.addEventListener("dragstart", (e) => e.preventDefault());
  el.addEventListener("click", (e) => { if (far()) { e.preventDefault(); e.stopPropagation(); } }, true);
  el.addEventListener("pointermove", (e) => {
    const box = el.getBoundingClientRect();
    pull = (e.clientX - box.left) / box.width;
    jointGoal = (e.clientY - box.top) / box.height;
  });
  el.addEventListener("pointerleave", () => { pull = null; jointGoal = 0.5; });
  cols.forEach((c) => {
    c.a.addEventListener("focus", () => { if (c.a.matches(":focus-visible")) { pull = (c.i + 0.5) / 5; born = Infinity; } }); // the keyboard doesn't wait for the opening
    c.a.addEventListener("blur", () => { pull = null; });
  });

  // A heavy spring: it follows the hand quickly, and swings past the middle when you let go
  function swing(c, dt, w, h) {
    const b = c.bend;
    const mine = far() && held.col === c;
    const gx = mine ? clamp(held.dx * 0.8, -w * 0.3, w * 0.3) : 0;
    const gy = mine ? clamp(held.dy * 0.6, -h * 0.16, h * 0.16) : 0;
    const drag = mine ? 24 : 6.5;
    b.vx += ((gx - b.x) * 190 - b.vx * drag) * dt;
    b.vy += ((gy - b.y) * 190 - b.vy * drag) * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }

  animate(el, (dt, time) => {
    born += dt;
    const width = el.clientWidth;
    const height = el.clientHeight;
    const still = calm.matches;
    const steps = Math.max(Math.ceil(dt / 0.012), 1); // small steps keep the springs stable on slow computers
    if (!plucked && born > 2.1) { plucked = true; cols[2].bend.vx = still ? 0 : width * 0.9; } // the A shows once that it can bend
    cols.forEach((c) => {
      let goal = 1;
      if (!still && pull !== null) goal = 0.7 + 2.6 * Math.exp(-(((c.i + 0.5) / 5 - pull) ** 2) / 0.022);
      else if (!still) goal = 1 + (width > 1100 || isPhone() ? 0.5 : 0.2) * Math.sin(time * 0.8 + c.i * 1.7);
      if (!still && far()) goal = c === held.col ? 1.6 + (Math.abs(held.dx) / width) * 12 : 0.6;
      if (intro && !still && born < 0.35 + c.i * 0.24) goal = c.i ? 0 : 1; // opening: letters arrive one by one
      if (still) { c.size = goal; return; }
      for (let n = 0; n < steps; n++) {
        c.speed += ((goal - c.size) * 60 - c.speed * 10) * (dt / steps);
        c.size = Math.max(c.size + c.speed * (dt / steps), 0);
        swing(c, dt / steps, width / 4, height);
      }
    });
    const near = pull === null ? 2 : Math.floor(pull * 5);
    cols.forEach((c) => { // letters further from the mouse follow later, like a wave
      c.joint += (jointGoal - c.joint) * (still ? 1 : 1 - Math.exp(-dt * (9 - Math.abs(c.i - near) * 1.8)));
    });
    if (!el.classList.contains("ready")) {
      cols.forEach((c) => { c.svg.removeAttribute("viewBox"); });
      el.classList.add("ready");
    }
    const total = cols.reduce((sum, c) => sum + c.size, 0) || 1;
    let x = 0;
    for (const c of cols) {
      const from = Math.round(x);
      x += (c.size / total) * width;
      const w = Math.round(x) - from;
      const h = height * rise(c.i);
      c.a.style.width = `${w}px`;
      c.a.style.transform = `translate(${from}px, ${height - h}px)`;
      const pad = Math.min(PAD, w * 0.08);
      const W = w - pad * 2;
      const H = h - PAD - LABEL();
      const { x: bx, y: by, at } = c.bend;
      // The outer edges stay fixed, so a bent letter never leaves its column
      const warp = Math.abs(bx) + Math.abs(by) < 0.6 ? null : ([px, py]) => {
        const g = Math.exp(-(((py - at * height) / (H * 0.32)) ** 2)) * Math.sin(Math.PI * clamp(px / W));
        return [px + clamp(bx, -W * 0.3, W * 0.3) * g, py + by * g];
      };
      c.path.setAttribute("transform", `translate(${pad} ${PAD})`);
      c.path.setAttribute("d", letter(c.type, W, H, c.joint, undefined, undefined, warp));
    }
  });
}
makeWord($("word"), { intro: true });

/* ---------- Scroll stages ----------
   A stage is stuck to the screen while its track (.tall) passes by.
   e  0..1  how far the chapter has arrived
   p  0..1  the scroll after that
   All chapters but the first arrive through a "door": a circle that grows out of the ball ([data-seed])
   at the end of the previous chapter. The seed there stands still, because that block is pinned. */
const chapters = all(".chapter");
const screenHeight = () => chapters[0].querySelector(".stage").clientHeight; // without the docked navigation
const DOOR = 0.6; // the same share as --door in style.css
const stages = new Map(); // section -> its state, so a jump can restart the letter
let snap = true; // after a jump, skip the smoothing

function stage(name, draw, { tail = 0 } = {}) {
  const el = document.querySelector(`[data-stage="${name}"]`);
  const box = el.querySelector(".stage");
  const section = el.closest(".chapter");
  const number = chapters.indexOf(section);
  const seed = number > 0 ? chapters[number - 1].querySelector.bind(chapters[number - 1], "[data-seed]") : null;
  const state = { e: 0, p: 0 };
  stages.set(section, state);
  animate(el, (dt) => {
    const w = box.clientWidth;
    const h = box.clientHeight;
    const door = number > 0 ? h * DOOR : 0;
    const past = -el.getBoundingClientRect().top;
    const enter = number > 0 ? clamp(past / door) : clamp((past + h) / h);
    const goal = clamp((past - door) / (el.offsetHeight - h - door - tail * h));
    const follow = 1 - Math.exp(-dt * 10);
    state.p = snap || calm.matches ? goal : mix(state.p, goal, follow);
    state.e = calm.matches ? enter : mix(state.e, enter, follow);
    if (number > 0) openDoor(box, seed(), enter, w, h);
    draw(state.p, w, h, state.e);
  });
  // Tabbing into something that is still hidden scrolls to where it is shown
  box.addEventListener("focusin", (e) => {
    if (e.target.matches("h2") || (state.e > 0.9 && (state.p > 0.6 || name !== "A"))) return;
    const h = box.clientHeight;
    const top = section.offsetTop + (number > 0 ? h * DOOR : 0) + 2;
    const to = name === "A" ? top + (el.offsetHeight - h * (1 + DOOR)) * 0.95 : top;
    requestAnimationFrame(() => scrollTo({ top: to, behavior: "instant" })); // after the browser's own scroll
  });
}
function openDoor(box, seed, enter, w, h) {
  box.style.pointerEvents = enter < 0.7 ? "none" : "";
  if (calm.matches) { box.style.clipPath = "none"; box.style.opacity = enter; return; }
  box.style.opacity = "";
  if (enter >= 1) { box.style.clipPath = "none"; return; }
  const from = seed.getBoundingClientRect();
  const x = clamp(from.left + from.width / 2, 0, w);
  const y = clamp(from.top + from.height / 2, 0, h);
  const reach = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
  const radius = enter <= 0 ? 0 : mix(from.width / 2, reach, enter ** 1.7);
  box.style.clipPath = `circle(${radius.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
}
const glyph = (name) => all(`[data-stage="${name}"] .glyph path`)[0];
const show = (el, amount, shift = 0) => {
  el.style.opacity = amount;
  el.style.transform = shift ? `translateY(${(1 - amount) * shift}px)` : "";
};
const place = (path, d, x = PAD, y = PAD) => { path.setAttribute("transform", `translate(${x} ${y})`); path.setAttribute("d", d); };
const ceiling = () => (isPhone() ? PAD : 78); // letters stay below the navigation on big screens

{ // L thins into a frame while it arrives, and the text is already in its corner
  const path = glyph("L");
  const text = document.querySelector(".in-l");
  stage("L", (p, w, h, e) => {
    const W = w - PAD * 2;
    const H = h - PAD * 2;
    const thin = Math.max(30, w * 0.05);
    const m = span(e, 0.35, 1);
    const s = mix(thick(W, H), thin, m);
    place(path, letter("L", W, H, 0.5, s, s));
    show(text, span(e, 0.55, 0.95), 60);
  });
}
{ // U becomes a track, and the space inside it a bowl for the scenes
  const [path, trail] = all('[data-stage="U"] .glyph path');
  const track = document.querySelector('[data-stage="U"]');
  const ball = $("ball");
  const bowl = $("bowl");
  const stops = document.querySelector(".stops");
  const items = all("#miles li");
  const dots = items.map(() => stops.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "circle")));
  const stopAt = (i) => mix(0.02, 0.98, (i + 0.5) / items.length);
  let size = "";
  let length = 0;
  let now = -1;
  stage("U", (p, w, h, e) => {
    const m = span(e, 0.3, 1);
    const top = mix(PAD, ceiling(), m);
    const W = w - PAD * 2;
    const H = h - PAD - top;
    const thin = Math.max(34, w * 0.07);
    const s = mix(thick(W, H), thin, m);
    const r = Math.min(H * 0.45, W * 0.5);
    const k = mix(0.5, clamp((H * 0.6 - r) / (H * 0.6 - thin * 1.15)), m);
    place(path, letter("U", W, H, k, s, s), PAD, top);
    if (size !== `${w}x${H}`) { // the centre line changes only with the size of the letter
      size = `${w}x${H}`;
      const c = thin / 2;
      place(trail, `M${c} 0V${H - r}A${W / 2 - c} ${r - c} 0 0 0 ${W - c} ${H - r}V0`, PAD, top);
      length = trail.getTotalLength();
      trail.style.strokeWidth = thin * 0.4;
      dots.forEach((dot, i) => {
        const at = trail.getPointAtLength(length * stopAt(i));
        dot.setAttribute("cx", at.x + PAD);
        dot.setAttribute("cy", at.y + top);
        dot.setAttribute("r", Math.max(thin * 0.2, 9));
      });
      const side = PAD + thin - 1;
      bowl.style.cssText = `inset:0 ${side}px ${side}px;border-radius:0 0 50% 50% / 0 0 ${r - thin}px ${r - thin}px`;
    }
    const along = mix(0.02, 0.98, p);
    trail.style.strokeDasharray = `${length * along} ${length * 2}`;
    const at = trail.getPointAtLength(length * along);
    ball.style.transform = `translate(${at.x + PAD}px, ${at.y + top}px) translate(-50%, -50%)`;
    for (const el of [trail, ball, stops, bowl]) el.style.opacity = m;
    const next = e < 0.6 ? -1 : Math.min(Math.floor(p * items.length), items.length - 1);
    if (next === now) return;
    now = next;
    items.forEach((li, i) => {
      li.classList.toggle("now", i === now);
      li.classList.toggle("past", i < now);
      li.setAttribute("aria-current", i === now ? "step" : "false");
    });
    describe();
  }, { tail: DOOR });

  function describe() {
    const li = items[Math.max(now, 0)];
    ball.setAttribute("aria-label", t("Udha deri tash", "Until now"));
    ball.setAttribute("aria-valuenow", Math.max(now, 0) + 1);
    ball.setAttribute("aria-valuetext", `${li.querySelector("time").textContent}, ${li.querySelector("h3").textContent}`);
  }
  onLanguage.push(describe);
  function rollTo(q, behavior = calm.matches ? "instant" : "smooth") { // q: 0..1 along the letter
    const h = screenHeight();
    scrollTo({ top: track.offsetTop + h * DOOR + (track.offsetHeight - h * (1 + DOOR * 2)) * clamp((q - 0.02) / 0.96), behavior });
  }
  let where = 0;
  ball.addEventListener("pointerdown", (e) => { ball.setPointerCapture(e.pointerId); where = -1; });
  ball.addEventListener("pointermove", (e) => {
    if (!ball.hasPointerCapture(e.pointerId)) return;
    const box = trail.ownerSVGElement.getBoundingClientRect();
    let distance = Infinity;
    for (let i = 0; i <= 120; i++) {
      const at = trail.getPointAtLength((length * i) / 120);
      const d = Math.hypot(at.x + PAD - (e.clientX - box.left), at.y + ceiling() - (e.clientY - box.top));
      if (d < distance) { distance = d; where = i / 120; }
    }
    snap = true; // the ball stays under the finger
    rollTo(where, "instant");
  });
  for (const type of ["pointerup", "pointercancel"]) ball.addEventListener(type, () => { // settle on the nearest stop
    if (where < 0) return;
    rollTo(stopAt(clamp(Math.floor(((where - 0.02) / 0.96) * items.length), 0, items.length - 1)));
    where = -1;
  });
  ball.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -9, End: 9 }[e.key];
    if (!step) return;
    e.preventDefault();
    rollTo(stopAt(clamp(Math.max(now, 0) + step, 0, items.length - 1)), "instant");
  });
  dots.forEach((dot, i) => dot.addEventListener("click", () => rollTo(stopAt(i))));
}
{ // fly through the A. The projects wait behind it, and each picture is a link
  const path = glyph("A");
  const title = document.querySelector(".behind h2");
  const tiles = all("#tiles a");
  // [column from the centre, row]. The title gets the free space between the first row and the rest
  const wide = [[-0.3, 0], [0.3, 0], [-0.34, 1], [0.34, 1], [0, 1]];
  const tall = [[-0.24, 0], [0.24, 0], [-0.24, 1], [0.24, 1], [0, 2]];
  let mx = 0, my = 0, sx = 0, sy = 0;
  title.closest(".stage").addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  stage("A", (p, w, h, e) => {
    const W = w - PAD * 2;
    const H = h - PAD * 2;
    const s = thick(W, H);
    const [cx, cy] = holeOfA(W, H, 0.5, s, s);
    const go = clamp(span(e, 0.4, 1) * 0.18 + p);
    const zoom = calm.matches ? 1 : Math.exp(Math.log(60) * ease(go / 0.8));
    const x = mix(cx + PAD, w / 2, ease(go / 0.5));
    const y = mix(cy + PAD, h / 2, ease(go / 0.5));
    path.setAttribute("d", letter("A", W, H, 0.5));
    path.setAttribute("transform", `translate(${x} ${y}) scale(${zoom}) translate(${-cx} ${-cy})`);
    path.style.opacity = calm.matches ? 1 - span(p, 0.1, 0.4) : 1;
    path.style.visibility = zoom > 59 ? "hidden" : ""; // it is off the screen by now
    title.style.opacity = span(go, 0.05, 0.4);
    sx += (mx - sx) * 0.08;
    sy += (my - sy) * 0.08;
    const out = span(go, 0.05, 0.85);
    const upright = isPhone() && h > w; // three rows need a tall screen
    const spots = upright ? tall : wide;
    const last = upright ? 2 : 1;
    const high = tiles[0].offsetHeight;
    const free = [ceiling() + high, h - 10 - last * (high + 10)]; // between the first row and the others
    title.style.transform = `translateY(${(free[0] + free[1]) / 2 - h / 2}px) scale(${mix(0.35, 1, span(go, 0.05, 0.75))})`;
    tiles.forEach((tile, i) => {
      const depth = calm.matches || !mouse.matches ? 0 : 14 + i * 6;
      const [dx, row] = spots[i];
      const ty = (row ? h - 10 - (last - row) * (high + 10) - high / 2 : ceiling() + high / 2) - h / 2;
      const small = mix(0.2, 1, out);
      tile.style.transform = `translate(${(dx * w * small - sx * depth).toFixed(1)}px, ${(ty * small - sy * depth).toFixed(1)}px) scale(${small})`;
    });
  });
}
{ // N squeezes to one side (or to the top on phones) and makes room for text
  const path = glyph("N");
  const text = document.querySelector('[data-stage="N"] .aside');
  let joint = 0.5, goal = 0.5;
  text.parentElement.addEventListener("pointermove", (e) => { goal = e.clientY / innerHeight; });
  stage("N", (p, w, h, e) => {
    const m = span(e, 0.4, 1);
    joint += (goal - joint) * (calm.matches ? 0 : 0.1);
    const W = isPhone() ? w - PAD * 2 : mix(w - PAD * 2, w * 0.42 - PAD, m);
    const top = mix(PAD, ceiling(), m);
    const H = isPhone() ? mix(h - PAD * 2, h * 0.49 - PAD, m) : h - PAD - top;
    place(path, letter("N", W, H, mix(0.5, joint, m)), PAD, top);
    show(text, span(e, 0.6, 0.97), 60);
  });
}
{ // the last A flattens into a roof, and the ball falls as the dot of the question
  const path = glyph("A2");
  const text = document.querySelector(".under");
  let joint = 0.5, goal = 0.5;
  text.parentElement.addEventListener("pointermove", (e) => { goal = e.clientX / innerWidth; });
  stage("A2", (p, w, h, e) => {
    const m = span(e, 0.35, 1);
    joint += (goal - joint) * (calm.matches ? 0 : 0.1);
    const top = mix(PAD, ceiling(), m);
    const bottom = mix(h - PAD, text.offsetTop - 6, m);
    place(path, letter("A", w - PAD * 2, bottom - top, mix(0.5, joint, m)), PAD, top);
    show(text, span(e, 0.55, 0.95), 60);
    if (e > 0.93) text.classList.add("asked");
    else if (e < 0.4) text.classList.remove("asked");
  });
}
{ // the end: the name grows back out of the floor
  const end = $("fundi");
  let progress = 0;
  animate(end, () => {
    const box = end.getBoundingClientRect();
    progress = clamp((innerHeight - box.top) / box.height);
  });
  makeWord($("wordEnd"), { rise: (i) => (calm.matches ? 1 : span(progress, 0.12 + i * 0.1, 0.55 + i * 0.1)) });
}

/* ---------- Pinned blocks: they stop when their last line is on the screen, and the next one covers them ---------- */
const pinned = all(".pinned");
const natural = (el) => { // where the block would be without the pin
  let top = el.parentElement.getBoundingClientRect().top + scrollY;
  for (let before = el.previousElementSibling; before; before = before.previousElementSibling) top += before.offsetHeight;
  return top;
};
const pin = () => {
  const h = screenHeight();
  pinned.forEach((el) => el.style.setProperty("--pin", `${Math.min(0, h - el.offsetHeight)}px`));
};
const sizes = new ResizeObserver(pin);
pinned.forEach((el) => {
  sizes.observe(el);
  el.addEventListener("focusin", (e) => { // with the keyboard, never focus something that is covered
    if (!e.target.matches(":focus-visible")) return;
    const lastMoment = natural(el) + Math.max(0, el.offsetHeight - screenHeight());
    if (scrollY > lastMoment + 4) scrollTo({ top: lastMoment, behavior: "instant" });
  });
});
addEventListener("resize", pin);
pin();

/* ---------- Travelling: a letter stretches over the whole screen, and you are inside it ---------- */
let travelling = false;
function arrive(section) {
  snap = true;
  stages.get(section).e = 0.3; // the letter arrives whole, then makes room for the content
  scrollTo({ top: section.offsetTop + (section === chapters[0] ? 0 : screenHeight() * DOOR) + 1, behavior: "instant" });
  section.querySelector("h2").focus({ preventScroll: true });
}
function travel(link, event) {
  const section = $(link.hash.slice(1));
  event.preventDefault();
  if (travelling) return;
  if (location.hash !== link.hash) history.pushState(null, "", link.hash);
  if (calm.matches) { arrive(section); return; }
  travelling = true;
  const box = link.getBoundingClientRect();
  link.closest("dialog")?.close();
  const type = link.dataset.letter || link.querySelector("b").textContent;
  const label = link.dataset.letter ? LABEL() : 0;
  const fly = document.createElement("div");
  fly.className = `fly ${[...link.classList].find((c) => /^c\d$/.test(c))}`;
  fly.innerHTML = '<svg aria-hidden="true"><path/></svg>';
  document.body.append(fly);
  const path = fly.querySelector("path");
  const start = performance.now();
  requestAnimationFrame(function frame(now) {
    const raw = clamp((now - start) / 620);
    const e = 1 - (1 - raw) ** 4;
    const w = mix(box.width, root.clientWidth, e);
    const h = mix(box.height, screenHeight(), e);
    fly.style.cssText = `width:${w}px;height:${h}px;transform:translate(${mix(box.left, 0, e)}px,${mix(box.top, 0, e)}px)`;
    const pad = Math.min(PAD, w * 0.08);
    place(path, letter(type, w - pad * 2, h - PAD * 2 - mix(label, 0, e)), pad);
    if (raw < 1) { requestAnimationFrame(frame); return; }
    arrive(section);
    // two frames, so the real letter is drawn before the copy goes away
    requestAnimationFrame(() => requestAnimationFrame(() => { fly.remove(); travelling = false; }));
  });
}
all(".word a, .mini a, .menu a, .next").forEach((link) => link.addEventListener("click", (e) => {
  if (!e.ctrlKey && !e.metaKey && !e.shiftKey) travel(link, e);
}));

// The pictures behind the A lead to the projects
all("[data-project]").forEach((link) => link.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const project = $(link.hash.slice(1));
  history.pushState(null, "", link.hash);
  scrollTo({ top: natural(project), behavior: calm.matches ? "instant" : "smooth" });
  project.querySelector("h3").focus({ preventScroll: true });
}));

/* ---------- Where am I? The bar inside each letter shows how much of its chapter is read ---------- */
const mini = all("#mini a");
function whereAmI() {
  const h = screenHeight();
  // A chapter counts as open when its door is half open
  const starts = chapters.map((c, i) => c.getBoundingClientRect().top + (i ? h * DOOR * 0.5 : -h * 0.5));
  const end = $("fundi").getBoundingClientRect().bottom - innerHeight;
  mini.forEach((link, i) => {
    const next = i < 4 ? starts[i + 1] : end;
    link.style.setProperty("--done", clamp(-starts[i] / Math.max(next - starts[i], 1)).toFixed(3));
    link.toggleAttribute("aria-current", starts[i] <= 0 && (i === 4 || next > 0));
  });
  $("mini").classList.toggle("away", $("fillimi").getBoundingClientRect().bottom > 80
    || (!isPhone() && end < $("fundi").offsetHeight - 60)); // the big letters at the end are the menu there
}
$("menuOpen").addEventListener("click", () => $("menu").showModal());
$("menuClose").addEventListener("click", () => $("menu").close());
addEventListener("scroll", () => {
  whereAmI();
  if (snap) requestAnimationFrame(() => requestAnimationFrame(() => { snap = false; }));
}, { passive: true });
addEventListener("popstate", () => { snap = true; });
addEventListener("resize", whereAmI);
whereAmI();

/* ---------- Headlines that arrive letter by letter ---------- */
const headlines = all("[data-split]");
function splitText() {
  headlines.forEach((el) => {
    el.dataset.text = el.dataset.sq ? el.dataset[lang] : el.dataset.text || el.textContent;
    let n = 0;
    const whole = document.createElement("span"); // screen readers get the text in one piece
    whole.className = "sr";
    whole.textContent = el.dataset.text;
    el.replaceChildren(whole, ...el.dataset.text.split(" ").flatMap((word, w) => {
      const span = document.createElement("span");
      span.className = "split";
      span.ariaHidden = "true";
      for (const char of word) {
        const i = document.createElement("i");
        i.textContent = char;
        i.style.setProperty("--n", n++);
        span.append(i);
      }
      return w ? [" ", span] : [span];
    }));
  });
}
onLanguage.push(splitText);
const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("seen"); seen.unobserve(e.target); }
}), { threshold: 0.35 });
// Wait for the real font (at most a moment), so headlines never jump from one font to another
Promise.race([document.fonts.load('800 1em "Anybody"'), new Promise((done) => { setTimeout(done, 1500); })])
  .finally(() => headlines.forEach((el) => seen.observe(el)));

/* ---------- Buttons lean towards the mouse, and their colour grows from where it came in ---------- */
if (mouse.matches) all(".button").forEach((button) => {
  const from = (e) => {
    const box = button.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top, box];
  };
  button.addEventListener("pointerenter", (e) => {
    const [x, y] = from(e);
    button.style.setProperty("--x", `${x}px`);
    button.style.setProperty("--y", `${y}px`);
  });
  button.addEventListener("pointermove", (e) => {
    if (calm.matches || button.disabled) return;
    const [x, y, box] = from(e);
    button.style.translate = `${((x - box.width / 2) * 0.14).toFixed(1)}px ${((y - box.height / 2) * 0.25).toFixed(1)}px`;
  });
  button.addEventListener("pointerleave", () => { button.style.translate = ""; });
});

/* ---------- The small ball that follows the mouse and opens into a label ---------- */
if (mouse.matches) {
  const label = $("cursor");
  const text = label.querySelector("span");
  let x = 0, y = 0, mx = -1, my = -1, frame = 0;
  // Things move under a still mouse too (scroll, stretching letters), so look again regularly
  function look() {
    const under = mx < 0 ? null : document.elementFromPoint(mx, my);
    const target = under?.closest("[data-cursor]");
    if (target) text.textContent = t(target.dataset.cursor, target.dataset.cursorEn);
    label.classList.toggle("on", Boolean(target));
    label.classList.toggle("here", Boolean(under) && !under.closest("input, textarea, iframe, .screen, .panel, .report"));
  }
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    if (mx < 0) { x = e.clientX; y = e.clientY; }
    mx = e.clientX;
    my = e.clientY;
  });
  root.addEventListener("pointerleave", () => { mx = -1; look(); });
  addEventListener("pointerover", (e) => { if (e.target.tagName === "IFRAME") { mx = -1; look(); } });
  animate(root, (dt) => {
    if (frame++ % 6 === 0) look();
    if (mx < 0) return;
    const f = calm.matches ? 1 : 1 - Math.exp(-dt * 18);
    x = mix(x, mx, f);
    y = mix(y, my, f);
    const left = Math.min(x + 14, innerWidth - (label.classList.contains("on") ? label.offsetWidth : 20) - 8);
    label.style.transform = `translate(${left.toFixed(1)}px, ${Math.min(y + 14, innerHeight - 44).toFixed(1)}px)`;
  });
}

/* ---------- The lens: the sentence has another one underneath ---------- */
{
  const lens = $("lens");
  const back = lens.querySelector(".back");
  let x = 0, y = 0, r = 0, goal = 0, full = false;
  lens.addEventListener("pointermove", (e) => {
    const box = lens.getBoundingClientRect();
    x = e.clientX - box.left;
    y = e.clientY - box.top;
    goal = Math.min(190, box.width * 0.24);
  });
  for (const type of ["pointerleave", "pointercancel"]) lens.addEventListener(type, () => { goal = 0; });
  $("flip").addEventListener("click", () => {
    full = !full;
    $("flip").setAttribute("aria-pressed", full);
    if (full) { x = 0; y = lens.clientHeight; }
  });
  animate(lens, (dt) => {
    const target = full ? Math.hypot(lens.clientWidth, lens.clientHeight) + 10 : goal;
    r += (target - r) * (calm.matches ? 1 : 1 - Math.exp(-dt * 7));
    back.style.clipPath = `circle(${r.toFixed(1)}px at ${x}px ${y}px)`;
  });
}

/* ---------- What am I made of? An L of 21 pieces and a ball that change shape with each topic ---------- */
{
  const pieces = [];
  for (let row = 0; row < 7; row++) for (let col = 0; col < 6; col++) {
    if (col > 1 && row < 5) continue;
    const i = document.createElement("i");
    i.style.cssText = `grid-area: ${row + 1} / ${col + 1}; --i: ${row + col}`;
    pieces.push($("pixels").appendChild(i));
  }
  const seed = pieces.pop(); // the last piece is a ball in the colour of the next chapter: its door
  seed.className = "seed";
  seed.dataset.seed = "";
  const pick = (colors) => (n) => `var(--${colors[n % colors.length]})`;
  const bits = "01001100"; // the letter L in binary
  const topics = {
    code: { shape: () => "scale(0.94)", radius: "0", color: (n) => (bits[n % 8] === "1" ? "var(--ink)" : "var(--pink)"),
      text: ["Fillova me Python në dhjetor 2023. Tash ndërtoj faqe dhe aplikacione me JavaScript, React dhe Next.js, dhe AI‑n e përdor si vegël për të mësuar.", "I started with Python in December 2023. Now I build sites and apps with JavaScript, React and Next.js, and I use AI as a tool for learning."] },
    biology: { shape: (n) => `scale(${0.8 + (n % 3) * 0.12})`, radius: "50%", color: pick(["pink", "pink", "sky", "pink", "yellow"]),
      text: ["Katër shkronja e shkruajnë çdo gjallesë. Prandaj te \"Në kokën time\" mund ta shkruash emrin tënd në ADN.", "Four letters write every living thing. That's why you can write your name in DNA in “Nerdy side”."] },
    makeup: { shape: () => "scale(0.86)", radius: "24%", color: pick(["pink", "yellow", "ink", "sky", "green", "pale", "blue"]),
      text: ["Makeup‑i është punë me ngjyra, dritë dhe proporcione. Edhe dizajni i një faqeje është po ajo punë.", "Makeup is work with colour, light and proportion. So is designing a website."] },
    gym: { shape: (n) => (n % 2 ? "scale(1.02, 0.3)" : "scale(0.5, 0.96)"), radius: "12%", color: pick(["ink", "pink"]),
      text: ["Gym‑i hyri edhe te kodi: Illyrian Gym është faqja që e ndërtova për një gym në Ferizaj.", "The gym got into my code too: Illyrian Gym is the site I built for a gym in Ferizaj."] },
  };
  let topic = "code";
  function showTopic() {
    all("#topics button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.topic === topic));
    $("topicText").textContent = t(...topics[topic].text);
    pieces.forEach((el, n) => {
      el.style.transform = topics[topic].shape(n);
      el.style.borderRadius = topics[topic].radius;
      el.style.backgroundColor = topics[topic].color(n);
    });
  }
  $("topics").addEventListener("click", (e) => {
    if (!e.target.dataset.topic) return;
    topic = e.target.dataset.topic;
    showTopic();
  });
  onLanguage.push(showTopic);
}

if (EMAIL) {
  $("email").textContent = EMAIL;
  $("email").href = `mailto:${EMAIL}`;
  $("email").hidden = false;
}
addEventListener("DOMContentLoaded", () => setLang(lang)); // games.js has loaded by now
