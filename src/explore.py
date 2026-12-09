# python src/explore.py > results/explore.log      (CPU, from the npz files)
# Exploratory looks at the F2 groups. Not pre-registered, no verdicts.
import numpy as np

from scipy.stats import t

from followup import C20, SEEDS, SLOPE, TENF, TENF_0, versus
from h0_test import collect

PARTS = ["sig_model", "bkg_ps", "bkg_had", "bkg_model", "cluster", "track", "scale"]


def say(line):
    print("exploratory, not pre-registered | " + line)


point, reps = collect([*C20, *TENF, *SEEDS, TENF_0], ["R50", "model", *PARTS])
incl = lambda d: {r: {k: 100 * v[..., 0] for k, v in d[r].items()} for r in d}
say("hardest 20 trained on 3M jets (seeds 1-3) minus all constituents trained on 1M jets (seeds 11-13), %")
say("the groups differ in input information and in training-set size; approximate ATLAS procedure")
say("by component, inclusive. error = sqrt(b^2 + sd_c20^2/3 + sd_10f^2/3), as in F2")
for k in PARTS:
    d, e, _ = versus(incl(point), incl(reps), C20, TENF, k)
    say(f"  {k:10s} {d:+6.2f} +- {e:5.2f}")

say("modelling uncertainty per pT bin. error = joint bootstrap of the difference of means only, no seed term")
mean = lambda d, g: 100 * np.mean([d[r]["model"] for r in g], axis=0)
diff = mean(point, C20) - mean(point, TENF)
err = np.std(mean(reps, C20) - mean(reps, TENF), axis=0, ddof=1)
for i, lo in enumerate(range(350, 3150, 200), 1):
    note = "  (signal modelling not measured here, filled in from lower pT)" if lo >= 1350 else ""
    say(f"  {lo:4d}-{lo + 200:4d} GeV  {diff[i]:+6.2f} +- {err[i]:5.2f}{note}")

# the locked F2 slope comes from two seed-0 runs; the same 1M-3M slope from seed means instead
r50 = lambda g: np.mean([np.log(point[r]["R50"][0]) for r in g])
u = lambda g: np.mean([100 * point[r]["model"][0] for r in g])
d, e, nu = versus(incl(point), incl(reps), C20, TENF, "model")
crit, dln = t.ppf(0.95, nu) * e, r50(C20) - r50(TENF)
say("F2 R50 adjustment with other 1M-3M slopes. slope = (mean model 3M - mean model 1M) / (mean ln R50 3M - mean ln R50 1M)")
say(f"deciding difference {d:+.2f}, mean ln R50 c20 - 10f {dln:+.4f}, one-sided threshold {crit:.2f}. The locked verdict does not change")
for label, low in (("locked: 3M seed 0 against 1M seed 0", None), ("3M 5-seed mean against 1M seed 0", [TENF_0]),
                   ("3M 5-seed mean against 1M 4-seed mean (includes seeds 11-13 of F2)", [TENF_0, *TENF])):
    slope = SLOPE if low is None else (u(SEEDS) - u(low)) / (r50(SEEDS) - r50(low))
    say(f"  {label:68s} slope {slope:6.2f}  adjusted difference {d - slope * dln:+.2f}")
