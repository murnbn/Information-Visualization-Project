// Graph 4 — World map (geomap; complex-layout requirement). Where are the ten
// study countries, and how does the matrix metric compare across them in the
// selected year? Colour uses the same metric and scale as the matrix, so the
// metric menu and year control update both views together.

function mapSpec(rows, state, countries) {
  const m = MATRIX_METRICS[state.matrixMetric];
  const field = state.matrixMetric;
  const yearRows = rows.filter(r => r.year === state.year).map(r => ({
    iso_num: r.iso_num, iso3: r.iso3, country: r.country, year: r.year, value: r[field],
  }));
  const selNum = countries.find(c => c.iso3 === state.country).iso_num;
  const labels = countries.filter(c => c.iso3 === state.country || c.iso3 === "MNG");
  const geo = { url: "data/countries-110m.json", format: { type: "topojson", feature: "countries" } };

  return {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    width: "container",
    height: 300,
    projection: { type: "equalEarth" },
    layer: [
      {
        name: "countries",
        data: geo,
        transform: [
          { filter: "datum.id !== '010'" }, // drop Antarctica
          { lookup: "id", from: { data: { values: yearRows }, key: "iso_num", fields: ["iso3", "country", "year", "value"] } },
        ],
        mark: { type: "geoshape", stroke: "#fff", strokeWidth: 0.4, invalid: null, cursor: "pointer" },
        encoding: {
          color: {
            condition: { test: "!isValid(datum.iso3)", value: "#efefef" },
            field: "value", type: "quantitative",
            scale: Object.assign({ scheme: m.scheme, domain: m.domain, clamp: true },
                                 m.domainMid !== undefined ? { domainMid: m.domainMid } : {}),
            legend: { title: `${m.label}, ${state.year}`, orient: "bottom", gradientLength: 220, titleLimit: 400, direction: "horizontal" },
          },
          stroke: { condition: { test: "isValid(datum.iso3)", value: "#444" }, value: "#fff" },
          strokeWidth: { condition: { test: "isValid(datum.iso3)", value: 0.9 }, value: 0.4 },
          tooltip: [
            { field: "country", title: "Country" },
            { field: "year", title: "Year" },
            { field: "value", title: m.label, format: m.format },
          ],
        },
      },
      {
        name: "overlay_mongolia",
        data: geo,
        transform: [{ filter: "datum.id === '496'" }],
        mark: { type: "geoshape", fill: null, stroke: COLORS.mongolia, strokeWidth: 2 },
      },
      {
        name: "overlay_selected",
        data: geo,
        transform: [{ filter: `datum.id === '${selNum}' && datum.id !== '496'` }],
        mark: { type: "geoshape", fill: null, stroke: "#111", strokeWidth: 2.2 },
      },
      {
        name: "overlay_labels",
        data: { values: labels },
        mark: { type: "text", fontWeight: "bold", fontSize: 11, dy: -12, stroke: "white", strokeWidth: 3, strokeOpacity: 0.85 },
        encoding: { longitude: { field: "lon", type: "quantitative" }, latitude: { field: "lat", type: "quantitative" },
                    text: { field: "country" } },
      },
      {
        name: "overlay_labels_ink",
        data: { values: labels },
        mark: { type: "text", fontWeight: "bold", fontSize: 11, dy: -12, color: "#111" },
        encoding: { longitude: { field: "lon", type: "quantitative" }, latitude: { field: "lat", type: "quantitative" },
                    text: { field: "country" } },
      },
    ],
    config: { view: { stroke: null } },
  };
}
