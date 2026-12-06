# Approximate uncertainties following the official calc.py / plot_everything.py (master, 3287baa).
# Every result is [inclusive, 14 pT bins, last bin repeated], the official binned_br with the
# inclusive value in front.
import numpy as np
from sklearn.metrics import roc_curve

EDGES = np.linspace(350e3, 3150e3, 15)  # jet pT in MeV
MODEL_EDGES = EDGES[:6]                 # ttbar sets are only measured up to 1350 GeV
WP = 0.5
DETECTOR = ["esup", "esdown", "cer", "cpos", "teg", "tej", "tfl", "tfj", "bias"]
SCALE = {"ISRx2": 4, "ISRxp5": 9, "FSRx2": 6, "FSRxp5": 7}  # shower-weight columns, from calc.py


def r50(y, s, w=None, wp=WP):  # official rule: first ROC point with tpr > wp
    fpr, tpr, _ = roc_curve(y, s, sample_weight=w)
    return 1 / fpr[np.argmax(tpr > wp)]


def r50_interp(y, s, w=None):  # cross-check at exactly 50%
    fpr, tpr, _ = roc_curve(y, s, sample_weight=w)
    return 1 / np.interp(WP, tpr, fpr)


def rejection(y, s, pt, w, edges=EDGES, f=r50):
    out = np.empty(len(edges) + 1)
    out[0] = f(y, s, w)
    for i in range(len(edges) - 1):
        m = (pt > edges[i]) & (pt < edges[i + 1])
        out[i + 1] = f(y[m], s[m], w[m])
    out[-1] = out[-2]
    return out


def add_nominal(d, nom, label):
    m = nom["y"] == label
    return {k: np.concatenate([d[k], nom[k][m]]) for k in ("y", "s", "pt")}


def rejections(P, f=r50):
    # P[name] = dict(y, s, pt); P["nominal"] also has sw, the (n, 27) shower weights
    nom, R = P["nominal"], {}
    ones = lambda d: np.ones(len(d["y"]))
    R["nominal"] = rejection(nom["y"], nom["s"], nom["pt"], ones(nom), f=f)
    for k in DETECTOR:
        d = P[k]
        R[k] = rejection(d["y"], d["s"], d["pt"], ones(d), f=f)
    for k in ("ttbar_pythia", "ttbar_herwig"):
        d = add_nominal(P[k], nom, 0)
        R[k] = rejection(d["y"], d["s"], d["pt"], ones(d), MODEL_EDGES, f)
    for k in ("cluster", "string", "angular", "dipole"):
        d = add_nominal(P[k], nom, 1)
        R[k] = rejection(d["y"], d["s"], d["pt"], ones(d), f=f)
    for t, who in ((1, "sig"), (0, "bkg")):
        for name, c in SCALE.items():
            w = np.ones(len(nom["y"]))
            w[nom["y"] == t] = (nom["sw"][:, c] / nom["sw"][:, 0])[nom["y"] == t]
            R[f"{who}_{name}"] = rejection(nom["y"], nom["s"], nom["pt"], w, f=f)
    return R


def uncertainties(R):
    rel = lambda a, b="nominal": np.abs(R[a] / R[b] - 1)
    big = lambda a, b: np.maximum(rel(a), rel(b))
    quad = lambda *a: np.sqrt(sum(x ** 2 for x in a))
    U = {"es": big("esup", "esdown"), "cer": rel("cer"), "cpos": rel("cpos"),
         "eff": big("teg", "tej"), "fake": big("tfl", "tfj"), "bias": rel("bias")}
    U["cluster"] = quad(U["es"], U["cer"], U["cpos"])
    U["track"] = quad(U["eff"], U["fake"], U["bias"])
    sm = rel("ttbar_herwig", "ttbar_pythia")  # [inclusive, 5 bins, repeat]
    U["sig_model"] = np.full(len(EDGES) + 1, sm[1:].max())  # bins above 1350 GeV: largest value
    U["sig_model"][0], U["sig_model"][1:len(sm)] = sm[0], sm[1:]
    U["bkg_ps"], U["bkg_had"] = rel("dipole", "angular"), rel("cluster", "string")
    U["bkg_model"] = quad(U["bkg_ps"], U["bkg_had"])
    U["model"] = quad(U["sig_model"], U["bkg_model"])
    for who in ("sig", "bkg"):
        for s in ("ISR", "FSR"):
            U[f"{who}_{s}"] = big(f"{who}_{s}x2", f"{who}_{s}xp5")
    U["scale"] = quad(U["sig_ISR"], U["sig_FSR"], U["bkg_ISR"], U["bkg_FSR"])
    U["total"] = quad(U["cluster"], U["track"], U["model"], U["scale"])
    return U


def resample(P, rng):
    Q = {}
    for k, d in P.items():
        i = rng.integers(0, len(d["y"]), len(d["y"]))
        Q[k] = {n: a[i] for n, a in d.items()}
    return Q


def bootstrap(P, n=100, seed=0, f=r50):
    rng = np.random.default_rng(seed)
    runs = []
    for _ in range(n):
        R = rejections(resample(P, rng), f)
        runs.append({"R50": R["nominal"], **uncertainties(R)})
    return {k: np.std([r[k] for r in runs], axis=0, ddof=1) for k in runs[0]}


def evaluate(P, f=r50):
    R = rejections(P, f)
    return {"R50": R["nominal"], **uncertainties(R)}, R
