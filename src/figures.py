# python src/figures.py      writes final_figure, seed_figure and f2_figure to docs/figures/
import tempfile
from pathlib import Path
import matplotlib.pyplot as plt
from matplotlib.transforms import ScaledTranslation
import numpy as np

import h0_test  # picks the Agg backend
from followup import C20, C20_0, S1LAP, SEEDS, TENF, TENF_0, versus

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


def mean_err(runs, k):  # error of a seed mean: bootstrap of the mean and seed variance / n
    return np.sqrt(np.std(np.mean([rep(r, k) for r in runs], axis=0), ddof=1) ** 2 + np.var([val(r, k) for r in runs], ddof=1) / len(runs))


SHIFT = 10  # points; the hardest-20 mean would otherwise cover the seed-0 hardest-20 triangle
for ax, q in zip(fig.axes, h0_test.QUANT):
    for label, runs, mark, colour in MEANS:
        bars = ax.errorbar(np.mean([val(r, "R50") for r in runs]), np.mean([val(r, q) for r in runs]),
                           xerr=mean_err(runs, "R50"), yerr=mean_err(runs, q), color=colour, marker=mark, ms=10, mec="black", mew=0.8,
                           ls="", elinewidth=1.6, capsize=3, zorder=1.9, label=label)  # under the seed-0 points
        for part in bars.get_children():  # drawn to the left, plotted values unchanged
            part.set_transform(part.get_transform() + ScaledTranslation(-SHIFT / 72, 0, fig.dpi_scale_trans))
# the new markers sit where some labels were
moved = {"1M": (-22, -22), "3M": (-22, 6), "PFN": (-9, 7)}
for note in [t for ax in fig.axes for t in ax.texts]:
    if note.get_text() in moved:
        note.xyann = moved[note.get_text()]
        note.set_ha("left")
next(t for t in fig.axes[1].texts if t.get_text() == "3M").xyann = (8, -13)  # the f002 diamond is on the left there
next(t for t in fig.axes[0].texts if t.get_text() == "1M").xyann = (6, -16)  # the 1M mean hexagon is on the left there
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
         "in inputs. Their 4-seed means include seed 0; the F2 test used only seeds 1-3 and 11-13. Follow-up seed means are drawn 10 pt to the left\n"
         "of their R50 so they do not cover the seed-0 points; their values are unchanged. "
         "Our detector terms are paired; the ATLAS points are unpaired, and exist for total uncertainty only.", fontsize=7.5, color=GREY)
fig.tight_layout(rect=(0, 0.14, 1, 0.84))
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

fig, axes = plt.subplots(1, 2, figsize=(11, 5.2))
groups = [("hardest 20, 3M jets", C20_0, C20, VIOLET, "o", "D"), ("all constituents, 1M jets", TENF_0, TENF, PLUM, "s", "h")]
for ax, (q, title) in zip(axes, (("model", "modelling uncertainty"), ("total", "total uncertainty"))):
    ax.plot([val(r, "R50") for r in (m1, m3)], [val(r, q) for r in (m1, m3)], "--", color=BLUE, lw=1.8,
            label="pre-registered Stage 2 (seed 0): A trend, 1M to 3M")
    for name, zero, deciding, colour, mark, mean_mark in groups:
        for r in [zero, *deciding]:
            hollow = r == zero
            ax.errorbar(val(r, "R50"), val(r, q), xerr=np.std(rep(r, "R50"), ddof=1), yerr=np.std(rep(r, q), ddof=1), ls="",
                        marker=mark, ms=7, color=colour, mfc="white" if hollow else colour, mec=colour, elinewidth=1, zorder=3 if hollow else 2,
                        label=f"{name}, seed 0 (not in the test)" if hollow else f"{name}, deciding seeds")
            nudge = {C20[1]: (-17, 5), TENF_0: (-17, 4), TENF[0]: (6, -11)}.get(r, (6, 4))  # c20 s2 sits on c20 s0, 1M s0 on the trend line
            ax.annotate(f"s{r.rsplit('_s', 1)[1]}", (val(r, "R50"), val(r, q)), nudge, textcoords="offset points", fontsize=7.5, color=GREY)
        ax.errorbar(np.mean([val(r, "R50") for r in deciding]), np.mean([val(r, q) for r in deciding]),
                    xerr=mean_err(deciding, "R50"), yerr=mean_err(deciding, q), ls="", marker=mean_mark, ms=12, color=colour,
                    mec="black", mew=1, elinewidth=2.2, capsize=4, zorder=5, label=f"{name}, mean of deciding seeds")
    d, e, nu = versus({r: {k: val(r, k) for k in ("R50", q)} for r in point}, {r: {k: rep(r, k) for k in ("R50", q)} for r in point}, C20, TENF, q)
    ax.text(0.03, 0.04, f"hardest 20 minus 1M, deciding seeds:\n{d:+.2f} +- {e:.2f} points" + ("" if q == "model" else " (reported only)"),
            transform=ax.transAxes, fontsize=8, va="bottom")
    ax.set(xscale="log", xlabel="R50 (background rejection at 50% signal efficiency)", ylabel=f"{title} (%)", xlim=(63, 81))
    ax.set_xticks([65, 70, 75, 80], ["65", "70", "75", "80"])
    ax.minorticks_off()
    ax.tick_params(labelsize=8)
    ax.grid(alpha=0.25)
by = dict(zip(*axes[0].get_legend_handles_labels()[::-1]))
order = [k for g in groups for k in by if k.startswith(g[0])]
fig.legend([by[k] for k in order], order, title="locked follow-up (F2)", loc="upper left", bbox_to_anchor=(0.05, 1), ncol=2, frameon=False, fontsize=8, title_fontsize=8.5)
trend = [k for k in by if k.startswith("pre")]
fig.legend([by[k] for k in trend], ["A trend, 1M to 3M"], title="pre-registered Stage 2 (seed 0)", loc="upper right", bbox_to_anchor=(0.97, 1),
           frameon=False, fontsize=8, title_fontsize=8.5)
dr, er, _ = versus({r: {"R50": val(r, "R50")} for r in point}, {r: {"R50": rep(r, "R50")} for r in point}, C20, TENF, "R50")
fig.text(0.01, 0.01, "Locked follow-up, F2. Hardest 20 constituents trained on 3M jets against all constituents trained on 1M jets: the groups differ in input\n"
         f"information and in training-set size. Matched under the predefined R50 criterion (difference {dr:+.2f} +- {er:.2f}). Hollow: seed 0, which suggested\n"
         "the hypothesis and is not used in the deciding test. Small markers: one run, bars 1 bootstrap s.d. Large markers: mean of the deciding seeds,\n"
         "bars sqrt(bootstrap of the mean^2 + seed variance / 3). " + NOT_ANALYSIS, fontsize=7.5, color=GREY)
fig.tight_layout(rect=(0, 0.12, 1, 0.86))
save(fig, "f2_figure")
