# Women, Work and Development: Mongolia and Nine Countries, 1990–2023

**Team:** Amina (ee2234), Murun (te2137) · Information Visualization, Fall 2026
**Live site:** https://murnbn.github.io/Information-Visualization-Project/ (after GitHub Pages is enabled)

## Research question

How do economic development and fertility relate to changes in women's labor-force participation
from 1990 to 2023? Mongolia is the central case, compared with China, Japan, South Korea, India,
Indonesia, Sweden, Germany, the United States and Australia. The dashboard shows associations,
not causes.

## Opening page, guided tour and definitions

The site opens with an introduction that states the title, the research question and why it matters. Readers can
**enter the dashboard** directly or **start the guided tour**, a 10-step walkthrough that highlights each control and
chart in turn, sets example selections (e.g. China's 1990–2023 trajectory) and explains what each view is for. The tour
can be restarted from the **Guided tour** button and navigated with the arrow keys (Esc closes it). A **Definitions** tab
on the left edge slides in a panel explaining every term (participation, pp, gender gap, PPP, fertility, log scale…).

## The four linked views

| View | Task | Interaction |
| --- | --- | --- |
| **1. Country × year matrix** | Which countries changed most since 1990, and when? | Metric menu (level, change since 1990, gender gap). Click a cell to select that country and year. |
| **2. Relationship scatterplot** | Do richer or lower-fertility countries have higher women's participation? | x-axis toggle (GDP per capita, log / fertility). Trajectory toggle draws the selected country's 1990–2023 path. Click a point to select it. A caption reports the Pearson r across the ten countries for the selected year. |
| **3. Line chart** | How did Mongolia change compared with another country, and has the gender gap narrowed? | Mongolia is always gold, the selected country blood red. Toggle women only / women vs. men (gap shaded). Click a line to select it; drag across the chart to change the year. ▼ markers show sourced Mongolia events. |
| **4. World map** (geomap, complex-layout requirement) | Where are the study countries, and how do they compare in the selected year? | Colored by the same metric and year as the matrix; study countries have a dark border. Click a country to select it. |

**Linking:** every view reads and writes the same `selectedCountry` and `selectedYear`. The country
dropdown and reset button (Mongolia, 2023) give keyboard access to the same state; with the matrix focused, the
← → arrow keys change the year.
An explanation panel in a sticky right-hand sidebar (it stays in view while you scroll and scrolls on its own) pops up after every selection: it says which view the selection came from and explains the values in plain language (rank out of 10 countries, what a percentage point means, the gender gap per 100 men and women, income compared with Mongolia, fertility compared with the 2.1 replacement level) and adds sourced historical context for that country and period. Mongolia, the default country, is gold in every view. The site uses a warm baby-pink theme with wine, blood-red and plum accents. A "What the data show" panel states the main findings. A summary line shows the selected country's value, rank, change since 1990, gender gap, GDP per
capita, fertility and GDP growth for the selected year.

## Project structure

```
index.html            page layout, controls, definitions, sources
styles.css            layout and styling
app.js                loads data, holds shared state, links the views, writes the explanation panel
tour.js               opening page, guided tour and definitions drawer
charts/matrixSpec.js  Vega-Lite spec for the matrix
charts/scatterSpec.js Vega-Lite spec for the scatterplot + trajectory, correlation helper
charts/lineSpec.js    Vega-Lite spec for the line chart + event markers
charts/mapSpec.js     Vega-Lite spec for the world map (geoshape)
lib/                  Vega 5.33.1, Vega-Lite 5.23.0, Vega-Embed 6.29.0 (BSD-3-Clause), bundled so the site works offline
prepare_data.py       builds data/*.json from the World Bank zips in raw/
raw/                  the five World Bank CSV downloads (zipped, as downloaded)
data/history.json     340 country-year rows, 5 indicators + derived fields
data/metadata.json    country order and coverage report
data/events.json      sourced Mongolia events (line chart markers)
data/context.json     sourced historical context per country and period (explanation panel)
data/countries-110m.json  Natural Earth 1:110m boundaries (TopoJSON, from world-atlas)
data/README.md        sources, processing steps, inspection results, limitations
docs/proposal.pdf     submitted proposal
```

## Run it

```bash
pip install -r requirements.txt
python prepare_data.py          # only needed if raw/ changes
python -m http.server 8000      # then open http://localhost:8000
```

Opening `index.html` directly from the file system will not work, because browsers block
`fetch()` of local JSON files; use the local server above.

## Deploy to GitHub Pages

Repository **Settings → Pages → Build and deployment → Source: Deploy from a branch →
Branch: `main`, folder `/ (root)`**. The site is static (no backend), so the page is live within a
minute or two at the URL above. Check it in a private window to make sure it opens without signing in.

## Data

World Bank World Development Indicators (update 2026-11-11): female and male labor-force
participation (SL.TLF.CACT.FE.ZS, SL.TLF.CACT.MA.ZS), GDP per capita PPP (NY.GDP.PCAP.PP.KD),
fertility (SP.DYN.TFRT.IN) and GDP growth (NY.GDP.MKTP.KD.ZG). All five are complete for the ten
countries in 1990–2023. See [`data/README.md`](data/README.md) for details and limitations.

## Team responsibilities

Amina led data preparation, the matrix and the map; Murun led the scatterplot and line chart. Both worked on
the linked state in `app.js`, historical research, testing, deployment, the report and the presentation.

## AI assistance

We used Claude (Anthropic) to draft `prepare_data.py`, the three Vega-Lite specifications, the
event wiring in `app.js`, and the CSS. The team chose the countries, indicators, encodings and
interactions; inspected the raw data; checked exported values against the World Bank site; selected
and verified the historical event sources; and tested every interaction. Both members can explain
every file.

## Credits

Data: World Bank WDI (CC BY 4.0). Event sources are listed in `data/events.json`.
Boundaries: [Natural Earth](https://www.naturalearthdata.com/) 1:110m (public domain) via [world-atlas](https://github.com/topojson/world-atlas) (ISC).
Libraries: [Vega](https://vega.github.io/vega/), [Vega-Lite](https://vega.github.io/vega-lite/) and
[Vega-Embed](https://github.com/vega/vega-embed), BSD-3-Clause.
