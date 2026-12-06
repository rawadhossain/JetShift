# Times forward+backward of EFN, PFN and a ParticleNet-sized model on synthetic jets.
# Self-contained: needs only torch and a GPU. Run: python bench_colab.py [--bf16]
# The ParticleNet hyper-parameters are not public (ATLAS only quotes 764,887 parameters),
# so this is the standard ParticleNet layout (k=16, 3 EdgeConv blocks, 3 layers each)
# with widths 96/192/384 to land at about the same size.
import argparse, time
import torch
from torch import nn
import torch.nn.functional as F


def mlp(sizes, drop=0.0):
    out = []
    for a, b in zip(sizes[:-1], sizes[1:]):
        out += [nn.Linear(a, b), nn.ReLU()] + ([nn.Dropout(drop)] if drop else [])
    return nn.Sequential(*out)


class DeepSets(nn.Module):
    def __init__(self, efn, d_in, phi, f, lat_drop, f_drop):
        super().__init__()
        self.efn = efn
        self.phi, self.drop = mlp((d_in,) + phi), nn.Dropout(lat_drop)
        self.f, self.out = mlp((phi[-1],) + f, f_drop), nn.Linear(f[-1], 1)

    def forward(self, x):
        if self.efn:
            w, h = x[..., 2] * (x[..., 2] != 0), x[..., :2]
        else:
            w, h = (x != 0).any(-1).float(), x
        lat = (w.unsqueeze(-1) * self.phi(h)).sum(1)
        return self.out(self.f(self.drop(lat))).squeeze(-1)


class EdgeConv(nn.Module):
    def __init__(self, c_in, c, k):
        super().__init__()
        self.k = k
        layers, a = [], 2 * c_in
        for _ in range(3):
            layers += [nn.Conv2d(a, c, 1, bias=False), nn.BatchNorm2d(c), nn.ReLU()]
            a = c
        self.convs = nn.Sequential(*layers)
        self.skip = nn.Sequential(nn.Conv1d(c_in, c, 1, bias=False), nn.BatchNorm1d(c))

    def forward(self, pos, x):  # pos (B,N,D) used for the kNN, x (B,C,N)
        idx = torch.cdist(pos, pos).topk(self.k + 1, largest=False).indices[..., 1:]  # drop self
        xt = x.transpose(1, 2)
        nb = xt[torch.arange(len(x), device=x.device)[:, None, None], idx]  # (B,N,k,C)
        ctr = xt.unsqueeze(2).expand_as(nb)
        e = torch.cat([ctr, nb - ctr], -1).permute(0, 3, 1, 2)  # (B,2C,N,k)
        return F.relu(self.convs(e).mean(-1) + self.skip(x))


class ParticleNet(nn.Module):
    def __init__(self, d_in=7, widths=(96, 192, 384), k=16, fc=256):
        super().__init__()
        self.bn = nn.BatchNorm1d(d_in)
        cs = (d_in,) + widths
        self.blocks = nn.ModuleList(EdgeConv(cs[i], cs[i + 1], k) for i in range(3))
        self.head = nn.Sequential(nn.Linear(widths[-1], fc), nn.ReLU(), nn.Dropout(0.1), nn.Linear(fc, 1))

    def forward(self, x):
        m = (x != 0).any(-1, keepdim=True).float()  # (B,N,1)
        f = self.bn(x.transpose(1, 2)) * m.transpose(1, 2)
        pos = x[..., :2] + (1 - m) * 1e4  # padding sits far from every real particle
        for b in self.blocks:
            f = b(pos, f) * m.transpose(1, 2)
            pos = f.transpose(1, 2) + (1 - m) * 1e4
        return self.head(f.sum(-1) / m.sum(1)).squeeze(-1)


MODELS = {
    "EFN": lambda: DeepSets(True, 2, (350,) * 5, (300,) * 5, 0.084, 0.036),
    "PFN 3x250/3x500 (Table 2)": lambda: DeepSets(False, 7, (250,) * 3, (500,) * 3, 0.072, 0.022),
    "PFN 5x250/5x500 (repo)": lambda: DeepSets(False, 7, (250,) * 5, (500,) * 5, 0.072, 0.022),
    "ParticleNet-sized": ParticleNet,
}


def run(make, bs, bf16, n_const, feats, iters=10):
    model = make().cuda()
    x = torch.randn(bs, n_const, feats, device="cuda")
    x[:, 50:] = 0  # about 50 real constituents, rest padding
    y = torch.rand(bs, device="cuda").round()
    torch.cuda.empty_cache()
    torch.cuda.reset_peak_memory_stats()
    for i in range(iters + 3):
        if i == 3:
            torch.cuda.synchronize()
            t = time.time()
        with torch.autocast("cuda", torch.bfloat16, enabled=bf16):
            loss = F.binary_cross_entropy_with_logits(model(x).float(), y)
        loss.backward()
    torch.cuda.synchronize()
    return bs * iters / (time.time() - t), torch.cuda.max_memory_allocated() / 1e9, sum(p.numel() for p in model.parameters())


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--bf16", action="store_true")
    ap.add_argument("--only", default="", help="substring of a model name, e.g. EFN")
    a = ap.parse_args()
    torch.backends.cuda.matmul.allow_tf32 = torch.backends.cudnn.allow_tf32 = True
    print(torch.cuda.get_device_name(0), "torch", torch.__version__, "bf16" if a.bf16 else "fp32/tf32")
    print(f"{'model':28s} {'params':>9s} {'batch':>6s} {'jets/s':>10s} {'peak GB':>8s}")
    for name, make in MODELS.items():
        if a.only not in name:
            continue
        for bs in (64, 256, 1024):
            try:
                jps, gb, n = run(make, bs, a.bf16, 80, 7)
                print(f"{name:28s} {n:9d} {bs:6d} {jps:10.0f} {gb:8.2f}", flush=True)
            except torch.OutOfMemoryError:
                print(f"{name:28s} {'':9s} {bs:6d} {'OOM':>10s}", flush=True)
                torch.cuda.empty_cache()
