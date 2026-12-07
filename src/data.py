# Preprocessing as in the paper. Constituents are cut to 80 first, so the jet sums only
# run over the kept ones, like the official code.
# Features: eta, phi, log pT, log E, log pT/sum, log E/sum, R.
from concurrent.futures import ThreadPoolExecutor
import h5py
import numpy as np


def preprocess(pt, eta, phi, e):
    pad = pt == 0
    eta, phi = eta - eta[:, :1], phi - phi[:, :1]
    phi = np.where(phi > np.pi, phi - 2 * np.pi, phi)
    phi = np.where(phi < -np.pi, phi + 2 * np.pi, phi)
    a = np.arctan2(phi[:, 1], eta[:, 1])[:, None] + np.pi / 2
    eta, phi = eta * np.cos(a) + phi * np.sin(a), -eta * np.sin(a) + phi * np.cos(a)
    eta = eta * np.where(eta[:, 2] < 0, -1, 1)[:, None]
    with np.errstate(divide="ignore", invalid="ignore"):
        feats = [eta, phi, np.log(pt), np.log(e),
                 np.log(pt / pt.sum(1, keepdims=True)), np.log(e / e.sum(1, keepdims=True)),
                 np.sqrt(eta ** 2 + phi ** 2)]
    x = np.stack(feats, axis=-1).astype(np.float32)
    x[pad] = 0  # padding back to zero, which the models use as their mask
    return x


def load_file(path, n_const=80, min_frac=0.0, no_energy=False):
    with h5py.File(path) as f:
        c = [f[k][:, :n_const] for k in ("fjet_clus_pt", "fjet_clus_eta", "fjet_clus_phi", "fjet_clus_E")]
        if min_frac:  # fraction of the constituent sum, not of fjet_pt (which is ~15% higher)
            keep = c[0] >= min_frac * c[0].sum(1, keepdims=True)
            c = [v * keep for v in c]
        w = f["training_weights"][:] if "training_weights" in f else np.ones(len(f["labels"]), np.float32)
        x = preprocess(*c)
        if no_energy:
            x = x[..., [0, 1, 2, 4, 6]]  # drops log E and log E fraction
        return x, f["labels"][:].astype(np.float32), w.astype(np.float32), f["fjet_pt"][:]


def iter_chunks(files, shuffle=True, seed=0, **inputs):
    # one file in memory at a time, the next one loads in a thread
    files = list(files)
    if shuffle:
        np.random.default_rng(seed).shuffle(files)
    with ThreadPoolExecutor(1) as ex:
        nxt = ex.submit(load_file, files[0], **inputs) if files else None
        for i in range(len(files)):
            cur, nxt = nxt, (ex.submit(load_file, files[i + 1], **inputs) if i + 1 < len(files) else None)
            yield cur.result()
