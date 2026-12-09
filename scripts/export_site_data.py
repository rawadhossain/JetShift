# python scripts/export_site_data.py      (DATA_DIR set; needs the npz files of every run)
# Writes web/src/data/results.json, the only source of numbers for the website. Each value is a leaf
# {v, d, ...}: v the number, d the string the site shows. Leaves read from a file keep their source,
# "file:line#k" for the k-th number on that line or "file:line" with the exact text s on it, so
# web/scripts/check-numbers.mjs can check them again at every build. Error bars that no log prints come
# from the npz files and are checked here against src/figures.py, run with saving switched off.
import hashlib, json, re, runpy, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))
NUM = re.compile(r"[-+]?\d+(?:\.\d+)?")
OUT = ROOT / "web/src/data/results.json"


def text(path, line):
    return (ROOT / path).read_text().splitlines()[line - 1]


def nice(s):  # the site prints a real minus sign
    return s.replace("-", "−") if s.startswith("-") else s


def row(path, line, label="", dp=None):  # every number on the line after label, as leaves
    t = text(path, line)
    start = t.index(label) + len(label)
    out = []
    for k, m in enumerate(NUM.finditer(t)):
        if m.start() >= start:
            s = m.group().lstrip("+") if not m.group().startswith("-") else m.group()
            v = float(s)
            out.append({"v": v, "d": nice(f"{v:.{dp}f}" if dp is not None else s), "src": f"{path}:{line}#{k}"})
    assert out, f"no number after {label!r} on {path}:{line}"
    return out


def doc(path, line, s, v=None, d=None):  # exact text s must stand on that line
    assert s in text(path, line), f"{s!r} not on {path}:{line}"
    v = float(s.replace(",", "")) if v is None else v
    return {"v": v, "d": d or s, "s": s, "src": f"{path}:{line}"}


def calc(v, d, how):  # derived from other leaves; check-numbers.mjs recomputes "mean" and "ratio"
    return {"v": round(float(v), 4), "d": d, **how}


def mean_of(paths, leaves, dp=2):
    v = np.mean([leaves[p]["v"] for p in paths])
    return calc(v, f"{v:.{dp}f}", {"op": "mean", "of": paths})


R = "results/"
FU, H0, EX, NOTE = R + "followup.log", R + "h0_test.log", R + "explore.log", "docs/NOTE.md"

# per run: R50, paired total and modelling as the logs print them, bootstrap errors from the unc logs
LINES = {"3f_s0": (H0, 2), "10f_s0": (H0, 3), "30f_s0": (H0, 4), "90f_s0": (H0, 5), "30f_noE_s0": (H0, 6),
         "30f_c20_s0": (H0, 7), "30f_f002_s0": (H0, 8), "30f_s3": (FU, 3), "30f_s4": (FU, 4), "30f_s1": (FU, 5),
         "30f_s2": (FU, 6), "30f_s1lap": (FU, 7), "30f_c20_s1": (FU, 9), "30f_c20_s2": (FU, 10),
         "30f_c20_s3": (FU, 11), "10f_s11": (FU, 13), "10f_s12": (FU, 14), "10f_s13": (FU, 15)}
runs = {}
for tag, (path, line) in LINES.items():
    assert text(path, line).startswith(f"pfn_s2_{tag} "), f"{path}:{line} is not {tag}"
    r50, total, model = row(path, line, f"pfn_s2_{tag}")
    unc = f"{R}pfn_s2_{tag}_unc.log"
    runs[tag] = {"r50": r50, "total": total, "model": model,
                 "r50_boot": row(unc, 15, "R50")[1], "model_boot": row(unc, 28, "model")[1]}

# the npz half: paired total errors and the bars of the figures
from h0_test import collect, SEEDS as SEEDS3
point, reps = collect([f"pfn_s2_{t}" for t in runs])
P = lambda t, k: (1 if k == "R50" else 100) * point[f"pfn_s2_{t}"][k][0]
B = lambda t, k: (1 if k == "R50" else 100) * reps[f"pfn_s2_{t}"][k][:, 0]
spread = {k: np.std([P(r.removeprefix("pfn_s2_"), k) for r in SEEDS3], ddof=1) for k in ("R50", "total", "model")}
for t, run in runs.items():
    for k, key in (("total", "total"), ("model", "model"), ("r50", "R50")):
        assert abs(P(t, key) - run[k]["v"]) <= 0.51 * 10 ** -len(run[k]["d"].split(".")[1]), f"{t} {k}: npz {P(t, key)} vs log {run[k]['d']}"
    sd = np.std(B(t, "total"), ddof=1)
    run["total_boot"] = calc(sd, f"{sd:.2f}", {"op": "npz"})
    for k, key in (("r50", "R50"), ("total", "total"), ("model", "model")):  # the seed-0 points of the main figure:
        if LINES[t][0] == H0:                                                  # bootstrap and 3-seed spread
            e = np.hypot(np.std(B(t, key), ddof=1), spread[key])
            run[f"{k}_bar"] = calc(e, f"{e:.2f}", {"op": "npz"})


def mean_err(tags, key):  # as src/figures.py: bootstrap of the mean and seed variance / n
    return np.sqrt(np.std(np.mean([B(t, key) for t in tags], axis=0), ddof=1) ** 2 + np.var([P(t, key) for t in tags], ddof=1) / len(tags))


GROUPS = {"all_3M": ["30f_s0", "30f_s3", "30f_s4", "30f_s1", "30f_s2"],
          "c20_3M": ["30f_c20_s0", "30f_c20_s1", "30f_c20_s2", "30f_c20_s3"],
          "all_1M": ["10f_s0", "10f_s11", "10f_s12", "10f_s13"],
          "c20_deciding": ["30f_c20_s1", "30f_c20_s2", "30f_c20_s3"], "all_1M_deciding": ["10f_s11", "10f_s12", "10f_s13"]}
flat = {f"runs.{t}.{k}": leaf for t, run in runs.items() for k, leaf in run.items()}
groups = {}
for g, tags in GROUPS.items():
    groups[g] = {k: mean_of([f"runs.{t}.{k}" for t in tags], flat, 1 if k == "r50" else 2) for k in ("r50", "total", "model")}
    for k, key in (("r50", "R50"), ("total", "total"), ("model", "model")):
        e = mean_err(tags, key)
        groups[g][f"{k}_err"] = calc(e, f"{e:.2f}", {"op": "npz"})
    groups[g]["runs"] = tags

# figures.py with saving switched off: its bars must equal ours, and docs/figures must not change
import matplotlib.figure
figs = ROOT / "docs/figures"
digest = lambda: {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(figs.iterdir())}
before = digest()
matplotlib.figure.Figure.savefig = lambda *a, **k: None
ns = runpy.run_path(str(ROOT / "src/figures.py"))
assert digest() == before, "src/figures.py changed docs/figures"
checked = 0
for g, tags in GROUPS.items():
    for k, key in (("r50", "R50"), ("total", "total"), ("model", "model")):
        assert abs(ns["mean_err"]([f"pfn_s2_{t}" for t in tags], key) - groups[g][f"{k}_err"]["v"]) < 1e-3, (g, k)
        checked += 1
for t, run in runs.items():
    for k, key in (("total", "total"), ("model", "model")):
        assert abs(np.std(ns["rep"](f"pfn_s2_{t}", key), ddof=1) - (run["total_boot"]["v"] if k == "total" else run["model_boot"]["v"])) < 6e-3, (t, k)
        checked += 1

f1 = {}
for line in range(20, 36):
    t = text(FU, line)
    key = t.split()[0]
    n = row(FU, line, key)
    f1[key] = dict(zip(("mean", "sd", "pooled", "boot", "ratio", "offset", "offset_err", "bound", "lap", "lap_err"), n))
f1["atlas_sd_max"], f1["atlas_sd_stat_removed"] = row(FU, 37, "most")[:2]

f2 = {"r50": dict(zip(("c20", "all", "diff", "err"), row(FU, 41, "R50"))),
      "model": dict(zip(("diff", "err", "nu", "_t", "threshold"), row(FU, 42, "model difference"))),
      "adjusted": row(FU, 44, "R50-adjusted")[0],
      "total": dict(zip(("diff", "err", "nu", "_t", "threshold"), row(FU, 45, "total difference"))),
      "outcome": doc(FU, 46, "confirmed", 1),
      "with_seed0": {"r50": dict(zip(("c20", "all", "diff", "err"), row(FU, 48, "R50"))),
                     "model": dict(zip(("diff", "err"), row(FU, 49, "model difference")[:2])),
                     "adjusted": row(FU, 51, "R50-adjusted")[0],
                     "total": dict(zip(("diff", "err"), row(FU, 52, "total difference")[:2]))}}
for part in (f2["model"], f2["total"]):
    part.pop("_t")
f3 = {q: dict(zip(("slope", "err", "a_1m_3m", "a_3m_9m"), row(FU, line, "seeds")[:2] + row(FU, line, "1M-3M")[:1] + row(FU, line, "3M-9M")))
      for q, line in (("total", 55), ("model", 56))}

h0 = {"threshold": row(H0, 12, "error >")[0], "spread": dict(zip(("r50", "total", "model"), row(H0, 9, "R50"))), "pulls": {}}
for q, first in (("total", 13), ("model", 36)):
    for b, line in zip(("noE", "c20", "f002"), range(first, first + 3)):
        h0["pulls"].setdefault(q, {})[b] = dict(zip(("r50", "w", "trend", "diff", "boot", "seed", "err", "pull"),
                                                    row(H0, line, "R50")[:1] + row(H0, line, "(w")[:1] + row(H0, line, "trend")))

explore = {"components": {text(EX, l).split("|")[1].split()[0]: dict(zip(("diff", "err"), row(EX, l, text(EX, l).split("|")[1].split()[0])))
                          for l in range(4, 11)},
           "bins": [dict(zip(("lo", "hi"), (doc(EX, l, e) for e in re.findall(r"\d+", text(EX, l).split("|")[1].split("GeV")[0]))),
                         diff=row(EX, l, "GeV")[0], err=row(EX, l, "GeV")[1], filled="filled in" in text(EX, l)) for l in range(12, 26)],
           "slopes": {k: dict(zip(("slope", "adjusted"), row(EX, l, "slope"))) for k, l in (("locked", 28), ("five_vs_s0", 29), ("five_vs_four", 30))},
           "fail_slope": doc(NOTE, 259, "45.8"), "slope_err": doc(NOTE, 259, "about 45", 45, "45")}

atlas = []
for l in range(4, 10):
    t = text("docs/atlas2024_fig10b.csv", l)
    name = t.split(",")[0]
    r50, total, t4 = row("docs/atlas2024_fig10b.csv", l, name + ",")
    i = len(atlas)  # rounded values for the story ("about 156")
    rounded = {f"{k}_round": calc(round(x["v"]), str(round(x["v"])), {"op": "about", "of": [f"atlas.{i}.{k}"]}) for k, x in (("r50", r50), ("total", total))}
    atlas.append({"name": name, "r50": r50, "total": total, "r50_table4": t4, **rounded})

repro = {"r50": row(R + "unc_pfn_90f_s0_200.log", 15, "R50", 1)[0], "r50_err": row(R + "unc_pfn_90f_s0_200.log", 15, "R50", 1)[1],
         "total": row(R + "unc_pfn_90f_s0_200.log", 34, "total", 1)[0], "total_err": row(R + "unc_pfn_90f_s0_200.log", 34, "total", 1)[1],
         "atlas_r50": atlas[4]["r50_table4"], "atlas_r50_err": doc(NOTE, 64, "92.7 ± 1.8", 1.8, "1.8"), "atlas_total": atlas[4]["total"],
         "bins_ok": doc("docs/DECISIONS.md", 53, "12 of 14", 12, "12"), "bins": doc("docs/DECISIONS.md", 53, "12 of 14", 14, "14"),
         "efn": row(R + "unc_efn_fix_90f_s0_200.log", 15, "R50", 1)[0], "efn_atlas": atlas[1]["r50"]}
floor = dict(zip(("total", "_boot", "floor", "floor_err"), row(R + "pfn_s2_10f_s11_unc.log", 34, "total", 1)))
floor.pop("_boot")

TL = [(245, "2026-12-07", "21:57", "b74c164", None), (246, "2026-12-07", "23:37", "869c432", "23:59"),
      (247, "2026-12-08", "10:31", "547ab77", None), (248, "2026-12-08", "18:11", "33ea9cc", "19:50"), (249, "2026-12-09", "09:36", "31a90be", None)]
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
day = lambda d: f"{int(d[8:])} {MONTHS[int(d[5:7]) - 1]} {d[:4]}"  # 2026-12-07 as 7 Dec 2026
timeline = [{"date": doc(NOTE, l, d, 0, day(d)), "time": doc(NOTE, l, t, 0, t), "commit": doc(NOTE, l, c, 0, c)}
            | ({"started": doc(NOTE, l, s, 0, s)} if s else {}) for l, d, t, c, s in TL]

setup = {"sizes": [doc(NOTE, 70, s + "M", float(s), s) for s in ("0.3", "1", "3", "9")],
         "hardest": doc(NOTE, 70, "20 hardest", 20, "20"), "cut_pct": doc(NOTE, 70, "0.2%", 0.2, "0.2"),
         "max_constituents": doc(NOTE, 25, "at most 80", 80, "80"), "params": doc(NOTE, 29, "754,501"),
         "params_about": calc(750000, "750,000", {"op": "about", "of": ["setup.params"]}),
         "patience": doc(NOTE, 70, "patience 10", 10, "10"), "batch": doc(NOTE, 70, "batch 256", 256, "256"),
         "cap": doc(NOTE, 70, "270M", 270, "270"), "test_jets": doc(NOTE, 27, "3.8 million", 3.8, "3.8"),
         "replicas": doc(NOTE, 58, "200 replicas", 200, "200"), "atlas_year": doc(NOTE, 13, "In 2024", 2024, "2024"),
         "pt_lo": doc(H0, 19, "350", 350, "350"), "pt_hi": doc(H0, 32, "3150", 3150, "3,150"),
         "signal_jets": [doc(NOTE, 60, "193,792"), doc(NOTE, 60, "180,811")],
         "signal_about": calc(190000, "190,000", {"op": "about", "of": ["setup.signal_jets"]})}

# general physics facts for the glossary and section 2: from public pages, not from this project
facts = {k: {"v": v, "d": d, "url": u} for k, v, d, u in [
    ("lhc_km", 27, "27", "https://home.cern/science/accelerators/large-hadron-collider"),
    ("atlas_length_m", 46, "46", "https://atlas.cern/Discover/Detector"), ("atlas_diameter_m", 25, "25", "https://atlas.cern/Discover/Detector"),
    ("atlas_tonnes", 7000, "7,000", "https://atlas.cern/Discover/Detector"), ("solenoid_tesla", 2, "2", "https://atlas.cern/detector/magnet-system"),
    ("top_mass_gev", 172.6, "173", "https://pdg.lbl.gov/2026/tables/rpp2026-sum-quarks.pdf"),
    ("b_mass_gev", 4.186, "4.2", "https://pdg.lbl.gov/2026/tables/rpp2026-sum-quarks.pdf"),
    ("pdg_year", 2026, "2026", "https://pdg.lbl.gov/2026/tables/rpp2026-sum-quarks.pdf")]}

# values the story rounds to one decimal: same v as the source leaf, shorter d
def shown(path, dp=1):
    x = path.split(".")
    leaf = {"runs": runs, "groups": groups, "f1": f1, "f2": f2}[x[0]]
    for k in x[1:]:
        leaf = leaf[k]
    return {"v": leaf["v"], "d": nice(f"{leaf['v']:.{dp}f}"), "op": "round", "of": path}


story = {"avg_1M_r50": shown("f2.with_seed0.r50.all"), "avg_1M_total": shown("groups.all_1M.total"),
         "avg_3M_r50": shown("f1.R50.mean"), "avg_3M_total": shown("f1.total.mean"),
         "hint_c20_model": shown("runs.30f_c20_s0.model"), "hint_all_model": shown("runs.10f_s0.model")}
story["noise_x"] = shown("f1.R50.ratio", 0)
# none of the reduced networks off the path, out of how many; check-numbers.mjs recounts both
off = sum(any(h0["pulls"][q][b]["pull"]["v"] > h0["threshold"]["v"] for q in h0["pulls"]) for b in h0["pulls"]["total"])
story["off_path"] = calc(off, str(off), {"op": "offpath"})
story["reduced"] = calc(len(h0["pulls"]["total"]), str(len(h0["pulls"]["total"])), {"op": "count", "of": "h0.pulls.total"})
story["trainings"] = calc(len(runs), str(len(runs)), {"op": "count", "of": "runs"})
# test_nominal plus every variation sample predict.py scores; DETECTOR is spliced into its SETS list
SAMPLES = ["src/uncertainty.py:10", "src/predict.py:13"]
n = sum(text(f.split(":")[0], int(f.split(":")[1])).count('"') // 2 for f in SAMPLES)
story["samples"] = calc(n, str(n), {"op": "listed", "of": SAMPLES})
for k, q in (("luck_model", "model"), ("luck_total", "total")):  # slope over its error, across the 3M seeds
    v = abs(f3[q]["slope"]["v"] / f3[q]["err"]["v"])
    story[k] = calc(v, f"{v:.1f}", {"op": "ratio", "of": [f"f3.{q}.slope", f"f3.{q}.err"]})

# the story shows one decimal; d1 sits beside d wherever d has more, and check-numbers.mjs checks it too
def add_d1(o):
    if isinstance(o, list):
        return [add_d1(x) for x in o]
    if not isinstance(o, dict):
        return o
    if "v" in o and "d" in o and re.fullmatch(r"−?\d+\.\d\d+", o["d"]):
        return o | {"d1": nice(f"{o['v']:.1f}")}
    return {k: add_d1(x) for k, x in o.items()}


data = {"note": "Generated by scripts/export_site_data.py from results/, docs/ and the npz files. Do not edit by hand.",
        "runs": runs, "groups": groups, "f1": f1, "f2": f2, "f3": f3, "h0": h0, "explore": explore, "atlas": atlas,
        "repro": repro, "floor": floor, "timeline": timeline, "setup": setup, "facts": facts, "story": story}
data = add_d1(data)
OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
print(f"wrote {OUT.relative_to(ROOT)}; {checked} npz values agree with src/figures.py; docs/figures unchanged")
