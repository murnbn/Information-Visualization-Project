// Graph 3 — Line chart (task 3: how did Mongolia change compared with another
// country, and has the gender gap narrowed?). Mongolia is always the blue
// reference line; the selected country is orange; others are gray context.
// The dashed vertical rule marks the selected year (param `selYear`), which
// app.js moves while the user drags across the chart.

// End-of-line labels: nudge apart so no two sit closer than `gap` points.
function spreadLabels(items, gap = 3.6) {
  const sorted = [...items].sort((a, b) => a.v - b.v);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].v - sorted[i - 1].v < gap) sorted[i].v = sorted[i - 1].v + gap;
  }
  return sorted;
}

function lineSpec(rows, events, state) {
  const sel = state.country;
  const focus = sel === "MNG" ? ["MNG"] : ["MNG", sel];
  const focusRows = rows.filter(r => focus.includes(r.iso3));
  const names = focus.map(c => rows.find(r => r.iso3 === c).country);
  const colorScale = { domain: names, range: [COLORS.mongolia, COLORS.selected].slice(0, names.length) };

  const x = { field: "year", type: "quantitative", scale: { domain: [1990, 2023], nice: false },
              axis: { title: null, format: "d", values: [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2023], grid: false } };
  const yAxis = { title: "Labor-force participation (%)", grid: true, gridOpacity: 0.4 };
  const y = (field) => ({ field, type: "quantitative", scale: { domain: [0, 100] }, axis: yAxis });
  const tip = [
    { field: "country", title: "Country" }, { field: "year", title: "Year" },
    { field: "female_lfp", title: "Female (%)", format: ".1f" },
    { field: "male_lfp", title: "Male (%)", format: ".1f" },
    { field: "gender_gap_pp", title: "Gap (pp)", format: ".1f" },
  ];

  const layers = [];

  if (state.lineMode === "female") {
    layers.push({
      name: "context",
      data: { values: rows.filter(r => !focus.includes(r.iso3)) },
      mark: { type: "line", strokeWidth: 1.2, color: COLORS.context, cursor: "pointer" },
      encoding: { x, y: y("female_lfp"), detail: { field: "iso3" },
                  tooltip: [{ field: "country", title: "Country (click to select)" }] },
    });
    layers.push({
      name: "focus",
      data: { values: focusRows },
      mark: { type: "line", strokeWidth: 3, cursor: "pointer" },
      encoding: { x, y: y("female_lfp"), color: { field: "country", type: "nominal", scale: colorScale, legend: null } },
    });
    const ends = spreadLabels(focusRows.filter(r => r.year === 2023 && r.female_lfp !== null)
      .map(r => ({ country: r.country, year: 2023, v: r.female_lfp,
                   label: `${r.country} ${r.female_lfp.toFixed(1)}%` })));
    layers.push({
      name: "overlay_end",
      data: { values: ends },
      mark: { type: "text", align: "left", dx: 6, fontWeight: "bold", fontSize: 11 },
      encoding: {
        x, y: { field: "v", type: "quantitative", scale: { domain: [0, 100] } },
        color: { field: "country", type: "nominal", scale: colorScale, legend: null },
        text: { field: "label" },
      },
    });
  } else {
    // Female vs male for Mongolia and the selected country; shading = gender gap.
    layers.push({
      name: "overlay_gap",
      data: { values: focusRows },
      mark: { type: "area", opacity: 0.13 },
      encoding: { x, y: y("female_lfp"), y2: { field: "male_lfp" },
                  color: { field: "country", type: "nominal", scale: colorScale, legend: null } },
    });
    for (const [field, dash] of [["female_lfp", [1, 0]], ["male_lfp", [6, 4]]]) {
      layers.push({
        name: `focus_${field}`,
        data: { values: focusRows },
        mark: { type: "line", strokeWidth: 2.6, strokeDash: dash },
        encoding: { x, y: y(field), color: { field: "country", type: "nominal", scale: colorScale, legend: null } },
      });
    }
    const ends = spreadLabels(focusRows.filter(r => r.year === 2023).flatMap(r => [
      { country: r.country, year: 2023, v: r.female_lfp, label: `${r.country}, women ${r.female_lfp.toFixed(1)}%` },
      { country: r.country, year: 2023, v: r.male_lfp, label: `${r.country}, men ${r.male_lfp.toFixed(1)}%` },
    ]).filter(d => d.v !== null));
    layers.push({
      name: "overlay_end",
      data: { values: ends },
      mark: { type: "text", align: "left", dx: 6, fontSize: 10.5, fontWeight: "bold" },
      encoding: { x, y: { field: "v", type: "quantitative", scale: { domain: [0, 100] } }, text: { field: "label" },
                  color: { field: "country", type: "nominal", scale: colorScale, legend: null } },
    });
  }

  // Invisible points on the emphasized lines carry the tooltips.
  layers.push({
    name: "overlay_tips",
    data: { values: focusRows },
    mark: { type: "circle", size: 60, opacity: 0 },
    encoding: { x, y: y("female_lfp"), tooltip: tip },
  });

  // Mongolia event markers (sourced in data/events.json).
  layers.push(
    {
      name: "events",
      data: { values: events },
      mark: { type: "point", shape: "triangle-down", filled: true, size: 90, color: "#8c5a6a", y: { expr: "height - 6" } },
      encoding: { x, tooltip: [{ field: "label", title: "Mongolia" }, { field: "year", title: "Year" },
                               { field: "description", title: "What happened" }, { field: "source", title: "Source" }] },
    },
    {
      name: "overlay_event_labels",
      data: { values: events },
      transform: [{ calculate: "datum.year === 2019 ? -24 : -12", as: "dy" }],
      mark: { type: "text", fontSize: 10, color: "#8c5a6a", y: { expr: "height - 6" } },
      encoding: { x, text: { field: "label" }, yOffset: { field: "dy", type: "quantitative", scale: null } },
    },
  );

  // Selected-year rule (moves with `selYear`, no re-render needed).
  layers.push(
    {
      name: "overlay_rule",
      data: { values: [{}] },
      mark: { type: "rule", strokeDash: [4, 3], color: COLORS.ink, strokeWidth: 1.4 },
      encoding: { x: { datum: { expr: "selYear" }, type: "quantitative" } },
    },
    {
      name: "overlay_rule_label",
      data: { values: [{}] },
      mark: { type: "text", text: { expr: "selYear + ' (drag)'" }, align: "left", dx: 4, y: 8, fontSize: 11 },
      encoding: { x: { datum: { expr: "selYear" }, type: "quantitative" } },
    },
  );

  return {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    width: "container",
    height: 330,
    padding: { right: 150, left: 5, top: 5, bottom: 5 },
    params: [{ name: "selYear", value: state.year }],
    layer: layers,
    config: { view: { stroke: null } },
  };
}
