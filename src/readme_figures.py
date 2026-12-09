# python src/readme_figures.py      writes the three finding figures in docs/media/ for the README
# Every plotted value is read from web/src/data/results.json, which the website's build checks against the logs.
import json
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.patches import FancyBboxPatch

ROOT = Path(__file__).resolve().parent.parent
D = json.loads((ROOT / "web/src/data/results.json").read_text())
runs, groups, f1, f2 = D["runs"], D["groups"], D["f1"], D["f2"]
BG, PANEL, GRID = "#0a0c11", "#10131a", "#232835"
FG, MUTED, FAINT = "#e9ebf0", "#a6aebd", "#7c8598"
BLUE, AMBER, GREEN = "#6cb4ff", "#f2a93b", "#7af0c4"
MONO = "DejaVu Sans Mono"
NOT_ANALYSIS = "Uncertainties follow ATLAS's approximate procedure on CERN Open Data record 80030; they are not physics-analysis uncertainties."
one = lambda x: f"{x:.1f}"


def figure(h, title, sub):
    fig = plt.figure(figsize=(10.8, h), facecolor=BG)
    fig.text(0.034, 1 - 0.25 / h, title, color=FG, fontsize=17, weight="bold", va="top")
    fig.text(0.034, 1 - 0.55 / h, sub, color=MUTED, fontsize=11.5, va="top")
    return fig


def panel(fig, rect, title, sub, color, tx=0):
    ax = fig.add_axes(rect)
    ax.patch.set_visible(False)
    for s in ax.spines.values():
        s.set_visible(False)
    # rounded card like the site's panels
    ax.add_patch(FancyBboxPatch((0, 0), 1, 1, boxstyle="round,pad=0,rounding_size=0.025", transform=ax.transAxes,
                                fc=PANEL, ec=GRID, clip_on=False, zorder=-1))
    ax.tick_params(colors=FAINT, labelsize=10.5, length=0, pad=8)
    for t in ax.get_xticklabels() + ax.get_yticklabels():
        t.set_family(MONO)
    ax.grid(color=GRID, lw=0.8)
    ax.set_axisbelow(True)
    ax.text(tx, 1.17, title, transform=ax.transAxes, color=FG, fontsize=13.5, weight="bold")
    ax.text(tx, 1.06, sub, transform=ax.transAxes, color=color, fontsize=11, family=MONO)
    return ax


def mono_ticks(ax):  # tick labels set after panel() need the font again
    for t in ax.get_xticklabels() + ax.get_yticklabels():
        t.set_family(MONO)


def save(fig, name):
    fig.savefig(ROOT / f"docs/media/{name}.png", dpi=200, facecolor=BG)
    plt.close(fig)


path = ["3f_s0", "10f_s0", "30f_s0", "90f_s0"]
size = [s["v"] for s in D["setup"]["sizes"]]
r50, tot, mod = ([runs[t][k]["v"] for t in path] for k in ("r50", "total", "model"))
fig = figure(4.0, "More training data raised R50; the uncertainty did not fall",
             "The first analysis: the all-particle PFN, one training per size. Uncertainty follows ATLAS's approximate procedure.")
left = panel(fig, [0.07, 0.18, 0.405, 0.5], "Background rejection (R50)", f"{one(r50[0])} → {one(r50[-1])} (higher is better)", BLUE)
right = panel(fig, [0.555, 0.18, 0.405, 0.5], "Systematic uncertainty (%)",
              f"Total {one(tot[0])}% → {one(tot[-1])}% · Modelling {one(mod[0])}% → {one(mod[-1])}%", AMBER)
left.fill_between(size, r50, 40, color=BLUE, alpha=0.08)
left.plot(size, r50, "-o", color=BLUE, lw=2, ms=8, mec=BG, mew=1.5)
for x, y in zip(size, r50):
    left.annotate(one(y), (x, y), (0, 11), textcoords="offset points", ha="center", color=FG, fontsize=10.5, family=MONO)
left.set(ylim=(40, 102), yticks=[50, 65, 80, 95])
right.plot(size, tot, "-o", color=AMBER, lw=2, ms=8, mec=BG, mew=1.5)
right.plot(size, mod, "--o", color=GREEN, lw=2, ms=7, mec=BG, mew=1.5)
for x, y, z in zip(size, tot, mod):
    right.annotate(f"{one(y)}%", (x, y), (0, 11), textcoords="offset points", ha="center", color=AMBER, fontsize=10.5, family=MONO)
    right.annotate(f"{one(z)}%", (x, z), (0, -20), textcoords="offset points", ha="center", color=GREEN, fontsize=10.5, family=MONO)
right.set(ylim=(17, 41), yticks=[20, 26, 32, 38])
for ax in (left, right):
    ax.set_xscale("log")
    ax.set(xlim=(0.22, 12), xticks=size, xticklabels=[f"{s['d']}M" for s in D["setup"]["sizes"]])
    ax.minorticks_off()
    ax.set_xlabel("Training set size (jets, log scale)", color=MUTED, fontsize=11, labelpad=10)
    mono_ticks(ax)
save(fig, "finding-data-size")

five = sorted(groups["all_3M"]["runs"], key=lambda t: runs[t]["r50"]["v"])
mean, sd, boot, ratio = (f1["R50"][k]["v"] for k in ("mean", "sd", "boot", "ratio"))
fig = figure(4.15, "Retraining moves R50 far more than one evaluation's statistical error",
             "Five trainings of the all-particle PFN on 3M jets, differing only in their random seed.")
left = panel(fig, [0.115, 0.17, 0.38, 0.5], "Five trainings at 3M jets (R50)",
             f"Spread {f1['R50']['sd']['d']} vs statistical error {f1['R50']['boot']['d']} ({one(ratio)}×)", AMBER)
left.axvspan(mean - sd, mean + sd, color=AMBER, alpha=0.1, lw=0)
left.axvline(mean, color=AMBER, ls="--", lw=1.3)
left.text(mean, 0.2, f"mean {one(mean)} ± {f1['R50']['sd']['d']}", color=AMBER, ha="center", fontsize=10, family=MONO)
for i, t in enumerate(five):
    x, e = runs[t]["r50"]["v"], runs[t]["r50_boot"]["v"]
    left.errorbar(x, i + 1, xerr=e, fmt="o", color=AMBER, ecolor=BLUE, ms=8, mec=BG, capsize=4, elinewidth=2)
    left.text(x + (-1.2 if x > 90 else 1.2), i + 1, one(x), color=FG, va="center", ha="right" if x > 90 else "left", fontsize=10.5, family=MONO)
left.set(xlim=(70, 98), xticks=[75, 80, 85, 90, 95], ylim=(5.6, -0.1), yticks=range(1, 6), yticklabels=[f"training {int(t.rsplit('_s', 1)[1]) + 1}" for t in five])  # numbered as in the note
left.grid(axis="y", visible=False)
left.set_xlabel("R50 (small blue bars: statistical error of one evaluation, ±1σ)", color=MUTED, fontsize=11, labelpad=10)
mono_ticks(left)
rows = [("R50", "R50"), ("bkg_had", "Bkg. hadronisation"), ("cluster", "Calorimeter (cluster)"), ("total", "Total uncertainty"),
        ("model", "Modelling uncertainty"), ("scale", "Extra radiation (scale)")]
right = panel(fig, [0.735, 0.17, 0.235, 0.5], "Training spread ÷ statistical error", "dashed line = 1×", MUTED, tx=-0.75)
for i, (k, name) in enumerate(rows):
    r = f1[k]["ratio"]["v"]
    c = AMBER if r > 1 else BLUE
    right.barh(i, r, height=0.38, color=c, alpha=0.9)
    right.text(r + 0.25, i, f"{one(r)}×", color=c, va="center", fontsize=10.5, family=MONO, weight="bold")
right.axvline(1, color=FAINT, ls=":", lw=1.3)
right.set(xlim=(0, 10), xticks=[], ylim=(len(rows) - 0.4, -0.6), yticks=range(len(rows)), yticklabels=[n for _, n in rows])
right.tick_params(axis="y", labelcolor=FG, labelsize=11)
for t in right.get_yticklabels():
    t.set_family("DejaVu Sans")
right.grid(False)
fig.text(0.765, 0.085, "Amber: retraining noise is larger · Blue: statistical error is larger", ha="center", color=MUTED, fontsize=10)
save(fig, "finding-variability")

# 3. matched accuracy: the two set-ups, three trainings each, with the earlier exploratory pair drawn hollow
SETS = [("c20_deciding", "30f_c20_s0", AMBER, "D"), ("all_1M_deciding", "10f_s0", BLUE, "s")]
fig = figure(6.05, "Comparing configurations at similar accuracy",
             f"R50 matched by a rule set before training (difference {f2['r50']['diff']['d']} ± {f2['r50']['err']['d']}). "
             "The set-ups differ in both inputs and training-set size.")
handles = [Line2D([], [], ls="", marker=mk, color=c, ms=9, mfc=f, label=t) for t, c, mk, f in [
    ("Hardest 20 particles, 3M jets (mean of 3 trainings)", AMBER, "D", AMBER),
    ("All particles, 1M jets (mean of 3 trainings)", BLUE, "s", BLUE),
    ("Earlier exploratory training (not used in the test)", MUTED, "o", "none")]]
fig.legend(handles=handles, loc="upper left", bbox_to_anchor=(0.025, 0.885), ncol=2, frameon=False, labelcolor=FG,
           fontsize=10.5, handletextpad=0.3, columnspacing=1.5)
subs = {"model": (f"Tested · {f2['model']['diff']['d']} ± {f2['model']['err']['d']} points (threshold {f2['model']['threshold']['d']})", GREEN),
        "total": (f"Reported only · {f2['total']['diff']['d']} ± {f2['total']['err']['d']} points", MUTED)}
for q, x0, name, ylim in (("model", 0.07, "Modelling uncertainty (%)", (17, 31)), ("total", 0.555, "Total uncertainty (%)", (23.5, 38))):
    ax = panel(fig, [x0, 0.19, 0.405, 0.47], name, *subs[q])
    a, b = runs["10f_s0"], runs["30f_s0"]  # the all-particle data path from 1M to 3M jets
    ax.plot([a["r50"]["v"], b["r50"]["v"]], [a[q]["v"], b[q]["v"]], "--", color=FAINT, lw=1.3)
    ax.text(b["r50"]["v"], b[q]["v"] + 0.5, "all-particle trend with training size", color=FAINT, ha="right", fontsize=9.5)
    g = [groups[s] for s, *_ in SETS]
    mid = (g[0]["r50"]["v"] + g[1]["r50"]["v"]) / 2
    ax.plot([mid, mid], [g[0][q]["v"], g[1][q]["v"]], ":", color=GREEN, lw=1.5)
    for (key, early, color, mk), grp in zip(SETS, g):
        for t in grp["runs"]:
            ax.errorbar(runs[t]["r50"]["v"], runs[t][q]["v"], xerr=runs[t]["r50_boot"]["v"], yerr=runs[t][f"{q}_boot"]["v"],
                        fmt="o", color=color, ms=6, alpha=0.8, elinewidth=1)
        ax.errorbar(runs[early]["r50"]["v"], runs[early][q]["v"], xerr=runs[early]["r50_boot"]["v"], yerr=runs[early][f"{q}_boot"]["v"],
                    fmt="o", color=color, mfc="none", ms=8, mew=1.6, elinewidth=1)
        ax.errorbar(grp["r50"]["v"], grp[q]["v"], xerr=grp["r50_err"]["v"], yerr=grp[f"{q}_err"]["v"], fmt=mk, color=color,
                    ms=11, mec=BG, mew=1.2, capsize=4, elinewidth=2.2, zorder=5)
    ax.set(xlim=(63, 80), xticks=[65, 70, 75, 80], ylim=ylim)
    ax.set_xlabel("R50 (background rejection at 50% signal efficiency)", color=MUTED, fontsize=11, labelpad=10)
    mono_ticks(ax)
fig.text(0.034, 0.065, "Small points: individual trainings (1σ statistical bars). Large markers: means of 3 trainings "
         "(bootstrap and spread between trainings).", color=MUTED, fontsize=10)
fig.text(0.034, 0.035, NOT_ANALYSIS, color=MUTED, fontsize=10)
save(fig, "matched-accuracy")
