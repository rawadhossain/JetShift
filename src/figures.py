# python src/figures.py      writes final_figure and seed_figure to docs/figures/
import tempfile
from pathlib import Path
import matplotlib.pyplot as plt
import numpy as np

import h0_test  # picks the Agg backend
from followup import C20, C20_0, S1LAP, SEEDS, TENF, TENF_0

OUT = Path(__file__).parent.parent / "docs/figures"
GREEN, VIOLET, PLUM, BLUE, GREY = "#00b894", "#4a3aa7", "#a8326e", "#2a78d6", "#666666"
MEANS = [("all constituents, 3M jets (5 seeds)", SEEDS, "P", GREEN),
         ("hardest 20, 3M jets (4 seeds)", [C20_0, *C20], "X", VIOLET),
         ("all constituents, 1M jets (4 seeds)", [TENF_0, *TENF], "h", PLUM)]
NOT_ANALYSIS = "Uncertainties follow ATLAS's approximate procedure; they are not physics-analysis uncertainties."


def save(fig, name):
    for ext in ("pdf", "png"):
        fig.savefig(OUT / f"{name}.{ext}", dpi=200)


point, reps = h0_test.collect([*dict.fromkeys([*h0_test.A, *h0_test.B, *h0_test.SEEDS, *SEEDS, S1LAP, *C20, C20_0, *TENF, TENF_0])])
scale = lambda k: 1 if k == "R50" else 100
val = lambda r, k: scale(k) * point[r][k][0]
rep = lambda r, k: scale(k) * reps[r][k][:, 0]

# the Stage 2 figure as it is, then the follow-up on top; its own copy goes to a throwaway folder
spread = {k: np.std([point[r][k][0] for r in h0_test.SEEDS], ddof=1) for k in h0_test.KEYS}
with tempfile.TemporaryDirectory() as tmp:
    h0_test.root = Path(tmp)
    h0_test.figure(point, reps, spread)
fig = plt.gcf()
for old in [*fig.legends, *fig.texts]:
    old.remove()
means = []
for ax, q in zip(fig.axes, h0_test.QUANT):
    means = []
    for label, runs, mark, colour in MEANS:
        err = lambda k: np.sqrt(np.std(np.mean([rep(r, k) for r in runs], axis=0), ddof=1) ** 2
                                + np.var([val(r, k) for r in runs], ddof=1) / len(runs))
        means.append(ax.errorbar(np.mean([val(r, "R50") for r in runs]), np.mean([val(r, q) for r in runs]),
                                 xerr=err("R50"), yerr=err(q), color=colour, marker=mark, ms=10, mec="black", mew=0.8,
                                 ls="", elinewidth=1.6, capsize=3, zorder=1.9, label=label))  # under the seed-0 points
# the new markers sit where some labels were
moved = {"1M": (-22, -22), "3M": (-22, 6), "PFN": (-9, 7)}
for note in [t for ax in fig.axes for t in ax.texts]:
    if note.get_text() in moved:
        note.xyann = moved[note.get_text()]
        note.set_ha("left")
next(t for t in fig.axes[1].texts if t.get_text() == "3M").xyann = (8, -13)  # the f002 diamond is on the left there
handles, labels = fig.axes[0].get_legend_handles_labels()
by = dict(zip(labels, handles))
fig.set_size_inches(11, 6.6)
seed0 = [k for k in labels if k.startswith(("A:", "B:"))]
for names, title, x in ((seed0, "pre-registered Stage 2 (seed 0)", 0.17), ([m[0] for m in MEANS], "locked follow-up (F1-F3): follow-up seed means", 0.52),
                        (["ATLAS 2024, Fig. 10(b)"], "reference", 0.84)):
    fig.legend([by[k] for k in names], names, title=title, loc="upper center", bbox_to_anchor=(x, 1.0), frameon=False, fontsize=8, title_fontsize=8.5)
fig.text(0.01, 0.01, NOT_ANALYSIS + "\n"
         "Pre-registered Stage 2 (seed 0) bars: 1 s.d. of one run (bootstrap and 3-seed spread). Follow-up seed means bars: 1 s.d. of the mean,\n"
         "sqrt(bootstrap of the mean^2 + seed variance / n). The hardest-20 and 1M groups differ in training-set size (3M against 1M jets) as well as\n"
         "in inputs. Their 4-seed means include seed 0; the F2 test used only seeds 1-3 and 11-13.\n"
         "Our detector terms are paired; the ATLAS points are unpaired, and exist for total uncertainty only.", fontsize=7.5, color=GREY)
fig.tight_layout(rect=(0, 0.13, 1, 0.84))
save(fig, "final_figure")

fig, axes = plt.subplots(1, 2, figsize=(11, 5))
_, m1, m3, m9 = h0_test.A
for ax, (q, title) in zip(axes, h0_test.QUANT.items()):
    ax.plot([val(r, "R50") for r in (m1, m3, m9)], [val(r, q) for r in (m1, m3, m9)], "-o", color=BLUE, ms=5, lw=2,
            label="pre-registered Stage 2 (seed 0): A trend, 1M, 3M, 9M")
    for r, size in ((m1, "1M"), (m9, "9M")):
        ax.annotate(size, (val(r, "R50"), val(r, q)), (8, -4), textcoords="offset points", fontsize=8, color=GREY)
    for r in [*SEEDS, S1LAP]:
        lap = r == S1LAP
        ax.errorbar(val(r, "R50"), val(r, q), xerr=np.std(rep(r, "R50"), ddof=1), yerr=np.std(rep(r, q), ddof=1), ls="",
                    marker="D" if lap else "o", ms=8, color=GREEN, mfc="white" if lap else GREEN, mec="black", elinewidth=1,
                    label="s1lap: same seed as s1, F1 cross-check, not in F3" if lap else "locked follow-up (F3): the five 3M seeds")
        ax.annotate(r.removeprefix("pfn_s2_30f_"), (val(r, "R50"), val(r, q)), (7, 5), textcoords="offset points", fontsize=8)
    ax.set(xscale="log", xlabel="R50 (background rejection at 50% signal efficiency)", ylabel=f"{title} (%)", xlim=(68, 101))
    ax.set_xticks([70, 75, 80, 85, 90, 95, 100], ["70", "75", "80", "85", "90", "95", "100"])
    ax.minorticks_off()
    ax.tick_params(labelsize=8)
    ax.grid(alpha=0.25)
by = dict(zip(*axes[0].get_legend_handles_labels()[::-1]))
fig.legend(by.values(), by.keys(), loc="upper center", ncol=3, frameon=False, fontsize=8)
fig.text(0.01, 0.01, "Locked follow-up, F3: descriptive, no test and no verdict. Bars: 1 bootstrap s.d. of one run. All seed points use 3M training jets.\n"
         + NOT_ANALYSIS, fontsize=7.5, color=GREY)
fig.tight_layout(rect=(0, 0.08, 1, 0.93))
save(fig, "seed_figure")
