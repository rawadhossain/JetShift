# python src/unc_check.py pfn_90f_s0 [replicas]      (after predict.py)
# Every uncertainty component with bootstrap errors, plus its noise floor: the same formulas
# applied to random halves of one sample, averaged over many splits. Results also go to
# $DATA_DIR/unc_{run}.npz, with the R values of every replica for compare.py.
# SPEC rule 1 is applied here to the modelling and scale variations, in paired.py to the detector ones.
import hashlib, os, sys
from multiprocessing import get_context
from pathlib import Path
import h5py
import numpy as np

import uncertainty as U

root = Path(os.environ["DATA_DIR"])
P = {}

# component -> the variations behind it; it is resolved if any of them is
SCALE = {f"{who}_{s}": [f"{who}_{s}x2", f"{who}_{s}xp5"] for who in ("sig", "bkg") for s in ("ISR", "FSR")}
VARS = {"es": ["esup", "esdown"], "cer": ["cer"], "cpos": ["cpos"], "eff": ["teg", "tej"], "fake": ["tfl", "tfj"],
        "bias": ["bias"], "sig_model": ["ttbar_herwig"], "bkg_ps": ["dipole"], "bkg_had": ["cluster"], **SCALE}
for name, parts in (("cluster", ["es", "cer", "cpos"]), ("track", ["eff", "fake", "bias"]), ("bkg_model", ["bkg_ps", "bkg_had"]),
                    ("model", ["sig_model", "bkg_model"]), ("scale", list(SCALE)), ("total", ["cluster", "track", "model", "scale"])):
    VARS[name] = [v for p in parts for v in VARS[p]]
# the unpaired variations: (reference set, component whose noise floor applies)
UNPAIRED = {"ttbar_herwig": ("ttbar_pythia", "sig_model"), "dipole": ("angular", "bkg_ps"), "cluster": ("string", "bkg_had")}


def load(run):
    for k in ["test_nominal", *U.DETECTOR, "ttbar_pythia", "ttbar_herwig", "cluster", "string", "angular", "dipole"]:
        z = np.load(root / "preds" / f"{run}_{k}.npz")
        P["nominal" if k == "test_nominal" else k] = dict(y=z["labels"], s=z["predictions"], pt=z["pt"])
    sw = []
    for fn in sorted((root / "raw").glob("test_nominal_[0-9]*.h5"))[:38]:  # paper test size; paired.py uses them all
        with h5py.File(fn) as f:
            sw.append(f["EventInfo_mcEventWeights"][:, :10])  # calc.py uses nothing past column 9
    P["nominal"]["sw"] = np.concatenate(sw)
    assert len(P["nominal"]["sw"]) == len(P["nominal"]["y"])


def boot(i):
    # one generator per set: NaN drops change a set's length, and with a shared generator that
    # would shift the draws of every later set, so two models would no longer be resampled alike
    return U.evaluate({k: U.resample({k: d}, np.random.default_rng([0, i, j]))[k] for j, (k, d) in enumerate(P.items())})


def null(i):
    rng, nom = np.random.default_rng([1, i]), P["nominal"]

    def ratio(d, idx, add=None, edges=U.EDGES):
        idx, out = rng.permutation(idx), []
        for half in np.array_split(idx, 2):
            h = {k: d[k][half] for k in ("y", "s", "pt")}
            if add is not None:
                h = U.add_nominal(h, nom, add)
            out.append(U.rejection(h["y"], h["s"], h["pt"], np.ones(len(h["y"])), edges))
        return out[1] / out[0]

    one = np.ones(len(U.EDGES) + 1)
    # each variation gets its own split, otherwise max(up, down) would see the same draw twice
    R = {k: ratio(nom, len(nom["y"])) for k in U.DETECTOR}
    R["nominal"] = R["angular"] = R["string"] = one
    bkg = np.flatnonzero(nom["y"] == 0)
    R["dipole"], R["cluster"] = ratio(nom, bkg, add=1), ratio(nom, bkg, add=1)
    R["ttbar_herwig"] = ratio(P["ttbar_pythia"], len(P["ttbar_pythia"]["y"]), add=0, edges=U.MODEL_EDGES)
    R["ttbar_pythia"] = np.ones(len(U.MODEL_EDGES) + 1)
    # shower weights reuse the same jets, so there is no halves test for scale
    R.update({f"{who}_{s}": one for who in ("sig", "bkg") for s in U.SCALE})
    return U.uncertainties(R)


if __name__ == "__main__":
    run, n = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 200
    load(run)
    point, R = U.evaluate(P)
    with get_context("fork").Pool(8) as pool:
        out, nulls = pool.map(boot, range(n), 1), pool.map(null, range(n), 1)
    boots, reps = [o[0] for o in out], {k: np.array([o[1][k] for o in out]) for k in R}
    err = {k: np.std([b[k] for b in boots], axis=0, ddof=1) for k in point}
    floor = {k: np.mean([x[k] for x in nulls], axis=0) for k in nulls[0]}
    floor_sd = {k: np.std([x[k] for x in nulls], axis=0, ddof=1) for k in nulls[0]}
    floor["R50"] = floor_sd["R50"] = np.zeros_like(point["R50"])
    assert all(np.isfinite(v).all() for d in (point, err, floor) for v in d.values()), "nan/inf in results"

    # signed shifts: unpaired sets have to clear their floor by 2 errors, scale reuses the
    # same jets and only has to clear 2 errors (reweights nominal jets, no noise floor)
    shift, res = {}, {}
    for v in [*UNPAIRED, *(x for xs in SCALE.values() for x in xs)]:
        ref, comp = UNPAIRED.get(v, ("nominal", None))
        s, e = R[v] / R[ref] - 1, np.std(reps[v] / reps[ref] - 1, axis=0, ddof=1)
        f = floor[comp][:len(s)] if comp else 0
        shift[v] = s, e, np.broadcast_to(f, s.shape)
        res[v] = np.zeros(len(U.EDGES) + 1, bool)
        res[v][:len(s)] = np.abs(s) - f > 2 * e
    res["ttbar_herwig"][len(U.MODEL_EDGES):] = False  # not measured above 1350 GeV
    flags = {k: np.any([res[v] for v in vs], axis=0) for k, vs in VARS.items() if all(v in res for v in vs)}

    # same jets for two runs, or compare.py must not pair their replicas
    jets = hashlib.sha256(b"".join(P[k][c].tobytes() for k in P if k not in U.DETECTOR for c in ("y", "pt"))).hexdigest()
    np.savez(root / f"unc_{run}.npz", jets=jets, **{f"{w}_{k}": d[k] for w, d in
             (("point", point), ("boot", err), ("floor", floor), ("floorsd", floor_sd)) for k in point},
             **{f"R_{k}": v for k, v in R.items()}, **{f"rep_{k}": v for k, v in reps.items()},
             **{f"res_{k}": v for k, v in flags.items()})

    edges = (U.EDGES / 1e3).astype(int)
    no_floor = lambda k: k in ("R50", "scale") or k.startswith(("sig_I", "sig_F", "bkg_I", "bkg_F"))

    def label(k, i):
        if k == "R50":
            return ""
        if k == "sig_model" and i >= len(U.MODEL_EDGES):  # calc.py copies, then extrapolates
            return "n/a (not measured)"
        if k not in flags:
            return "see paired.py"
        return "resolved" if flags[k][i] else "not resolved"

    print(f"{run}, {n} replicas, in %. Rule 1, signed shift s: unpaired sets |s| - floor > 2 err, scale |s| > 2 err")
    print("signed inclusive shift per unpaired variation: s +- err [floor]")
    for v, (s, e, f) in shift.items():
        print(f"  {v:13s} {100 * s[0]:+6.2f} +- {100 * e[0]:5.2f} [{100 * f[0]:5.2f}]  {'resolved' if res[v][0] else 'not resolved'}")
    print("components, inclusive: value +- boot, floor")
    for k in point:
        v, e, f, fs = (100 * d[k][0] for d in (point, err, floor, floor_sd))
        if k == "R50":
            print(f"  R50 {v / 100:.2f} +- {e / 100:.2f}")
        else:
            print(f"  {k:10s} {v:6.2f} +- {e:5.2f}   floor " + ("  n/a      " if no_floor(k) else f"{f:5.2f} ({fs:4.2f})") + f"  {label(k, 0)}")
    for k in ("cluster", "track", "sig_model", "bkg_model", "scale", "total"):
        print(f"{k} per pT bin, %: value +- boot [floor]")
        for i in range(1, len(edges)):
            v, e, f = (100 * d[k][i] for d in (point, err, floor))
            print(f"  {edges[i - 1]:4d}-{edges[i]:4d}  {v:6.2f} +- {e:5.2f} [{'  n/a' if no_floor(k) else f'{f:5.2f}'}]  {label(k, i)}")
