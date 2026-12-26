/* What moves inside the five projects. Rebuilt parts follow the code of the real project and are
   marked as a demo on the page. Nothing here is saved or sent. */

/* ---------- Taverna Menata: like in the real panel, the menu changes only after "Ruaj",
   and a dish that isn't available disappears from the menu ---------- */
let dishMessage = null;
function saveDish() {
  $("cardName").textContent = $("dish").value.trim();
  $("cardText").textContent = $("dishText").value.trim();
  $("card").hidden = !$("dishOn").checked;
}
$("dishForm").addEventListener("submit", (e) => {
  e.preventDefault();
  saveDish();
  dishMessage = $("dishOn").checked ? ["U ruajt. Shiko menunë.", "Saved. Look at the menu."] : ["U ruajt. Pjata u hoq nga menyja.", "Saved. The dish left the menu."];
  $("dishStatus").textContent = t(...dishMessage);
  $("card").classList.remove("saved");
  void $("card").offsetWidth; // restart the animation
  $("card").classList.add("saved");
});
$("dishForm").addEventListener("input", () => { dishMessage = null; $("dishStatus").textContent = ""; });
saveDish();

/* ---------- Illyrian Gym: three real screens and the rebuilt calculator ---------- */
const GYM = {
  home: { image: "gym-home.webp", height: 1515, text: ["Ballina: programet, ditët e punës dhe vendi, para çdo gjëje tjetër.", "Home: the programs, working days and place, before anything else."], alt: ["Ballina e Illyrian Gym", "The Illyrian Gym home page"] },
  schedule: { image: "gym-schedule.webp", height: 2244, text: ["Shtatë klasa CrossFit çdo ditë pune, prej 07:00 deri 22:00.", "Seven CrossFit classes every working day, from 07:00 to 22:00."], alt: ["Orari i klasave: shtatë klasa nga e hëna deri të premten", "The class schedule: seven classes from Monday to Friday"] },
  plans: { image: "gym-plans.webp", height: 1515, text: ["Plane 1, 3, 6 dhe 12 mujore. Butoni Regjistrohu hap WhatsApp‑in.", "Plans for 1, 3, 6 and 12 months. The Regjistrohu (Sign up) button opens WhatsApp."], alt: ["Planet e anëtarësimit", "The membership plans"] },
  bmi: { text: ["Ndryshoje gjatësinë dhe peshën. Formula është e njëjta si në faqe.", "Change the height and weight. The formula is the same as on the site."] },
};
let gymTab = "home";
function showGym() {
  const tab = GYM[gymTab];
  const isDemo = !tab.image;
  all("#gymTabs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === gymTab));
  $("gymScreen").hidden = isDemo;
  $("gymBmi").hidden = !isDemo;
  if (!isDemo && !$("gymImage").src.endsWith(tab.image)) {
    $("gymImage").height = tab.height;
    $("gymImage").src = `img/${tab.image}`;
    $("gymScreen").scrollTop = 0;
  }
  if (!isDemo) $("gymImage").alt = t(...tab.alt);
  $("gymText").textContent = t(...tab.text);
  $("gymStamp").textContent = isDemo ? t("Demo e rindërtuar", "Rebuilt demo") : t("Pamje reale", "Real screens");
  $("gymStamp").classList.toggle("demo", isDemo);
  $("gymNote").textContent = isDemo ? "" : t("Foto të faqes së vërtetë. Rrëshqite ekranin e telefonit.", "Pictures of the real site. Scroll the phone's screen.");
}
$("gymTabs").addEventListener("click", (e) => {
  if (!e.target.dataset.tab) return;
  gymTab = e.target.dataset.tab;
  showGym();
});
function showBmi() { // the same rules as illyrian-gym/src/lib/bmi.ts
  const height = Number($("height").value);
  const weight = Number($("weight").value);
  const valid = height >= 100 && height <= 250 && weight >= 30 && weight <= 300;
  const bmi = valid ? Math.round((weight / (height / 100) ** 2) * 10) / 10 : null;
  $("bmi").textContent = valid ? bmi.toFixed(1) : "–";
  $("bmiMark").parentElement.hidden = !valid;
  if (!valid) { $("bmiText").textContent = t("Shkruaj gjatësi 100–250 cm dhe peshë 30–300 kg.", "Enter a height of 100–250 cm and a weight of 30–300 kg."); return; }
  $("bmiMark").style.left = `${clamp((bmi - 15) / 25) * 100}%`;
  $("bmiText").textContent = bmi < 18.5 ? t("Nën peshë", "Underweight") : bmi < 25 ? t("Peshë normale", "Normal weight") : bmi < 30 ? t("Mbipeshë", "Overweight") : t("Obezitet", "Obesity");
}
$("height").addEventListener("input", showBmi);
$("weight").addEventListener("input", showBmi);

/* ---------- Save the Food and Shkolla Events: the real app runs inside the page.
   It loads only when the visitor asks for it, so the portfolio stays fast ---------- */
const liveApps = all("[data-live]").map((browser) => {
  const view = browser.querySelector(".view");
  const button = browser.parentElement.querySelector("[data-run]");
  const stamp = browser.parentElement.querySelector("[data-stamp]");
  let frame = null;
  let loading = false;
  function draw() {
    stamp.textContent = loading ? t("Po hapet…", "Opening…") : frame ? t("Aplikacioni i vërtetë", "The real app") : t("Pamje reale", "Real screen");
    button.textContent = frame ? t("Mbylle", "Close it") : t("Provoje këtu", "Try it here");
    button.setAttribute("aria-label", `${button.textContent}: ${browser.dataset.name}`);
  }
  button.addEventListener("click", () => {
    if (frame) {
      frame.remove();
      frame = null;
      loading = false;
    } else {
      frame = document.createElement("iframe");
      frame.title = browser.dataset.name;
      frame.referrerPolicy = "no-referrer";
      frame.src = browser.dataset.live;
      loading = true;
      frame.addEventListener("load", () => { loading = false; draw(); });
      view.append(frame);
    }
    draw();
  });
  return draw;
});

/* ---------- WasteWise: the six steps of a report and who is responsible for each, as in the project ---------- */
const STEPS = [
  [["Dërguar", "Submitted"], ["Ti", "You"], ["Raporti u nis, me foto dhe vendndodhje.", "The report is sent, with a photo and a place."]],
  [["Në shqyrtim", "Under review"], ["Komuna", "Municipality"], ["Komuna po e shikon raportin.", "The municipality is looking at the report."]],
  [["Verifikuar", "Verified"], ["Komuna", "Municipality"], ["Raporti është i saktë dhe del në hartë, pa emrin tënd.", "The report is correct and shows on the map, without your name."]],
  [["Caktuar", "Assigned"], ["Komuna", "Municipality"], ["Komuna caktoi një ekip.", "The municipality assigned a crew."]],
  [["Në punë", "In progress"], ["Ekipi", "Crew"], ["Ekipi duhet të dërgojë foto të vendit të pastruar.", "The crew has to send a photo of the cleaned place."]],
  [["Zgjidhur", "Resolved"], ["Ekipi dhe komuna", "Crew and municipality"], ["Komuna e pranoi foton. Askush nuk e pranon punën e vet.", "The municipality accepted the photo. Nobody approves their own work."]],
];
let wasteStep = 0;
function showWaste() {
  $("wasteSteps").innerHTML = STEPS.map(([name, who], i) => `<li class="${i <= wasteStep ? "done" : ""}"${i === wasteStep ? ' aria-current="step"' : ""}><span>${t(...name)}</span><small>${t(...who)}</small></li>`).join("");
  $("wasteOut").textContent = t(...STEPS[wasteStep][2]);
  $("wasteNext").textContent = wasteStep === STEPS.length - 1 ? t("Prej fillimit", "Start again") : t(`Hapi tjetër: ${STEPS[wasteStep + 1][0][0]}`, `Next step: ${STEPS[wasteStep + 1][0][1]}`);
}
$("wasteNext").addEventListener("click", () => { wasteStep = (wasteStep + 1) % STEPS.length; showWaste(); });

onLanguage.push(showGym, showBmi, ...liveApps, showWaste, () => { $("dishStatus").textContent = dishMessage ? t(...dishMessage) : ""; });
