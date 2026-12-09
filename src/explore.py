# python src/explore.py > results/explore.log      (CPU, from the npz files)
# Exploratory looks at the F2 groups. Not pre-registered, no verdicts.
import numpy as np

from followup import C20, TENF, versus
from h0_test import collect

PARTS = ["sig_model", "bkg_ps", "bkg_had", "bkg_model", "cluster", "track", "scale"]


def say(line):
    print("exploratory, not pre-registered | " + line)


point, reps = collect([*C20, *TENF], ["model", *PARTS])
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
