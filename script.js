const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const OFFSET = { normal: 0, cold: -4, warm: 3, hot: 5 };
const NAMES = ["Hot", "Warm", "Mild", "Cool", "Cold"];
const lvl = t => t >= 32 ? 0 : t >= 25 ? 1 : t >= 18 ? 2 : t >= 10 ? 3 : 4;

let place = load("ww_place", { label: "Kochi, Kerala, India", lat: 9.9312, lon: 76.2673 });
let wardrobe = load("ww_wardrobe", []);
let W = null, sel = 7, tPlace = null;

/* ---------- ICONS: every single item gets the picture that matches its own name ---------- */
// words that describe material/fit are ignored when choosing the picture
const STRIP = /\b(thermals?|fleece|wool(en)?|cotton|linen|silk|lightweight|light|heavy|warm|thick|merino|chunky|slim|tailored|formal|lined|insulated|soft|loose|full-length|relaxed|minimal|breathable|training|sports?)\b/gi;
const ICONS = [
  [/sunglass/, "🕶️"], [/sunscreen/, "🧴"], [/umbrella/, "☂️"], [/raincoat|poncho/, "🌧️"],
  [/glove/, "🧤"], [/beanie|\bcap\b/, "🧢"],
  [/scarf|shawl|stole|dupatta|angavastram|pashmina/, "🧣"],
  [/\bwater\b|bottle|electrolyte/, "💧"], [/towel|handkerchief/, "🧻"], [/watch/, "⌚"],
  [/tote|bags?\b/, "👜"], [/sweatband/, "🏃"], [/sock/, "🧦"],
  [/flip-flop|slides/, "🩴"], [/sandal|chappal|kolhapuri/, "👡"], [/boot/, "🥾"],
  [/jutti|mojari/, "🥿"], [/loafer|oxford|leather shoes/, "👞"], [/shoe|sneaker|cleat/, "👟"],
  [/shorts/, "🩳"], [/skirt/, "👗"],
  [/jeans|trouser|pants|chino|jogger|legging|tights|churidar|salwar|palazzo|dhoti|mundu|pyjama|bottoms?/, "👖"],
  [/kurta|kurti/, "👘"], [/blouse|crop top/, "👚"],
  [/t-shirt|\btees?\b|tank|jersey|polo|dry-fit|base layer|compression|thermal|(^|\s)tops?(\s|$)/, "👕"],
  [/shirt|\btie\b/, "👔"],
  [/overshirt|hoodie|jacket|coat|blazer|windcheater|puffer|bomber|fleece|zip-up|cardigan/, "🧥"],
  [/sweater|knit|turtleneck|merino/, "🧶"],
  [/innerwear|underwear/, "🩲"], [/sleepwear/, "😴"],
  [/charger|power bank|adapter/, "🔌"], [/medicine/, "💊"], [/document|\bid\b/, "📄"]
];
function ic(text) {
  for (const t of [text.replace(STRIP, ""), text]) {
    const s = t.toLowerCase();
    let best = null, bi = 1e9;
    for (const [re, e] of ICONS) {
      const m = re.exec(s);
      if (m && m.index < bi) { bi = m.index; best = e; }
    }
    if (best) return best;
  }
  return "✨";
}
// split "Cap, sunglasses, sunscreen" into separate items
const parts = s => s.split(/,\s*|\s\+\s|\swith\s|\sand\s/)
  .map(x => x.trim().replace(/^(a|an)\s+/i, "")).filter(Boolean)
  .map(x => x[0].toUpperCase() + x.slice(1));
const items = v => parts(v).map(p => `<div class="it"><i>${ic(p)}</i><span>${p}</span></div>`).join("");
const card = (title, v) => `<div class="card tilt"><small>${title}</small>${items(v)}</div>`;

/* ---------- OUTFIT DATABASE: [top, bottom, footwear, extras] by style and weather level ---------- */
const OUT = {
  Everyday: [
    ["Light cotton t-shirt", "Breathable linen trousers", "Sandals or light sneakers", "Cap, sunglasses, sunscreen"],
    ["Cotton shirt or tee", "Chinos or jeans", "Sneakers", "Sunglasses"],
    ["Full-sleeve tee or shirt", "Jeans", "Sneakers", "Light jacket or overshirt for evenings"],
    ["Sweater or hoodie", "Jeans or thick trousers", "Closed shoes", "Light jacket, scarf"],
    ["Thermal + thick sweater", "Lined trousers", "Boots", "Heavy coat, gloves, beanie"]],
  Casual: [
    ["Sleeveless tee or loose tank", "Shorts", "Flip-flops or slides", "Cap, water bottle"],
    ["Graphic tee", "Shorts or relaxed jeans", "Canvas sneakers", "Sunglasses"],
    ["Tee with open flannel shirt", "Joggers or jeans", "Sneakers", "Light hoodie for later"],
    ["Hoodie", "Joggers or jeans", "High-top sneakers", "Denim or bomber jacket"],
    ["Fleece hoodie over thermal", "Fleece-lined joggers", "Insulated sneakers or boots", "Puffer jacket, beanie, gloves"]],
  Traditional: [
    ["Soft cotton kurta/kurti or cotton shirt", "Cotton mundu, dhoti or light pants", "Kolhapuri chappals or sandals", "Cotton dupatta or angavastram"],
    ["Cotton or linen kurta", "Pyjama, dhoti or palazzo", "Juttis or sandals", "Light stole"],
    ["Full-sleeve kurta or silk blouse", "Churidar, salwar or silk dhoti", "Mojaris or closed juttis", "Shawl"],
    ["Woolen kurta or kurti", "Warm churidar or salwar", "Closed juttis with socks", "Wool shawl, Nehru jacket"],
    ["Heavy woolen kurta with a sweater", "Warm salwar", "Boots or warm juttis with socks", "Pashmina shawl, woolen cap"]],
  Modern: [
    ["Linen shirt or crop top", "Tailored shorts or wide-leg linen pants", "Minimal sandals", "Sunglasses, tote bag"],
    ["Fitted tee or polo", "Slim chinos or midi skirt", "White sneakers", "Watch, sunglasses"],
    ["Button-up shirt or knit top", "Slim jeans or tailored trousers", "Loafers or sneakers", "Blazer or light jacket"],
    ["Turtleneck or knit sweater", "Tailored trousers", "Chelsea boots", "Wool coat or leather jacket"],
    ["Merino base layer + chunky knit", "Wool trousers", "Leather boots", "Long wool coat, scarf, gloves"]],
  Formal: [
    ["Light cotton shirt", "Light formal trousers", "Leather shoes", "Handkerchief, water bottle"],
    ["Shirt (half or full sleeve)", "Formal trousers", "Leather shoes", "Optional light blazer"],
    ["Shirt with tie or formal blouse", "Formal trousers or skirt", "Oxfords or loafers", "Blazer"],
    ["Shirt + sweater vest", "Wool trousers", "Leather shoes", "Wool blazer, scarf"],
    ["Shirt + thick sweater", "Wool trousers", "Leather boots", "Overcoat, gloves, scarf"]],
  Gym: [
    ["Sleeveless dry-fit tank", "Lightweight running shorts", "Breathable training shoes", "Sweatband, towel, 1L+ water"],
    ["Dry-fit tee", "Training shorts", "Training shoes", "Towel, water bottle"],
    ["Dry-fit tee or light long-sleeve", "Joggers or leggings", "Training shoes", "Light zip-up for warm-up"],
    ["Long-sleeve compression top", "Full-length leggings or joggers", "Training shoes", "Track jacket for warm-up"],
    ["Thermal compression layer + fleece", "Thermal tights, joggers", "Training shoes with warm socks", "Gloves, beanie (if outdoors)"]],
  Sports: [
    ["Moisture-wicking jersey", "Sports shorts", "Sports shoes (cleats if needed)", "Cap, sunscreen, electrolytes"],
    ["Jersey or dry-fit tee", "Sports shorts", "Sports shoes", "Sweatband, water"],
    ["Light long-sleeve jersey", "Track pants or shorts", "Sports shoes", "Warm-up jacket"],
    ["Long-sleeve base layer + jersey", "Track pants", "Sports shoes with warm socks", "Windcheater"],
    ["Thermal base layer + fleece", "Thermal track pants", "Sports shoes with wool socks", "Insulated jacket, gloves, beanie"]]
};

/* ---------- HELPERS ---------- */
function wx(c, day = 1) {
  if (c === 0) return [day ? "Clear sky" : "Clear night", day ? "☀️" : "🌙"];
  if (c <= 2) return ["Partly cloudy", day ? "⛅" : "☁️"];
  if (c === 3) return ["Overcast", "☁️"];
  if (c <= 48) return ["Foggy", "🌫️"];
  if (c <= 57) return ["Drizzle", "🌦️"];
  if (c <= 67) return ["Rain", "🌧️"];
  if (c <= 77) return ["Snow", "❄️"];
  if (c <= 82) return ["Rain showers", "🌧️"];
  if (c <= 86) return ["Snow showers", "🌨️"];
  return ["Thunderstorm", "⛈️"];
}
const isRain = (c, p) => (p || 0) >= 40 || (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
const isSnow = c => (c >= 71 && c <= 77) || c === 85 || c === 86;
const label = p => [p.name, p.admin1, p.country].filter(Boolean).join(", ");
const fmtDay = s => new Date(s).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const comfort = () => OFFSET[$("#comfort").value];

async function geocode(q) {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`);
  if (!r.ok) throw new Error("Search failed");
  return (await r.json()).results || [];
}

async function getWeather(lat, lon) {
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
    `&past_days=7&forecast_days=8&timezone=auto`;
  const r = await fetch(u);
  if (!r.ok) throw new Error("Weather failed");
  return r.json();
}

/* ---------- SEARCH BOX (suggestions + Enter + button) ---------- */
function setupSearch(input, list, onPick) {
  let t, results = [];
  const pick = p => { list.innerHTML = ""; input.value = label(p); onPick({ label: label(p), lat: p.latitude, lon: p.longitude }); };
  input.addEventListener("input", () => {
    clearTimeout(t);
    const q = input.value.trim();
    if (q.length < 2) { list.innerHTML = ""; return; }
    t = setTimeout(async () => {
      try {
        results = await geocode(q);
        list.innerHTML = results.map((p, i) => `<li data-i="${i}">📍 ${label(p)}</li>`).join("");
      } catch {}
    }, 300);
  });
  list.addEventListener("click", e => {
    const li = e.target.closest("li");
    if (li) pick(results[li.dataset.i]);
  });
  const go = async () => {
    const q = input.value.trim();
    if (!q) return;
    try {
      const r = await geocode(q);
      if (r[0]) pick(r[0]); else alert("Place not found. Try another spelling.");
    } catch { alert("Could not search. Please check your internet connection."); }
  };
  input.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
  return go;
}

/* ---------- TABS ---------- */
$$(".tab").forEach(b => b.onclick = () => {
  $$(".tab").forEach(x => x.classList.remove("active"));
  $$(".page").forEach(x => x.classList.remove("active"));
  b.classList.add("active");
  $("#" + b.dataset.tab).classList.add("active");
});

/* ---------- HOME ---------- */
const goHome = setupSearch($("#search"), $("#list"), p => { place = p; save("ww_place", p); loadHome(); });
$("#go").onclick = goHome;
$("#loc").onclick = () => navigator.geolocation?.getCurrentPosition(
  pos => { place = { label: "My location", lat: pos.coords.latitude, lon: pos.coords.longitude }; loadHome(); },
  () => alert("Location permission denied.")
);

async function loadHome() {
  $("#placeName").textContent = "Loading…";
  try { W = await getWeather(place.lat, place.lon); sel = 7; render(); }
  catch { $("#placeName").textContent = "Could not load weather. Check your internet."; }
}

function render() {
  const c = W.current, d = W.daily, [txt, ico] = wx(c.weather_code, c.is_day);
  $("#placeName").textContent = "📍 " + place.label;
  $("#bigTemp").textContent = Math.round(c.temperature_2m) + "°";
  $("#cond").textContent = txt;
  $("#feels").textContent = Math.round(c.apparent_temperature) + "°C";
  $("#hum").textContent = c.relative_humidity_2m + "%";
  $("#wind").textContent = Math.round(c.wind_speed_10m) + " km/h";
  $("#hi").textContent = Math.round(d.temperature_2m_max[7]) + "° / " + Math.round(d.temperature_2m_min[7]) + "°";
  $("#face1").textContent = ico;
  document.body.dataset.theme = ["hot", "warm", "mild", "cool", "cold"][lvl(c.apparent_temperature)];
  weekRow("#pastRow", 0, 7);
  weekRow("#nextRow", 8, 15);
  renderOutfit();
}

function weekRow(id, a, b) {
  const d = W.daily;
  $(id).innerHTML = Array.from({ length: b - a }, (_, k) => {
    const i = a + k;
    return `<div class="day tilt ${i < 7 ? "past" : ""} ${i === sel ? "on" : ""}" ${i >= 7 ? `data-i="${i}"` : ""}>
      <b>${fmtDay(d.time[i])}</b><span>${wx(d.weather_code[i])[1]}</span>
      <strong>${Math.round(d.temperature_2m_max[i])}°</strong><small>${Math.round(d.temperature_2m_min[i])}°</small></div>`;
  }).join("");
}

document.addEventListener("click", e => {
  const day = e.target.closest(".day[data-i]");
  if (day && W) { sel = +day.dataset.i; weekRow("#nextRow", 8, 15); renderOutfit(); }
});
$("#todayBtn").onclick = () => { if (W) { sel = 7; weekRow("#nextRow", 8, 15); renderOutfit(); } };
$("#style").onchange = () => W && renderOutfit();
$("#comfort").onchange = () => { if (W) renderOutfit(); if (tPlace && $("#tResult").innerHTML) planTrip(); };

function dayTemp() {
  const d = W.daily;
  return sel === 7 ? W.current.apparent_temperature : (d.temperature_2m_max[sel] + d.temperature_2m_min[sel]) / 2;
}
function dayRain() {
  const d = W.daily;
  return sel === 7
    ? isRain(W.current.weather_code, d.precipitation_probability_max[7])
    : isRain(d.weather_code[sel], d.precipitation_probability_max[sel]);
}

function renderOutfit() {
  const eff = dayTemp() + comfort(), L = lvl(eff), style = $("#style").value;
  const [top, bot, shoe, extra] = OUT[style][L];
  $("#outDay").textContent = sel === 7 ? "· Today" : "· " + fmtDay(W.daily.time[sel]);
  $("#outfit").innerHTML =
    `<p class="muted" style="margin-bottom:12px">Feels like <b>${Math.round(eff)}°C</b> for you → <b>${NAMES[L]}</b> weather · ${style} style</p>
     <div class="grid4">${card("Top", top)}${card("Bottom", bot)}${card("Footwear", shoe)}${card("Extras", extra)}
     ${dayRain() ? card("Rain gear", "Raincoat or umbrella, waterproof shoes, quick-dry socks") : ""}</div>`;
  renderWardrobePick();
}

/* ---------- WARDROBE ---------- */
const WARM = { 1: "Very light", 2: "Light", 3: "Medium", 4: "Warm" };
const CATICON = { top: "👕", bottom: "👖", footwear: "👟", outerwear: "🧥", rainwear: "☔" };
const wIcon = it => { const e = ic(it.name); return e === "✨" ? CATICON[it.cat] : e; };

$("#wAdd").onclick = () => {
  const name = $("#wName").value.trim();
  if (!name) return;
  wardrobe.push({ name, cat: $("#wCat").value, w: +$("#wWarm").value });
  save("ww_wardrobe", wardrobe);
  $("#wName").value = "";
  renderWardrobeList(); renderWardrobePick();
};
$("#wName").addEventListener("keydown", e => { if (e.key === "Enter") $("#wAdd").click(); });
$("#shuffle").onclick = renderWardrobePick;

function renderWardrobeList() {
  $("#wList").innerHTML = wardrobe.length
    ? wardrobe.map((it, i) => `<div class="chip">${wIcon(it)} ${it.name} · ${it.cat} · ${WARM[it.w]} <button data-del="${i}">✕</button></div>`).join("")
    : `<p class="muted">No items yet. Add your clothes above.</p>`;
}
$("#wList").addEventListener("click", e => {
  const b = e.target.closest("[data-del]");
  if (!b) return;
  wardrobe.splice(+b.dataset.del, 1);
  save("ww_wardrobe", wardrobe);
  renderWardrobeList(); renderWardrobePick();
});

function renderWardrobePick() {
  let html;
  if (!W) html = `<p class="muted">Load a place's weather first.</p>`;
  else if (!wardrobe.length) html = `<p class="muted">Add your clothes in the My Wardrobe tab to get a personal outfit here.</p>`;
  else {
    const L = lvl(dayTemp() + comfort()), target = [1, 2, 3, 4, 4][L], picks = [];
    for (const c of ["top", "bottom", "footwear", "outerwear", "rainwear"]) {
      if (c === "outerwear" && L < 2) continue;
      if (c === "rainwear" && !dayRain()) continue;
      const list = wardrobe.filter(i => i.cat === c);
      if (!list.length) continue;
      const best = Math.min(...list.map(i => Math.abs(i.w - target)));
      const pool = list.filter(i => Math.abs(i.w - target) === best);
      picks.push([c, pool[Math.floor(Math.random() * pool.length)]]);
    }
    html = picks.length
      ? `<div class="grid4">${picks.map(([c, it]) => `<div class="card tilt"><small>${c}</small><div class="it"><i>${wIcon(it)}</i><span>${it.name}</span></div></div>`).join("")}</div>`
      : `<p class="muted">Add tops, bottoms and footwear to get a full outfit.</p>`;
  }
  $("#wpick").innerHTML = html;
  $("#wpickHome").innerHTML = html;
}

/* ---------- TRAVEL PACKING ---------- */
const goTravel = setupSearch($("#tSearch"), $("#tList"), p => { tPlace = p; });
$("#tGo").onclick = async () => {
  if (!tPlace || tPlace.label !== $("#tSearch").value) await goTravel();
  if (tPlace) planTrip();
};

async function planTrip() {
  const n = Math.max(1, Math.min(60, +$("#tDays").value || 3)), f = Math.min(n, 16);
  $("#tResult").innerHTML = `<p class="muted">Checking the weather…</p>`;
  let d;
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${tPlace.lat}&longitude=${tPlace.lon}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=${f}&timezone=auto`);
    d = (await r.json()).daily;
  } catch { $("#tResult").innerHTML = `<p class="muted">Could not load the forecast. Check your internet.</p>`; return; }

  const off = comfort();
  const mx = Math.max(...d.temperature_2m_max), mn = Math.min(...d.temperature_2m_min);
  const Lmax = lvl(mx + off), Lmin = lvl(mn + off);
  const rainDays = d.time.filter((_, i) => isRain(d.weather_code[i], d.precipitation_probability_max[i])).length;
  const snow = d.weather_code.some(isSnow);
  const style = $("#style").value;

  const L = [
    `${n > 7 ? 7 : n} tops (${Lmax <= 1 ? "breathable cotton or linen" : "tees or shirts"})`,
    `${Math.min(Math.ceil(n / 2), 5)} bottoms (${Lmax <= 1 ? "shorts or light trousers" : "jeans or chinos"})`,
    `${Math.min(n + 1, 10)} sets of innerwear and socks`,
    "1-2 sleepwear sets",
    "Comfortable walking sneakers"
  ];
  if (Lmax <= 1) L.push("Sandals or slides", "Sunscreen, sunglasses, cap, water bottle");
  if (Lmin === 2) L.push("1 light jacket or overshirt for evenings");
  if (Lmin === 3) L.push("Warm sweater or hoodie + jacket", "Closed shoes or boots");
  if (Lmin === 4) L.push("Heavy coat, 2 thermal sets, gloves, beanie, scarf, wool socks", "Warm boots");
  if (snow) L.push("Waterproof snow boots and waterproof gloves");
  if (rainDays) L.push(`Raincoat or poncho + compact umbrella (rain likely on ${rainDays} day${rainDays > 1 ? "s" : ""})`,
    "Waterproof or quick-dry shoes + spare socks", "Waterproof bag cover and zip bags for electronics");
  L.push("Phone charger, power bank, travel adapter", "Personal medicines, ID and travel documents");

  const checklist = L.flatMap(parts).map(p => `<label class="check"><input type="checkbox"><i>${ic(p)}</i><span>${p}</span></label>`).join("");

  $("#tResult").innerHTML =
    `<div class="glass pad tilt"><h3>📍 ${tPlace.label}</h3>
     <p class="muted">${n} days · ${Math.round(mn)}°C to ${Math.round(mx)}°C · ${rainDays} rainy day(s)${n > 16 ? " · forecast covers the first 16 days only" : ""}</p></div>
     <h2>🗓️ Day-by-day outfits (${style})</h2>
     <div class="row">${d.time.map((t, i) => {
       const o = OUT[style][lvl((d.temperature_2m_max[i] + d.temperature_2m_min[i]) / 2 + off)];
       return `<div class="day" style="flex-basis:190px"><b>${fmtDay(t)}</b><span>${wx(d.weather_code[i])[1]}</span>
         <strong>${Math.round(d.temperature_2m_max[i])}° / ${Math.round(d.temperature_2m_min[i])}°</strong>
         <small>${o[0]}, ${o[1]}</small></div>`;
     }).join("")}</div>
     <h2>🧳 Packing checklist</h2>${checklist}`;
}

/* ---------- 3D TILT ---------- */
document.addEventListener("mousemove", e => {
  const t = e.target.closest(".tilt");
  if (!t) return;
  const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  t.style.transform = `perspective(800px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateZ(8px)`;
});
document.addEventListener("mouseout", e => { const t = e.target.closest?.(".tilt"); if (t) t.style.transform = ""; });

/* ---------- START ---------- */
renderWardrobeList();
loadHome();
