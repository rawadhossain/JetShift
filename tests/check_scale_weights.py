"""Sanity check of the ISR/FSR shower-weight columns: do up and down move observables
in opposite directions? Weighted means on test_nominal_000 background jets.
Run: python tests/check_scale_weights.py"""
import os
import h5py, numpy as np

f = h5py.File(os.environ["DATA_DIR"] + "/raw/test_nominal_000.h5")
bkg = f["labels"][:] == 0
x = {"D2": f["fjet_D2"][:], "Tau32": f["fjet_Tau3_wta"][:] / f["fjet_Tau2_wta"][:],
     "n_const": (f["fjet_clus_pt"][:] > 0).sum(1).astype(float)}
sw = f["EventInfo_mcEventWeights"][:]
ok = bkg & np.isfinite(x["D2"]) & np.isfinite(x["Tau32"])
print("bkg jets", ok.sum())


def wmean(v, w):
    m = (w * v).sum() / w.sum()
    return m, np.sqrt((w ** 2 * (v - m) ** 2).sum()) / w.sum()  # approximate standard error


nom = {k: wmean(v[ok], np.ones(ok.sum())) for k, v in x.items()}
print("nominal  ", {k: round(m, 4) for k, (m, e) in nom.items()})
for name, c in (("FSR x2", 6), ("FSR x0.5", 7), ("ISR x2", 4), ("ISR x0.5", 9)):
    w = (sw[:, c] / sw[:, 0])[ok]
    out = []
    for k, v in x.items():
        m, e = wmean(v[ok], w)
        out.append(f"{k} {m - nom[k][0]:+.4f} +- {e:.4f}")
    print(f"{name:9s} col {c}  eff.N {w.sum() ** 2 / (w ** 2).sum():8.0f}  " + "  |  ".join(out))
