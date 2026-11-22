# Information Visualization Project — File Documentation

**Project:** Women and Work: Mongolia Compared with Nine Countries, 1990–2023

**Team:** Amina (ee2234), Murun (te2137)

**GitHub:** https://github.com/murnbn/Information-Visualization-Project

## 1. Project Overview

This project will develop an interactive dashboard to explore women's labor-force participation in Mongolia and nine comparison countries from 1990 to 2023.

The dashboard will contain three linked visualizations:

1. **Geographic Map:** Shows women's labor-force participation across the ten countries in 2023.
2. **Ranked Bar Chart:** Compares countries' 2023 participation rates and identifies Mongolia's ranking.
3. **Historical Line Chart:** Shows changes from 1990 to 2023, comparing Mongolia with another selected country.

Users can select a country using the map, bar chart, or dropdown. All visualizations will update to reflect that selection.

---

## 2. Root Files

### `index.html` — Main Dashboard Structure

**Purpose:** Defines the webpage structure and provides containers for the visualizations.

**What it should contain:**

- Project title and introduction.
- Short explanation of the research question.
- Country-selection dropdown (default: Mongolia).
- Reset button to restore Mongolia as the selected country.
- Summary information for the selected country:
  - 2023 participation rate.
  - Rank among the ten selected countries.
  - Percentage-point change since 1990.
- Three chart containers:
  - `#map-chart`
  - `#bar-chart`
  - `#line-chart`
- Explanation of the female labor-force participation indicator.
- Data limitations and source citations.
- References to `styles.css`, `app.js`, and the Vega/Vega-Lite libraries.

**Connections:** `app.js` will read and update HTML elements and render the charts inside their containers.

### `styles.css` — Dashboard Design and Styling

**Purpose:** Controls the visual appearance and layout of the entire webpage.

**What it should contain:**

- Typography, background colors, and text styles.
- Dashboard layout using CSS Grid or Flexbox.
- Chart container sizes, padding, and spacing.
- Responsive layout for desktop and smaller screens.
- Styling for dropdowns, buttons, titles, and summary statistics.
- Accessible focus indicators and adequate text contrast.
- Consistent spacing and visual hierarchy.

**Design goal:** Create a clean, readable dashboard with the map and ranked bars near each other and the historical line chart below them.

**Connections:** Used by `index.html` and all chart containers.

### `app.js` — Main Application and Interaction Controller

**Purpose:** Coordinates the entire dashboard and manages interactions between views.

**What it should contain:**

1. **Data loading**
   - Load `history.json`.
   - Load `snapshot.json`.
   - Load `countries.geojson`.
   - Check that the files load successfully.

2. **Application state**
   - Store the currently selected country using its ISO3 code.
   - Initial selection: `"MNG"` (Mongolia).

3. **Visualization initialization**
   - Create the map using `mapSpec.js`.
   - Create the ranked bar chart using `barSpec.js`.
   - Create the historical line chart using `lineSpec.js`.

4. **Linked interaction handling**
   - Receive country selections from the map.
   - Receive selections from the bar chart.
   - Update selection when the dropdown changes.
   - Synchronize highlighting across the views.
   - Update the historical comparison.
   - Update the selected-country summary.

5. **Reset behavior**
   - Reset selection to Mongolia.
   - Update all three charts and the dropdown.

6. **Error handling**
   - Display an understandable message if data cannot load or a chart cannot render.

**Connections:** Imports the three chart specifications, loads files from `data/`, and updates elements defined in `index.html`.

### `mapSpec.js` — Geographic Map Visualization

**Purpose:** Defines the Vega-Lite geographic map for women's labor-force participation in 2023.

**What it should contain:**

- Vega-Lite map specification.
- Natural Earth country geometry.
- A connection between the geographic features and World Bank values using ISO3 country codes.
- Geographic projection and map dimensions.
- Choropleth color encoding:
  - Light-to-dark sequential colors for participation rates.
  - Neutral gray for countries outside the study sample.
  - Separate handling for missing data.
- Dark outline and label for the selected country.
- Tooltips displaying country name and 2023 participation rate.
- Country selection interaction.

**Data used:** `snapshot.json` and `countries.geojson`.

**Expected behavior:** Clicking Japan on the map sends `"JPN"` to the application controller, highlighting Japan in the map and bar chart and updating the historical comparison.

### `barSpec.js` — Ranked Bar Chart

**Purpose:** Shows quantitative comparisons among the ten countries in 2023.

**What it should contain:**

- Vega-Lite horizontal bar chart specification.
- Countries sorted from highest to lowest participation rate.
- Country names on the vertical axis.
- Participation rates on the horizontal axis.
- A shared 0–100% scale.
- Numeric value labels.
- Visual distinction between Asian countries and selected comparator countries.
- Highlighting for the selected country.
- Tooltips displaying country name, rate, and rank.
- Click interaction to select a country.

**Data used:** `snapshot.json`.

**Expected behavior:** Selecting a bar changes the selected country across the dashboard without hiding the other nine countries.

### `lineSpec.js` — Historical Trend Visualization

**Purpose:** Shows how women's labor-force participation has changed from 1990 to 2023.

**What it should contain:**

- Vega-Lite line chart specification.
- Year on the horizontal axis.
- Female labor-force participation (%) on the vertical axis.
- Fixed 0–100% vertical scale to support consistent comparison.
- Mongolia as a consistently highlighted reference line.
- A second highlighted line for the selected country when the selection is not Mongolia.
- Other countries displayed as thin, low-opacity gray lines.
- Tooltips with country name, year, and participation rate.
- Labels identifying highlighted lines.
- Missing observations handled as gaps rather than zeros.

**Data used:** `history.json`.

**Expected behavior:** When Japan is selected, the chart highlights Mongolia and Japan, while the other eight countries remain visible in the background.

---

## 3. Data Preparation Files

### `prepare_data.py` — Data Processing Script

**Purpose:** Prepares the World Bank dataset for the visualizations.

**What it should contain:**

1. **Read input data**
   - Read the World Bank CSV or ZIP export for indicator `SL.TLF.CACT.FE.ZS`.
   - Use the chosen, documented source release.

2. **Filter countries**
   - Mongolia (MNG)
   - China (CHN)
   - Japan (JPN)
   - South Korea (KOR)
   - India (IND)
   - Indonesia (IDN)
   - Sweden (SWE)
   - Germany (DEU)
   - United States (USA)
   - Australia (AUS)

3. **Filter years**
   - Keep 1990–2023.

4. **Transform data**
   - Convert wide-format year columns into long-format records.
   - Standardize country codes and names.
   - Add the project's country-group classifications.

5. **Calculate derived values**
   - 2023 participation rate.
   - 1990 participation rate.
   - Change in percentage points.
   - Rank among the selected countries in 2023.

6. **Validate data**
   - Check duplicate country-year combinations.
   - Verify numeric values are between 0 and 100.
   - Check missing values.
   - Verify 340 observations (10 countries × 34 years) for the selected dataset.
   - Preserve missing values as `null`, never zero.

7. **Export data**
   - Generate `data/history.json`.
   - Generate `data/snapshot.json`.

**Important:** This script is run locally during preparation. It does not run inside the GitHub Pages website.

### `requirements.txt` — Python Dependencies

**Purpose:** Lists the Python libraries needed to run the data preparation script.

**Expected contents:**

- `pandas` — reading, filtering, reshaping, and validating data.
- `requests` — downloading data if the script retrieves World Bank data directly.

Only include libraries actually used by `prepare_data.py`. Prefer recording tested versions to make the processing reproducible.

---

## 4. Data Folder

### `data/history.json` — Annual Historical Data

**Purpose:** Stores women's labor-force participation rates for every study country from 1990 to 2023.

**Expected size:** 340 country-year records.

**Expected fields:**

| Field          | Type           | Meaning                  |
| -------------- | -------------- | ------------------------ |
| `iso3`         | String         | Country ISO3 code        |
| `country`      | String         | Country name             |
| `region_group` | String         | Project comparison group |
| `year`         | Integer        | Observation year         |
| `female_lfp`   | Number or null | Participation rate (%)   |

**Used by:** `lineSpec.js`.

**Example interpretation:** One record represents Mongolia's modeled female labor-force participation rate in one particular year.

### `data/snapshot.json` — 2023 Country Comparison

**Purpose:** Stores one summary record per country for the 2023 comparison.

**Expected size:** 10 records.

**Expected fields:**

| Field          | Type            | Meaning                               |
| -------------- | --------------- | ------------------------------------- |
| `iso3`         | String          | Country code                          |
| `country`      | String          | Country name                          |
| `region_group` | String          | Comparison group                      |
| `female_lfp`   | Number or null  | 2023 participation rate               |
| `rank_2023`    | Integer or null | Rank among ten countries              |
| `lfp_1990`     | Number or null  | 1990 participation rate               |
| `change_pp`    | Number or null  | 2023 minus 1990, in percentage points |

**Used by:** `mapSpec.js`, `barSpec.js`, and the summary information in `app.js`.

**Important:** Rank and change values should be derived from the dataset rather than manually entered.

### `data/countries.geojson` — Geographic Boundaries

**Purpose:** Provides the country shapes used to render the world map.

**Data source:** Natural Earth, 1:110m Admin 0 Countries.

**Expected contents:**

- GeoJSON `FeatureCollection`.
- Polygon or MultiPolygon geometry for each country.
- Country identification fields, including an ISO3-compatible code.
- Geographic coordinates for map rendering.

**Used by:** `mapSpec.js`.

**Important:** Confirm that the ISO3 country identifiers can be joined to `snapshot.json`. For example, the geographic feature corresponding to Mongolia must match `"MNG"`.

The remaining countries of the world can appear in neutral gray to provide geographic context.

### `data/README.md` — Dataset Documentation

**Purpose:** Records where the data came from, how it was processed, and its limitations.

**What it should contain:**

- World Bank indicator name and code.
- Original dataset URL.
- Download and source-update dates.
- Natural Earth dataset URL and license.
- Countries and years included.
- Data field definitions.
- Number of observations.
- Missing-value inspection results.
- Preprocessing and ranking calculations.
- Country-code joining procedure.
- Data limitations and potential biases.

**Important limitations:**

- Labor-force participation includes employed people and people seeking work.
- Participation is not the same as employment.
- The modeled estimates may be revised.
- The indicator does not describe wages, working hours, or job quality.
- National averages conceal differences within countries.
- Ten purposively selected countries are not a representative global sample.

---

## 5. Documentation and Repository Files

### `docs/proposal.pdf` — Official Project Proposal

**Purpose:** Stores the final proposal submitted for the Information Visualization course.

**Expected contents:**

- 4.1 Basic information and overview.
- 4.2 Data and preparation.
- 4.3 Usage scenario and tasks.
- 4.4 Visualization design and annotated sketches.
- 4.5 Implementation design.
- 4.6 AI and team responsibilities.
- 4.7 Team responsibilities and schedule.

**Requirements:** No more than three pages, including diagrams and sketches.

This file is a documentation artifact and is not loaded by the website.

### `README.md` — Main Repository Documentation

**Purpose:** Explains the project to teammates, instructors, and anyone viewing the GitHub repository.

**What it should contain:**

- Project title and team members.
- Research question and motivation.
- Explanation of all three visualizations.
- Data sources and coverage.
- Project folder structure.
- Technologies used: Vega-Lite, Vega-Embed, HTML, CSS, JavaScript, and Python.
- Instructions to prepare the data.
- Instructions to run the website locally.
- Link to the GitHub Pages deployment.
- Division of team responsibilities.
- Summary of AI assistance and how the team verified it.
- Credits for external libraries and data.

**Important:** Update this file as implementation progresses so it accurately reflects the completed project.

### `.gitignore` — Git Exclusion Rules

**Purpose:** Prevents unnecessary, temporary, or sensitive files from being committed to GitHub.

**What it should exclude:**

- Python cache directories (`__pycache__/`).
- Python virtual environments (`.venv/`).
- Operating-system files (`.DS_Store`).
- Editor-specific temporary files.
- Temporary logs and generated caches.
- Local environment files containing credentials or secrets.

**What it should NOT exclude:**

- `index.html`, `styles.css`, and JavaScript files.
- `prepare_data.py` and `requirements.txt`.
- `history.json`, `snapshot.json`, and `countries.geojson`.
- Project documentation and the final proposal.

The data files must remain available in the public repository so GitHub Pages can load them.

---

## 6. Data and Interaction Flow

### Data preparation

World Bank CSV → `prepare_data.py` → `history.json` + `snapshot.json`

Natural Earth GeoJSON → `countries.geojson`

### Dashboard initialization

1. `index.html` loads the page and JavaScript application.
2. `app.js` loads the three data files.
3. `app.js` sets the initial selection to `"MNG"`.
4. `mapSpec.js` generates the geographic map.
5. `barSpec.js` generates the ranked country comparison.
6. `lineSpec.js` generates the historical trend visualization.
7. Vega-Embed renders the three visualizations into their HTML containers.

### Example linked interaction: selecting Japan

1. The user clicks Japan on the map.
2. The map selection sends `"JPN"` to `app.js`.
3. `app.js` updates `selectedCountry` to `"JPN"`.
4. The dropdown changes to Japan.
5. The map highlights Japan.
6. The bar chart highlights Japan's bar.
7. The line chart highlights both Japan and Mongolia.
8. The summary information updates to Japan's statistics.

Clicking Reset restores Mongolia as the selected country.

---

## 7. Team Responsibilities

| Component                                | Lead  |
| ---------------------------------------- | ----- |
| Data preparation and validation          | Amina |
| Geographic map                           | Amina |
| Ranked bar chart                         | Murun |
| Historical line chart                    | Murun |
| Main application and linked interactions | Both  |
| HTML/CSS integration                     | Both  |
| Testing and debugging                    | Both  |
| Documentation, report, presentation      | Both  |

Each member should understand the shared data structures, application state, and interactions even when another member leads the implementation.

## 8. Development Checklist

- [ ] Create and organize all project files.
- [ ] Inspect and document the World Bank dataset.
- [ ] Implement `prepare_data.py`.
- [ ] Generate and validate both JSON data files.
- [ ] Prepare and validate the GeoJSON map data.
- [ ] Build the basic HTML dashboard layout.
- [ ] Add dashboard styling.
- [ ] Implement the geographic map.
- [ ] Implement the ranked bar chart.
- [ ] Implement the historical line chart.
- [ ] Connect country selection across the three views.
- [ ] Add dropdown, reset, and selected-country summary.
- [ ] Test missing data, keyboard accessibility, and responsive layout.
- [ ] Deploy to GitHub Pages.
- [ ] Update documentation and prepare the final presentation.

**Project goal:** Deliver a clear, accessible, interactive visualization that allows users to understand Mongolia's position in 2023 and compare its historical female labor-force participation with selected countries from 1990 to 2023.
