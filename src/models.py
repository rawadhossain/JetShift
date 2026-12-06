# EFN and PFN as in energyflow. EFN weights each particle by the raw log pT feature (the
# official train.py does this), PFN just masks padding. The PFN is 3x250 / 3x500, which gives the
# paper's 754,501 parameters; the official train.py has 5/5 (D12).
import torch
from torch import nn

CFG = {  # from the official train.py
    "efn": dict(d_in=2, phi=(350,) * 5, f=(300,) * 5, lat_drop=0.084, f_drop=0.036, lr=6.3e-5),
    "pfn": dict(d_in=7, phi=(250,) * 3, f=(500,) * 3, lat_drop=0.072, f_drop=0.022, lr=7.9e-5),
}


def mlp(sizes, drop=0.0):
    layers = []
    for a, b in zip(sizes[:-1], sizes[1:]):
        layers += [nn.Linear(a, b), nn.ReLU()] + ([nn.Dropout(drop)] if drop else [])
    return nn.Sequential(*layers)


class DeepSets(nn.Module):
    def __init__(self, kind, d_in, phi, f, lat_drop, f_drop, lr=None):
        super().__init__()
        self.efn = kind == "efn"
        self.phi, self.lat_drop = mlp((d_in,) + phi), nn.Dropout(lat_drop)
        self.f, self.out = mlp((phi[-1],) + f, f_drop), nn.Linear(f[-1], 1)
        for m in self.modules():  # glorot normal, as in the official code
            if isinstance(m, nn.Linear):
                nn.init.xavier_normal_(m.weight); nn.init.zeros_(m.bias)

    def forward(self, x):  # x: (batch, 80, 7); returns logits
        if self.efn:
            z = x[..., 2]
            w, h = z * (z != 0), x[..., :2]
        else:
            w, h = (x != 0).any(-1).float(), x
        lat = (w.unsqueeze(-1) * self.phi(h)).sum(1)
        return self.out(self.f(self.lat_drop(lat))).squeeze(-1)


def build(kind):
    cfg = CFG[kind]
    return DeepSets(kind, **cfg), cfg["lr"]
