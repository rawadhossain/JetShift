"""Our preprocessing must equal the official utils.constituent on a real file."""
import os, sys
from pathlib import Path
import h5py, numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src")); sys.path.insert(0, str(ROOT / "ext/ATLAS-top-tagging-open-data"))
import data, utils

path = Path(os.environ["DATA_DIR"]) / "raw/train_nominal_000.h5"
f = h5py.File(path)
ref = utils.constituent({k: f[k][:5000] for k in f.attrs["constit"]}, max_constits=80)
ours = data.load_file(path)[0][:5000]
print("max abs diff vs official utils.constituent:", np.abs(ref - ours).max())
assert np.allclose(ref, ours, atol=1e-5)
