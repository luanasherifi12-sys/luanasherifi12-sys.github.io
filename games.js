/* Two things to play with: your name written in DNA, and a code to crack. */
const random = (n) => Math.floor(Math.random() * n);

/* ---------- 1. A name in DNA: text -> bytes -> bits -> bases ---------- */
const BASES = "ACGT"; // 00, 01, 10, 11
const encode = (text) => [...text].map((char) => {
  const bytes = [...new TextEncoder().encode(char)];
  const bits = bytes.map((b) => b.toString(2).padStart(8, "0")).join("");
  return { char, bits, bases: bits.match(/../g).map((two) => BASES[parseInt(two, 2)]).join("") };
});
let letters = [];
let chosen = 0;
const myName = () => $("name").value.trim();

function showDecode() {
  all(".pair").forEach((pair, i) => pair.classList.toggle("on", i === chosen));
  const l = letters[chosen];
  $("decode").textContent = l ? `${l.char} = ${l.bits.match(/.{8}/g).join(" ")} = ${l.bases}` : t("Shkruaj diçka sipër.", "Type something above.");
  $("poster").disabled = !letters.length;
}
function showThanks() {
  const name = myName();
  const known = name && name !== "Luana"; // only greet by name when the visitor wrote one
  $("thanks").textContent = known ? t(`Faleminderit, ${name}.`, `Thank you, ${name}.`) : t("Këto ishin pesë shkronjat e mia.", "Those were my five letters.");
}
function showStrand() {
  const before = letters.length;
  letters = encode(myName());
  chosen = clamp(letters.length - 1, 0, 99);
  $("strand").replaceChildren(...letters.map((l, i) => {
    const pair = document.createElement("button");
    pair.type = "button";
    pair.className = `pair${i >= before ? " new" : ""}`;
    pair.setAttribute("aria-label", `${l.char}: ${l.bases}`);
    [...l.bases].forEach((base, n) => {
      const bar = document.createElement("i");
      bar.className = `b-${base}`;
      bar.textContent = base;
      bar.style.animationDelay = `${n * 45}ms`;
      pair.append(bar);
    });
    for (const type of ["pointerenter", "focus", "click"]) pair.addEventListener(type, () => { chosen = i; showDecode(); });
    return pair;
  }));
  showDecode();
  showThanks();
}
$("name").addEventListener("input", showStrand);

$("poster").addEventListener("click", () => {
  const colors = { A: "#f4562f", C: "#a9d5f7", G: "#0e5a43", T: "#ffb3d9" };
  const bases = letters.map((l) => l.bases).join("");
  const w = 1200 / bases.length;
  const safe = myName().replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  const bars = [...bases].map((b, i) => `<rect x="${(i * w).toFixed(2)}" width="${(w + 0.5).toFixed(2)}" height="1200" fill="${colors[b]}"/>`).join("");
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
