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

function mutate(i, n) {
  const l = letters[i];
  l.bases[n] = BASES[(BASES.indexOf(l.bases[n]) + 1) % 4];
  chosen = i;
  kick = { rung: letters.slice(0, i).reduce((sum, x) => sum + x.bases.length, 0) + n, power: 1 };
  showDecode();
}
/* One button per letter, and under it the bases of the chosen letter, big enough for a finger */
function showGenes() {
  $("genes").setAttribute("aria-label", t("Shkronjat", "Letters"));
  $("genes").replaceChildren(...letters.map((l, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = l.char;
    button.addEventListener("click", () => { chosen = i; showDecode(); });
    return button;
  }));
}
function showBases() {
  const l = letters[chosen];
  const box = $("bases");
  box.setAttribute("aria-label", l ? t(`Bazat e shkronjës ${l.char}`, `The bases of ${l.char}`) : "");
  while (box.children.length > (l?.bases.length ?? 0)) box.lastChild.remove();
  l?.bases.forEach((base, n) => {
    let button = box.children[n];
    if (!button) {
      button = document.createElement("button");
      button.type = "button";
      button.append(document.createElement("b"), document.createElement("small"));
      button.addEventListener("click", () => mutate(chosen, n));
      box.append(button);
    }
    button.className = `b-${base}${base === l.healthy[n] ? "" : " mutant"}`;
    button.firstChild.textContent = base;
    button.lastChild.textContent = toBits([base]);
    button.setAttribute("aria-label", t(`Baza ${n + 1}: ${base}. Ndërroje`, `Base ${n + 1}: ${base}. Change it`));
  });
}
function showDecode() {
  const l = letters[chosen];
  [...$("genes").children].forEach((button, i) => {
    button.setAttribute("aria-pressed", i === chosen);
    button.classList.toggle("broken", mutated(letters[i]));
    letters[i].bases.slice(0, 4).forEach((base, n) => button.style.setProperty(`--b${n}`, COLORS[base]));
  });
  showBases();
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
  letters = [...myName()].map((char) => ({ char, healthy: encode(char), bases: encode(char) }));
  chosen = clamp(letters.length - 1, 0, 99);
  showGenes();
  showDecode();
  showThanks();
}
$("name").addEventListener("input", showStrand);
$("repair").addEventListener("click", () => { letters.forEach((l) => { l.bases = [...l.healthy]; }); showDecode(); });

/* The double helix: every base above gets its partner (A-T, G-C). Drag to spin it, touch a base to change it */
let kick = null; // the base that was just changed, for a short bounce
{
  const canvas = $("helix");
  const ctx = canvas.getContext("2d");
  let turn = 0, spin = 0.5, drag = null, from = 0, moved = 0;
  const rungs = () => letters.flatMap((l, i) => l.bases.map((base, n) => ({ base, i, n, mutant: base !== l.healthy[n] })));
  const stepOf = (count) => (canvas.clientWidth + 40) / Math.max(count, 1);
  canvas.addEventListener("pointerdown", (e) => { drag = from = e.clientX; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (drag === null) return;
    moved = Math.max(moved, Math.abs(e.clientX - from));
    if (moved < 6) return;
    spin = clamp((e.clientX - drag) * 0.6, -9, 9);
    turn += (e.clientX - drag) * 0.012;
    drag = e.clientX;
  });
  canvas.addEventListener("pointerup", (e) => {
    const list = rungs();
    if (drag !== null && moved < 6 && list.length) { // a touch, not a drag: change the nearest base
      const x = e.clientX - canvas.getBoundingClientRect().left;
      const rung = list[clamp(Math.floor((x + 20) / stepOf(list.length)), 0, list.length - 1)];
      mutate(rung.i, rung.n);
    }
    drag = null;
  });
  canvas.addEventListener("pointercancel", () => { drag = null; });
  const line = (x1, y1, x2, y2, color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const knot = (x, y, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 3;
    ctx.stroke();
  };
  animate(canvas, (dt) => {
    const scale = Math.min(devicePixelRatio, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) { canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale); }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!calm.matches && drag === null) { spin += (0.5 - spin) * dt * 1.5; turn += spin * dt; }
    if (kick) { kick.power -= dt * 1.6; if (kick.power <= 0 || calm.matches) kick = null; }
    const list = rungs();
    const step = stepOf(list.length);
    const radius = h * 0.4;
    const twist = Math.min(0.42, step / 95);
    const at = (x) => ((x + 20) / step) * twist + turn;
    for (const front of [false, true]) { // back half first, then the front half
      ctx.lineCap = "round";
      for (const side of [0, Math.PI]) {
        for (let x = -20; x < w + 20; x += 9) {
          const a = at(x) + side;
          if (Math.cos(a) > 0 !== front) continue;
          line(x, h / 2 + Math.sin(a) * radius, x + 9, h / 2 + Math.sin(at(x + 9) + side) * radius, INK_LINE, front ? 11 : 5);
        }
      }
      ctx.lineCap = "butt";
      list.forEach((r, i) => {
        const x = -20 + (i + 0.5) * step;
        const y = Math.sin(at(x)) * radius;
        const near = Math.cos(at(x)) > 0; // is the upper base in front?
        const jump = kick && kick.rung === i ? Math.sin(kick.power * 14) * kick.power * 16 : 0;
        const on = r.i === chosen;
        const width = clamp(step * 0.3, 4, 18) * (on ? 1.5 : 1);
        if (!front) {
          line(x + jump, h / 2 + y, x, h / 2, COLORS[r.base], width);
          line(x, h / 2, x - jump, h / 2 - y, COLORS[PARTNER[r.base]], width);
          if (r.mutant) knot(x, h / 2, "#eef6ff", clamp(step * 0.2, 4, 9)); // the broken place
        }
        const size = clamp(step * 0.24, 4, 13) * (on ? 1.25 : 1);
        if (near === front) knot(x + jump, h / 2 + y, COLORS[r.base], size * (near ? 1 : 0.7));
        else knot(x - jump, h / 2 - y, COLORS[PARTNER[r.base]], size * (near ? 0.7 : 1));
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
