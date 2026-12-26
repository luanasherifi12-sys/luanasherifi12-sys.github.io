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
  const cols = all(".col", el).map((a, i) => ({ a, i, path: a.querySelector("path"), type: a.dataset.letter, size: 1, speed: 0, joint: 0.5 }));
  let pull = null; // where the mouse is, 0..1
  let jointGoal = 0.5;
  let born = 0;
  let held = null; // the letter being pulled like a rubber band
  let loose = 0; // seconds left of wobble after letting go
  if (intro && !calm.matches) cols.forEach((c, i) => { c.size = i ? 0 : 1; });

  el.addEventListener("pointerdown", (e) => {
    const col = cols.find((c) => c.a === e.target.closest(".col"));
    if (col) held = { col, x: e.clientX, by: 0 };
  });
  addEventListener("pointermove", (e) => { if (held) held.by = (e.clientX - held.x) / el.clientWidth; });
  const letGo = () => {
    if (held && Math.abs(held.by) > 0.02) loose = 1.4;
    setTimeout(() => { held = null; }); // after the click event, so a pull is not a click
  };
  addEventListener("pointerup", letGo);
  addEventListener("pointercancel", () => { held = null; });
  el.addEventListener("dragstart", (e) => e.preventDefault());
  el.addEventListener("click", (e) => { if (held && Math.abs(held.by) > 0.02) { e.preventDefault(); e.stopPropagation(); } }, true);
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
      if (!still && held && Math.abs(held.by) > 0.02) goal = c === held.col ? 1 + Math.abs(held.by) * 16 : 0.45;
      if (intro && !still && born < 0.35 + c.i * 0.24) goal = c.i ? 0 : 1; // opening: letters arrive one by one
      if (still) { c.size = goal; return; }
      const steps = Math.ceil(dt / 0.02); // small steps keep the spring stable on slow computers
      for (let n = 0; n < steps; n++) {
        c.speed += ((goal - c.size) * 60 - c.speed * (loose > 0 ? 3.5 : 11)) * (dt / steps);
        c.size = Math.max(c.size + c.speed * (dt / steps), 0);
      }
    });
    loose = Math.max(loose - dt, 0);
    const near = pull === null ? 2 : Math.floor(pull * 5);
    cols.forEach((c) => { // letters further from the mouse follow later, like a wave
      c.joint += (jointGoal - c.joint) * (still ? 1 : 1 - Math.exp(-dt * (9 - Math.abs(c.i - near) * 1.8)));
    });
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
      c.path.setAttribute("d", letter(c.type, w - pad * 2, h - PAD - LABEL(), c.joint));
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
    const e = span(p, 0, 0.5);
    place(path, letter("L", W, H, 0.5, mix(thick(W, H), thin, e), mix(thick(W, H), thin, e)));
    show(text, span(p, 0.06, 0.4), 60);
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
    const top = mix(PAD, 78, span(p, 0, 0.1)); // the arms end below the menu, so the ball never hides
    const H = h - PAD - top;
    const thin = Math.max(34, w * 0.07);
    const e = span(p, 0, 0.1);
    const s = mix(thick(W, H), thin, e);
    const r = Math.min(H * 0.45, W * 0.5);
    const k = mix(0.5, clamp((H * 0.6 - r) / (H * 0.6 - thin * 1.15)), e);
    place(path, letter("U", W, H, k, s, s), PAD, top);
    if (size !== `${w}x${H}`) { // the centre line changes only with the size of the letter
      size = `${w}x${H}`;
      const c = thin / 2;
      place(trail, `M${c} 0V${H - r}A${W / 2 - c} ${r - c} 0 0 0 ${W - c} ${H - r}V0`, PAD, top);
      length = trail.getTotalLength();
      trail.style.strokeWidth = thin * 0.4;
      ball.setAttribute("r", thin * 0.44);
      dots.forEach((dot, i) => {
        const at = trail.getPointAtLength(length * stopAt(i));
        dot.setAttribute("cx", at.x + PAD);
        dot.setAttribute("cy", at.y + top);
        dot.setAttribute("r", thin * 0.2);
      });
    }
    const q = clamp((p - 0.1) / 0.87);
    const along = mix(0.02, 0.98, q);
    trail.style.strokeDasharray = `${length * along} ${length * 2}`;
    const at = trail.getPointAtLength(length * along);
    ball.setAttribute("transform", `translate(${at.x + PAD} ${at.y + top})`);
    for (const el of [trail, ball, stops, title]) el.style.opacity = e;
    const now = p < 0.07 ? -1 : Math.min(Math.floor(q * items.length), items.length - 1);
    items.forEach((li, i) => {
      li.classList.toggle("now", i === now);
      li.classList.toggle("past", i < now);
    });
  });
  const track = document.querySelector('[data-stage="U"]');
  function rollTo(q, behavior) { // q: 0..1 along the letter
    const p = 0.1 + 0.87 * clamp((q - 0.02) / 0.96);
    scrollTo({ top: track.offsetTop + (track.offsetHeight - track.firstElementChild.clientHeight) * p, behavior });
  }
  ball.addEventListener("pointerdown", (e) => { ball.setPointerCapture(e.pointerId); e.preventDefault(); });
  ball.addEventListener("pointermove", (e) => {
    if (!ball.hasPointerCapture(e.pointerId)) return;
    const box = trail.ownerSVGElement.getBoundingClientRect();
    let best = 0, distance = Infinity;
    for (let i = 0; i <= 120; i++) {
      const at = trail.getPointAtLength((length * i) / 120);
      const d = Math.hypot(at.x + PAD - (e.clientX - box.left), at.y + 78 - (e.clientY - box.top));
      if (d < distance) { distance = d; best = i / 120; }
    }
    rollTo(best, "instant");
  });
  dots.forEach((dot, i) => dot.addEventListener("click", () => rollTo(stopAt(i), calm.matches ? "instant" : "smooth")));
  function stopAt(i) { return mix(0.02, 0.98, (i + 0.5) / items.length); }
}
{ // fly through the A
  const path = glyph("A");
  const title = document.querySelector(".behind h2");
  const shots = all(".behind img");
  const spots = [[-0.34, -0.29], [0.33, -0.31], [-0.35, 0.31], [0.35, 0.29], [0, 0.4]]; // from the centre
  let mx = 0, my = 0, sx = 0, sy = 0;
  title.closest(".stage").addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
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
    sx += (mx - sx) * 0.08;
    sy += (my - sy) * 0.08;
    const out = span(p, 0.1, 0.95);
    shots.forEach((img, i) => {
      const depth = calm.matches ? 0 : 30 + i * 14;
      const [dx, dy] = spots[i];
      img.style.transform = `translate(${dx * w * mix(0.25, 1, out) - sx * depth}px, ${dy * h * mix(0.25, 1, out) - sy * depth}px) scale(${mix(0.15, 1, out)}) rotate(${mix(dx * 40, dx * 8, out)}deg)`;
    });
  });
}
// N squeezes to one side (or to the top on phones) and makes room for text
function squeeze(name, type) {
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
    place(path, letter(type, W, H, mix(0.5, joint, e)), PAD, top);
    show(text, span(p, 0.4, 0.75), 60);
  });
}
squeeze("N", "N");
{ // the last A flattens into a roof, and the question stands under it
  const path = glyph("A2");
  const text = document.querySelector(".under");
  let joint = 0.5, goal = 0.5;
  text.parentElement.addEventListener("pointermove", (e) => { goal = e.clientX / innerWidth; });
  stage("A2", (p, w, h) => {
    const e = span(p, 0.05, 0.65);
    joint += (goal - joint) * (calm.matches ? 0 : 0.1);
    const top = mix(PAD, 78, e);
    place(path, letter("A", w - PAD * 2, mix(h - PAD * 2, h * 0.4 - 78, e), mix(0.5, joint, e)), PAD, top);
    show(text, span(p, 0.4, 0.75), 60);
  });
}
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
all(".word a, .mini a, .menu a").forEach((link) => link.addEventListener("click", (e) => {
  if (!e.ctrlKey && !e.metaKey && !e.shiftKey) travel(link, e);
}));

/* ---------- Where am I? The bar inside each letter shows how much of its chapter is read ---------- */
const mini = all("#mini a");
const menuOpen = $("menuOpen");
function whereAmI() {
  const middle = innerHeight / 2;
  let here = null;
  chapters.forEach((c, i) => {
    const box = c.getBoundingClientRect();
    const done = clamp((middle - box.top) / box.height).toFixed(3);
    const inside = box.top <= middle && box.bottom > middle;
    mini[i].style.setProperty("--done", done);
    mini[i].toggleAttribute("aria-current", inside);
    if (inside) { here = mini[i]; menuOpen.style.setProperty("--done", done); }
  });
  menuOpen.className = `menu-open ${here ? here.className : ""}`;
  menuOpen.querySelector("b").textContent = here ? here.querySelector("b").textContent : "≡";
  menuOpen.querySelector("span").textContent = here ? here.querySelector("span").textContent : t("Menuja", "Menu");
  const onHero = $("fillimi").getBoundingClientRect().bottom > 80;
  $("mini").classList.toggle("away", onHero);
  menuOpen.classList.toggle("away", onHero);
}
menuOpen.addEventListener("click", () => $("menu").showModal());
$("menuClose").addEventListener("click", () => $("menu").close());
onLanguage.push(whereAmI);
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
    const text = el.getAttribute("aria-label") && !el.dataset.sq ? el.getAttribute("aria-label") : el.textContent;
    let n = 0;
    el.setAttribute("aria-label", text);
    el.replaceChildren(...text.split(" ").flatMap((word, w) => {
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
headlines.forEach((el) => seen.observe(el));

/* ---------- Buttons lean towards the mouse ---------- */
if (mouse.matches) all(".button").forEach((button) => {
  button.addEventListener("pointermove", (e) => {
    if (calm.matches) return;
    const box = button.getBoundingClientRect();
    button.style.translate = `${(e.clientX - box.left - box.width / 2) * 0.18}px ${(e.clientY - box.top - box.height / 2) * 0.3}px`;
  });
  button.addEventListener("pointerleave", () => { button.style.translate = ""; });
});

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

/* ---------- What am I made of? An L of 22 pieces that change shape with each topic ---------- */
{
  const pieces = [];
  for (let row = 0; row < 7; row++) for (let col = 0; col < 6; col++) {
    if (col > 1 && row < 5) continue;
    const i = document.createElement("i");
    i.style.cssText = `grid-area: ${row + 1} / ${col + 1}; --i: ${row + col}`;
    pieces.push($("pixels").appendChild(i));
  }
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
