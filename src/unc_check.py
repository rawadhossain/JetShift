# python src/unc_check.py pfn_90f_s0 [replicas]      (after predict.py)
# Every uncertainty component with bootstrap errors, plus its noise floor: the same formulas
# applied to random halves of one sample, averaged over many splits. Results also go to
# $DATA_DIR/unc_{run}.npz.
import os, sys
from multiprocessing import get_context
from pathlib import Path
import h5py
import numpy as np

import uncertainty as U

root = Path(os.environ["DATA_DIR"])
P = {}


def load(run):
    for k in ["test_nominal", *U.DETECTOR, "ttbar_pythia", "ttbar_herwig", "cluster", "string", "angular", "dipole"]:
        z = np.load(root / "preds" / f"{run}_{k}.npz")
        P["nominal" if k == "test_nominal" else k] = dict(y=z["labels"], s=z["predictions"], pt=z["pt"])
    sw = []
    for fn in sorted((root / "raw").glob("test_nominal_[0-9]*.h5"))[:38]:  # D14; paired.py uses them all
        with h5py.File(fn) as f:
            sw.append(f["EventInfo_mcEventWeights"][:, :10])  # calc.py uses nothing past column 9
    P["nominal"]["sw"] = np.concatenate(sw)
    assert len(P["nominal"]["sw"]) == len(P["nominal"]["y"])


def boot(i):
    return U.evaluate(U.resample(P, np.random.default_rng([0, i])))[0]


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
    run, n = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 100
    load(run)
    point = U.evaluate(P)[0]
    with get_context("fork").Pool(8) as pool:
        boots, nulls = pool.map(boot, range(n), 1), pool.map(null, range(n), 1)
    err = {k: np.std([b[k] for b in boots], axis=0, ddof=1) for k in point}
    floor = {k: np.mean([x[k] for x in nulls], axis=0) for k in nulls[0]}
    floor_sd = {k: np.std([x[k] for x in nulls], axis=0, ddof=1) for k in nulls[0]}
    floor["R50"] = floor_sd["R50"] = np.zeros_like(point["R50"])
    assert all(np.isfinite(v).all() for d in (point, err, floor) for v in d.values()), "nan/inf in results"
    np.savez(root / f"unc_{run}.npz", **{f"{w}_{k}": d[k] for w, d in
             (("point", point), ("boot", err), ("floor", floor), ("floorsd", floor_sd)) for k in point})

    def flag(k, i):  # SPEC rule 1
        if no_floor(k):
            return ">2 err, no floor" if point[k][i] > 2 * err[k][i] else "<2 err, no floor"
        return "resolved" if point[k][i] - floor[k][i] > 2 * err[k][i] else "not resolved"

    mark = {"resolved": "*", ">2 err, no floor": "(>2 err)"}
    no_floor = lambda k: k in ("R50", "scale") or k.startswith(("sig_I", "sig_F", "bkg_I", "bkg_F"))
    print(f"{run}, {n} replicas, inclusive, in %")
    for k in point:
        v, e, f, fs = (100 * d[k][0] for d in (point, err, floor, floor_sd))
        if k == "R50":
            print(f"  R50 {v / 100:.2f} +- {e / 100:.2f}")
        else:
            print(f"  {k:10s} {v:6.2f} +- {e:5.2f}   floor " + ("  n/a      " if no_floor(k) else f"{f:5.2f} ({fs:4.2f})") + f"  {flag(k, 0)}")
    edges = (U.EDGES / 1e3).astype(int)
    for k in ("cluster", "track", "sig_model", "bkg_model", "scale", "total"):
        print(f"{k} per pT bin, %: value +- boot [floor], * = resolved")
        for i in range(1, len(edges)):
            v, e, f = (100 * d[k][i] for d in (point, err, floor))
            extra = ""  # calc.py copies the 1150-1350 value into the next bin before extrapolating
            if k == "sig_model" and i >= len(U.MODEL_EDGES):
                extra = "  (copy of bin below)" if i == len(U.MODEL_EDGES) else "  (extrapolated)"
            print(f"  {edges[i - 1]:4d}-{edges[i]:4d}  {v:6.2f} +- {e:5.2f} [{'  n/a' if no_floor(k) else f'{f:5.2f}'}] {mark.get(flag(k, i), '')}{extra}")
