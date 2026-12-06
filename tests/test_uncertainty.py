# Equivalence test: our uncertainty module vs the official calc.py + plot_everything.py on one
# fixed set of saved predictions (logistic regression on the 15 high-level quantities, trained
# on train_nominal_000, scored on every *_000 file). Needs DATA_DIR and ext/.
import os, runpy, subprocess, sys, tempfile
from pathlib import Path
import h5py, numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline

ROOT = Path(__file__).resolve().parents[1]
OFF = ROOT / "ext/ATLAS-top-tagging-open-data"
RAW = Path(os.environ["DATA_DIR"]) / "raw"
PRED = Path(os.environ["DATA_DIR"]) / "preds_lr"
sys.path.insert(0, str(ROOT / "src"))
import uncertainty as U

SETS = ["test_nominal", "esup", "esdown", "cer", "cpos", "teg", "tej", "tfl", "tfj", "bias",
        "ttbar_pythia", "ttbar_herwig", "cluster", "string", "angular", "dipole"]


def hl(f):
    return np.stack([f[k][:] for k in f.attrs["hl"]], axis=1)


def make_preds():
    PRED.mkdir(exist_ok=True)
    f = h5py.File(RAW / "train_nominal_000.h5")
    clf = make_pipeline(StandardScaler(), LogisticRegression(max_iter=500))
    clf.fit(hl(f), f["labels"][:], logisticregression__sample_weight=f["training_weights"][:])
    for n in SETS:
        g = h5py.File(RAW / f"{n}_000.h5")
        d = dict(predictions=clf.predict_proba(hl(g))[:, 1].astype(np.float32),
                 labels=g["labels"][:], pt=g["fjet_pt"][:])
        if n == "test_nominal":
            d["shower_weights"] = g["EventInfo_mcEventWeights"][:]
        np.savez(PRED / f"public_{n}.npz", **d)


def run_official(work):
    subprocess.run([sys.executable, "calc.py", "--checkpoint", str(PRED)], cwd=OFF,
                   check=True, stdout=subprocess.DEVNULL)
    os.chdir(work)  # plot_everything writes plots/ and reads ./benchmarks
    (Path(work) / "plots").mkdir()
    (Path(work) / "benchmarks").symlink_to(OFF / "benchmarks")
    sys.argv = ["plot_everything.py", "--checkpoint", str(PRED), "--netName", "lr"]
    os.environ["MPLBACKEND"] = "Agg"
    return runpy.run_path(str(OFF / "plot_everything.py"), run_name="__main__")


def load(f="s"):
    P = {}
    for n in SETS:
        z = np.load(PRED / f"public_{n}.npz")
        P["nominal" if n == "test_nominal" else n] = dict(
            y=z["labels"], s=z["predictions"], pt=z["pt"],
            **({"sw": z["shower_weights"]} if n == "test_nominal" else {}))
    return P


if __name__ == "__main__":
    if not (PRED / "public_dipole.npz").exists():
        make_preds()
    G = run_official(tempfile.mkdtemp())
    ours, R = U.evaluate(load())
    # official name -> (our name, inclusive variable name or None)
    pairs = {"es": ("es_uncert", "inc_es_uncert"), "cer": ("cer_uncert", "inc_cer_uncert"),
             "cpos": ("cpos_uncert", "inc_cpos_uncert"), "cluster": ("cluster_uncert", "inc_cluster_uncert"),
             "eff": ("eff_uncert", "inc_eff_uncert"), "fake": ("fake_uncert", "inc_fake_uncert"),
             "bias": ("bias_uncert", "inc_bias_uncert"), "track": ("track_uncert", "inc_track_uncert"),
             "sig_model": ("extrapolated_sig_model", "inc_sig_model"), "bkg_ps": ("bkg_ps", "inc_bkg_ps"),
             "bkg_had": ("bkg_had", "inc_bkg_had"), "bkg_model": ("bkg_model", "inc_bkg_model"),
             "model": ("total_model", "inc_total_model"),
             "sig_ISR": ("sig_ISR_uncert", "inc_sig_ISR_uncert"), "sig_FSR": ("sig_FSR_uncert", "inc_sig_FSR_uncert"),
             "bkg_ISR": ("bkg_ISR_uncert", "inc_bkg_ISR_uncert"), "bkg_FSR": ("bkg_FSR_uncert", "inc_bkg_FSR_uncert"),
             "scale": ("scale_uncert", "inc_scale_uncert"), "total": ("total_uncert", "inc_total_uncert")}
    worst = 0
    for k, (b, i) in pairs.items():
        di, db = abs(ours[k][0] - G[i]), np.abs(ours[k][1:] - G[b]).max()
        worst = max(worst, di, db)
        print(f"{k:10s} inc {ours[k][0]:.4f} (diff {di:.1e})  binned max diff {db:.1e}")
    for n, v in R.items():  # raw R50 of every set, inclusive and binned
        m = np.load(PRED / f"{n if n != 'nominal' else 'nominal'}_metrics.npz")
        d = max(abs(v[0] - m["br"]), np.abs(v[1:] - m["binned_br"]).max())
        worst = max(worst, d)
    assert all(np.isfinite(v).all() for v in list(ours.values()) + list(R.values())), "nan/inf in results"
    print("max abs difference over everything:", worst)
    assert worst < 1e-9
