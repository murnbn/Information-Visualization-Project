// Graph 2 — Relationship scatterplot (task 2: do richer or lower-fertility
// countries have higher women's participation?). One point per country in the
// selected year. Optional trajectory = the selected country's 1990–2023 path.

const SCATTER_X = {
  gdp_pc_ppp: {
    label: "GDP per capita, PPP (constant 2021 int. $, log scale)",
    short: "GDP per capita",
    scale: { type: "log", domain: [1000, 100000] },
    format: "$,.0f",
    axisFormat: "$~s",
  },
  fertility: {
    label: "Total fertility rate (births per woman)",
    short: "Fertility",
    scale: { type: "linear", domain: [0.5, 5] },
    format: ".2f",
    axisFormat: ".1f",
  },
};

// Warm pink theme: Mongolia = gold, selected = blood red, ink = deep wine.
const COLORS = { mongolia: "#b07a00", selected: "#b3122e", asia: "#6e4a57", context: "#e3c9d1", ink: "#3b1a26", nodata: "#f7eaee" };

function scatterSpec(rows, state) {
  const xf = state.scatterX;
  const X = SCATTER_X[xf];
  const sel = state.country;
  const yearRows = rows.filter(r => r.year === state.year && r[xf] !== null && r.female_lfp !== null);
  const path = rows.filter(r => r.iso3 === sel && r[xf] !== null && r.female_lfp !== null);
  const pathColor = sel === "MNG" ? COLORS.mongolia : COLORS.selected;

  const x = { field: xf, type: "quantitative", scale: X.scale,
              axis: { title: X.label, format: X.axisFormat, grid: true, gridOpacity: 0.4 } };
  const y = { field: "female_lfp", type: "quantitative", scale: { domain: [20, 80] },
              axis: { title: "Female labor-force participation (%)", grid: true, gridOpacity: 0.4 } };

  const layers = [];

  if (state.showTrajectory) {
    layers.push(
      {
        name: "overlay_traj_line",
        data: { values: path },
        mark: { type: "line", color: pathColor, strokeWidth: 1.6, strokeDash: [5, 3], opacity: 0.9 },
        encoding: { x, y, order: { field: "year" } },
      },
      {
        name: "overlay_traj_pts",
        data: { values: path },
        mark: { type: "circle", color: pathColor, size: 14, opacity: 0.7 },
        encoding: {
          x, y,
          tooltip: [{ field: "country" }, { field: "year" },
                    { field: xf, title: X.short, format: X.format },
                    { field: "female_lfp", title: "Female participation (%)", format: ".1f" }],
        },
      },
      {
        name: "overlay_traj_labels",
        data: { values: path.filter(r => r.year === 1990 || r.year === 2023) },
        mark: { type: "text", color: pathColor, fontWeight: "bold", fontSize: 11, dy: 14 },
        encoding: { x, y, text: { field: "year" } },
      },
    );
  }

  layers.push(
    {
      name: "points",
      data: { values: yearRows },
      mark: { type: "point", filled: false, cursor: "pointer", strokeWidth: 1.5 },
      encoding: {
        x, y,
        shape: { value: "circle" },
        size: { condition: { test: `datum.iso3 === '${sel}' || datum.iso3 === 'MNG'`, value: 260 }, value: 130 },
        fill: {
          condition: [
            { test: `datum.iso3 === '${sel}' && datum.iso3 !== 'MNG'`, value: COLORS.selected },
            { test: "datum.iso3 === 'MNG'", value: COLORS.mongolia },
            { test: "datum.region_group === 'Asia'", value: COLORS.asia },
          ],
          value: "white",
        },
        fillOpacity: { value: 1 },
        stroke: { condition: { test: `datum.iso3 === '${sel}'`, value: COLORS.ink }, value: "#6e4a57" },
        strokeWidth: { condition: { test: `datum.iso3 === '${sel}'`, value: 2.5 }, value: 1.2 },
        tooltip: [
          { field: "country", title: "Country" },
          { field: "year", title: "Year" },
          { field: xf, title: X.short, format: X.format },
          { field: "female_lfp", title: "Female participation (%)", format: ".1f" },
          { field: "region_group", title: "Group" },
        ],
      },
    },
    {
      // Only Mongolia and the selected country are labeled; hover names the rest.
      name: "overlay_labels",
      data: { values: yearRows.filter(r => r.iso3 === sel || r.iso3 === "MNG") },
      mark: { type: "text", align: "left", dx: 11, dy: -9, fontSize: 12, fontWeight: "bold", color: COLORS.ink },
      encoding: { x, y, text: { field: "country" } },
    },
  );

  return {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    width: "container",
    height: 330,
    layer: layers,
    config: { view: { stroke: null } },
  };
}

// Pearson correlation across the ten countries in one year (log GDP when GDP).
function scatterCorrelation(rows, state) {
  const xf = state.scatterX;
  const pts = rows.filter(r => r.year === state.year && r[xf] !== null && r.female_lfp !== null)
    .map(r => [xf === "gdp_pc_ppp" ? Math.log(r[xf]) : r[xf], r.female_lfp]);
  const n = pts.length;
  if (n < 3) return null;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n;
  const my = pts.reduce((s, p) => s + p[1], 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (const [a, b] of pts) { sxy += (a - mx) * (b - my); sxx += (a - mx) ** 2; syy += (b - my) ** 2; }
  return { r: sxy / Math.sqrt(sxx * syy), n };
}
