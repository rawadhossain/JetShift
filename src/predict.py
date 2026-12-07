# python src/predict.py
# Both reference models over test_nominal and every evaluation set, one npz per model and set
# in $DATA_DIR/preds. The test_nominal files from training are kept, we only compare with them.
import os
from pathlib import Path
import numpy as np
import torch

import data, models
from uncertainty import DETECTOR

RUNS = {"pfn_90f_s0": "pfn", "efn_fix_90f_s0": "efn"}
SETS = ["test_nominal", *DETECTOR, "ttbar_pythia", "ttbar_herwig", "cluster", "string", "angular", "dipole"]
root = Path(os.environ["DATA_DIR"])
torch.backends.cuda.matmul.allow_tf32 = False
nets = {r: models.load(k, root / "runs" / r / "best.pt")[0].cuda().eval() for r, k in RUNS.items()}

for name in SETS:
    s, y, pt = {r: [] for r in RUNS}, [], []
    for x, yy, _, p in data.iter_chunks(sorted((root / "raw").glob(f"{name}_[0-9]*.h5")), shuffle=False):
        x = torch.from_numpy(x).cuda()
        with torch.no_grad():
            for r, net in nets.items():
                s[r].append(torch.cat([torch.sigmoid(net(x[i:i + 4096])) for i in range(0, len(x), 4096)]).cpu().numpy())
        y.append(yy); pt.append(p)
    y, pt = np.concatenate(y), np.concatenate(pt)
    for r in RUNS:
        q = np.concatenate(s[r])
        ok = np.isfinite(q)  # smeared clusters can go negative; the official evaluate.py drops NaN scores
        out = root / "preds" / f"{r}_{name}.npz"
        if name == "test_nominal":
            z = np.load(out)
            assert ok.all() and np.array_equal(y, z["labels"]) and np.array_equal(pt, z["pt"])
            d = np.abs(q - z["predictions"])
            print(r, "test_nominal vs saved: max", d.max(), "n>1e-5", (d > 1e-5).sum(), flush=True)
        else:
            np.savez(out, predictions=q[ok], labels=y[ok], pt=pt[ok])
            if not ok.all():
                print(r, name, "dropped", (~ok).sum(), "NaN scores", flush=True)
    print(name, len(y), "jets", flush=True)
