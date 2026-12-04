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

let DATA = [], EVENTS = [], META = null, ORDER = [], CONTEXT = [];
const views = {};
// Shared Vega-Lite styling for the warm pink theme.
const THEME = {
  background: "transparent",
  font: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
  axis: { labelColor: "#5a3442", titleColor: "#4a2232", gridColor: "#f3dde4", domainColor: "#dcb7c3", tickColor: "#dcb7c3" },
  legend: { labelColor: "#5a3442", titleColor: "#4a2232" },
  text: { color: "#3b1a26" },
};          // vega-embed results, one per chart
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
  views[id] = await vegaEmbed(`#${id}`, spec, { actions: false, renderer: "svg", patch, config: THEME });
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
    ? "Gold = Mongolia, red = selected country, pale pink = others. Click a line to select that country; drag across the chart to change the year. ▼ marks sourced events in Mongolia (hover for details)."
    : "Solid = women, dashed = men; shading = gender gap. Gold = Mongolia, red = selected country. Drag across the chart to change the year.";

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

// ---------- explanation panel (under the matrix) ----------
const ORIGIN = {
  init: "Default view", reset: "Reset", matrix: "You clicked the matrix", map: "You clicked the map",
  scatter: "You clicked the scatterplot", "line-click": "You clicked the line chart",
  "line-drag": "You dragged the line chart", dropdown: "You chose from the country menu",
  keyboard: "You used the arrow keys", tour: "Guided tour example",
};
const ordinal = (n) => n + (["th", "st", "nd", "rd"][((n % 100) - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
const pct = (v) => v.toFixed(1) + "%";
const pp = (v) => (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v).toFixed(1) + " pp";
const get = (iso, yr) => DATA.find((d) => d.iso3 === iso && d.year === yr);
function rankOf(iso, yr) {
  const list = DATA.filter((d) => d.year === yr && d.female_lfp !== null).sort((a, b) => b.female_lfp - a.female_lfp);
  return { rank: list.findIndex((d) => d.iso3 === iso) + 1, n: list.length };
}
function rankPhrase(iso, yr) {
  const { rank, n } = rankOf(iso, yr);
  if (rank === 1) return `the <strong>highest of the ${n} countries</strong> (ranked 1st out of ${n})`;
  if (rank === n) return `the <strong>lowest of the ${n} countries</strong> (ranked ${n}th out of ${n})`;
  return `<strong>ranked ${ordinal(rank)} out of ${n} countries</strong>`;
}
function growthPhrase(g) {
  if (g === null) return "";
  if (g < 0) return `the economy <strong>shrank by ${Math.abs(g).toFixed(1)}%</strong> that year (a recession)`;
  if (g < 2) return `the economy grew slowly (${g.toFixed(1)}%) that year`;
  if (g < 5) return `the economy grew steadily (${g.toFixed(1)}%) that year`;
  return `the economy <strong>grew fast (${g.toFixed(1)}%)</strong> that year`;
}
function trendPhrase(r) {
  const prev = get(r.iso3, r.year - 5);
  if (!prev) return "";
  const d = r.female_lfp - prev.female_lfp;
  const word = Math.abs(d) < 1 ? "stayed roughly flat" : d > 0 ? "rose" : "fell";
  return ` Over the previous five years (since ${prev.year}) it ${word} (${pp(d)}).`;
}

function renderExplain(source) {
  const r = get(state.country, state.year);
  const isMng = r.iso3 === "MNG";
  const women = Math.round(r.female_lfp / 10);
  const box = $("explain");
  box.classList.toggle("is-mongolia", isMng);
  $("explain-origin").textContent = ORIGIN[source] || "Selection";
  $("explain-title").innerHTML = `${r.country}, ${r.year}${isMng ? ' <span class="mng-text">★ default country</span>' : ""}`;

  const first = get(r.iso3, 1990);
  const changeText = r.year === 1990
    ? "This is the first year in our data, so it is the starting point for every “change since 1990”."
    : `Compared with 1990 (${pct(first.female_lfp)}), that is a change of <strong>${pp(r.lfp_change_pp)}</strong>.${trendPhrase(r)}`;

  const gapText = r.male_lfp === null ? "No data on men for this year." :
    `${pct(r.male_lfp)} of men were in the labor force, so the <strong>gender gap was ${r.gender_gap_pp.toFixed(1)} pp</strong>: ` +
    `out of every 100 men about ${Math.round(r.male_lfp)} were working or job-seeking, compared with about ${Math.round(r.female_lfp)} out of every 100 women.`;

  const mng = get("MNG", r.year);
  const incomeRatio = !isMng && r.gdp_pc_ppp && mng.gdp_pc_ppp ? r.gdp_pc_ppp / mng.gdp_pc_ppp : null;
  const econText = r.gdp_pc_ppp === null ? "No income data for this year." :
    `Average income was <strong>$${Math.round(r.gdp_pc_ppp).toLocaleString("en-US")}</strong> per person ` +
    `(GDP per capita, adjusted for price differences, in 2021 dollars)` +
    (incomeRatio ? `, ${incomeRatio >= 1.05 ? "about " + incomeRatio.toFixed(1) + "× Mongolia's" : incomeRatio > 0.95 ? "about the same as Mongolia's" : "about " + Math.round(incomeRatio * 100) + "% of Mongolia's"}` : "") +
    (r.gdp_growth !== null ? `, and ${growthPhrase(r.gdp_growth)}.` : ".");

  const famText = r.fertility === null ? "No fertility data for this year." :
    `Women had <strong>${r.fertility.toFixed(1)} children</strong> on average. ` +
    (r.fertility >= 2.1
      ? "That is above the 2.1 “replacement level” at which a population keeps its size without migration."
      : "That is below the 2.1 “replacement level” at which a population keeps its size without migration.");

  const ctx = CONTEXT.filter((c) => c.iso3 === r.iso3 && r.year >= c.from && r.year <= c.to);
  const ctxHtml = ctx.length
    ? ctx.map((c) => `<p>${c.text}</p><a href="${c.url}" target="_blank" rel="noopener">Source: ${c.source}</a>`).join("")
    : (() => {
        const periods = CONTEXT.filter((c) => c.iso3 === r.iso3)
          .map((c) => `<strong>${c.from === c.to ? c.from : c.from + "–" + c.to}</strong>`);
        return `<p>Our sources do not record a specific event for ${r.country} in ${r.year}, so the numbers above ` +
          `describe a gradual trend.` + (periods.length ? ` For ${r.country}, try ${periods.join(" or ")} to read what was happening then.` : "") + `</p>`;
      })();

  const cmp = isMng ? "" : (() => {
    const mr = rankOf("MNG", r.year);
    const diff = r.female_lfp - mng.female_lfp;
    return `<p class="compare"><span class="mng-text">★ Mongolia</span> the same year: ${pct(mng.female_lfp)} ` +
      `(ranked ${ordinal(mr.rank)} out of ${mr.n}), so ${r.country} was ${Math.abs(diff).toFixed(1)} percentage points ` +
      `${diff >= 0 ? "higher" : "lower"}.</p>`;
  })();

  $("explain-body").innerHTML = `
    <p><span class="big">${pct(r.female_lfp)}</span> of women aged 15+ in ${r.country} were working or looking for work
      in ${r.year}, roughly <strong>${women} in 10 women</strong>. That was ${rankPhrase(r.iso3, r.year)}.</p>
    <div class="explain-grid">
      <div><h4>Change over time</h4><p>${changeText}</p></div>
      <div><h4>Women vs. men</h4><p>${gapText}</p></div>
      <div><h4>Economy</h4><p>${econText}</p></div>
      <div><h4>Family size</h4><p>${famText}</p></div>
    </div>
    <div class="context"><h4 style="margin:0">What was happening in ${r.country} at the time</h4>${ctxHtml}</div>
    ${cmp}
    <p class="note"><strong>pp (percentage points)</strong> = the plain difference between two percentages, e.g. 50% → 55% is +5 pp.
      These figures show what happened alongside each other; they do not prove one caused the other.</p>`;

  if (source !== "init") { box.classList.remove("pop"); void box.offsetWidth; box.classList.add("pop"); }
  $("selected-chip").innerHTML = `Selected: <strong>${r.country}, ${r.year}</strong> · explained on the right →`;
}

function syncControls() {
  $("country-select").value = state.country;
}

// `source` tells render() which view started the change, so a chart being
// dragged is not rebuilt under the pointer.
function render(source) {
  syncControls();
  renderExplain(source);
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
  $("explain-body").innerHTML = `<span class="error">Something went wrong while drawing the charts: ${err.message}</span>`;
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
  // Keyboard year control: with the matrix focused, ← → move one year.
  $("matrix").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const yr = Math.max(1990, Math.min(2023, state.year + (e.key === "ArrowRight" ? 1 : -1)));
    if (yr !== state.year) setSelection({ year: yr }, "keyboard");
  });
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
    const [hist, events, meta, context] = await Promise.all(
      ["data/history.json", "data/events.json", "data/metadata.json", "data/context.json"].map((p) =>
        fetch(p).then((r) => { if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json(); })));
    DATA = hist; EVENTS = events; META = meta; CONTEXT = context;
    ORDER = META.countries.map((c) => c.country);
    wireControls();
    writeNotes();
    await render("init");
  } catch (err) {
    showError(err);
  }
}
main();
