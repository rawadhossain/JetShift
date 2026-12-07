# python src/pairing.py
# Do the evaluation sets share events with test_nominal or the training files? A jet matches if
# label and event number agree and eta, pT are close (event numbers repeat across samples, and
# there is no channel number). The shuffled column is the accidental rate.
import os
from pathlib import Path
import h5py
import numpy as np

from uncertainty import DETECTOR

raw = Path(os.environ["DATA_DIR"]) / "raw"


def load(name):
    cols = {k: [] for k in ("labels", "fjet_pt", "fjet_eta", "EventInfo_mcEventNumber")}
    for fn in sorted(raw.glob(f"{name}_[0-9]*.h5")):
        with h5py.File(fn) as f:
            for k in cols:
                if k in f:
                    cols[k].append(f[k][:])
    y, pt, eta, ev = (np.concatenate(v) if v else None for v in cols.values())
    # the four background-modelling sets store event numbers as float32, so everyone is rounded
    key = None if ev is None else ev.astype(np.float32).astype(np.int64) * 2 + y.astype(np.int64)
    exact = (pt.astype(np.float32).view(np.uint32).astype(np.uint64) << np.uint64(32)) | eta.astype(np.float32).view(np.uint32)
    return key, pt, eta, exact


def match(q, ref, key):
    _, pt, eta, _ = q
    rkey, rpt, reta, _ = ref
    lo, hi = np.searchsorted(rkey, key), np.searchsorted(rkey, key, side="right")
    found = np.zeros(len(key), bool)
    for j in range((hi - lo).max()):
        i = np.flatnonzero(lo + j < hi)
        r = lo[i] + j
        found[i] |= (np.abs(eta[i] - reta[r]) < 0.05) & (np.abs(pt[i] / rpt[r] - 1) < 0.1)
    return found.mean()


def by_key(s):
    o = np.argsort(s[0], kind="stable")
    return tuple(a[o] for a in s)


refs = {n: by_key(load(n)) for n in ("test_nominal", "train_nominal")}
rng = np.random.default_rng(0)
print("set / reference / matched / shuffled event numbers / exact (pt, eta)")
for name in ["test_nominal", *DETECTOR, "ttbar_pythia", "ttbar_herwig", "cluster", "string", "angular", "dipole"]:
    q = load(name)
    for rname, ref in refs.items():
        if name == rname:
            continue
        exact = np.isin(q[3], ref[3]).mean()
        if q[0] is None:
            print(f"{name:13s} {rname:13s} no event number      exact {exact:.5f}", flush=True)
        else:
            print(f"{name:13s} {rname:13s} {match(q, ref, q[0]):.5f} {match(q, ref, rng.permutation(q[0])):.5f} {exact:.5f}", flush=True)
