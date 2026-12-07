# python src/train.py efn            (paper scale: 9M train, 1M val, 3.8M test, 30 epochs)
# Mirrors the official train.py: Adam with a fixed lr, batch 256, weighted BCE, and the
# best-val-loss weights are the ones used for testing (its only callback is ModelCheckpoint).
# Everything goes to $DATA_DIR, nothing to the repo. Resumes from last.pt after a crash.
import argparse, json, os, subprocess, time
from pathlib import Path
import numpy as np
import torch
import torch.nn.functional as F

import data, models

p = argparse.ArgumentParser()
p.add_argument("kind", choices=["efn", "pfn"])
p.add_argument("--train", type=int, default=90)  # files of 100k jets
p.add_argument("--val", type=int, default=10)
p.add_argument("--test", type=int, default=38)
p.add_argument("--epochs", type=int)  # 30, or whatever --max-jets allows
p.add_argument("--batch", type=int, default=256)
p.add_argument("--seed", type=int, default=0)
p.add_argument("--tag")  # run name, so a rerun does not resume or overwrite an older run
p.add_argument("--val-files", action="store_true")  # validate on files 090-099 (D18)
p.add_argument("--patience", type=int)
p.add_argument("--max-jets", type=int)
p.add_argument("--no-energy", action="store_true")
p.add_argument("--max-const", type=int, default=80)  # hardest N
p.add_argument("--min-frac", type=float, default=0.0)  # of the constituent pT sum
a = p.parse_args()
inputs = dict(n_const=a.max_const, min_frac=a.min_frac, no_energy=a.no_energy)
stage2 = a.val_files or a.patience or a.max_jets or inputs != dict(n_const=80, min_frac=0.0, no_energy=False)
if stage2 and not a.tag:
    p.error("give --tag with Stage 2 options, or the run could resume a Stage 1 one")
if a.val_files and a.train > 90:
    p.error("--train would overlap the validation files")
if a.max_jets:  # whole epochs of 100k-jet files
    cap = -(-a.max_jets // (a.train * 100_000))
    a.epochs = min(a.epochs or cap, cap)
elif a.epochs is None:
    a.epochs = 30

root = Path(os.environ["DATA_DIR"])
raw = root / "raw"
fn = lambda name, lo, hi: [raw / f"{name}_{i:03d}.h5" for i in range(lo, hi)]
lo, hi = (90, 100) if a.val_files else (a.train, a.train + a.val)
train, val = fn("train_nominal", 0, a.train), fn("train_nominal", lo, hi)
test = fn("test_nominal", 0, a.test)
tag = a.tag or f"{a.kind}_{a.train}f_s{a.seed}"
out = root / "runs" / tag
out.mkdir(parents=True, exist_ok=True)

torch.manual_seed(a.seed)
torch.backends.cuda.matmul.allow_tf32 = False  # strict fp32, like the Keras reference
torch.cuda.set_per_process_memory_fraction(0.6)  # the last crash was VRAM exhaustion
model, lr = models.build(a.kind, **inputs)
model.cuda()
cmodel = torch.compile(model, dynamic=False)  # training only; same weights, eval stays eager
opt = torch.optim.Adam(model.parameters(), lr=lr, eps=1e-7)  # Keras default eps
hist, best, epoch0 = [], float("inf"), 0
if (out / "last.pt").exists():
    ck = torch.load(out / "last.pt")
    old, new = ck["model"].get("inputs"), model.state_dict().get("inputs")
    assert old is None or torch.equal(old.cpu(), new.cpu()), "checkpoint was trained with other inputs"
    model.load_state_dict(ck["model"]); opt.load_state_dict(ck["opt"])
    hist, best, epoch0 = ck["hist"], ck["best"], len(ck["hist"])
print(tag, sum(q.numel() for q in model.parameters()), "params", flush=True)


def wloss(logit, y, w):
    return F.binary_cross_entropy_with_logits(logit, y, reduction="none") * w


@torch.no_grad()
def predict(x, bs=4096):
    model.eval()
    return torch.cat([model(x[i:i + bs]) for i in range(0, len(x), bs)])


def gpu_temp():
    q = subprocess.run(["nvidia-smi", "--query-gpu=temperature.gpu", "--format=csv,noheader"], capture_output=True, text=True)
    return int(q.stdout.split()[0])


for ep in range(epoch0, a.epochs):
    # read off hist, so it still works after a resume
    if a.patience and hist and len(hist) - 1 - np.argmin([h["val_loss"] for h in hist]) >= a.patience:
        break
    model.train()
    t0, n, tot, gn, ls = time.time(), 0, 0.0, [], []
    for x, y, w, _ in data.iter_chunks(train, seed=a.seed * 1000 + ep, **inputs):
        x, y, w = (torch.from_numpy(v).cuda() for v in (x, y, w))
        perm = torch.randperm(len(x), device="cuda")
        for i in range(0, len(x), a.batch):
            b = perm[i:i + a.batch]
            loss = wloss(cmodel(x[b]), y[b], w[b]).mean()
            opt.zero_grad(set_to_none=True)
            loss.backward()
            gn.append(torch.nn.utils.clip_grad_norm_(model.parameters(), float("inf")))  # diagnostic, clips nothing
            opt.step()
            tot += loss.item() * len(b); n += len(b)
            ls.append(loss.detach())
    sec = time.time() - t0
    gn, ls = torch.stack(gn), torch.stack(ls)
    vl, nv = 0.0, 0
    for x, y, w, _ in data.iter_chunks(val, shuffle=False, **inputs):
        x, y, w = (torch.from_numpy(v).cuda() for v in (x, y, w))
        vl += wloss(predict(x), y, w).sum().item(); nv += len(y)
    vl /= nv
    hist.append(dict(epoch=ep + 1, train_loss=tot / n, val_loss=vl, sec=sec, jets_per_s=n / sec,
                     gpu_gb=torch.cuda.max_memory_allocated() / 1e9, gpu_c=gpu_temp(), grad_mean=gn.mean().item(), grad_max=gn.max().item(),
                     spikes=int((ls > 3 * ls.median()).sum())))
    print(hist[-1], flush=True)
    if vl < best:
        best = vl
        torch.save(model.state_dict(), out / "best.pt")
    torch.save(dict(model=model.state_dict(), opt=opt.state_dict(), hist=hist, best=best), out / "last.pt")
json.dump(hist, open(out / "history.json", "w"), indent=1)

model.load_state_dict(torch.load(out / "best.pt"))
s, ys, pts = [], [], []
for x, y, _, pt in data.iter_chunks(test, shuffle=False, **inputs):
    s.append(torch.sigmoid(predict(torch.from_numpy(x).cuda())).cpu().numpy()); ys.append(y); pts.append(pt)
(root / "preds").mkdir(exist_ok=True)
np.savez(root / "preds" / f"{tag}_test_nominal.npz", predictions=np.concatenate(s), labels=np.concatenate(ys), pt=np.concatenate(pts))
print("saved test predictions", sum(map(len, s)), "jets")
