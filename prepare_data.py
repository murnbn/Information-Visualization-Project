"""Prepare World Bank WDI data for the dashboard.

Usage:
    python prepare_data.py            # reads raw/*.zip or raw/*.csv, writes data/*.json

Put each World Bank download (the "Download -> CSV" zip from
data.worldbank.org/indicator/<CODE>) in the raw/ folder. The script finds each
indicator by its code in the file name, so file names can stay as downloaded.
Indicators that are not in raw/ yet are exported as null and reported, so the
site still runs while data is being collected.
"""

import io
import json
import zipfile
from datetime import date
from pathlib import Path

import pandas as pd

RAW = Path("raw")
OUT = Path("data")

YEARS = list(range(1990, 2024))  # 1990-2023 inclusive = 34 years

COUNTRIES = {  # ISO3: (name, group, ISO numeric for the map join, label lon/lat); Mongolia first = matrix row order
    "MNG": ("Mongolia", "Asia", "496", 103.8, 46.9),
    "CHN": ("China", "Asia", "156", 103.0, 34.0),
    "JPN": ("Japan", "Asia", "392", 138.5, 36.5),
    "KOR": ("South Korea", "Asia", "410", 127.9, 36.4),
    "IND": ("India", "Asia", "356", 79.0, 22.5),
    "IDN": ("Indonesia", "Asia", "360", 117.0, -2.5),
    "SWE": ("Sweden", "Benchmark", "752", 16.0, 62.5),
    "DEU": ("Germany", "Benchmark", "276", 10.4, 51.1),
    "USA": ("United States", "Benchmark", "840", -98.5, 39.5),
    "AUS": ("Australia", "Benchmark", "036", 134.0, -25.0),
}

INDICATORS = {  # WDI code -> (field name, valid range for validation)
    "SL.TLF.CACT.FE.ZS": ("female_lfp", (0, 100)),
    "SL.TLF.CACT.MA.ZS": ("male_lfp", (0, 100)),
    "NY.GDP.PCAP.PP.KD": ("gdp_pc_ppp", (100, 300_000)),
    "SP.DYN.TFRT.IN": ("fertility", (0.5, 10)),
    "NY.GDP.MKTP.KD.ZG": ("gdp_growth", (-60, 60)),
}


def find_source(code):
    """Return (dataframe, last_updated) for an indicator code, or (None, None)."""
    for path in sorted(RAW.glob("*")):
        if code not in path.name:
            continue
        if path.suffix == ".zip":
            with zipfile.ZipFile(path) as z:
                name = next(n for n in z.namelist()
                            if n.startswith("API_") and n.endswith(".csv"))
                text = z.read(name).decode("utf-8-sig")
        elif path.suffix == ".csv":
            text = path.read_text(encoding="utf-8-sig")
        else:
            continue
        # The WDI CSV has 4 metadata lines; line 3 holds the last-updated date.
        updated = text.splitlines()[2].split(",")[1].strip('"')
        df = pd.read_csv(io.StringIO(text), skiprows=4)
        return df, updated
    return None, None


def load_indicator(code, field, valid):
    df, updated = find_source(code)
    if df is None:
        print(f"  MISSING  {code:20s} -> {field} (add its zip to raw/)")
        return None, {"code": code, "field": field, "status": "missing"}

    df = df[df["Country Code"].isin(COUNTRIES)]
    long = df.melt(id_vars=["Country Code"], value_vars=[str(y) for y in YEARS],
                   var_name="year", value_name=field)
    long = long.rename(columns={"Country Code": "iso3"})
    long["year"] = long["year"].astype(int)

    # Validation
    assert set(long["iso3"]) == set(COUNTRIES), f"{code}: country missing"
    assert not long.duplicated(["iso3", "year"]).any(), f"{code}: duplicate keys"
    lo, hi = valid
    bad = long[(long[field] < lo) | (long[field] > hi)]
    assert bad.empty, f"{code}: values out of range\n{bad}"

    n_missing = int(long[field].isna().sum())
    missing_by_country = (long[long[field].isna()].groupby("iso3")["year"]
                          .apply(lambda s: f"{s.min()}-{s.max()}" if len(s) > 1 else str(s.min()))
                          .to_dict())
    print(f"  OK       {code:20s} -> {field:11s} rows={len(long)} missing={n_missing} "
          f"range={long[field].min():.2f}-{long[field].max():.2f} updated={updated}")
    meta = {"code": code, "field": field, "status": "ok", "rows": len(long),
            "missing": n_missing, "missing_by_country": missing_by_country,
            "min": round(float(long[field].min()), 3),
            "max": round(float(long[field].max()), 3), "source_updated": updated}
    return long, meta


def main():
    print("Reading indicators from raw/:")
    base = pd.DataFrame([(iso, y) for iso in COUNTRIES for y in YEARS],
                        columns=["iso3", "year"])
    meta = []
    for code, (field, valid) in INDICATORS.items():
        part, m = load_indicator(code, field, valid)
        meta.append(m)
        if part is None:
            base[field] = None
        else:
            base = base.merge(part, on=["iso3", "year"], how="left")

    base.insert(1, "country", base["iso3"].map(lambda c: COUNTRIES[c][0]))
    base.insert(2, "region_group", base["iso3"].map(lambda c: COUNTRIES[c][1]))
    base.insert(3, "iso_num", base["iso3"].map(lambda c: COUNTRIES[c][2]))

    # Derived fields: computed only when every input exists (else null).
    base["gender_gap_pp"] = base["male_lfp"] - base["female_lfp"]
    first = base[base["year"] == 1990].set_index("iso3")
    base["lfp_change_pp"] = base["female_lfp"] - base["iso3"].map(first["female_lfp"])
    base["gdp_index"] = 100 * base["gdp_pc_ppp"] / base["iso3"].map(first["gdp_pc_ppp"])

    assert len(base) == len(COUNTRIES) * len(YEARS) == 340
    assert not base.duplicated(["iso3", "year"]).any()

    num = base.select_dtypes("number").columns.drop(["year"])
    base[num] = base[num].astype(float).round(3)
    records = json.loads(base.to_json(orient="records"))  # NaN -> null, never 0

    OUT.mkdir(exist_ok=True)
    (OUT / "history.json").write_text(json.dumps(records, indent=1))
    (OUT / "metadata.json").write_text(json.dumps({
        "generated": date.today().isoformat(),
        "years": [YEARS[0], YEARS[-1]],
        "countries": [{"iso3": k, "country": v[0], "region_group": v[1],
                       "iso_num": v[2], "lon": v[3], "lat": v[4]}
                      for k, v in COUNTRIES.items()],
        "indicators": meta,
    }, indent=1))
    print(f"Wrote {OUT/'history.json'} ({len(records)} rows) and {OUT/'metadata.json'}")


if __name__ == "__main__":
    main()
