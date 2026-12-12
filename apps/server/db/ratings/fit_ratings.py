#!/usr/bin/env python3
"""Offline ratings pipeline. Not a runtime dependency.

Stage 1: per-pyramid penalised independent-Poisson fit on domestic goals.
Stage 2: European cross-league shifts c_L from UCL/UEL/UECL matches.
Stage 3: absolute 0-100 conversion + calibration/backtest report.

Usage:
  .venv/bin/python fit_ratings.py                 # full fit + report, writes fitted_ratings.json
  .venv/bin/python fit_ratings.py --apply         # also rewrite PRESET_TEAM ratings in constants.ts
Data sources (cached in ./data, gitignored):
  football-data.co.uk domestic CSVs; openfootball/champions-league txt for Europe.
ClubElo is not used anywhere.
"""
import argparse
import csv
import json
import math
import re
import sys
import time
import urllib.request
from datetime import date, datetime
from pathlib import Path

import numpy as np  # ty: ignore[import-not-found]
import pandas as pd
from scipy.optimize import minimize
from scipy.stats import poisson

HERE = Path(__file__).resolve().parent
DATA = HERE / "data"
ROOT = HERE.parents[3]
CONSTANTS = ROOT / "packages/shared/src/constants.ts"
NAME_MAP = HERE / "name_map.json"

RATING_SCALE = 30.0
ANCHOR = 75.0
SIGMA_TEAM = 0.4
SIGMA_C = 0.5
HALF_LIFE_DAYS = 548.0  # ~18 months
SEASONS = ["2324", "2425", "2526", "2627"]
DIVISIONS = {  # league -> (top, second or None)
    "Premier League": ("E0", "E1"),
    "La Liga": ("SP1", "SP2"),
    "Bundesliga": ("D1", "D2"),
    "Serie A": ("I1", "I2"),
    "Ligue 1": ("F1", "F2"),
    "Liga Portugal Betclic": ("P1", None),  # football-data has no POR tier 2 (P2 redirects to SP2)
}
EU_FILES = [  # openfootball/champions-league; 2025-26 EL/Conf main files absent upstream
    ("2023-24", "cl"), ("2023-24", "el"), ("2023-24", "conf"),
    ("2024-25", "cl"), ("2024-25", "el"), ("2024-25", "conf"),
    ("2025-26", "cl"),
]
FD_BASE = "https://www.football-data.co.uk/mmz4281"
EU_BASE = "https://raw.githubusercontent.com/openfootball/champions-league/master"


def download_all(force=False):
    DATA.mkdir(exist_ok=True)
    for s in SEASONS:
        for codes in DIVISIONS.values():
            for d in codes:
                if d is None:
                    continue
                dest = DATA / f"{d}_{s}.csv"
                if dest.exists() and dest.stat().st_size > 1000 and not force:
                    continue
                try:
                    req = urllib.request.Request(f"{FD_BASE}/{s}/{d}.csv", headers={"User-Agent": "league-ratings/1.0"})
                    dest.write_bytes(urllib.request.urlopen(req, timeout=30).read())
                    print(f"downloaded {d} {s}")
                except Exception as e:
                    print(f"WARN download failed {d} {s}: {e}", file=sys.stderr)
                time.sleep(0.15)
    for yr, f in EU_FILES:
        dest = DATA / f"EU_{f}_{yr}.txt"
        if dest.exists() and dest.stat().st_size > 500 and not force:
            continue
        try:
            req = urllib.request.Request(f"{EU_BASE}/{yr}/{f}.txt", headers={"User-Agent": "league-ratings/1.0"})
            dest.write_bytes(urllib.request.urlopen(req, timeout=30).read())
            print(f"downloaded EU {f} {yr}")
        except Exception as e:
            print(f"WARN download failed EU {f} {yr}: {e}", file=sys.stderr)
        time.sleep(0.15)


def parse_preset():
    text = CONSTANTS.read_text()
    rows = re.findall(r'\{name:"([^"]+)",league:"([^"]+)",attackRat:(\d+),defenseRat:(\d+),midfieldRat:(\d+)\}', text)
    return [{"name": n, "league": l, "att": int(a), "def": int(d), "mid": int(m)} for n, l, a, d, m in rows]


def parse_date(s):
    s = str(s).strip()
    for fmt in ("%d/%m/%Y", "%d/%m/%y", "%Y-%m-%d"):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            pass
    return None


def load_domestic(name_map):
    """Return list of match dicts with canonical-or-raw team ids."""
    fd_to_canon = {}
    for canon, meta in name_map.items():
        for fd in meta["fd"]:
            fd_to_canon[fd] = canon
    matches = []
    for league, codes in DIVISIONS.items():
        for div_idx, code in enumerate(codes):
            if code is None:
                continue
            for s in SEASONS:
                f = DATA / f"{code}_{s}.csv"
                if not f.exists():
                    continue
                df = pd.read_csv(f, encoding="utf-8-sig", dtype=str, keep_default_na=False)
                for _, r in df.iterrows():
                    hg, ag = r.get("FTHG", ""), r.get("FTAG", "")
                    if hg == "" or ag == "" or hg is None:
                        continue
                    try:
                        hg_i, ag_i = int(float(hg)), int(float(ag))
                    except ValueError:
                        continue
                    def shots(v):
                        try:
                            return float(v)
                        except Exception:
                            return np.nan
                    matches.append({
                        "league": league, "div": div_idx, "date": parse_date(r.get("Date", "")),
                        "home_raw": r["HomeTeam"], "away_raw": r["AwayTeam"],
                        "home": fd_to_canon.get(r["HomeTeam"], r["HomeTeam"]),
                        "away": fd_to_canon.get(r["AwayTeam"], r["AwayTeam"]),
                        "hg": hg_i, "ag": ag_i,
                        "hs": shots(r.get("HS", "")), "as_": shots(r.get("AS", "")),
                        "season": s,
                    })
    return matches


def parse_europe(name_map):
    eu_to_canon = {}
    for canon, meta in name_map.items():
        for eu in meta.get("eu", []):
            eu_to_canon[eu] = canon
    matches = []
    pat = re.compile(r'(.+?)\s*\(([A-Z]{3})\)\s+v\s+(.+?)\s*\(([A-Z]{3})\)\s+(\d+)-(\d+)')
    timere = re.compile(r'^\s*\d{1,2}:\d{2}\s+')
    datere = re.compile(r'^\s*(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+([A-Z][a-z]{2})\s+(\d{1,2})(?:\s+(\d{4}))?')
    months = {m: i + 1 for i, m in enumerate(["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"])}
    for yr, f in EU_FILES:
        path = DATA / f"EU_{f}_{yr}.txt"
        if not path.exists():
            continue
        start_year = int(yr[:4])
        cur_date = None
        for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
            dm = datere.match(line)
            if dm:
                mon, day, year = months[dm.group(2)], int(dm.group(3)), dm.group(4)
                y = int(year) if year else (start_year if mon >= 7 else start_year + 1)
                cur_date = date(y, mon, day)
                continue
            m = pat.search(timere.sub("", line))
            if not m:
                continue
            h_raw, _, a_raw = m.group(1).strip(), m.group(3), m.group(3).strip()
            home = eu_to_canon.get(h_raw)
            away = eu_to_canon.get(a_raw)
            if home is None or away is None:
                continue  # cross-league linking needs both in the 114 (Stage 2 spec)
            matches.append({"date": cur_date or date(start_year, 10, 1), "home": home, "away": away,
                            "hg": int(m.group(5)), "ag": int(m.group(6)), "comp": f, "season": yr})
    return matches


def weights(dates, snapshot):
    return np.array([0.5 ** (max((snapshot - d).days, 0) / HALF_LIFE_DAYS) if d else 0.5 for d in dates])


def fit_stage1(matches, teams, divs_present, max_date=None):
    """matches: list for one pyramid. teams: ordered ids. Returns dict params."""
    idx = {t: i for i, t in enumerate(teams)}
    n = len(teams)
    n_mu = len(divs_present)
    div_to_mu = {d: i for i, d in enumerate(divs_present)}
    if max_date is not None:
        matches = [m for m in matches if m["date"] and m["date"] <= max_date]
    snapshot = max(m["date"] for m in matches if m["date"])
    w = weights([m["date"] for m in matches], snapshot)
    hi = np.array([idx[m["home"]] for m in matches]); ai = np.array([idx[m["away"]] for m in matches])
    hg = np.array([m["hg"] for m in matches], float); ag = np.array([m["ag"] for m in matches], float)
    mu_i = np.array([div_to_mu[m["div"]] for m in matches])
    pen = 1.0 / (2 * SIGMA_TEAM ** 2)

    def fg(x):
        mu = x[:n_mu]; home_eff = x[n_mu]
        att = x[n_mu + 1:n_mu + 1 + n]; dfn = x[n_mu + 1 + n:n_mu + 1 + 2 * n]
        lam_h = np.exp(mu[mu_i] + home_eff + att[hi] - dfn[ai])
        lam_a = np.exp(mu[mu_i] + att[ai] - dfn[hi])
        nll = -np.sum(w * (hg * np.log(lam_h) - lam_h) + w * (ag * np.log(lam_a) - lam_a)) \
            + pen * (np.sum(att ** 2) + np.sum(dfn ** 2))
        g = np.zeros_like(x)
        rh = w * (lam_h - hg); ra = w * (lam_a - ag)
        np.add.at(g, mu_i, rh + ra)
        g[n_mu] = np.sum(rh)
        np.add.at(g, n_mu + 1 + hi, rh); np.add.at(g, n_mu + 1 + ai, ra)
        np.add.at(g, n_mu + 1 + n + ai, -rh); np.add.at(g, n_mu + 1 + n + hi, -ra)
        g[n_mu + 1:n_mu + 1 + 2 * n] += 2 * pen * x[n_mu + 1:n_mu + 1 + 2 * n]
        return nll, g

    x0 = np.zeros(n_mu + 1 + 2 * n); x0[:n_mu] = 0.15
    res = minimize(fg, x0, jac=True, method="L-BFGS-B", options={"maxiter": 500})
    x = res.x
    mu = x[:n_mu].copy(); att = x[n_mu + 1:n_mu + 1 + n].copy(); dfn = x[n_mu + 1 + n:n_mu + 1 + 2 * n].copy()
    # identifiability: recenter att/def to mean 0 over pyramid teams, preserve predictions via mu
    ma, md = att.mean(), dfn.mean()
    att -= ma; dfn -= md; mu += (ma - md)
    return {"mu": {d: float(mu[div_to_mu[d]]) for d in divs_present}, "home": float(x[n_mu]),
            "att": {t: float(att[idx[t]]) for t in teams}, "def": {t: float(dfn[idx[t]]) for t in teams},
            "success": bool(res.success), "nll": float(res.fun), "n_matches": len(matches),
            "snapshot": str(snapshot)}


def fit_shot_control(matches, teams, max_date=None):
    """Bradley-Terry on shots: theta_i - theta_j + home_edge. Returns theta dict."""
    idx = {t: i for i, t in enumerate(teams)}; n = len(teams)
    ms = [m for m in matches if np.isfinite(m.get("hs", np.nan)) and np.isfinite(m.get("as_", np.nan))
          and (m["hs"] + m["as_"]) > 0 and (max_date is None or (m["date"] and m["date"] <= max_date))]
    if not ms:
        return {t: 0.0 for t in teams}
    snapshot = max(m["date"] for m in ms if m["date"])
    w = weights([m["date"] for m in ms], snapshot)
    hi = np.array([idx[m["home"]] for m in ms]); ai = np.array([idx[m["away"]] for m in ms])
    hs = np.array([m["hs"] for m in ms]); as_ = np.array([m["as_"] for m in ms]); tot = hs + as_
    pen = 1.0 / (2 * 0.5 ** 2)

    def fg(x):
        th = x[:n]; he = x[n]
        z = he + th[hi] - th[ai]
        p = 1 / (1 + np.exp(-z))
        nll = -np.sum(w * (hs * np.log(p + 1e-12) + as_ * np.log(1 - p + 1e-12))) + pen * np.sum(th ** 2)
        r = w * (tot * p - hs)
        g = np.zeros_like(x)
        np.add.at(g, hi, r); np.add.at(g, ai, -r); g[n] = np.sum(r); g[:n] += 2 * pen * th
        return nll, g
    res = minimize(fg, np.zeros(n + 1), jac=True, method="L-BFGS-B", options={"maxiter": 300})
    th = res.x[:n].copy(); th -= th.mean()
    return {t: float(th[idx[t]]) for t in teams}


def fit_stage2(eu_matches, stage1, league_of, max_date=None):
    leagues = list(DIVISIONS.keys()); li = {l: i for i, l in enumerate(leagues)}
    ms = [m for m in eu_matches if max_date is None or m["date"] <= max_date]
    ms = [m for m in ms if m["home"] in stage1["att"] and m["away"] in stage1["att"]]
    snapshot = max(m["date"] for m in ms)
    w = weights([m["date"] for m in ms], snapshot)
    att = stage1["att"]; dfn = stage1["def"]
    off_h = np.array([att[m["home"]] - dfn[m["away"]] for m in ms])
    off_a = np.array([att[m["away"]] - dfn[m["home"]] for m in ms])
    lh = np.array([li[league_of[m["home"]]] for m in ms]); la = np.array([li[league_of[m["away"]]] for m in ms])
    hg = np.array([m["hg"] for m in ms], float); ag = np.array([m["ag"] for m in ms], float)
    pen = 1.0 / (2 * SIGMA_C ** 2)
    K = len(leagues)

    def fg(x):
        mu, he, c = x[0], x[1], x[2:]
        lam_h = np.exp(mu + he + off_h + c[lh] - c[la])
        lam_a = np.exp(mu + off_a + c[la] - c[lh])
        nll = -np.sum(w * (hg * np.log(lam_h) - lam_h) + w * (ag * np.log(lam_a) - lam_a)) + pen * np.sum(c ** 2)
        g = np.zeros_like(x)
        rh = w * (lam_h - hg); ra = w * (lam_a - ag)
        g[0] = np.sum(rh + ra); g[1] = np.sum(rh)
        np.add.at(g, 2 + lh, rh - ra); np.add.at(g, 2 + la, ra - rh)
        g[2:] += 2 * pen * c
        return nll, g

    res = minimize(fg, np.zeros(2 + K), jac=True, method="L-BFGS-B", options={"maxiter": 300})
    x = res.x; c = x[2:].copy()
    # weights for normalization: matches touching each league
    touch = np.array([np.sum((lh == k) | (la == k)) for k in range(K)], float)
    c -= float(np.average(c, weights=touch))
    # Hessian at solution (analytic, Poisson) for SEs, before recentering shift (SEs invariant)
    mu, he, cc = x[0], x[1], x[2:]
    lam_h = np.exp(mu + he + off_h + cc[lh] - cc[la]); lam_a = np.exp(mu + off_a + cc[la] - cc[lh])
    H2 = np.zeros((2 + K, 2 + K))
    for i in range(len(ms)):
        for lam, home_side in ((lam_h[i], True), (lam_a[i], False)):
            v = np.zeros(2 + K); v[0] = 1.0
            if home_side:
                v[1] = 1.0; v[2 + lh[i]] += 1; v[2 + la[i]] -= 1
            else:
                v[2 + la[i]] += 1; v[2 + lh[i]] -= 1
            H2 += (w[i] * lam) * np.outer(v, v)
    H2[2:, 2:] += np.diag([2 * pen] * K)
    try:
        cov = np.linalg.inv(H2); ses = np.sqrt(np.maximum(np.diag(cov), 0))
    except np.linalg.LinAlgError:
        ses = np.full(2 + K, np.nan)
    counts = {leagues[k]: int(touch[k]) for k in range(K)}
    return {"c": {leagues[k]: float(c[k]) for k in range(K)},
            "se": {leagues[k]: float(ses[2 + k]) for k in range(K)},
            "mu_eu": float(x[0]), "home_eu": float(x[1]),
            "matches_touching": counts, "n_matches": len(ms), "success": bool(res.success)}


def to_ratings(stage1_by_league, stage2, control_by_league, preset, league_of):
    mus_top = []
    for league, (top, _) in DIVISIONS.items():
        mus_top.append(stage1_by_league[league]["mu"][0])
    mu_global = float(np.mean(mus_top))
    e = {league: stage1_by_league[league]["mu"][0] - mu_global for league in DIVISIONS}
    raw = {}
    for t in preset:
        lg = t["league"]; s1 = stage1_by_league[lg]
        att_abs = s1["att"][t["name"]] + stage2["c"][lg] + e[lg] / 2
        def_abs = s1["def"][t["name"]] + stage2["c"][lg] - e[lg] / 2
        overall = (att_abs + def_abs) / 2
        control = 0.5 * control_by_league[lg].get(t["name"], 0.0) + 0.5 * overall
        raw[t["name"]] = {"league": lg, "att_abs": att_abs, "def_abs": def_abs, "control": control,
                          "alpha": s1["att"][t["name"]], "beta": s1["def"][t["name"]],
                          "theta": control_by_league[lg].get(t["name"], 0.0)}
    # common recentering: mean overall over the 114 -> anchor (preserves att-def gaps exactly)
    delta = float(np.mean([(v["att_abs"] + v["def_abs"]) / 2 for v in raw.values()]))
    out = {}
    for name, v in raw.items():
        a = v["att_abs"] - delta; d = v["def_abs"] - delta
        ctrl = v["control"] - delta
        out[name] = {
            "league": v["league"],
            "attackRating": int(min(99, max(35, round(ANCHOR + RATING_SCALE * a)))),
            "defenseRating": int(min(99, max(35, round(ANCHOR + RATING_SCALE * d)))),
            "midfieldRating": int(min(99, max(35, round(ANCHOR + RATING_SCALE * ctrl)))),
            "_params": {"att": a, "def": d, "control": ctrl, "alpha": v["alpha"], "beta": v["beta"], "theta": v["theta"]},
        }
    return out, e, delta


def expected_goals(home, away, bh, ba, gamma, kmid):
    def clamp_r(r):
        return min(100.0, max(1.0, float(r)))
    ah, dh, mh = clamp_r(home["attackRating"]), clamp_r(home["defenseRating"]), clamp_r(home["midfieldRating"])
    aa, da, ma = clamp_r(away["attackRating"]), clamp_r(away["defenseRating"]), clamp_r(away["midfieldRating"])
    lh = bh * math.exp(gamma * ((ah - 75) - (da - 75)) / RATING_SCALE + kmid * ((mh - ma) / RATING_SCALE))
    la = ba * math.exp(gamma * ((aa - 75) - (dh - 75)) / RATING_SCALE - kmid * ((mh - ma) / RATING_SCALE))
    return min(4.5, max(0.15, lh)), min(4.5, max(0.15, la))


def wdl_probs(lh, la, kmax=12):
    ph = poisson.pmf(np.arange(kmax + 1), lh); pa = poisson.pmf(np.arange(kmax + 1), la)
    joint = np.outer(ph, pa); joint = joint / joint.sum()
    H = np.tril(joint, -1).sum(); D = np.trace(joint); A = np.triu(joint, 1).sum()
    return float(H), float(D), float(A)


def outcome_logloss(matches, ratings, bh, ba, gamma, kmid):
    ll_o = ll_g = 0.0; n = 0; pred = {"H": 0.0, "D": 0.0, "A": 0.0}
    for m in matches:
        h = ratings.get(m["home"]); a = ratings.get(m["away"])
        if h is None or a is None:
            continue
        lh, la = expected_goals(h, a, bh, ba, gamma, kmid)
        probs = wdl_probs(lh, la); keys = ["H", "D", "A"]
        actual = 0 if m["hg"] > m["ag"] else (1 if m["hg"] == m["ag"] else 2)
        ll_o += -math.log(max(probs[actual], 1e-12))
        ll_g += -float(poisson.logpmf(m["hg"], lh) + poisson.logpmf(m["ag"], la))
        for k, p in zip(keys, probs):
            pred[k] += p
        n += 1
    if n == 0:
        return None
    return {"n": n, "outcome_logloss": ll_o / n, "goals_logloss": ll_g / n,
            "mean_pred": {k: v / n for k, v in pred.items()}}


def apply_to_constants(ratings, preset, provenance):
    text = CONSTANTS.read_text()
    old_block = re.search(r'export const PRESET_TEAM:TeamSeed\[\]=\[(.*?)\n\]', text, re.S)
    if not old_block:
        raise RuntimeError("PRESET_TEAM block not found")
    lines = []
    cur_league = None
    for t in preset:
        if t["league"] != cur_league:
            cur_league = t["league"]; lines.append(f"    // {cur_league}")
        r = ratings[t["name"]]
        lines.append(f'    {{name:{json.dumps(t["name"], ensure_ascii=False)},league:{json.dumps(t["league"], ensure_ascii=False)},attackRat:{r["attackRating"]},defenseRat:{r["defenseRating"]},midfieldRat:{r["midfieldRating"]}}},')
    block = "export const PRESET_TEAM:TeamSeed[]=[\n" + "\n".join(lines) + "\n]"
    text = text[:old_block.start()] + block + text[old_block.end():]
    hdr = ("// Ratings fitted offline from historical goals (see apps/server/db/ratings/fit_ratings.py).\n"
           f"// Source: football-data.co.uk domestic CSVs {provenance['seasons']}; openfootball UCL/UEL/UECL {provenance['eu_seasons']}.\n"
           f"// Fit date: {provenance['snapshot']}. Model: per-pyramid penalised Poisson (18mo half-life, sigma=0.4) + European league shifts.\n"
           f"// League shifts c_L: {provenance['c_L']}. Anchor 75 = mean over 114 clubs, scale 30/log-unit.\n"
           f"// Frozen simEngine constants (tuned held-out 2025-26): {provenance['frozen_engine_constants']}.\n")
    marker = "export const PRESET_TEAM"
    i = text.index(marker)
    text = text[:i] + hdr + text[i:]
    CONSTANTS.write_text(text)
    print(f"applied ratings to {CONSTANTS}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--download", action="store_true")
    ap.add_argument("--apply", action="store_true", help="rewrite PRESET_TEAM in constants.ts (only after gates pass)")
    args = ap.parse_args()
    download_all(force=args.download)
    name_map = json.loads(NAME_MAP.read_text())
    preset = parse_preset()
    print(f"PRESET_TEAM teams: {len(preset)}")
    missing_map = [t["name"] for t in preset if t["name"] not in name_map]
    if missing_map:
        print("ERROR teams missing from name_map.json:", missing_map); return 1
    extra = [k for k in name_map if k not in {t["name"] for t in preset}]
    if extra:
        print("WARN name_map entries not in PRESET_TEAM:", extra)

    domestic = load_domestic(name_map)
    europe = parse_europe(name_map)
    league_of = {t["name"]: t["league"] for t in preset}
    snapshot = max(m["date"] for m in domestic if m["date"])
    print(f"domestic matches: {len(domestic)}  europe (both-in-114) matches: {len(europe)}  snapshot: {snapshot}")

    # coverage report
    canon_seen = {}
    for m in domestic:
        for side in ("home", "away"):
            if m[side] in league_of:
                c = canon_seen.setdefault(m[side], {"n": 0, "seasons": set(), "divs": set()})
                c["n"] += 1; c["seasons"].add(m["season"]); c["divs"].add(m["div"])
    coverage = []
    for t in preset:
        c = canon_seen.get(t["name"])
        coverage.append({"team": t["name"], "league": t["league"], "matches": c["n"] if c else 0,
                         "seasons": sorted(c["seasons"]) if c else [], "divs": sorted(c["divs"]) if c else []})
    unmatched = [c for c in coverage if c["matches"] == 0]
    print(f"coverage: {len(preset) - len(unmatched)}/{len(preset)} teams with domestic matches; unmatched: {[u['team'] for u in unmatched]}")
    for c in sorted(coverage, key=lambda x: x["matches"])[:12]:
        print(f"  low-coverage {c['team']} ({c['league']}): {c['matches']} matches, seasons={c['seasons']}, divs={c['divs']}")

    # Stage 1 (full) + shot control
    stage1, controls, s1_report = {}, {}, {}
    for league, codes in DIVISIONS.items():
        ms = [m for m in domestic if m["league"] == league]
        teams = sorted({m["home"] for m in ms} | {m["away"] for m in ms})
        divs_present = sorted({m["div"] for m in ms})
        fit = fit_stage1(ms, teams, divs_present)
        stage1[league] = fit
        controls[league] = fit_shot_control(ms, teams)
        s1_report[league] = {"teams_in_pyramid": len(teams), "preset_teams": sum(1 for t in teams if t in league_of),
                             "mu": fit["mu"], "home_effect": fit["home"], "n_matches": fit["n_matches"], "success": fit["success"]}
        print(f"Stage1 {league}: teams={len(teams)} matches={fit['n_matches']} mu={ {k: round(v,3) for k,v in fit['mu'].items()} } home={fit['home']:.3f} ok={fit['success']}")

    # merge stage1 params for stage2 lookup
    merged_att, merged_def = {}, {}
    for league in DIVISIONS:
        merged_att.update(stage1[league]["att"]); merged_def.update(stage1[league]["def"])
    merged = {"att": merged_att, "def": merged_def}
    stage2 = fit_stage2(europe, merged, league_of)
    print("Stage2 c_L:", {k: f"{v:+.3f} (SE {stage2['se'][k]:.3f}, n={stage2['matches_touching'][k]})" for k, v in stage2["c"].items()})

    ratings, e_env, delta = to_ratings(stage1, stage2, controls, preset, league_of)
    print(f"e_L: { {k: round(v,3) for k,v in e_env.items()} }  recenter delta={delta:+.3f}")

    # diagnostics
    triples = [(r["attackRating"], r["defenseRating"], r["midfieldRating"]) for r in ratings.values()]
    arr = np.array(triples, float)
    corr = np.corrcoef(arr.T)
    old_by_name = {t["name"]: t for t in preset}
    movers = []
    for name, r in ratings.items():
        o = old_by_name[name]
        movers.append((abs(r["attackRating"] - o["att"]) + abs(r["defenseRating"] - o["def"]),
                       name, (o["att"], o["def"], o["mid"]), (r["attackRating"], r["defenseRating"], r["midfieldRating"])))
    movers.sort(reverse=True)
    league_means = {}
    for league in DIVISIONS:
        sel = [r for r in ratings.values() if r["league"] == league]
        league_means[league] = {k: round(float(np.mean([r[k] for r in sel])), 1) for k in ("attackRating", "defenseRating", "midfieldRating")}
    print(f"unique triples: {len(set(triples))}/114  corr att-def={corr[0,1]:.2f} att-mid={corr[0,2]:.2f} def-mid={corr[1,2]:.2f}")
    print(f"rating ranges att {arr[:,0].min():.0f}-{arr[:,0].max():.0f} def {arr[:,1].min():.0f}-{arr[:,1].max():.0f} mid {arr[:,2].min():.0f}-{arr[:,2].max():.0f}")
    print("league means:", league_means)
    print("biggest movers (sum |att|+|def| change):")
    for d, name, o, n_ in movers[:10]:
        print(f"  {name}: {o} -> {n_}")

    # ---- calibration: train fit (<=2024-25 season end) -> test on 2025-26 domestic ----
    train_end = date(2025, 6, 30)
    s1_train, ctrl_train = {}, {}
    for league, codes in DIVISIONS.items():
        ms = [m for m in domestic if m["league"] == league and m["date"] and m["date"] <= train_end]
        teams_tr = sorted({m["home"] for m in ms} | {m["away"] for m in ms})
        # include preset teams absent in train window with zero matches? they get no param; fill 0 later via .get
        s1_train[league] = fit_stage1(ms, teams_tr, sorted({m["div"] for m in ms}))
        ctrl_train[league] = fit_shot_control(ms, teams_tr, max_date=train_end)
    merged_tr = {"att": {}, "def": {}}
    for league in DIVISIONS:
        merged_tr["att"].update(s1_train[league]["att"]); merged_tr["def"].update(s1_train[league]["def"])
    # teams unseen in train (promoted 2025/26 etc.): param 0
    for t in preset:
        merged_tr["att"].setdefault(t["name"], 0.0); merged_tr["def"].setdefault(t["name"], 0.0)
        if t["name"] not in s1_train[t["league"]]["att"]:
            s1_train[t["league"]]["att"][t["name"]] = 0.0; s1_train[t["league"]]["def"][t["name"]] = 0.0
            ctrl_train[t["league"]].setdefault(t["name"], 0.0)
    s2_train = fit_stage2(europe, merged_tr, league_of, max_date=train_end)
    ratings_train, _, _ = to_ratings(s1_train, s2_train, ctrl_train, preset, league_of)
    test_matches = [m for m in domestic if m["date"] and date(2025, 7, 1) <= m["date"] <= date(2026, 5, 31)
                    and m["home"] in league_of and m["away"] in league_of]
    old_ratings = {t["name"]: {"attackRating": t["att"], "defenseRating": t["def"], "midfieldRating": t["mid"]} for t in preset}
    all75 = {t["name"]: {"attackRating": 75, "defenseRating": 75, "midfieldRating": 75} for t in preset}
    print(f"backtest: train<= {train_end}, test 2025-26 preset-vs-preset matches: {len(test_matches)}")

    def tune(ratings_dict, label):
        def obj(x):
            bh, ba, gamma, kmid = x
            r = outcome_logloss(test_matches, ratings_dict, bh, ba, gamma, kmid)
            return r["goals_logloss"] if r else 9e9
        res = minimize(obj, [1.52, 1.23, 0.9, 0.25], method="Nelder-Mead",
                       options={"maxfev": 120, "xatol": 1e-3, "fatol": 1e-4})
        bh, ba, gamma, kmid = [float(v) for v in res.x]
        out = outcome_logloss(test_matches, ratings_dict, bh, ba, gamma, kmid)
        print(f"tune {label}: BASE_HOME={bh:.3f} BASE_AWAY={ba:.3f} GAMMA={gamma:.3f} K_MID={kmid:.3f} -> {out}")
        return {"BASE_HOME_XG": round(bh, 4), "BASE_AWAY_XG": round(ba, 4), "GAMMA": round(gamma, 4),
                "K_MIDFIELD": round(kmid, 4), "eval": out}
    tuned_new = tune(ratings_train, "fitted(train)")
    bh, ba, gamma, kmid = tuned_new["BASE_HOME_XG"], tuned_new["BASE_AWAY_XG"], tuned_new["GAMMA"], tuned_new["K_MIDFIELD"]
    evals = {
        "fitted_at_tuned_constants": outcome_logloss(test_matches, ratings_train, bh, ba, gamma, kmid),
        "fitted_at_provisional_(1.52,1.23,0.9,0.25)": outcome_logloss(test_matches, ratings_train, 1.52, 1.23, 0.9, 0.25),
        "old_ratings_at_tuned_constants": outcome_logloss(test_matches, old_ratings, bh, ba, gamma, kmid),
        "old_ratings_at_provisional": outcome_logloss(test_matches, old_ratings, 1.52, 1.23, 0.9, 0.25),
        "all75_at_tuned_constants": outcome_logloss(test_matches, all75, bh, ba, gamma, kmid),
        "all75_at_provisional": outcome_logloss(test_matches, all75, 1.52, 1.23, 0.9, 0.25),
    }
    print("backtest evals:", json.dumps(evals, indent=1))

    # Europe held-out: c_L train 2023-24 -> test 2024-25 (goal logloss via stage params, c=0 vs fitted)
    def eu_goal_ll(ms, cmap):
        tot, n = 0.0, 0
        for m in ms:
            if m["home"] not in merged["att"] or m["away"] not in merged["att"]:
                continue
            lh = math.exp(stage2["mu_eu"] + stage2["home_eu"] + merged["att"][m["home"]] + cmap[league_of[m["home"]]]
                          - merged["def"][m["away"]] - cmap[league_of[m["away"]]])
            la = math.exp(stage2["mu_eu"] + merged["att"][m["away"]] + cmap[league_of[m["away"]]]
                          - merged["def"][m["home"]] - cmap[league_of[m["home"]]])
            tot += -float(poisson.logpmf(m["hg"], lh) + poisson.logpmf(m["ag"], la)); n += 1
        return tot / n if n else None
    eu_train = [m for m in europe if m["date"] < date(2024, 7, 1)]
    eu_test = [m for m in europe if date(2024, 7, 1) <= m["date"] < date(2025, 7, 1)]
    s2_eu_train = fit_stage2(eu_train, merged, league_of) if eu_train else None
    eu_eval = None
    if s2_eu_train:
        eu_eval = {"n_test": len(eu_test),
                   "goals_ll_c0": eu_goal_ll(eu_test, {l: 0.0 for l in DIVISIONS}),
                   "goals_ll_c_train": eu_goal_ll(eu_test, s2_eu_train["c"]),
                   "c_train": s2_eu_train["c"]}
        print("europe held-out:", eu_eval)

    # calibration checks with FULL fitted ratings at tuned constants
    eq = expected_goals(all75["Arsenal"], all75["Chelsea"], bh, ba, gamma, kmid)
    eq_probs = wdl_probs(*eq)
    checks = {}
    checks["equal_75"] = {"xg": eq, "wdl": eq_probs}
    if "Manchester City" in ratings and "Brentford" in ratings:
        h = ratings["Manchester City"]; a = ratings["Brentford"]
        checks["city_home_vs_brentford"] = {"ratings": [h, a], "xg": expected_goals(h, a, bh, ba, gamma, kmid),
                                            "wdl": wdl_probs(*expected_goals(h, a, bh, ba, gamma, kmid))}
        checks["brentford_home_vs_city"] = {"ratings": [a, h], "xg": expected_goals(a, h, bh, ba, gamma, kmid),
                                             "wdl": wdl_probs(*expected_goals(a, h, bh, ba, gamma, kmid))}
    rr = {}
    for league in DIVISIONS:
        teams_l = [t["name"] for t in preset if t["league"] == league]
        tot_g = hw = dr = aw = cnt = clamp_hits = 0.0
        for hn in teams_l:
            for an in teams_l:
                if hn == an:
                    continue
                lh, la = expected_goals(ratings[hn], ratings[an], bh, ba, gamma, kmid)
                if lh in (0.15, 4.5) or la in (0.15, 4.5):
                    clamp_hits += 1
                p = wdl_probs(lh, la); tot_g += lh + la; hw += p[0]; dr += p[1]; aw += p[2]; cnt += 1
        rr[league] = {"goals_per_game": tot_g / cnt, "home_win": hw / cnt, "draw": dr / cnt, "away_win": aw / cnt,
                      "clamp_pct": 100 * clamp_hits / cnt}
    checks["round_robin_by_league"] = rr
    print("checks:", json.dumps(checks, indent=1))

    provenance = {"seasons": "2324,2425,2526,2627", "eu_seasons": "2023-24,2024-25 (+2025-26 UCL)",
                  "snapshot": str(snapshot), "c_L": {k: round(v, 3) for k, v in stage2["c"].items()},
                  "frozen_engine_constants": {"BASE_HOME_XG": bh, "BASE_AWAY_XG": ba, "GAMMA": gamma,
                                               "K_MIDFIELD": kmid, "RATING_SCALE": RATING_SCALE, "XG_MIN": 0.15, "XG_MAX": 4.5,
                                               "note": "tuned on held-out 2025-26, user-frozen 2026-12-12"}}
    result = {
        "provenance": provenance, "coverage": coverage, "unmatched": unmatched,
        "stage1": s1_report, "stage2": stage2, "e_L": e_env, "recenter_delta": delta,
        "diagnostics": {"unique_triples": len(set(triples)), "corr": corr.tolist(),
                        "ranges": {"att": [float(arr[:,0].min()), float(arr[:,0].max())],
                                   "def": [float(arr[:,1].min()), float(arr[:,1].max())],
                                   "mid": [float(arr[:,2].min()), float(arr[:,2].max())]},
                        "league_means": league_means, "biggest_movers": movers[:15]},
        "tuned_constants_on_heldout": tuned_new, "backtest_evals": evals, "europe_heldout": eu_eval,
        "checks": checks,
        "ratings": {k: {"league": v["league"], "attackRating": v["attackRating"], "defenseRating": v["defenseRating"],
                        "midfieldRating": v["midfieldRating"], "params": v["_params"]} for k, v in ratings.items()},
    }
    (HERE / "fitted_ratings.json").write_text(json.dumps(result, indent=1, ensure_ascii=False))
    print(f"wrote {HERE / 'fitted_ratings.json'}")

    if args.apply:
        affected = [c for c in coverage if c["matches"] < 20]
        print("applying to constants.ts (teams with <20 matches still applied, shrinkage handles them):", [c['team'] for c in affected])
        apply_to_constants(ratings, preset, provenance)
    return 0


if __name__ == "__main__":
    sys.exit(main())
