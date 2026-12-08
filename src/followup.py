# python src/followup.py      (after predict.py, unc_check.py and paired.py on every run it names)
# F1 to F3 of docs/FOLLOWUP.md, inclusive values only. A follow-up to Stage 2, not part of rule 3.
import numpy as np
from scipy.stats import t

from compare import COMPS
from h0_test import A, collect


def tags(stem, *seeds):
    return [f"pfn_s2_{stem}_s{s}" for s in seeds]


LAPTOP, COLAB = tags("30f", 0, 3, 4), tags("30f", 1, 2)
SEEDS = [*LAPTOP, *COLAB]
S1LAP = "pfn_s2_30f_s1lap"  # same-seed cross-check only
C20, TENF = tags("30f_c20", 1, 2, 3), tags("10f", 11, 12, 13)
C20_0, TENF_0 = "pfn_s2_30f_c20_s0", "pfn_s2_10f_s0"
SLOPE = 33.29  # modelling points per unit ln R50, A segment 1M-3M, seed 0. Fixed in the protocol


def versus(point, reps, g1, g2, k):  # mean of group 1 minus mean of group 2, its error and Welch dof
    mean = lambda d, g: np.mean([d[r][k] for r in g], axis=0)
    boot = np.var(mean(reps, g1) - mean(reps, g2), ddof=1)  # same counts per jet in every run
    seed = [np.var([point[r][k] for r in g], ddof=1) / len(g) for g in (g1, g2)]
    var = boot + sum(seed)
    nu = var ** 2 / sum(v ** 2 / (len(g) - 1) for v, g in zip(seed, (g1, g2)))  # boot: very many dof
    return mean(point, g1) - mean(point, g2), np.sqrt(var), nu


if __name__ == "__main__":
    point, reps = collect([*dict.fromkeys([*SEEDS, S1LAP, *C20, *TENF, C20_0, TENF_0, *A])], ["R50", *COMPS])
    for r in point:  # inclusive only, uncertainties in %
        for k in point[r]:
            unit = 1 if k == "R50" else 100
            point[r][k], reps[r][k] = unit * point[r][k][0], unit * reps[r][k][:, 0]
    val = lambda runs, k: np.array([point[r][k] for r in runs])

    print("run                  R50    total %  model %")
    for r in [*SEEDS, S1LAP, C20_0, *C20, TENF_0, *TENF]:
        print(f"{r:19s} {point[r]['R50']:6.1f}  {point[r]['total']:7.2f}  {point[r]['model']:7.2f}")

    t3 = t.ppf(0.975, 3)
    print("\nF1, 3M: laptop s0 s3 s4, Colab s1 s2. R50 as is, the rest in %")
    print(f"offset = mean(laptop) - mean(Colab), detected if |offset| > {t3:.2f} x error (pooled sd, 3 dof)")
    print("component    mean  sd(5)  pooled   boot  sd/boot   offset +- err    platform                  s1lap - s1 +- boot")
    for k in ["R50", *COMPS]:
        sd = np.std(val(SEEDS, k), ddof=1)
        pooled = np.sqrt((2 * np.var(val(LAPTOP, k), ddof=1) + np.var(val(COLAB, k), ddof=1)) / 3)
        boot = np.mean([np.std(reps[r][k], ddof=1) for r in SEEDS])
        off, err = val(LAPTOP, k).mean() - val(COLAB, k).mean(), pooled * np.sqrt(1 / 3 + 1 / 2)
        found = "detected" if abs(off) > t3 * err else f"not seen, |off| < {abs(off) + t3 * err:.2f}"
        same, same_err = point[S1LAP][k] - point[COLAB[0]][k], np.std(reps[S1LAP][k] - reps[COLAB[0]][k], ddof=1)
        print(f"{k:10s} {val(SEEDS, k).mean():6.2f} {sd:6.2f}  {pooled:6.2f} {boot:6.2f}  {sd / boot if boot else float('nan'):7.2f}  "
              f"{off:+7.2f} +- {err:5.2f}  {found:24s}  {same:+7.2f} +- {same_err:5.2f}")
    print(f"R50 per-training sd: ours {np.std(val(SEEDS, 'R50'), ddof=1):.2f} (5 seeds, 3M jets, itself about 35% uncertain)")
    print(f"ATLAS Table 4 (9M jets, about 25% uncertain): at most {1.8 * np.sqrt(10):.2f}, "
          f"{np.sqrt(1.8 ** 2 - 0.70 ** 2) * np.sqrt(10):.2f} with a 0.70 statistical part removed")

    print("\nF2, hardest 20 (3M) minus all constituents (1M), %. error = sqrt(b^2 + sd_c20^2/n + sd_10f^2/n)")
    for label, g1, g2 in (("deciding: c20 s1-s3, 10f s11-s13", C20, TENF), ("reported only: with the seed-0 runs", [C20_0, *C20], [TENF_0, *TENF])):
        dr, er, _ = versus(point, reps, g1, g2, "R50")
        matched = abs(dr) <= 2 * er
        dln = np.log(val(g1, "R50")).mean() - np.log(val(g2, "R50")).mean()
        print(f"{label}\n  R50 {val(g1, 'R50').mean():.2f} and {val(g2, 'R50').mean():.2f}, difference {dr:+.2f} +- {er:.2f}: "
              f"{'' if matched else 'not '}matched (2 x error)")
        for k in ("model", "total"):
            d, e, nu = versus(point, reps, g1, g2, k)
            crit = t.ppf(0.95, nu) * e
            print(f"  {k:5s} difference {d:+.2f} +- {e:.2f}, nu {nu:.2f}, one-sided threshold t(0.95) x error = {crit:.2f}")
            if k == "model":
                adj = d - SLOPE * dln
                beyond = [x < -crit for x in (d, adj)]
                for name, x, b in zip(("unadjusted", "R50-adjusted"), (d, adj), beyond):
                    print(f"    {name:12s} {x:+.2f}  {'beyond' if b else 'not beyond'}")
                if g1 == C20:
                    outcome = "inconclusive" if not matched else "confirmed" if all(beyond) else "not confirmed"
        if g1 == C20:
            print(f"  F2 outcome: {outcome}")

    print("\nF3, descriptive: slope against ln R50 over the 5 seeds, points of uncertainty per unit")
    x = np.log(val(SEEDS, "R50"))
    _, m1, m3, m9 = A  # rule 3's A trend is piecewise, so give both segments that meet at 3M
    for k in ("total", "model"):
        y = val(SEEDS, k)
        slope, icept = np.polyfit(x, y, 1)
        se = np.sqrt(np.sum((y - slope * x - icept) ** 2) / (len(x) - 2) / np.sum((x - x.mean()) ** 2))
        seg = [np.diff(val(g, k))[0] / np.diff(np.log(val(g, "R50")))[0] for g in ((m1, m3), (m3, m9))]
        print(f"  {k:6s} 3M seeds {slope:+7.2f} +- {se:5.2f}   A trend 1M-3M {seg[0]:+7.2f}, 3M-9M {seg[1]:+7.2f}")
