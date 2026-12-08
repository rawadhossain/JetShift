# python src/check_best.py <run>      (after copying a run back from Colab)
# Recomputes the validation loss of best.pt on files 090-099, as train.py does, and checks it
# against history.json. Catches a best.pt that Drive never finished syncing.
import json, os, sys
from pathlib import Path
import numpy as np
import torch
import torch.nn.functional as F

import data, models

run = sys.argv[1]
root = Path(os.environ["DATA_DIR"])
dev = "cuda" if torch.cuda.is_available() else "cpu"
torch.backends.cuda.matmul.allow_tf32 = False
net, inputs = models.load(run.split("_")[0], root / "runs" / run / "best.pt")
net.to(dev).eval()

total, n = 0.0, 0
files = [root / "raw" / f"train_nominal_{i:03d}.h5" for i in range(90, 100)]
for x, y, w, _ in data.iter_chunks(files, shuffle=False, **inputs):
    x, y, w = (torch.from_numpy(v).to(dev) for v in (x, y, w))
    with torch.no_grad():
        logit = torch.cat([net(x[i:i + 4096]) for i in range(0, len(x), 4096)])
    total += (F.binary_cross_entropy_with_logits(logit, y, reduction="none") * w).sum().item()
    n += len(y)
loss = total / n

hist = json.loads((root / "runs" / run / "history.json").read_text())
vals = np.array([h["val_loss"] for h in hist])
best = int(vals.argmin())
off = np.abs(vals - loss)
tol = 1e-5  # another GPU moves the loss by far less than this
print(f"{run}: best.pt gives {loss:.7f}, history best {vals[best]:.7f} (epoch {best + 1}), diff {loss - vals[best]:+.1e}")
if off[best] > tol:
    sys.exit(f"MISMATCH: closest epoch in history.json is {int(off.argmin()) + 1}, {off.min():.1e} away")
if (off <= tol).sum() > 1:
    print("note: epochs", *(np.flatnonzero(off <= tol) + 1), "are all within tolerance, this check cannot tell them apart")
print("OK")
