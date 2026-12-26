/* Language, the stretching name, travelling between letters, and the scroll stages. */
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
  $("lang").textContent = t("EN", "SQ");
  $("lang").setAttribute("aria-label", t("Switch to English", "Kalo në shqip"));
  store.set("lang", lang);
  onLanguage.forEach((redraw) => redraw());
}
$("lang").addEventListener("click", () => setLang(t("en", "sq")));

/* ---------- One loop. Every part registers an update and runs only while visible ---------- */
const parts = [];
const watcher = new IntersectionObserver((entries) => entries.forEach((e) => {
  const part = parts.find((p) => p.el === e.target);
  part.visible = e.isIntersecting;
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

/* ---------- The name: five columns on springs. The mouse pulls them wide ---------- */
const PAD = 14;
const LABEL = () => (innerWidth <= 800 ? 128 : 46); // room for the chapter name under the letter

function makeWord(el, { intro = false, rise = () => 1 } = {}) {
  const cols = all(".col", el).map((a, i) => ({ a, i, path: a.querySelector("path"), type: a.dataset.letter, size: 1, speed: 0 }));
  let pull = null; // where the mouse is, 0..1
  let joint = 0.5;
  let jointGoal = 0.5;
  let born = 0;
  if (intro && !calm.matches) cols.forEach((c, i) => { c.size = i ? 0 : 1; });

  el.addEventListener("pointermove", (e) => {
    const box = el.getBoundingClientRect();
    pull = (e.clientX - box.left) / box.width;
    jointGoal = (e.clientY - box.top) / box.height;
  });
  el.addEventListener("pointerleave", () => { pull = null; jointGoal = 0.5; });
  cols.forEach((c) => {
    c.a.addEventListener("focus", () => { if (c.a.matches(":focus-visible")) pull = (c.i + 0.5) / 5; });
    c.a.addEventListener("blur", () => { pull = null; });
  });

  animate(el, (dt, time) => {
    born += dt;
    const width = el.clientWidth;
    const height = el.clientHeight;
    const still = calm.matches;
    cols.forEach((c) => {
      let goal = 1;
      if (!still && pull !== null) goal = 0.7 + 2.6 * Math.exp(-(((c.i + 0.5) / 5 - pull) ** 2) / 0.022);
      else if (!still) goal = 1 + 0.5 * Math.sin(time * 0.8 + c.i * 1.7);
      if (intro && !still && born < 0.35 + c.i * 0.24) goal = c.i ? 0 : 1; // opening: letters arrive one by one
      if (still) { c.size = goal; return; }
      const steps = Math.ceil(dt / 0.02); // small steps keep the spring stable on slow computers
      for (let n = 0; n < steps; n++) {
        c.speed += ((goal - c.size) * 60 - c.speed * 11) * (dt / steps);
        c.size = Math.max(c.size + c.speed * (dt / steps), 0);
      }
    });
    joint += (jointGoal - joint) * (still ? 1 : 1 - Math.exp(-dt * 8));
    el.classList.add("ready");
    const total = cols.reduce((sum, c) => sum + c.size, 0) || 1;
    let x = 0;
    for (const c of cols) {
      const from = Math.round(x);
      x += (c.size / total) * width;
      const w = Math.round(x) - from;
      const up = rise(c.i);
      const h = height * up;
      c.a.style.width = `${w}px`;
      c.a.style.transform = `translate(${from}px, ${height - h}px)`;
      const pad = Math.min(PAD, w * 0.08);
      c.path.setAttribute("transform", `translate(${pad} ${PAD})`);
      c.path.setAttribute("d", letter(c.type, w - pad * 2, h - PAD - LABEL(), joint));
    }
  });
}
makeWord($("word"), { intro: true });

/* ---------- Scroll stages: p goes 0..1 while the stage is stuck to the screen ---------- */
let snap = true; // after a jump, skip the smoothing
function stage(name, draw) {
  const el = document.querySelector(`[data-stage="${name}"]`);
  const box = el.querySelector(".stage");
  let p = 0;
  animate(el, (dt) => {
    const h = box.clientHeight;
    const goal = clamp(-el.getBoundingClientRect().top / (el.offsetHeight - h));
    p = snap || calm.matches ? goal : p + (goal - p) * (1 - Math.exp(-dt * 10));
    draw(p, box.clientWidth, h);
  });
  // Tabbing into something that is still hidden scrolls to where it is shown
  box.addEventListener("focusin", (e) => {
    if (p < 0.6 && e.target.matches("a, button")) scrollTo({ top: el.offsetTop + (el.offsetHeight - box.clientHeight) * 0.95, behavior: "instant" });
  });
}
const glyph = (name) => all(`[data-stage="${name}"] .glyph path`)[0];
const show = (el, amount, shift = 0) => {
  el.style.opacity = amount;
  el.style.transform = shift ? `translateY(${(1 - amount) * shift}px)` : "";
};
const place = (path, d, x = PAD, y = PAD) => { path.setAttribute("transform", `translate(${x} ${y})`); path.setAttribute("d", d); };

{ // L thins into a frame
  const path = glyph("L");
  const text = document.querySelector(".in-l");
  stage("L", (p, w, h) => {
    const W = w - PAD * 2;
    const H = h - PAD * 2;
    const thin = Math.max(30, w * 0.05);
    const e = span(p, 0, 0.6);
    place(path, letter("L", W, H, 0.5, mix(thick(W, H), thin, e), mix(thick(W, H), thin, e)));
    show(text, span(p, 0.25, 0.6), 60);
  });
}
{ // U becomes a track
  const [path, trail] = all('[data-stage="U"] .glyph path');
  const ball = document.querySelector(".ball");
  const stops = document.querySelector(".stops");
  const items = all("#miles li");
  const title = document.querySelector(".in-u .small-title");
  const dots = items.map(() => stops.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "circle")));
  let size = "";
  let length = 0;
  stage("U", (p, w, h) => {
    const W = w - PAD * 2;
    const H = h - PAD * 2;
    const thin = Math.max(34, w * 0.07);
    const e = span(p, 0, 0.1);
    const s = mix(thick(W, H), thin, e);
    const r = Math.min(H * 0.45, W * 0.5);
    const k = mix(0.5, clamp((H * 0.6 - r) / (H * 0.6 - thin * 1.15)), e);
    place(path, letter("U", W, H, k, s, s));
    if (size !== `${w}x${h}`) { // the centre line changes only when the window does
      size = `${w}x${h}`;
      const c = thin / 2;
      place(trail, `M${c} 0V${H - r}A${W / 2 - c} ${r - c} 0 0 0 ${W - c} ${H - r}V0`);
      length = trail.getTotalLength();
      trail.style.strokeWidth = thin * 0.4;
      ball.setAttribute("r", thin * 0.44);
      dots.forEach((dot, i) => {
        const at = trail.getPointAtLength(length * stopAt(i));
        dot.setAttribute("cx", at.x + PAD);
        dot.setAttribute("cy", at.y + PAD);
        dot.setAttribute("r", thin * 0.2);
      });
    }
    const q = clamp((p - 0.1) / 0.87);
    const along = mix(0.02, 0.98, q);
    trail.style.strokeDasharray = `${length * along} ${length * 2}`;
    const at = trail.getPointAtLength(length * along);
    ball.setAttribute("transform", `translate(${at.x + PAD} ${at.y + PAD})`);
    for (const el of [trail, ball, stops, title]) el.style.opacity = e;
    const now = p < 0.07 ? -1 : Math.min(Math.floor(q * items.length), items.length - 1);
    items.forEach((li, i) => {
      li.classList.toggle("now", i === now);
      li.classList.toggle("past", i < now);
    });
  });
  function stopAt(i) { return mix(0.02, 0.98, (i + 0.5) / items.length); }
}
{ // fly through the A
  const path = glyph("A");
  const title = document.querySelector(".behind h2");
  stage("A", (p, w, h) => {
    const W = w - PAD * 2;
    const H = h - PAD * 2;
    const s = thick(W, H);
    const [cx, cy] = holeOfA(W, H, 0.5, s, s);
    const zoom = calm.matches ? 1 : Math.exp(Math.log(60) * ease(p / 0.8));
    const x = mix(cx + PAD, w / 2, ease(p / 0.5));
    const y = mix(cy + PAD, h / 2, ease(p / 0.5));
    path.setAttribute("d", letter("A", W, H, 0.5));
    path.setAttribute("transform", `translate(${x} ${y}) scale(${zoom}) translate(${-cx} ${-cy})`);
    path.style.opacity = calm.matches ? 1 - span(p, 0.2, 0.5) : 1;
    title.style.opacity = span(p, 0.12, 0.45);
    title.style.transform = `scale(${mix(0.35, 1, span(p, 0.1, 0.8))})`;
  });
}
// N and the last A squeeze to one side (or to the top on phones) and make room for text
function squeeze(name, type, side) {
  const path = glyph(name);
  const text = document.querySelector(`[data-stage="${name}"] .aside`);
  let joint = 0.5;
  let goal = 0.5;
  text.parentElement.addEventListener("pointermove", (e) => { goal = e.clientY / innerHeight; });
  stage(name, (p, w, h) => {
    const phone = w <= 800;
    const e = span(p, 0.05, 0.65);
    joint += (goal - joint) * (calm.matches ? 0 : 0.1);
    const top = phone ? mix(PAD, 76, e) : PAD;
    const W = phone ? w - PAD * 2 : mix(w - PAD * 2, w * 0.42 - PAD, e);
    const H = phone ? mix(h - PAD * 2, h * 0.49 - 76, e) : h - PAD * 2;
    const x = side === "right" ? w - PAD - W : PAD;
    place(path, letter(type, W, H, mix(0.5, joint, e)), x, top);
    show(text, span(p, 0.4, 0.75), 60);
  });
}
squeeze("N", "N", "left");
squeeze("A2", "A", "right");
{ // the end: the name grows back out of the floor
  let progress = 0;
  stage("END", (p) => { progress = p; });
  makeWord($("wordEnd"), { rise: (i) => (calm.matches ? 1 : span(progress, 0.05 + i * 0.11, 0.5 + i * 0.11)) });
}

/* ---------- Travelling: a letter stretches over the whole screen, and you are inside it ---------- */
const chapters = all(".chapter");
let travelling = false;
function arrive(section) {
  snap = true;
  scrollTo({ top: section.offsetTop, behavior: "instant" });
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
    const h = mix(box.height, innerHeight, e);
    fly.style.cssText = `width:${w}px;height:${h}px;transform:translate(${mix(box.left, 0, e)}px,${mix(box.top, 0, e)}px)`;
    const pad = Math.min(PAD, w * 0.08);
    place(path, letter(type, w - pad * 2, h - PAD * 2 - mix(label, 0, e)), pad);
    if (raw < 1) { requestAnimationFrame(frame); return; }
    arrive(section);
    // two frames, so the real letter is drawn before the copy goes away
    requestAnimationFrame(() => requestAnimationFrame(() => { fly.remove(); travelling = false; }));
  });
}
all(".word a, .mini a").forEach((link) => link.addEventListener("click", (e) => {
  if (!e.ctrlKey && !e.metaKey && !e.shiftKey) travel(link, e);
}));

/* ---------- Where am I? ---------- */
const mini = all("#mini a");
function whereAmI() {
  const middle = innerHeight / 2;
  const here = chapters.find((c) => { const b = c.getBoundingClientRect(); return b.top <= middle && b.bottom > middle; });
  mini.forEach((a) => (here && a.hash === `#${here.id}` ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  $("mini").classList.toggle("away", $("fillimi").getBoundingClientRect().bottom > 80);
}
addEventListener("scroll", () => {
  whereAmI();
  if (snap) requestAnimationFrame(() => requestAnimationFrame(() => { snap = false; }));
}, { passive: true });
addEventListener("popstate", () => { snap = true; });
addEventListener("resize", whereAmI);
whereAmI();

/* ---------- The label that follows the mouse ---------- */
if (mouse.matches) {
  const label = $("cursor");
  let x = 0, y = 0, tx = 0, ty = 0, on = false;
  let mx = -1, my = -1, frame = 0;
  // Things move under a still mouse too (scroll, stretching letters), so look again regularly
  function look() {
    const target = mx < 0 ? null : document.elementFromPoint(mx, my)?.closest("[data-cursor]");
    if (target) label.textContent = t(target.dataset.cursor, target.dataset.cursorEn);
    if (target && !on) { x = tx; y = ty; }
    on = Boolean(target);
    label.classList.toggle("on", on);
  }
  addEventListener("pointermove", (e) => {
    mx = e.clientX;
    my = e.clientY;
    tx = Math.min(e.clientX + 18, innerWidth - label.offsetWidth - 8);
    ty = Math.min(e.clientY + 20, innerHeight - label.offsetHeight - 8);
  });
  root.addEventListener("pointerleave", () => { mx = -1; look(); });
  animate(root, (dt) => {
    if (frame++ % 6 === 0) look();
    if (!on) return;
    const f = calm.matches ? 1 : 1 - Math.exp(-dt * 16);
    x += (tx - x) * f;
    y += (ty - y) * f;
    label.style.transform = `translate(${x}px, ${y}px)`;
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

/* ---------- Projects ---------- */
const rows = all("#rows li");
rows.forEach((row) => {
  const button = row.querySelector("h3 button");
  button.addEventListener("click", () => {
    const open = !row.classList.contains("open");
    rows.forEach((other) => {
      other.classList.toggle("open", other === row && open);
      other.querySelector("h3 button").setAttribute("aria-expanded", other === row && open);
    });
    // closing a tall row above can push this one off the screen
    if (open) setTimeout(() => {
      const top = row.getBoundingClientRect().top;
      if (top < 70 || top > innerHeight * 0.6) scrollTo({ top: scrollY + top - 80, behavior: calm.matches ? "instant" : "smooth" });
    }, 580);
  });
});
all("#tools button").forEach((button, _, buttons) => button.addEventListener("click", () => {
  const on = button.getAttribute("aria-pressed") !== "true";
  buttons.forEach((b) => b.setAttribute("aria-pressed", b === button && on));
  rows.forEach((row) => row.classList.toggle("dim", on && !row.dataset.tools.split(" ").includes(button.textContent)));
}));

if (EMAIL) {
  $("email").textContent = EMAIL;
  $("email").href = `mailto:${EMAIL}`;
  $("email").hidden = false;
}
addEventListener("DOMContentLoaded", () => setLang(lang)); // games.js has loaded by now
