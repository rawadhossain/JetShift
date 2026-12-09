# python src/h0_test.py      (after unc_check.py and paired.py on all nine runs)
# SPEC rule 3 (fixed before any result) on the inclusive total and modelling uncertainty, and the main figure,
# written to $DATA_DIR/h0_figure.pdf and .png.
import csv
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

from compare import load, root

A = {"pfn_s2_3f_s0": "0.3M", "pfn_s2_10f_s0": "1M", "pfn_s2_30f_s0": "3M", "pfn_s2_90f_s0": "9M"}
B = {"pfn_s2_30f_noE_s0": "no energy", "pfn_s2_30f_c20_s0": "hardest 20", "pfn_s2_30f_f002_s0": "pT fraction > 0.002"}
SEEDS = ["pfn_s2_30f_s0", "pfn_s2_30f_s1", "pfn_s2_30f_s2"]
QUANT = {"total": "total uncertainty", "model": "modelling uncertainty"}
KEYS = ["R50", *QUANT]
REJECT = 2.64  # combined errors: Bonferroni for 3 B points x 2 quantities, two-sided


def collect(runs={*A, *B, *SEEDS}, keys=KEYS):  # every pT bin; index 0 is inclusive, the only one that decides anything
    point, reps, same = {}, {}, set()
    for run in runs:
        values, n, jets = load(run)
        same.add(jets)
        point[run] = {k: values()[k] for k in keys}
        every = [values(i) for i in range(n)]
        reps[run] = {k: np.array([v[k] for v in every]) for k in keys}
    assert len(same) == 1, "the runs were not evaluated on the same jets"
    return point, reps


def rule3(point, reps, b, q):
    r50 = lambda v, r: v[r]["R50"][..., 0]
    order = sorted(A, key=lambda r: r50(point, r))
    x = [r50(point, r) for r in order]
    if not x[0] <= r50(point, b) <= x[-1]:
        return None
    i = max(int(np.searchsorted(x, r50(point, b))), 1)
    lo, hi = order[i - 1], order[i]

    if abs(np.log(r50(point, hi) / r50(point, lo))) < 1e-3:
        raise SystemExit(f"{lo} and {hi} have nearly the same R50 ({r50(point, lo):.2f}, {r50(point, hi):.2f}), "
                         f"cannot interpolate {b} between them")

    def at_b(v, clamp=False):  # weight of the upper A point, and the trend there
        t = np.log(r50(v, b) / r50(v, lo)) / np.log(r50(v, hi) / r50(v, lo))
        if clamp:
            t = np.clip(t, 0, 1)
        up = np.asarray(t)[..., None]
        return t, (1 - up) * v[lo][q] + up * v[hi][q]

    t, trend = at_b(point)
    diff = point[b][q] - trend
    boot = np.std(reps[b][q] - at_b(reps)[1], axis=0, ddof=1)
    # seed noise moves a run along the segment as well as off it, so take it about the slope
    slope = (point[hi][q][0] - point[lo][q][0]) / np.log(r50(point, hi) / r50(point, lo))
    seed = np.std([point[r][q][0] - slope * np.log(r50(point, r)) for r in SEEDS], ddof=1)

    def judge(boot0):
        err = np.sqrt(boot0 ** 2 + (1 + t ** 2 + (1 - t) ** 2) * seed ** 2)
        pull = abs(diff[0]) / err
        assert np.isfinite([trend[0], diff[0], boot0, seed, err, pull]).all(), f"non-finite rule 3 value for {b}, {q}"
        return dict(boot=boot0, err=err, pull=pull, verdict="rejects" if pull > REJECT else "tension" if pull > 2 else "within")

    assert np.isfinite(diff).all() and np.isfinite(boot).all(), f"non-finite pT bin for {b}, {q}"
    # sensitivity only: replicas where B falls outside its segment, dropped or with w held in [0, 1]
    tr = at_b(reps)[0]
    outside = (tr < 0) | (tr > 1)
    sens = {"excluding them": judge(np.std((reps[b][q] - at_b(reps)[1])[~outside, 0], ddof=1)),
            "w clamped": judge(np.std((reps[b][q] - at_b(reps, clamp=True)[1])[:, 0], ddof=1))}
    swapped = int((r50(reps, hi) <= r50(reps, lo)).sum())
    return dict(lo=lo, hi=hi, t=t, trend=trend[0], diff=diff[0], seed=seed, **judge(boot[0]),
                swapped=swapped, outside=int(outside.sum()), sens=sens, bins=(diff[1:15], boot[1:15]))


def figure(point, reps, spread):
    err = lambda r, k: np.hypot(np.std(reps[r][k][:, 0], ddof=1), spread[k])  # one run: bootstrap and seed
    ref = list(csv.DictReader(l for l in open(Path(__file__).parent.parent / "docs/atlas2024_fig10b.csv") if l[0] != "#"))
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.6))
    for ax, (q, title) in zip(axes, QUANT.items()):
        order = sorted(A, key=lambda r: point[r]["R50"][0])
        ax.errorbar([point[r]["R50"][0] for r in order], [100 * point[r][q][0] for r in order],
                    xerr=[err(r, "R50") for r in order], yerr=[100 * err(r, q) for r in order],
                    color="#2a78d6", marker="o", ms=6, lw=2, elinewidth=1, label="A: more training data")
        for r in order:
            ax.annotate(A[r], (point[r]["R50"][0], 100 * point[r][q][0]), (4, 6), textcoords="offset points", fontsize=8)
        for (r, name), mark in zip(B.items(), "s^D"):
            ax.errorbar(point[r]["R50"][0], 100 * point[r][q][0], xerr=err(r, "R50"), yerr=100 * err(r, q),
                        color="#eb6834", marker=mark, ms=7, ls="", elinewidth=1, label=f"B: {name}")
        if q == "total":  # the figure has no modelling-only values
            ax.plot([float(d["r50_fig"]) for d in ref], [float(d["total_unc_pct"]) for d in ref], "x", color="#666666", label="ATLAS 2024, Fig. 10(b)")
            for d in ref:
                ax.annotate(d["tagger"], (float(d["r50_fig"]), float(d["total_unc_pct"])), (-4, 4), textcoords="offset points", ha="right", fontsize=7, color="#666666")
        ax.set(xscale="log", xlabel="R50 (background rejection at 50% signal efficiency)", ylabel=f"{title} (%)")
        ax.xaxis.set_major_formatter(matplotlib.ticker.ScalarFormatter())
        ax.xaxis.set_minor_formatter(matplotlib.ticker.LogFormatter(minor_thresholds=(2, 0.5)))
        ax.tick_params(which="both", labelsize=8)
        ax.grid(alpha=0.25)
    handles, labels = axes[0].get_legend_handles_labels()
    fig.legend(handles, labels, loc="upper center", ncol=5, frameon=False, fontsize=8)
    fig.text(0.01, 0.01, "Uncertainties follow ATLAS's approximate procedure. Bars: 1 s.d. of one run (bootstrap and 3-seed spread).\n"
             "Our detector terms are paired; the ATLAS points are unpaired, and exist for total uncertainty only.", fontsize=7, color="#666666")
    fig.tight_layout(rect=(0, 0.06, 1, 0.93))
    for ext in ("pdf", "png"):
        fig.savefig(root / f"h0_figure.{ext}", dpi=200)


if __name__ == "__main__":
    point, reps = collect()
    spread = {k: np.std([point[r][k][0] for r in SEEDS], ddof=1) for k in KEYS}
    print("run                  R50    total %  model %")
    for r in [*A, *B]:
        print(f"{r:19s} {point[r]['R50'][0]:6.1f}  {100 * point[r]['total'][0]:7.2f}  {100 * point[r]['model'][0]:7.2f}")
    print(f"3-seed spread: R50 {spread['R50']:.2f}, total {100 * spread['total']:.2f}, model {100 * spread['model']:.2f}")
    edges = np.arange(350, 3151, 200)
    results = {}
    for q, title in QUANT.items():
        print(f"\nrule 3, {title}, inclusive, %. error = sqrt(boot^2 + (1 + w^2 + (1-w)^2) seed^2), seed taken about the A slope")
        print(f"|B - trend| / error > {REJECT} rejects H0, 2 to {REJECT} is tension")
        res = results[q] = {b: rule3(point, reps, b, q) for b in B}
        for b, r in res.items():
            head = f"  {B[b]:20s} R50 {point[b]['R50'][0]:6.1f}"
            if r is None:
                print(f"{head}  outside A range, not used")
                continue
            note = f"  (A points swap order in {r['swapped']} replicas)" if r["swapped"] else ""
            print(f"{head}  between {A[r['lo']]} and {A[r['hi']]} (w {r['t']:.2f})  trend {100 * r['trend']:6.2f}  "
                  f"B - trend {100 * r['diff']:+6.2f}  boot {100 * r['boot']:5.2f}  seed {100 * r['seed']:5.2f}  "
                  f"error {100 * r['err']:5.2f}  pull {r['pull']:4.2f}  {r['verdict']}{note}")
        used = [r["verdict"] for r in res.values() if r]
        print("  H0 " + ("not testable: no B point inside the A range" if not used else "rejected" if "rejects" in used
                         else "not rejected" + (" (tension)" if "tension" in used else "")))
        inside = {b: r for b, r in res.items() if r}
        if inside:
            print("per pT bin, B - trend +- boot, trend at the inclusive R50. Descriptive only, never decides H0.")
            print("  pT GeV     " + "".join(f"{B[b]:>22s}" for b in inside))
            for i, (lo, hi) in enumerate(zip(edges[:-1], edges[1:])):
                cells = (f"{100 * r['bins'][0][i]:+.2f} +- {100 * r['bins'][1][i]:.2f}" for r in inside.values())
                print(f"  {lo:4d}-{hi:4d}  " + "".join(f"{c:>22s}" for c in cells))
    figure(point, reps, spread)
    print("\nfigure:", root / "h0_figure.pdf")
    print("\nsensitivity of rule 3 to replicas with B outside its A segment. (i) is the pre-registered result, (ii) and (iii) are checks")
    for q, res in results.items():
        for b, r in res.items():
            if r is None:
                continue
            rows = {"(i) pre-registered": r, "(ii) excluding them": r["sens"]["excluding them"], "(iii) w clamped": r["sens"]["w clamped"]}
            print(f"  {q}, {B[b]}: {r['outside']} of {len(reps[b][q])} replicas outside")
            for name, s in rows.items():
                print(f"    {name:20s} boot {100 * s['boot']:5.2f}  error {100 * s['err']:5.2f}  pull {s['pull']:5.3f}  {s['verdict']}")
