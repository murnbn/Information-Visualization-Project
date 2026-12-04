# Data documentation

All values come from the World Bank **World Development Indicators** (WDI), downloaded as CSV
("Download → CSV" on each indicator page) with source update date **2026-11-11**, and processed by
`prepare_data.py` on 2026-12-04.

## Indicators

| Field | WDI code | Rows | Missing | Range |
| --- | --- | --- | --- | --- |
| female_lfp | `SL.TLF.CACT.FE.ZS` | 340 | 0 | 25.998 – 73.09 |
| male_lfp | `SL.TLF.CACT.MA.ZS` | 340 | 0 | 63.191 – 85.112 |
| gdp_pc_ppp | `NY.GDP.PCAP.PP.KD` | 340 | 0 | 1666.814 – 74351.672 |
| fertility | `SP.DYN.TFRT.IN` | 340 | 0 | 0.721 – 4.5 |
| gdp_growth | `NY.GDP.MKTP.KD.ZG` | 340 | 0 | -13.127 – 17.291 |

Sources: [female LFP](https://data.worldbank.org/indicator/SL.TLF.CACT.FE.ZS),
[male LFP](https://data.worldbank.org/indicator/SL.TLF.CACT.MA.ZS),
[GDP per capita, PPP](https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.KD),
[fertility](https://data.worldbank.org/indicator/SP.DYN.TFRT.IN),
[GDP growth](https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG). WDI data are licensed CC BY 4.0.

## Scope

10 countries (MNG, CHN, JPN, KOR, IND, IDN, SWE, DEU, USA, AUS) × 34 years (1990–2023) = 340
country-year rows. `region_group` is our own grouping: six Asian countries and four other
high-income benchmarks.

## Files

| File | Contents |
| --- | --- |
| `history.json` | 340 rows: `iso3`, `country`, `region_group`, `year`, the five indicators, and derived fields |
| `metadata.json` | Country list and order, indicator coverage from the last run |
| `countries-110m.json` | Natural Earth 1:110m country boundaries (public domain), TopoJSON from the world-atlas package; joined to the data by ISO numeric code (`iso_num`) |
| `context.json` | Short, sourced descriptions of what was happening in each country in specific periods (e.g. the 1997 Asian financial crisis, Germany's 2007 Elterngeld reform); shown in the explanation panel. Every entry has a source URL. |
| `events.json` | Sourced Mongolia events shown as markers on the line chart (written by hand; each has a source URL) |

## Processing (`prepare_data.py`)

1. Read each zip in `raw/`, matching the indicator code in the file name.
2. Keep the ten ISO3 codes and 1990–2023; reshape year columns to long rows.
3. Validate: all ten countries present, unique `(iso3, year)`, values within a plausible range.
4. Merge on `(iso3, year)`. Missing values stay `null`, never zero or interpolated.
5. Derive `gender_gap_pp = male_lfp − female_lfp`, `lfp_change_pp = female_lfp(t) − female_lfp(1990)`,
   `gdp_index = 100 × gdp_pc_ppp(t) / gdp_pc_ppp(1990)`, only when both inputs exist.

## Inspection results

All five indicators are complete for the ten countries in 1990–2023 (0 missing values).
Spot checks against the World Bank site: Mongolia female LFP 51.433% (1990), 53.202% (2010), 52.467% (2023);
China 73.090%, 63.672%, 60.216%; Japan 50.062%, 48.340%, 54.847%.

## Limitations

- Participation values are ILO modeled estimates; the 1990s rely more on imputation and values are revised between releases.
- Mongolia's jump from 51.7% (2018) to 57.9% (2019) and fall back by 2021 likely reflects a change in survey data.
- Participation includes the unemployed and says nothing about pay, hours or job quality.
- GDP per capita is an average, not individual income; fertility does not measure childcare or unpaid work.
- National averages hide differences by age, education and urban/rural area; ten purposive countries are not representative.
