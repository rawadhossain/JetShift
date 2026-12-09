# EFN and PFN as in energyflow. EFN weights each particle by the raw log pT feature (the
# official train.py does this), PFN just masks padding. The PFN is 3x250 / 3x500, which gives the
# paper's 754,501 parameters; the official train.py has 5/5 (the paper uses 3/3).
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


def build(kind, n_const=80, min_frac=0.0, no_energy=False):
    cfg = CFG[kind]
    if no_energy and kind == "pfn":
        cfg = {**cfg, "d_in": 5}
    model = DeepSets(kind, **cfg)
    if (n_const, min_frac, no_energy) != (80, 0.0, False):
        # stored in the checkpoint, so loading it into a default model fails loudly
        model.register_buffer("inputs", torch.tensor([n_const, min_frac, no_energy], dtype=torch.float64))
    return model, cfg["lr"]


def load(kind, path):
    """Model plus the data.load_file options it was trained with."""
    sd = torch.load(path, map_location="cpu")
    inputs = {}
    if "inputs" in sd:
        n, frac, no_e = sd["inputs"].tolist()
        inputs = dict(n_const=int(n), min_frac=frac, no_energy=bool(no_e))
    model, _ = build(kind, **inputs)
    model.load_state_dict(sd)
    return model, inputs
