# python src/paired.py pfn_90f_s0 [replicas]      (after predict.py and unc_check.py)
# Detector components on matched jets only. The variation sets are re-processed test_nominal
# jets, so each variation jet is compared with its own twin and the sample noise cancels.
# Not quite all of them: see "semi-paired" in load().
import os, sys
from multiprocessing import get_context
from pathlib import Path
import h5py
import numpy as np
import torch

import data, models
import uncertainty as U

root = Path(os.environ["DATA_DIR"])
PAIRS, NOM = {}, {}


def meta(name):
    cols = {k: [] for k in ("labels", "fjet_pt", "fjet_eta", "EventInfo_mcEventNumber")}
    for fn in sorted((root / "raw").glob(f"{name}_[0-9]*.h5")):
        with h5py.File(fn) as f:
            for k in cols:
                cols[k].append(f[k][:])
    y, pt, eta, ev = (np.concatenate(v) for v in cols.values())
    exact = (pt.view(np.uint32).astype(np.uint64) << np.uint64(32)) | eta.view(np.uint32)
    return y, pt, ev, exact


def nominal_scores(run, net, inputs):
    # all of test_nominal, scored here so that twins come from the same GPU as the variations
    out = root / "preds" / f"{run}_test_nominal_all.npz"
    if not out.exists():
        net.cuda().eval()
        s = []
        for x, *_ in data.iter_chunks(sorted((root / "raw").glob("test_nominal_[0-9]*.h5")), shuffle=False, **inputs):
            x = torch.from_numpy(x).cuda()
            with torch.no_grad():
                s.append(torch.cat([torch.sigmoid(net(x[i:i + 4096])) for i in range(0, len(x), 4096)]).cpu().numpy())
        np.savez(out, predictions=np.concatenate(s))
    return np.load(out)["predictions"]


def load(run):
    torch.backends.cuda.matmul.allow_tf32 = False
    net, inputs = models.load(run.split("_")[0], root / "runs" / run / "best.pt")  # inputs: Exp B cuts
    NOM["s"] = nominal_scores(run, net, inputs)
    NOM["y"], NOM["pt"], ev, exact = meta("test_nominal")
    assert len(NOM["s"]) == len(NOM["y"]) and np.isfinite(NOM["s"]).all()
    old = np.load(root / "preds" / f"{run}_test_nominal.npz")["predictions"]
    print(f"scores vs saved on files 000-037: {(np.abs(NOM['s'][:len(old)] - old) > 1e-5).sum()} jets differ by > 1e-5")
    order = np.argsort(exact)
    exact = exact[order]
    assert (exact[1:] != exact[:-1]).all(), "two nominal jets with the same (pt, eta)"
    print(f"set      jets      matched  fraction  twins in files 038+  repeats dropped  (test_nominal: {len(order)} jets)")
    for k in U.DETECTOR:
        y, pt, vev, vexact = meta(k)
        z = np.load(root / "preds" / f"{run}_{k}.npz")
        # predict.py dropped the NaN scores (smeared clusters with negative energy): find those jets again
        ok = np.ones(len(y), bool)
        if len(z["labels"]) != len(y):
            files = sorted((root / "raw").glob(f"{k}_[0-9]*.h5"))
            ok = np.concatenate([np.isfinite(x).all((1, 2)) for x, *_ in data.iter_chunks(files, shuffle=False, **inputs)])
        assert np.array_equal(y[ok], z["labels"]) and np.array_equal(pt[ok], z["pt"]), k
        y, vev, vexact = y[ok], vev[ok], vexact[ok]
        pos = np.minimum(np.searchsorted(exact, vexact), len(order) - 1)
        j = order[pos]
        hit = (exact[pos] == vexact) & (NOM["y"][j] == y) & (ev[j] == vev)
        i = np.flatnonzero(hit)
        i = i[np.unique(j[i], return_index=True)[1]]  # teg holds some jets twice, keep one
        # teg, tej, tfl, tfj share only background jets with test_nominal. There each side keeps
        # its own signal to set the 50% threshold ("semi-paired").
        own = None if (y[i] == 1).any() else (z["predictions"][y == 1], z["pt"][y == 1])
        PAIRS[k] = j[i], z["predictions"][i], own
        print(f"{k:7s} {len(y):8d} {hit.sum():9d}   {hit.mean():.4f}   {(j[i] >= len(old)).mean():.3f}   {hit.sum() - len(i)}{'   semi-paired' if own else ''}", flush=True)


def counts(n, *seed):  # bootstrap multiplicities; replica -1 is the point estimate
    if seed[0] < 0:
        return np.ones(n)
    return np.bincount(np.random.default_rng([2, *seed]).integers(0, n, n), minlength=n).astype(float)


def ratios(i):
    # one set of bootstrap counts over the nominal jets, shared by every variation, so that
    # up/down and the cluster terms stay correlated the way they are in the data
    w, sig = counts(len(NOM["y"]), i), NOM["y"] == 1
    one = np.ones(len(U.EDGES) + 1)
    R = {k: one for k in ("nominal", "angular", "dipole", "cluster", "string")}
    R["ttbar_pythia"] = R["ttbar_herwig"] = np.ones(len(U.MODEL_EDGES) + 1)
    R.update({f"{who}_{s}": one for who in ("sig", "bkg") for s in U.SCALE})
    for m, (k, (j, s, own)) in enumerate(PAIRS.items()):
        y, pt, ref, wj = NOM["y"][j], NOM["pt"][j], NOM["s"][j], w[j]
        var = y, s, pt, wj
        ref = y, ref, pt, wj
        if own:
            sig_s, sig_pt = own
            var = [np.concatenate(a) for a in zip(var, (np.ones(len(sig_s)), sig_s, sig_pt, counts(len(sig_s), i, m)))]
            ref = [np.concatenate(a) for a in zip(ref, (NOM["y"][sig], NOM["s"][sig], NOM["pt"][sig], w[sig]))]
        R[k] = U.rejection(*var) / U.rejection(*ref)
    return R


if __name__ == "__main__":
    run, n = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 100
    load(run)
    R = ratios(-1)
    point = U.uncertainties(R)
    with get_context("fork").Pool(8) as pool:
        reps = pool.map(ratios, range(n), 1)
    boots = [U.uncertainties(r) for r in reps]
    comps = ["es", "cer", "cpos", "cluster", "eff", "fake", "bias", "track"]
    err = {k: np.std([b[k] for b in boots], axis=0, ddof=1) for k in comps}
    np.savez(root / f"paired_{run}.npz", **{f"{w}_{k}": d[k] for w, d in (("point", point), ("boot", err)) for k in comps})
    un = np.load(root / f"unc_{run}.npz")

    def row(name, k, i):
        u, f, v, e = (100 * a[i] for a in (un[f"point_{k}"], un[f"floor_{k}"], point[k], err[k]))
        note = "  (semi)" if k in ("eff", "fake", "track") else ""
        print(f"  {name:9s} {u:6.2f}  {f:5.2f}   {v:6.2f} +- {e:5.2f}  {'resolved' if v > 2 * e else 'not resolved'}{note}")

    print(f"{run}, {n} replicas, %: unpaired value, unpaired floor, paired +- boot")
    for k in comps:
        row(k, k, 0)
    for k in ("cluster", "track"):
        print(f"{k} per pT bin")
        for i, lo in enumerate((U.EDGES[:-1] / 1e3).astype(int), 1):
            row(f"{lo}-{lo + 200}", k, i)
    # signed, because |x| of a shift near zero passes the 2-error rule more often than it should
    print("signed inclusive R50 shift per set, R_var/R_ref - 1")
    for k in U.DETECTOR:
        v, e = R[k][0] - 1, np.std([r[k][0] for r in reps], ddof=1)
        print(f"  {k:7s} {100 * v:+6.2f} +- {100 * e:4.2f}")
