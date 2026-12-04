// Graph 1 — Country × year matrix (task 1: which countries changed most, and when?)
// One rect per country-year. Colour shows the metric chosen in the menu.

const MATRIX_METRICS = {
  female_lfp: {
    label: "Female participation (%)",
    range: ["#fdeaf0", "#f4a9bf", "#de5f86", "#a3214b", "#5c0b26"], domain: [20, 35, 50, 65, 80], format: ".1f", unit: "%",
  },
  lfp_change_pp: {
    label: "Change in female participation since 1990 (pp)",
    range: ["#8a0a1f", "#e0707f", "#fbf1f3", "#c19ad3", "#5e2a85"], domain: [-15, -7.5, 0, 7.5, 15], format: "+.1f", unit: " pp",
  },
  gender_gap_pp: {
    label: "Gender gap: male − female participation (pp)",
    range: ["#f8eef8", "#e2bfe0", "#b97ab8", "#7f3b80", "#45144a"], domain: [0, 12.5, 25, 37.5, 50], format: ".1f", unit: " pp",
  },
};

function matrixSpec(rows, state, countryOrder) {
  const m = MATRIX_METRICS[state.matrixMetric];
  const field = state.matrixMetric;
  const sel = state.country, yr = state.year;

  return {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    width: "container",
    height: 430,
    data: { values: rows },
    transform: [
      { calculate: `datum['${field}']`, as: "value" },
      { calculate: "datum.year - 0.5", as: "x0" },
      { calculate: "datum.year + 0.5", as: "x1" },
    ],
    encoding: {
      y: {
        field: "country", type: "nominal", sort: countryOrder, title: null,
        scale: { paddingInner: 0.22, paddingOuter: 0.1 },
        axis: {
          labelFontSize: 13, labelPadding: 10, labelLimit: 220,
          labelExpr: "datum.value === 'Mongolia' ? '★ Mongolia (default)' : datum.value",
          labelColor: { condition: { test: "datum.value === 'Mongolia'", value: COLORS.mongolia }, value: COLORS.ink },
          labelFontWeight: { condition: { test: `datum.value === '${state.countryName}' || datum.value === 'Mongolia'`, value: "bold" }, value: "normal" },
        },
      },
    },
    layer: [
      {
        name: "cells",
        mark: { type: "rect", cursor: "pointer", invalid: null },
        encoding: {
          x: { field: "x0", type: "quantitative", scale: { domain: [1989.5, 2023.5], nice: false, zero: false },
               axis: { title: null, values: [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2023], format: "d", grid: false, labelFontSize: 11 } },
          x2: { field: "x1" },
          color: {
            condition: { test: "datum.value === null", value: COLORS.nodata },
            field: "value", type: "quantitative",
            scale: { range: m.range, domain: m.domain, clamp: true },
            legend: { title: m.label, orient: "bottom", gradientLength: 260, titleLimit: 400, direction: "horizontal" },
          },
          tooltip: [
            { field: "country", title: "Country" },
            { field: "year", title: "Year" },
            { field: "value", title: m.label, format: m.format },
          ],
        },
      },
      {
        // Outline of the selected year (column)
        name: "overlay_year",
        data: { values: [{ x0: yr - 0.5, x1: yr + 0.5 }] },
        mark: { type: "rect", fill: null, stroke: COLORS.ink, strokeWidth: 1.5, strokeDash: [4, 3] },
        encoding: { x: { field: "x0", type: "quantitative" }, x2: { field: "x1" }, y: null },
      },
      {
        // Mongolia (default, reference country): always outlined in green
        name: "overlay_mongolia",
        data: { values: [{ country: "Mongolia", x0: 1989.5, x1: 2023.5 }] },
        mark: { type: "rect", fill: null, stroke: COLORS.mongolia, strokeWidth: 4 },
        encoding: { x: { field: "x0", type: "quantitative" }, x2: { field: "x1" } },
      },
      {
        // Outline of the selected country (row)
        name: "overlay_row",
        data: { values: state.country === "MNG" ? [] : [{ country: state.countryName, x0: 1989.5, x1: 2023.5 }] },
        mark: { type: "rect", fill: null, stroke: COLORS.selected, strokeWidth: 2.5, strokeDash: [] },
        encoding: { x: { field: "x0", type: "quantitative" }, x2: { field: "x1" } },
      },
    ],
    config: { view: { stroke: null }, axis: { domain: false, ticks: false } },
  };
}
