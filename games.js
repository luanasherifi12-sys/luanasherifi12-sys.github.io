/* Two things to play with: your name written in DNA, and a code to crack. */
const random = (n) => Math.floor(Math.random() * n);

/* ---------- 1. A name in DNA: text -> bytes -> bits -> bases ---------- */
const BASES = "ACGT"; // 00, 01, 10, 11
const PARTNER = { A: "T", T: "A", G: "C", C: "G" };
const COLORS = { A: "#f4562f", C: "#a9d5f7", G: "#0e5a43", T: "#ffb3d9" };
const INK_LINE = "#12241f";
const toBits = (bases) => bases.map((b) => BASES.indexOf(b).toString(2).padStart(2, "0")).join("");
function encode(char) {
  const bits = [...new TextEncoder().encode(char)].map((b) => b.toString(2).padStart(8, "0")).join("");
  return bits.match(/../g).map((two) => BASES[parseInt(two, 2)]);
}
function decode(bases) {
  const bytes = toBits(bases).match(/.{8}/g).map((byte) => parseInt(byte, 2));
  const text = new TextDecoder().decode(new Uint8Array(bytes));
  return /[\p{C}\uFFFD]/u.test(text) ? null : text; // null: the letter is broken
}
let letters = []; // { char, healthy: [bases], bases: [bases] }
let chosen = 0;
const myName = () => $("name").value.trim();
const nowReads = () => letters.map((l) => decode(l.bases) ?? "?").join("");
const mutated = (l) => l.bases.join() !== l.healthy.join();

function showDecode() {
  const l = letters[chosen];
  all(".pair").forEach((pair, i) => {
    pair.classList.toggle("on", i === chosen);
    [...pair.children].forEach((button, n) => {
      const base = letters[i].bases[n];
      button.className = `b-${base}${base === letters[i].healthy[n] ? "" : " mutant"}`;
      button.textContent = base;
      button.setAttribute("aria-label", t(`${letters[i].char}, baza ${n + 1}: ${base}. Ndërroje`, `${letters[i].char}, base ${n + 1}: ${base}. Change it`));
    });
  });
  const code = l && `${toBits(l.bases).match(/.{8}/g).join(" ")} = ${l.bases.join("")}`;
  if (!l) $("decode").textContent = t("Shkruaj diçka sipër.", "Type something above.");
  else if (!mutated(l)) $("decode").textContent = `${l.char} = ${code}`;
  else {
    const now = decode(l.bases);
    $("decode").textContent = (now === null ? t(`${l.char} u prish.`, `${l.char} is broken.`) : t(`${l.char} u bë "${now}".`, `${l.char} became “${now}”.`))
      + t(` Tash lexohet: ${nowReads()}`, ` Now it reads: ${nowReads()}`);
  }
  $("poster").disabled = !letters.length;
  $("repair").disabled = !letters.some(mutated);
}
function showThanks() {
  const name = myName();
  const known = name && name !== "Luana"; // only greet by name when the visitor wrote one
  $("thanks").textContent = known ? t(`Faleminderit, ${name}.`, `Thank you, ${name}.`) : t("Këto ishin pesë shkronjat e mia.", "Those were my five letters.");
}
function showStrand() {
  const before = letters.length;
  letters = [...myName()].map((char) => ({ char, healthy: encode(char), bases: encode(char) }));
  chosen = clamp(letters.length - 1, 0, 99);
  $("strand").replaceChildren(...letters.map((l, i) => {
    const pair = document.createElement("div");
    pair.className = `pair${i >= before ? " new" : ""}`;
    l.bases.forEach((_, n) => {
      const button = document.createElement("button");
      button.type = "button";
      button.style.animationDelay = `${n * 45}ms`;
      let ready = false; // on a phone the first tap opens the letter, the next one changes the base
      button.addEventListener("pointerdown", () => { ready = chosen === i; });
      button.addEventListener("click", (e) => {
        if (e.detail === 0 || ready) {
          l.bases[n] = BASES[(BASES.indexOf(l.bases[n]) + 1) % 4];
          kick = { i: letters.slice(0, i).reduce((sum, x) => sum + x.bases.length, 0) + n, power: 1 };
        }
        chosen = i;
        showDecode();
      });
      button.addEventListener("focus", () => { if (button.matches(":focus-visible")) { chosen = i; showDecode(); } });
      pair.append(button);
    });
    pair.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { chosen = i; showDecode(); } });
    return pair;
  }));
  showDecode();
  showThanks();
}
$("name").addEventListener("input", showStrand);
$("repair").addEventListener("click", () => { letters.forEach((l) => { l.bases = [...l.healthy]; }); showDecode(); });

/* The double helix: every base above gets its partner (A-T, G-C). Drag to spin it */
let kick = null; // the base that was just changed, for a short bounce
{
  const canvas = $("helix");
  const ctx = canvas.getContext("2d");
  let turn = 0, spin = 0.5, drag = null;
  canvas.addEventListener("pointerdown", (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (drag === null) return;
    spin = (e.clientX - drag) * 0.6;
    turn += (e.clientX - drag) * 0.012;
    drag = e.clientX;
  });
  for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => { drag = null; });
  const line = (x1, y1, x2, y2, color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  animate(canvas, (dt) => {
    const scale = Math.min(devicePixelRatio, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * scale)) { canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale); }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!calm.matches && drag === null) { spin += (0.5 - spin) * dt * 1.5; turn += spin * dt; }
    if (kick) { kick.power -= dt * 1.6; if (kick.power <= 0) kick = null; }
    const rungs = letters.flatMap((l, i) => l.bases.map((base, n) => ({ base, on: i === chosen, mutant: base !== l.healthy[n] })));
    const step = (w + 40) / Math.max(rungs.length, 1);
    const radius = h * 0.4;
    const twist = Math.min(0.42, step / 95);
    const at = (x) => ((x + 20) / step) * twist + turn;
    ctx.lineCap = "round";
    for (const front of [false, true]) { // back half first, then the front half
      for (const side of [0, Math.PI]) {
        for (let x = -20; x < w + 20; x += 9) {
          const a = at(x) + side;
          if (Math.cos(a) > 0 !== front) continue;
          line(x, h / 2 + Math.sin(a) * radius, x + 9, h / 2 + Math.sin(at(x + 9) + side) * radius, INK_LINE, front ? 13 : 6);
        }
      }
      if (!front) rungs.forEach((r, i) => {
        const x = -20 + (i + 0.5) * step;
        const y = Math.sin(at(x)) * radius;
        const jump = kick && kick.i === i ? Math.sin(kick.power * 14) * kick.power * 16 : 0;
        const width = clamp(step * 0.34, 4, 20) * (r.on ? 1.5 : 1);
        ctx.lineCap = "butt";
        line(x + jump, h / 2 + y, x, h / 2, COLORS[r.base], width);
        line(x, h / 2, x - jump, h / 2 - y, COLORS[PARTNER[r.base]], width);
        ctx.lineCap = "round";
      });
    }
  });
}

$("poster").addEventListener("click", () => {
  const bases = letters.flatMap((l) => l.bases);
  const w = 1200 / bases.length;
  const safe = nowReads().replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  const bars = bases.map((b, i) => `<rect x="${(i * w).toFixed(2)}" width="${(w + 0.5).toFixed(2)}" height="1200" fill="${COLORS[b]}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1500"><rect width="1200" height="1500" fill="#ffd640"/>${bars}<text x="50" y="1390" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="120" fill="#12241f">${safe}</text></svg>`;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  link.download = "dna.svg";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

/* ---------- 2. Crack the code ---------- */
const INK = "#12241f";
const SHADES = [
  { color: "#f4562f", text: INK }, { color: "#ffb3d9", text: INK }, { color: "#a9d5f7", text: INK },
  { color: "#2447c8", text: "#fff" }, { color: "#ffd640", text: INK }, { color: "#0e5a43", text: "#fff" },
];
const SLOTS = 4;
const TRIES = 8;
const ALL_CODES = [];
for (let n = 0; n < SHADES.length ** SLOTS; n++) {
  ALL_CODES.push([0, 1, 2, 3].map((place) => Math.floor(n / SHADES.length ** place) % SHADES.length));
}

// How a guess compares with a code: right shade in the right place, and right shade elsewhere
function score(code, guess) {
  let exact = 0;
  let common = 0;
  for (let i = 0; i < SLOTS; i++) if (code[i] === guess[i]) exact++;
  for (let s = 0; s < SHADES.length; s++) {
    common += Math.min(code.filter((c) => c === s).length, guess.filter((g) => g === s).length);
  }
  return [exact, common - exact];
}
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

// The try that leaves the fewest codes in the worst case, out of up to 50 possible ones
function bestGuess(codes) {
  if (codes.length === ALL_CODES.length) return [0, 0, 1, 1]; // the known best opening
  const pool = [...codes];
  const options = [];
  while (pool.length && options.length < 50) options.push(pool.splice(random(pool.length), 1)[0]);
  let best = options[0];
  let bestWorst = Infinity;
  for (const guess of options) {
    const groups = {};
    for (const code of codes) {
      const key = score(code, guess).join();
      groups[key] = (groups[key] || 0) + 1;
    }
    const worst = Math.max(...Object.values(groups));
    if (worst < bestWorst) { bestWorst = worst; best = guess; }
  }
  return best;
}

let secret, codes, tried, guess, codeOver, codeMessage;
const shadeHtml = (i) => (i === undefined ? '<span class="shade empty"></span>' : `<span class="shade" style="--s:${SHADES[i].color};--st:${SHADES[i].text}">${i + 1}</span>`);

$("shades").innerHTML = SHADES.map((s, i) => `<button type="button" class="shade" style="--s:${s.color};--st:${s.text}">${i + 1}</button>`).join("");

function showCode() {
  const answer = ([exact, near]) => t(`${exact} në vend, ${near} në vend tjetër`, `${exact} in place, ${near} elsewhere`);
  const lines = tried.map((h) => `<li><span class="dots">${h.guess.map(shadeHtml).join("")}</span><span>${answer(h.answer)}</span></li>`);
  if (!codeOver) lines.push(`<li><span class="dots">${[0, 1, 2, 3].map((i) => shadeHtml(guess[i])).join("")}</span><span>${t("Prova", "Try")} ${tried.length + 1} / ${TRIES}</span></li>`);
  $("tries").innerHTML = lines.join("");
  $("left").textContent = codes.length;
  $("leftLabel").textContent = codes.length === 1 ? t("kod i mundshëm", "possible code") : t("kode të mundshme", "possible codes");
  $("codeStatus").textContent = t(...codeMessage);
  $("tryCode").disabled = guess.length < SLOTS;
  $("undo").disabled = !guess.length;
  $("tryCode").hidden = $("undo").hidden = $("hint").hidden = $("shades").hidden = codeOver;
  $("newCode").hidden = !codeOver;
  [...$("shades").children].forEach((b, i) => b.setAttribute("aria-label", `${t("Ngjyra", "Colour")} ${i + 1}`));
}
function newCode() {
  secret = ALL_CODES[random(ALL_CODES.length)];
  codes = ALL_CODES;
  tried = [];
  guess = [];
  codeOver = false;
  codeMessage = ["Zgjidhi katër ngjyra.", "Choose four colours."];
  showCode();
}
$("shades").addEventListener("click", (e) => {
  const i = [...$("shades").children].indexOf(e.target.closest("button"));
  if (i < 0 || guess.length >= SLOTS) return;
  guess.push(i);
  showCode();
});
$("undo").addEventListener("click", () => { guess.pop(); showCode(); });
$("hint").addEventListener("click", () => {
  guess = [...bestGuess(codes)];
  codeMessage = ["Algoritmi do ta provonte këtë. A pajtohesh?", "The algorithm would try this one. Do you agree?"];
  showCode();
});
$("tryCode").addEventListener("click", () => {
  if (guess.length < SLOTS || codeOver) return;
  const answer = score(secret, guess);
  const before = codes.length;
  codes = codes.filter((code) => same(score(code, guess), answer));
  tried.push({ guess, answer });
  guess = [];
  const solved = answer[0] === SLOTS;
  codeOver = solved || tried.length === TRIES;
  const gone = before - codes.length;
  if (solved) {
    codeMessage = [`E theve kodin në ${tried.length} ${tried.length === 1 ? "provë" : "prova"}!`, `You cracked it in ${tried.length} ${tried.length === 1 ? "try" : "tries"}!`];
  } else if (codeOver) {
    const shown = secret.map((s) => s + 1).join(" ");
    codeMessage = [`Kodi ishte ${shown}. Provo me një tjetër.`, `The code was ${shown}. Try another one.`];
  } else {
    codeMessage = [`Kjo provë i largoi ${gone} kode.`, `That try ruled out ${gone} codes.`];
  }
  showCode();
  if (codeOver) $("newCode").focus({ preventScroll: true });
});
$("newCode").addEventListener("click", newCode);

showStrand();
newCode();
onLanguage.push(showDecode, showThanks, showCode);
