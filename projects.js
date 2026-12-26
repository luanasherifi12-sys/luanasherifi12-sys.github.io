/* Five small demos. Each one shows a real feature of the project next to it; nothing is saved or sent. */

/* Taverna Menata: the owner's panel changes the menu */
function showDish() {
  const on = $("dishOn").getAttribute("aria-checked") === "true";
  const name = $("dish").value.trim() || t("Pa emër", "No name");
  $("dishOut").textContent = on ? name : t(`${name}, s'ka sot`, `${name}, not today`);
  $("dishOut").classList.toggle("off", !on);
}
$("dish").addEventListener("input", showDish);
$("dishOn").addEventListener("click", () => {
  $("dishOn").setAttribute("aria-checked", $("dishOn").getAttribute("aria-checked") !== "true");
  showDish();
});

/* Illyrian Gym: BMI = kg / m² */
function showBmi() {
  const height = Number($("height").value);
  const weight = Number($("weight").value);
  $("heightOut").textContent = `${height} cm`;
  $("weightOut").textContent = `${weight} kg`;
  $("bmi").textContent = (weight / (height / 100) ** 2).toFixed(1);
}
$("height").addEventListener("input", showBmi);
$("weight").addEventListener("input", showBmi);

/* Save the Food: a donation goes through four states, and pickup needs a code */
let foodStep = 0;
let pickup = "";
function showFood() {
  const states = [
    ["12 porcione u publikuan", "12 portions published", "Rezervoji", "Reserve them"],
    [`Rezervuar. Kodi: ${pickup}`, `Reserved. Code: ${pickup}`, "Vërteto kodin", "Confirm the code"],
    ["U morën nga vullnetari", "Picked up by a volunteer", "Shpërndaji", "Hand them out"],
    ["U shpërndanë. Asgjë s'u hodh.", "Handed out. Nothing was wasted.", "Prej fillimit", "Start again"],
  ][foodStep];
  $("foodOut").textContent = t(states[0], states[1]);
  $("foodNext").textContent = t(states[2], states[3]);
  [...$("foodSteps").children].forEach((li, i) => li.classList.toggle("done", i <= foodStep));
}
$("foodNext").addEventListener("click", () => {
  foodStep = (foodStep + 1) % 4;
  if (foodStep === 1) pickup = String(1000 + Math.floor(Math.random() * 9000));
  showFood();
});

/* WasteWise: a report close to an open one may be the same problem */
const pins = [[30, 62], [72, 40]]; // percent of the map
let wasteMessage = ["Preke hartën ku sheh mbeturina.", "Touch the map where you see waste."];
function addPin(x, y, twin = false) {
  const pin = document.createElement("i");
  pin.style.left = `${x}%`;
  pin.style.top = `${y}%`;
  pin.classList.toggle("twin", twin);
  $("map").append(pin);
}
function report(x, y) {
  all(".twin", $("map")).forEach((pin) => pin.remove());
  const near = pins.some(([px, py]) => Math.hypot((px - x) * 1.7, py - y) < 19);
  if (near) wasteMessage = ["Ky problem mund të jetë raportuar.", "This problem may already be reported."];
  else {
    pins.push([x, y]);
    wasteMessage = [`Raporti u dërgua. Në hartë: ${pins.length}.`, `Report sent. On the map: ${pins.length}.`];
  }
  addPin(x, y, near);
  $("wasteOut").textContent = t(...wasteMessage);
}
$("map").addEventListener("click", (e) => {
  const box = $("map").getBoundingClientRect();
  report(((e.clientX - box.left) / box.width) * 100, ((e.clientY - box.top) / box.height) * 100);
});
$("wasteAdd").addEventListener("click", () => report(8 + Math.random() * 84, 22 + Math.random() * 72));
pins.forEach(([x, y]) => addPin(x, y));

/* Shkolla Events: seats fill up, and the event has a limit */
const SEATS = 5;
let joined = 0;
function showEvent() {
  const name = $("eventName").value.trim() || t("Pa emër", "No name");
  $("eventOut").textContent = joined === SEATS ? t(`${name}: s'ka më vende`, `${name}: no seats left`) : t(`${name}, pas 7 ditësh. ${joined}/${SEATS} vende`, `${name}, in 7 days. ${joined}/${SEATS} seats`);
  $("seats").style.transform = `scaleX(${joined / SEATS})`;
  $("join").textContent = joined === SEATS ? t("Zbraze listën", "Clear the list") : t("Regjistrohu", "Register");
}
$("eventName").addEventListener("input", showEvent);
$("join").addEventListener("click", () => { joined = (joined + 1) % (SEATS + 1); showEvent(); });

onLanguage.push(showDish, showBmi, showFood, () => { $("wasteOut").textContent = t(...wasteMessage); }, showEvent);
