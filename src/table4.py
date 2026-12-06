# python src/table4.py efn_90f_s0 pfn_90f_s0
# AUC, ACC, R50, R80 on the test predictions with 100-replica bootstrap errors, next to
# Table 4 of arXiv:2407.20127. The paper's error also holds a training part (10 seeds); we
# have one seed, so the comparison uses our bootstrap error plus the paper's total in quadrature.
import os, sys
import numpy as np
from sklearn.metrics import roc_auc_score

from uncertainty import r50

PAPER = {  # AUC, ACC, R50, R80, each (value, error)
    "efn": [(0.894, 0.001), (0.810, 0.001), (23.8, 0.5), (5.74, 0.07)],
    "pfn": [(0.9502, 0.0004), (0.878, 0.001), (92.7, 1.8), (14.6, 0.2)],
}
metrics = lambda y, s: [roc_auc_score(y, s), ((s > 0.5) == y).mean(), r50(y, s), r50(y, s, wp=0.8)]

for tag in sys.argv[1:]:
    d = np.load(f"{os.environ['DATA_DIR']}/preds/{tag}_test_nominal.npz")
    y, s = d["labels"], d["predictions"]
    rng = np.random.default_rng(0)
    boots = [metrics(y[i], s[i]) for i in (rng.integers(0, len(y), len(y)) for _ in range(100))]
    se = np.std(boots, axis=0, ddof=1)
    print(tag, len(y), "jets")
    for name, v, e, (pv, pe) in zip(("AUC", "ACC", "R50", "R80"), metrics(y, s), se, PAPER[tag.split("_")[0]]):
        print(f"  {name}: {v:.4f} +- {e:.4f} (stat)   paper {pv} +- {pe}   diff {(v - pv) / np.hypot(e, pe):+.1f} sigma")
