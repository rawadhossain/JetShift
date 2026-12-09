# python src/compare.py runA runB [--seeds s0 s1 s2]      (after unc_check.py and paired.py on each)
# SPEC rule 2. Both runs were bootstrapped with the same counts per jet, so replica i of A and
# replica i of B can be subtracted. Detector components are the paired ones, modelling and
# scale come from unc_check.py. The two halves draw the nominal jets separately.
import argparse, os
from pathlib import Path
import numpy as np

import uncertainty as U

root = Path(os.environ["DATA_DIR"])
COMPS = ["es", "cer", "cpos", "cluster", "eff", "fake", "bias", "track",
         "sig_model", "bkg_ps", "bkg_had", "bkg_model", "model", "scale", "total"]
REPLICAS = 200  # fixed before any result


def load(run):
    un, pa = np.load(root / f"unc_{run}.npz"), np.load(root / f"paired_{run}.npz")

    def values(i=None):  # i: replica, None: point estimate
        pick = lambda z, k: z[f"R_{k}"] if i is None else z[f"rep_{k}"][i]
        R = {k[2:]: pick(un, k[2:]) for k in un.files if k.startswith("R_")}
        for k in U.DETECTOR:  # uncertainties() divides by nominal again
            R[k] = pick(pa, k) * R["nominal"]
        out = {"R50": R["nominal"], **U.uncertainties(R)}
        assert all(np.isfinite(v).all() for v in [*R.values(), *out.values()]), f"{run}, replica {i}: non-finite value"
        return out

    n = len(un["rep_nominal"])
    assert n == len(pa["rep_esup"]) == REPLICAS, f"{run}: {n} unc_check and {len(pa['rep_esup'])} paired replicas, need {REPLICAS}"
    return values, n, str(un["jets"])


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("a")
    p.add_argument("b")
    p.add_argument("--seeds", nargs=3, help="the three Exp C runs, for seed_spread")
    args = p.parse_args()
    (va, n, ja), (vb, nb, jb) = load(args.a), load(args.b)
    assert ja == jb, "the two runs were not evaluated on the same jets"
    point = {k: va()[k] - vb()[k] for k in COMPS}
    reps = [(va(i), vb(i)) for i in range(n)]
    boot = {k: np.std([x[k] - y[k] for x, y in reps], axis=0, ddof=1) for k in COMPS}

    spread = None
    if args.seeds:
        three = [load(r)[0]() for r in args.seeds]
        spread = {k: np.std([v[k] for v in three], axis=0, ddof=1) for k in COMPS}
    assert all(np.isfinite(v).all() for d in (point, boot, spread or {}) for v in d.values()), "non-finite result"

    edges = (U.EDGES / 1e3).astype(int)
    rows = ["inclusive", *(f"{lo}-{hi}" for lo, hi in zip(edges[:-1], edges[1:]))]
    print(f"{args.a} minus {args.b}, {n} joint replicas, %. Rule 2: |diff| > 2 sqrt(boot^2 + 2 seed_spread^2), each row a single comparison")
    print("seed spread from " + " ".join(args.seeds) if args.seeds else "NO SEED SPREAD (--seeds): no verdicts")
    for k in COMPS:
        print(k)
        for i, name in enumerate(rows):
            d, e = 100 * point[k][i], 100 * boot[k][i]
            tail = ""
            if spread:
                s = 100 * spread[k][i]
                tail = f"  seed {s:5.2f}  {'differ' if abs(d) > 2 * np.sqrt(e ** 2 + 2 * s ** 2) else 'no difference'}"
            print(f"  {name:10s} {d:+7.2f} +- {e:5.2f}{tail}")
