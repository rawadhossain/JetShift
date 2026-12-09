# python src/predict.py [run ...] [--sets cer ...]      (default: the two reference runs, all sets)
# Runs over test_nominal and every evaluation set, one npz per model and set in $DATA_DIR/preds.
# A test_nominal file left by training is kept and only compared with; a run copied back from
# Colab has none, so it is written here (all scoring happens on the laptop).
import argparse, os
from pathlib import Path
import numpy as np
import torch

import data, models
from uncertainty import DETECTOR

SETS = ["test_nominal", *DETECTOR, "ttbar_pythia", "ttbar_herwig", "cluster", "string", "angular", "dipole"]
p = argparse.ArgumentParser()
p.add_argument("runs", nargs="*", default=["pfn_90f_s0", "efn_fix_90f_s0"])  # kind is the name up to the first _
p.add_argument("--sets", nargs="+", default=SETS, choices=SETS)
a = p.parse_args()
root = Path(os.environ["DATA_DIR"])
torch.backends.cuda.matmul.allow_tf32 = False

groups = {}  # input options -> {run: model}, so each setting reads the files once
for r in a.runs:
    net, inputs = models.load(r.split("_")[0], root / "runs" / r / "best.pt")
    print(r, "inputs", inputs or "default", flush=True)
    groups.setdefault(tuple(sorted(inputs.items())), {})[r] = net.cuda().eval()

worst = 0.0
for name in a.sets:
    files = sorted((root / "raw").glob(f"{name}_[0-9]*.h5"))
    if name == "test_nominal":
        files = files[:38]  # 000-037 as in the SPEC; later files are only for paired.py
    bad = []
    for inputs, nets in groups.items():
        s, y, pt = {r: [] for r in nets}, [], []
        for x, yy, _, pp in data.iter_chunks(files, shuffle=False, **dict(inputs)):
            x = torch.from_numpy(x).cuda()
            with torch.no_grad():
                for r, net in nets.items():
                    s[r].append(torch.cat([torch.sigmoid(net(x[i:i + 4096])) for i in range(0, len(x), 4096)]).cpu().numpy())
            y.append(yy); pt.append(pp)
        y, pt = np.concatenate(y), np.concatenate(pt)
        for r in nets:
            q = np.concatenate(s[r])
            ok = np.isfinite(q)  # smeared clusters can go negative; the official evaluate.py drops NaN scores
            bad.append(~ok)
            worst = max(worst, (~ok).mean())
            print(f"{r} {name} dropped {(~ok).sum()} NaN of {len(q)} ({(~ok).mean():.3%})", flush=True)
            out = root / "preds" / f"{r}_{name}.npz"
            if name == "test_nominal":
                assert ok.all()
            if name == "test_nominal" and out.exists():
                z = np.load(out)
                assert np.array_equal(y, z["labels"]) and np.array_equal(pt, z["pt"])
                d = np.abs(q - z["predictions"])
                print(r, "test_nominal vs saved: max", d.max(), "n>1e-5", (d > 1e-5).sum(), flush=True)
            else:
                np.savez(out, predictions=q[ok], labels=y[ok], pt=pt[ok])
    print(f"{name} {len(y)} jets, NaN in any model: {np.logical_or.reduce(bad).sum()}", flush=True)
print(f"NaN rule: each model drops its own NaN jets. Largest loss {worst:.3%}")
if worst > 1e-3:
    print("WARNING: over 0.1%, score all models on the same jets (drop the union) before comparing them")
