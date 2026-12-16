import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/host-grotesk";
import "@fontsource-variable/red-hat-mono";
import "./style.css";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = matchMedia("(max-width: 760px)");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- the film ---------- */
const DURATION = 571 / 24;
const HOLD = 0.93; // the last 7% of the scroll keeps the living room on screen
// Seconds of the joined film where each stage shows on screen, and where its stage button lands.
const BEATS = [0, 0.65, 4.9, 9.96, 12.25, 17.46, 22.4];
const LAND = [0, 2.6, 6.4, 11, 15.2, 18.6, DURATION];
// [second, day, levels, homes, built %]
const COUNT = [[0, 1, 0, 0, 0], [0.65, 12, 0, 0, 2], [4.9, 75, 0, 0, 14], [6, 110, 1, 0, 22], [9, 180, 2, 0, 35], [9.96, 215, 3, 0, 42], [12.25, 260, 3, 0, 50], [16, 400, 3, 8, 80], [17.46, 470, 3, 12, 100], [22.4, 540, 3, 12, 100]];
const STILLS = [
  "An empty block of dark earth with survey pegs and pink string under a big maple tree",
  "A fresh concrete slab with steel starter bars beside the maple",
  "Concrete columns under a concrete ceiling, one column in timber formwork",
  "The raw three-level concrete frame seen from the street",
  "The building half clad in travertine, red brick and timber fins while a welder works on the top level",
  "The finished building with glass balconies, warm lights and grasses",
  "The top floor living room with the balcony and maple on the left and a cream sofa on the right",
];
const PAN = ["40%", "45%", "62%", "68%", "68%", "68%", "71%"];
const SHORT = [2486, 2457, 2457, 2457, 2457, 2457, 2457];

const film = $(".film"), frame = $(".frame"), video = $("video"), canvas = $("canvas"), poster = $(".poster");
const heads = $$("h1 span"), lines = $$(".lines p"), stageButtons = $$(".stages button"), progress = $(".progress");
const find = $(".find"), cue = $(".cue"), header = $(".top");
const counters = Object.fromEntries($$("[data-c]").map((el) => [el.dataset.c, el]));
let time = 0, beat = 0;

const travel = () => film.offsetHeight - frame.offsetHeight;
const target = () => clamp(clamp(-film.getBoundingClientRect().top / travel()) / HOLD) * DURATION;

function setBeat(i) {
  if (i === beat) return;
  beat = i;
  heads.forEach((h, k) => { h.classList.toggle("on", k === i); lines[k].classList.toggle("on", k === i); });
  stageButtons.forEach((b, k) => (k === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
  find.classList.toggle("on", i === 6);
  find.tabIndex = i === 6 ? 0 : -1;
  frame.setAttribute("aria-label", STILLS[i]);
  frame.style.setProperty("--pos", PAN[i]); // where a phone's narrow crop looks at each stage
  if (reduced) {
    poster.srcset = `/img/still-${i + 1}-s.webp 1280w, /img/still-${i + 1}.webp ${SHORT[i]}w`;
    poster.src = `/img/still-${i + 1}.webp`;
  }
}

function count(t) {
  let k = 0;
  while (k < COUNT.length - 2 && t > COUNT[k + 1][0]) k++;
  const a = COUNT[k], b = COUNT[k + 1], f = clamp((t - a[0]) / (b[0] - a[0]));
  const at = (j) => a[j] + (b[j] - a[j]) * f;
  counters.day.textContent = String(Math.round(at(1))).padStart(3, "0");
  counters.levels.textContent = f === 1 ? b[2] : a[2];
  counters.homes.textContent = String(Math.floor(at(3))).padStart(2, "0");
  counters.built.textContent = Math.round(at(4));
}

/* earth thrown at the lens while the concrete spreads: a pure function of time, so scrubbing back reverses it */
const ctx = canvas.getContext("2d");
const BURST = [0.7, 2.35];
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clods = Array.from({ length: 520 }, () => ({ a: rnd() * Math.PI * 2, v: 0.2 + rnd() * 0.8, s: rnd() ** 2.2, c: ["#2a1a10", "#3d2717", "#5a3a22", "#7b5433"][(rnd() * 4) | 0], p: Array.from({ length: 6 }, () => 0.6 + rnd() * 0.8) }));
// one soft sprite per colour, so no per-frame canvas blur (slow on phones and missing in Safari)
const sprites = new Map();
function sprite(c, p) {
  const s = document.createElement("canvas"); s.width = s.height = 96;
  const g = s.getContext("2d");
  g.filter = "blur(4px)"; g.fillStyle = c; g.beginPath();
  p.forEach((r, k) => g.lineTo(48 + Math.cos(k * 1.047) * 24 * r, 48 + Math.sin(k * 1.047) * 24 * r));
  g.fill();
  return s;
}
let dirty = false;
function burst(t) {
  const x = (t - BURST[0]) / (BURST[1] - BURST[0]);
  if (x <= 0 || x >= 1) { if (dirty) { ctx.clearRect(0, 0, canvas.width, canvas.height); dirty = false; } return; }
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  ctx.clearRect(0, 0, w, h); dirty = true;
  const e = Math.sin(Math.PI * x) ** 0.7, big = Math.max(w, h);
  const haze = ctx.createRadialGradient(w * 0.5, h * 0.68, 0, w * 0.5, h * 0.68, big * 0.75);
  haze.addColorStop(0, `rgba(196,150,100,${0.97 * e})`);
  haze.addColorStop(0.45, `rgba(128,88,54,${0.86 * e})`);
  haze.addColorStop(1, `rgba(48,30,18,${0.35 * e})`);
  ctx.fillStyle = haze; ctx.fillRect(0, 0, w, h);
  clods.forEach((c, i) => {
    const d = (0.08 + x * 1.15) * c.v * big * 0.62, size = big * (0.005 + c.s * 0.045) * (0.5 + x);
    const px = w * 0.5 + Math.cos(c.a) * d, py = h * 0.7 + Math.sin(c.a) * d * 0.75 - e * c.v * h * 0.18;
    let s = sprites.get(i); if (!s) sprites.set(i, (s = sprite(c.c, c.p)));
    ctx.globalAlpha = e;
    ctx.setTransform(1, 0, 0, 1, px, py); ctx.rotate(c.a);
    ctx.drawImage(s, -size * 2.2, -size, size * 4.4, size * 2); // stretched along its flight
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  });
  ctx.globalAlpha = 1;
}

let asked = false;
function load() {
  if (asked || reduced) return;
  asked = true;
  video.src = phone.matches ? "/film/film-phone.mp4" : "/film/film.mp4";
  video.addEventListener("loadeddata", () => {
    video.classList.add("ready");
    video.play().then(() => video.pause()).catch(() => {}); // makes Safari paint seeks
  }, { once: true });
  video.load();
}
for (const type of ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"]) addEventListener(type, load, { once: true, passive: true });
addEventListener("load", () => setTimeout(load, 1200));

function tick() {
  requestAnimationFrame(tick);
  const goal = target();
  time += (goal - time) * (reduced ? 1 : 0.16);
  if (Math.abs(goal - time) < 0.004) time = goal;
  if (video.readyState >= 2 && !video.seeking && Math.abs(video.currentTime - time) > 0.01) video.currentTime = Math.min(time, DURATION - 0.02);
  setBeat(BEATS.findLastIndex((b) => time >= b - 0.01));
  count(time);
  progress.style.transform = `scaleX(${time / DURATION})`;
  cue.style.opacity = clamp(1 - time);
  if (!reduced) burst(time);
  header.classList.toggle("solid", film.getBoundingClientRect().bottom <= header.offsetHeight + 200);
}
tick();

stageButtons.forEach((b, i) => b.addEventListener("click", () => {
  load();
  const top = film.getBoundingClientRect().top + scrollY;
  scrollTo({ top: top + (LAND[i] / DURATION) * HOLD * travel() + (i ? 2 : 0), behavior: reduced ? "instant" : "smooth" });
}));

const menu = $(".menu");
const closeMenu = () => { header.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); };
menu.addEventListener("click", () => menu.setAttribute("aria-expanded", header.classList.toggle("open")));
header.addEventListener("click", (e) => e.target.closest("a") && closeMenu());
addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());

if (!reduced) {
  const seen = new IntersectionObserver((list) => list.forEach((e) => e.isIntersecting && (e.target.classList.remove("wait"), seen.unobserve(e.target))));
  $$("[data-reveal]").forEach((el) => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("wait"); seen.observe(el); } });
}

/* ---------- compare ---------- */
const compare = $(".compare");
$("input", compare).addEventListener("input", (e) => {
  compare.style.setProperty("--f", e.target.value / 100);
  compare.style.setProperty("--x", `calc(26px + (100% - 52px) * ${e.target.value / 100})`);
});

/* ---------- homes (all sample figures) ---------- */
// [number, bedrooms, bathrooms, m², price or null when reserved, aspect]
const HOMES = [
  ["G.01", 1, 1, 64, 689000, "West, onto the maple"], ["G.02", 2, 1, 82, null, "South, onto the path"], ["G.03", 2, 2, 91, 949000, "East, onto the lane"], ["G.04", 1, 1, 68, 719000, "North, onto the garden"],
  ["1.01", 2, 2, 88, 989000, "West, into the maple"], ["1.02", 1, 1, 66, 749000, "South, over the street"], ["1.03", 3, 2, 112, 1349000, "East and south, corner"], ["1.04", 2, 2, 94, null, "North, over the gardens"],
  ["2.01", 3, 2, 118, null, "West, in the maple's crown"], ["2.02", 2, 2, 96, 1189000, "South, over the rooftops"], ["2.03", 3, 2, 124, 1595000, "East and south, corner"], ["2.04", 3, 3, 148, 1895000, "West and north, corner"],
].map(([id, beds, baths, m2, price, aspect]) => ({ id, beds, baths, m2, price, aspect }));
const LEVEL = { 2: "Level 2", 1: "Level 1", G: "Ground" };
const money = (v) => "$" + v.toLocaleString("en-CA");
const brief = new Set();
const homes = $(".homes"), plate = $(".plate"), add = $(".add", plate);
let chosen = null;

function pickLevel(level) {
  $$(".levels button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.level === level));
  $$(".building polygon").forEach((p) => p.classList.toggle("on", p.dataset.level === level));
  homes.hidden = false;
  $("h3", homes).textContent = `${LEVEL[level]}, four homes`;
  $("tbody", homes).innerHTML = HOMES.filter((h) => h.id.startsWith(level)).map((h) => `<tr data-id="${h.id}">
    <td>${h.price ? `<button aria-label="Home ${h.id}, show floor plate">${h.id}</button>` : `<span class="no">${h.id}</span>`}</td>
    <td>${h.beds} bed, ${h.baths} bath</td><td class="area">${h.m2} m²</td>
    <td><span class="price">${h.price ? money(h.price) : "Reserved"}</span></td></tr>`).join("");
  if (chosen && !chosen.id.startsWith(level)) { chosen = null; plate.hidden = true; }
  else if (chosen) $(`tr[data-id="${chosen.id}"]`, homes).classList.add("on");
}
$$(".levels button, .building polygon").forEach((el) => el.addEventListener("click", () => pickLevel(el.dataset.level)));

function drawPlate(n) {
  const bays = [[20, 20, 160, 110], [220, 20, 160, 110], [220, 150, 160, 110], [20, 150, 160, 110]]; // .01 to .04 round the core
  const level = chosen.id[0];
  const svg = $("svg", plate);
  svg.setAttribute("aria-label", `Floor plate of ${LEVEL[level]} with home ${chosen.id} highlighted`);
  svg.innerHTML = bays.map(([x, y, w, h], i) => `<rect class="bay${i === n ? " on" : ""}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${i === 0 ? 24 : 2}"/><text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle">${level}.0${i + 1}</text>`).join("")
    + `<rect x="184" y="20" width="32" height="240"/><path d="M184 110h32M184 122h32M184 134h32M184 146h32M184 158h32"/>`;
}

$("tbody", homes).addEventListener("click", (e) => {
  const row = e.target.closest("tr");
  if (!row || !e.target.closest("button")) return;
  chosen = HOMES.find((h) => h.id === row.dataset.id);
  $$("tr", homes).forEach((r) => r.classList.toggle("on", r === row));
  plate.hidden = false;
  $("h3", plate).textContent = `Home ${chosen.id}`;
  const balcony = Math.round(chosen.m2 * 0.11);
  const bedrooms = chosen.beds * 12 + 2, baths = chosen.baths * 5;
  $("dl", plate).innerHTML = [["Internal", `${chosen.m2} m²`], ["Living and kitchen", `${chosen.m2 - bedrooms - baths} m²`], ["Bedrooms", `${bedrooms} m²`], ["Bathrooms", `${baths} m²`], ["Balcony or terrace", `${balcony} m²`], ["Aspect", chosen.aspect], ["Price guide (sample)", `CAD ${money(chosen.price)}`]]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  drawPlate(+chosen.id.slice(-1) - 1);
  syncAdd();
  plate.scrollIntoView({ block: "nearest" });
});

function syncAdd() {
  const has = chosen && brief.has(chosen.id);
  add.setAttribute("aria-pressed", !!has);
  add.textContent = has ? "Added to my brief" : "Add to my brief";
}
function syncChips() {
  $(".chips").innerHTML = [...brief].map((id) => `<li><button type="button" data-id="${id}" aria-label="Remove home ${id}">${id}<span aria-hidden="true">×</span></button></li>`).join("");
  $(".none").hidden = brief.size > 0;
  $(".saved").textContent = "";
  syncAdd();
}
add.addEventListener("click", () => { brief.has(chosen.id) ? brief.delete(chosen.id) : brief.add(chosen.id); syncChips(); });
$(".chips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { brief.delete(b.dataset.id); syncChips(); } });

/* ---------- gallery ---------- */
const track = $(".track"), slides = $$("figure", track);
let slide = 0;
const left = (i) => slides[i].offsetLeft - slides[0].offsetLeft;
function go(step) {
  slide = clamp(slide + step, 0, slides.length - 1);
  track.scrollTo({ left: left(slide), behavior: reduced ? "instant" : "smooth" });
  $(".count").textContent = slide + 1;
}
$(".prev").addEventListener("click", () => go(-1));
$(".next").addEventListener("click", () => go(1));
track.addEventListener("keydown", (e) => {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  e.preventDefault();
  go(e.key === "ArrowRight" ? 1 : -1);
});
track.addEventListener("scrollend", () => {
  const end = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
  const near = slides.reduce((best, _, i) => (Math.abs(left(i) - track.scrollLeft) < Math.abs(left(best) - track.scrollLeft) ? i : best), 0);
  if (!end) slide = near; else if (slide < near) slide = slides.length - 1;
  $(".count").textContent = slide + 1;
});

/* ---------- brief form: checked here, kept only in this page, sent nowhere ---------- */
const form = $("form");
const RULES = {
  beds: (v) => (v ? "" : "Choose how many bedrooms."),
  budget: (v) => (v ? "" : "Choose a budget."),
  timing: (v) => (v ? "" : "Choose when you hope to buy."),
  name: (v) => (v.trim() ? "" : "Write your name."),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Write an email address like name@example.com."),
};
function check(name) {
  const value = new FormData(form).get(name) ?? "";
  const message = RULES[name](value);
  $(`#e-${name}`).textContent = message;
  $$(`[name="${name}"]`, form).forEach((f) => { f.setAttribute("aria-invalid", !!message); f.setAttribute("aria-describedby", `e-${name}`); });
  return !message;
}
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const bad = Object.keys(RULES).filter((n) => !check(n));
  const saved = $(".saved");
  if (bad.length) { saved.textContent = ""; $(`[name="${bad[0]}"]`, form).focus(); return; }
  const d = new FormData(form);
  saved.textContent = `Brief saved for this visit: ${brief.size ? `homes ${[...brief].join(", ")}` : "no particular home yet"}, ${d.get("beds") === "any" ? "any number of" : d.get("beds")} bedrooms, ${d.get("budget")} CAD. This is a demo, so nothing was stored or sent.`;
});
form.addEventListener("input", (e) => {
  if (e.target.getAttribute("aria-invalid") === "true") check(e.target.name);
  $(".saved").textContent = "";
});
