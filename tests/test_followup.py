# followup.py and the new h0_test.py checks on made-up npz files, so every number is known.
# No data and no DATA_DIR needed.
import os, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from scipy.stats import ttest_ind

SRC = Path(__file__).resolve().parents[1] / "src"
sys.path.insert(0, str(SRC))
import uncertainty as U

tmp = tempfile.TemporaryDirectory()
d = Path(tmp.name)
common = np.random.default_rng(7).normal(0, 1, 200)  # shared by all runs, like the joint bootstrap


def make(run, r50, m, noise=0.0, own=0.0, mjit=0.0):
    # only signal modelling is non-zero, so total = model = m. own: extra R50 scatter, mjit: scatter of m
    nom, rnom = np.full(16, float(r50)), r50 * (1 + noise * common + own)[:, None] * np.ones(16)
    sets = {"nominal": (nom, rnom), "ttbar_pythia": (np.ones(7), np.ones((200, 7))),
            "ttbar_herwig": (np.full(7, 1 - m / 100), 1 - (m + mjit + np.zeros(200))[:, None] / 100 * np.ones(7))}
    for k in ("angular", "dipole", "cluster", "string"):
        sets[k] = np.ones(16), np.ones((200, 16))
    for k in [*U.DETECTOR, *(f"{who}_{s}" for who in ("sig", "bkg") for s in U.SCALE)]:
        sets[k] = nom, rnom
    np.savez(d / f"unc_{run}.npz", jets="x", **{f"R_{k}": v[0] for k, v in sets.items()}, **{f"rep_{k}": v[1] for k, v in sets.items()})
    np.savez(d / f"paired_{run}.npz", **{f"R_{k}": np.ones(16) for k in U.DETECTOR}, **{f"rep_{k}": np.ones((200, 16)) for k in U.DETECTOR})


def go(script, code=0):
    p = subprocess.run([sys.executable, SRC / script], env={**os.environ, "DATA_DIR": str(d)}, capture_output=True, text=True)
    assert p.returncode == code, p.stdout[-3000:] + p.stderr[-3000:]
    return p.stdout + p.stderr


def three_m(r50):  # R50 of s0 s3 s4 s1 s2, with m exactly 30 + 10 ln(R50/80)
    for s, r in zip((0, 3, 4, 1, 2), r50):
        make(f"pfn_s2_30f_s{s}", r, 30 + 10 * np.log(r / 80))


def f2(c20, tenf, rc=(70, 71, 72), rt=(70, 71, 72), jit=0.0):
    for i, s in enumerate((1, 2, 3)):
        make(f"pfn_s2_30f_c20_s{s}", rc[i], c20[i], mjit=jit if i == 0 else 0.0)
        make(f"pfn_s2_10f_s{10 + s}", rt[i], tenf[i])
    return go("followup.py")


three_m([84, 86, 88, 79, 81])
make("pfn_s2_30f_s1lap", 500, 90)  # wild on purpose: must not reach the spread, the groups or F3
make("pfn_s2_30f_c20_s0", 60, 10)
for r, v, m in (("3f", 50, 28), ("10f", 70, 25), ("90f", 100, 29)):
    make(f"pfn_s2_{r}_s0", v, m)

out = f2([20, 21, 22], [25, 26, 27])
five = np.array([84, 86, 88, 79, 81.])
err = np.sqrt((2 * 4 + 2) / 3 * (1 / 3 + 1 / 2))
assert "|offset| > 3.18 x error" in out
assert f"{five.mean():6.2f} {five.std(ddof=1):6.2f}" in out
assert f"{6:+7.2f} +- {err:5.2f}  detected" in out
assert f"{500 - 79:+7.2f} +-" in out
assert "at most 5.69, 5.24 with" in out
assert "model difference -5.00 +- 0.82, nu 4.00, one-sided threshold t(0.95) x error = 1.74" in out
assert "F2 outcome: confirmed" in out
assert "3M seeds  +10.00 +-  0.00" in out  # s1lap would have broken this
m30 = 30 + 10 * np.log(84 / 80)
assert f"A trend 1M-3M {(m30 - 25) / np.log(84 / 70):+7.2f}, 3M-9M {(29 - m30) / np.log(100 / 84):+7.2f}" in out
assert "reported only: with the seed-0 runs" in out and out.count("F2 outcome") == 1

# platform: an offset of 3 errors is beyond 2x but short of t(0.975, 3), so only a bound
three_m([83, 85, 87, 79, 81])
assert f"{5:+7.2f} +- {err:5.2f}  not seen, |off| < {5 + 3.1824 * err:.2f}" in go("followup.py")

# Welch dof against scipy's own (b = 0), then with a bootstrap term in the numerator only
a, b = [20, 22, 24], [25, 25.5, 26]
assert f"nu {ttest_ind(a, b, equal_var=False).df:.2f}" in f2(a, b)
jit = np.random.default_rng(1).normal(0, 3, 200)
out = f2(a, b, jit=jit)
seed = np.var(a, ddof=1) / 3, np.var(b, ddof=1) / 3
var = np.var(jit / 3, ddof=1) + sum(seed)
assert f"+- {np.sqrt(var):.2f}, nu {var ** 2 / sum(v ** 2 / 2 for v in seed):.2f}," in out

# t threshold: 2.05 errors passes a 2x rule but not t(0.95, 4) = 2.13
e = np.sqrt(2 / 3)
ten = np.array([25, 26, 27.])
assert "F2 outcome: not confirmed" in f2(ten - 2.05 * e, ten)
assert "F2 outcome: confirmed" in f2(ten - 2.2 * e, ten)

# R50 adjustment, still matched: it can sink a passing difference, and cannot rescue a failing one
shift = 33.29 * (np.log([70, 71, 72]).mean() - np.log([70.5, 71.5, 72.5]).mean())
out = f2(ten - 1.85, ten, rt=(70.5, 71.5, 72.5))
assert "unadjusted   -1.85  beyond" in out and f"R50-adjusted {-1.85 - shift:+.2f}  not beyond" in out
assert "F2 outcome: not confirmed" in out
out = f2(ten - 1.60, ten, rc=(70.5, 71.5, 72.5))
assert "unadjusted   -1.60  not beyond" in out and f"R50-adjusted {-1.60 + shift:+.2f}  beyond" in out
assert "F2 outcome: not confirmed" in out

# R50 apart by more than 2 errors: inconclusive, whatever the two differences say
for tenf in (ten, ten - 9):
    out = f2(ten - 5, tenf, rc=(80, 81, 82))
    assert "not matched" in out and "F2 outcome: inconclusive" in out

# h0_test: replicas with B outside its segment are counted
for k, r in {"3f": 50, "10f": 70, "30f": 90, "90f": 110, "30f_noE": 60, "30f_f002": 100}.items():
    make(f"pfn_s2_{k}_s0", r, 30, noise=0.02)
for k, r in (("30f_s1", 88), ("30f_s2", 92)):
    make(f"pfn_s2_{k}", r, 30 + (r - 90) / 2)
jit = np.random.default_rng(1).normal(0, 0.02, 200)
make("pfn_s2_30f_c20_s0", 70.5, 30, noise=0.02, own=jit)
n = int((70.5 * (1 + 0.02 * common + jit) < 70 * (1 + 0.02 * common)).sum())
assert n > 0 and f"total, hardest 20: {n} of 200 replicas outside" in go("h0_test.py")

# two A points on top of each other with B between them stops with a message
make("pfn_s2_30f_s0", 70.05, 30)
make("pfn_s2_30f_c20_s0", 70.02, 30)
out = go("h0_test.py", code=1)
assert "nearly the same R50" in out and "Warning" not in out

# a NaN in a saved file stops it
make("pfn_s2_30f_s0", 90, np.nan)
assert "non-finite value" in go("h0_test.py", code=1)
print("followup and h0 checks passed")
