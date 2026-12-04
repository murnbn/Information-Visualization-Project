// app.js — loads data, holds the shared state, and keeps the three views linked.
//
// Shared state (see proposal 4.5). Every view reads `country` and `year`;
// clicks in any view write them, then render() updates the other views.
const DEFAULT = { country: "MNG", year: 2023 };
const state = {
  country: DEFAULT.country,
  countryName: "Mongolia",
  year: DEFAULT.year,
  matrixMetric: "lfp_change_pp",
  scatterX: "gdp_pc_ppp",
  showTrajectory: false,
  lineMode: "female",
};

let DATA = [], EVENTS = [], META = null, ORDER = [];
const views = {};          // vega-embed results, one per chart
const $ = (id) => document.getElementById(id);

// Overlay layers (outlines, labels) are drawn on top of clickable marks.
// Make them non-interactive so clicks fall through to the mark underneath.
function patch(vgSpec) {
  const walk = (marks) => (marks || []).forEach((m) => {
    if (m.name && m.name.startsWith("overlay")) m.interactive = false;
    walk(m.marks);
  });
  walk(vgSpec.marks);
  return vgSpec;
}

async function embed(id, spec) {
  if (views[id]) views[id].finalize();
  views[id] = await vegaEmbed(`#${id}`, spec, { actions: false, renderer: "svg", patch });
  return views[id].view;
}

function setSelection({ country, year }, source) {
  if (country) {
    state.country = country;
    state.countryName = DATA.find((r) => r.iso3 === country).country;
  }
  if (year) state.year = year;
  render(source);
}

// ---------- rendering ----------
async function renderMatrix() {
  const view = await embed("matrix", matrixSpec(DATA, state, ORDER));
  view.addEventListener("click", (e, item) => {
    const d = item && item.datum;
    if (d && d.iso3 && d.year) setSelection({ country: d.iso3, year: d.year }, "matrix");
  });
}

async function renderScatter() {
  const view = await embed("scatter", scatterSpec(DATA, state));
  view.addEventListener("click", (e, item) => {
    const d = item && item.datum;
    if (d && d.iso3) setSelection({ country: d.iso3 }, "scatter");
  });
  const c = scatterCorrelation(DATA, state);
  const xName = SCATTER_X[state.scatterX].short + (state.scatterX === "gdp_pc_ppp" ? " (log)" : "");
  $("corr").textContent = c
    ? `In ${state.year}, across ${c.n} countries, r(${xName}, female participation) = ${c.r.toFixed(2)}.`
    : "";
}

async function renderMap() {
  const view = await embed("map", mapSpec(DATA, state, META.countries));
  view.addEventListener("click", (e, item) => {
    const d = item && item.datum;
    if (d && d.iso3) setSelection({ country: d.iso3 }, "map");
  });
}

let dragging = false;
async function renderLine() {
  const view = await embed("line", lineSpec(DATA, EVENTS, state));
  $("line-hint").textContent = state.lineMode === "female"
    ? "Blue = Mongolia, orange = selected country, gray = others. Click a line to select that country; drag across the chart to change the year. ▼ marks sourced events in Mongolia (hover for details)."
    : "Solid = women, dashed = men; shading = gender gap. Blue = Mongolia, orange = selected country. Drag across the chart to change the year.";

  // Clicking a line (or its end label) selects that country.
  view.addEventListener("click", (e, item) => {
    const d = item && item.datum;
    if (d && d.iso3 && d.iso3 !== state.country && !item.mark.name.startsWith("events")) {
      setSelection({ country: d.iso3 }, "line-click");
    }
  });

  lineView = view;
}

// Drag listeners live on the container (added once), so they survive re-renders.
let lineView = null;
function yearFromPointer(event) {
  const svg = $("line").querySelector("svg");
  if (!svg || !lineView) return null;
  const box = svg.getBoundingClientRect();
  const px = event.clientX - box.left - lineView.origin()[0];
  const yr = Math.round(lineView.scale("x").invert(px));
  return Math.max(1990, Math.min(2023, yr));
}
function dragTo(event) {
  const yr = yearFromPointer(event);
  if (yr && yr !== state.year) {
    lineView.signal("selYear", yr).runAsync();
    setSelection({ year: yr }, "line-drag");
  }
}
$("line").addEventListener("pointerdown", (e) => { dragging = true; dragTo(e); });
$("line").addEventListener("pointermove", (e) => { if (dragging) dragTo(e); });
window.addEventListener("pointerup", () => { dragging = false; });

function renderSummary() {
  const r = DATA.find((d) => d.iso3 === state.country && d.year === state.year);
  const sameYear = DATA.filter((d) => d.year === state.year && d.female_lfp !== null)
    .sort((a, b) => b.female_lfp - a.female_lfp);
  const rank = sameYear.findIndex((d) => d.iso3 === state.country) + 1;
  const fmt = (v, f) => (v === null || v === undefined ? "n/a" : f(v));
  const sign = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1);
  $("summary").innerHTML =
    `<strong>${r.country}, ${r.year}:</strong> female participation <strong>${fmt(r.female_lfp, (v) => v.toFixed(1) + "%")}</strong>` +
    ` · rank <strong>${rank} of ${sameYear.length}</strong>` +
    ` · change since 1990 <strong>${fmt(r.lfp_change_pp, (v) => sign(v) + " pp")}</strong>` +
    ` · gender gap ${fmt(r.gender_gap_pp, (v) => v.toFixed(1) + " pp")}` +
    ` · GDP per capita ${fmt(r.gdp_pc_ppp, (v) => "$" + Math.round(v).toLocaleString("en-US"))}` +
    ` · fertility ${fmt(r.fertility, (v) => v.toFixed(2))}` +
    ` · GDP growth ${fmt(r.gdp_growth, (v) => sign(v) + "%")}`;
}

function syncControls() {
  $("country-select").value = state.country;
  $("year-slider").value = state.year;
  $("year-value").textContent = state.year;
}

// `source` tells render() which view started the change, so a chart being
// dragged is not rebuilt under the pointer.
function render(source) {
  syncControls();
  renderSummary();
  const jobs = [renderMatrix(), renderScatter(), renderMap()];
  if (source === "line-drag") {
    // The line chart already moved its rule via the selYear signal.
  } else {
    jobs.push(renderLine());
  }
  return Promise.all(jobs).catch(showError);
}

function showError(err) {
  console.error(err);
  $("summary").innerHTML = `<span class="error">Something went wrong while drawing the charts: ${err.message}</span>`;
}

// ---------- controls ----------
function wireControls() {
  const select = $("country-select");
  for (const c of META.countries) {
    const opt = document.createElement("option");
    opt.value = c.iso3; opt.textContent = c.country;
    select.appendChild(opt);
  }
  select.addEventListener("change", () => setSelection({ country: select.value }, "dropdown"));
  $("year-slider").addEventListener("input", (e) => setSelection({ year: +e.target.value }, "slider"));
  $("reset").addEventListener("click", () => setSelection(DEFAULT, "reset"));

  $("matrix-metric").addEventListener("change", (e) => { state.matrixMetric = e.target.value; Promise.all([renderMatrix(), renderMap()]).catch(showError); });
  document.querySelectorAll("input[name=scatter-x]").forEach((el) =>
    el.addEventListener("change", (e) => { state.scatterX = e.target.value; renderScatter().catch(showError); }));
  $("trajectory").addEventListener("change", (e) => { state.showTrajectory = e.target.checked; renderScatter().catch(showError); });
  document.querySelectorAll("input[name=line-mode]").forEach((el) =>
    el.addEventListener("change", (e) => { state.lineMode = e.target.value; renderLine().catch(showError); }));
}

function writeNotes() {
  const ok = META.indicators.filter((i) => i.status === "ok");
  const updated = ok.length ? ok[0].source_updated : "n/a";
  const missing = ok.reduce((s, i) => s + i.missing, 0);
  $("coverage").textContent =
    `${META.countries.length} countries × ${META.years[1] - META.years[0] + 1} years (${META.years[0]}–${META.years[1]}), ` +
    `${DATA.length} country-year rows. ${ok.length} of ${META.indicators.length} indicators loaded ` +
    `(World Bank update ${updated}); ${missing} missing values across them. Missing values stay empty, never zero.`;
  $("event-sources").innerHTML = EVENTS
    .map((e) => `<a href="${e.url}">${e.year} ${e.label}</a> (${e.source})`).join("; ");
}

// ---------- start ----------
async function main() {
  try {
    const [hist, events, meta] = await Promise.all(
      ["data/history.json", "data/events.json", "data/metadata.json"].map((p) =>
        fetch(p).then((r) => { if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json(); })));
    DATA = hist; EVENTS = events; META = meta;
    ORDER = META.countries.map((c) => c.country);
    wireControls();
    writeNotes();
    await render("init");
  } catch (err) {
    showError(err);
  }
}
main();
