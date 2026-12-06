# Spec: accuracy vs precision at scale for ATLAS top taggers

Working title. Rename freely.

## Question

ATLAS showed in 2024 (JINST 19 P08018, arXiv:2407.20127) that the best top taggers have the largest systematic uncertainties. It trained on about 9M jets and did not vary training-set size or model size. The open dataset now holds 92.8M training jets.

**Main question:** for constituent-based boosted top taggers, how do background rejection (accuracy) and its systematic uncertainty (precision) change as model size N and training-set size D grow?

Scope is **boosted top tagging only**. Flavour-tagging scaling results (ATLAS ATL-SOFT-PUB-2026-002, arXiv:2610.06784 on JetSet2) are background reading, not baselines. The closest same-task scaling work is arXiv:2602.15781 (JetClass, boosted jet classification). It reports an effective performance limit and does not study systematics.

## Data

ATLAS Top Tagging Open Data Set with systematic uncertainties. CERN Open Data record 80030, DOI 10.7483/OPENDATA.ATLAS.SOAY.LABE, CC0, about 170 GiB in 2,020 files.

- `train_nominal` 92.8M jets, `test_nominal` 10.3M jets (50/50 signal/background, signal is Z' -> tt).
- Detector variations (evaluation only): `esup`, `esdown`, `cer`, `cpos`, `teg`, `tej`, `tfl`, `tfj`, `bias`.
- Signal modelling: `ttbar_pythia` (~194k jets), `ttbar_herwig` (~181k jets), SM ttbar.
- Background modelling: `cluster` vs `string` (hadronisation), `angular` vs `dipole` (parton shower), all background.

Dataset rules (from the record): weight every jet's loss contribution by its training weight; systematic sets are for evaluation, not training; any performance claim needs a systematic-uncertainty estimate.

## Uncertainty procedure (what we reproduce)

ATLAS calls its own procedure "approximate" and "not meant to be used in a physics analysis". We follow it as closely as the public data and code allow, and we say exactly that in every write-up. We never call our numbers "ATLAS uncertainties".

Reference implementation: official repo `gitlab.cern.ch/atlas/ATLAS-top-tagging-open-data`, branch `master` (systematics merged at 3287baa), files `calc.py` and `plot_everything.py`. Where the paper text and the code differ, **the code wins** and we note the difference.

- Working point: 50% signal efficiency, re-chosen on **each** dataset (nominal and every variation), as `roc_curve` then the first point with tpr > 0.5. Inclusive, and separately per pT bin (350–3150 GeV, 200 GeV steps) with the cut re-chosen per bin.
- Metric: R50 = 1 / fpr at that point.
- Component size: relative change `|R_var / R_ref - 1|`.
- Detector: es = max(esup, esdown); cluster = quad(es, cer, cpos). eff = max(teg, tej); fake = max(tfl, tfj); track = quad(eff, fake, bias). Reference is nominal.
- Signal modelling: `|herwig / pythia - 1|`, nominal background appended to each ttbar set. Binned values measured up to 1350 GeV; higher bins take the largest measured value. Inclusive uses the full ttbar sets.
- Background modelling: shower `|dipole / angular - 1|`, hadronisation `|cluster / string - 1|`, nominal signal appended, combined in quadrature.
- Scale (ISR/FSR): weights `EventInfo_mcEventWeights[:, k] / [:, 0]` on test_nominal, applied to signal or background only. Columns per `calc.py`: ISR x2 = 4, ISR x0.5 = 9, FSR x2 = 6, FSR x0.5 = 7. Each = max(up, down); the four combined in quadrature.
- Total: quad(cluster, track, modelling, scale).
- Evaluation: constituents truncated to 80; at most 6M jets per set, as in the official code.

Added on top of the official code (the paper reports these, the code does not): statistical error from 100 bootstrap replicas of each evaluation set, and training spread from repeated seeds (the paper used 10 and quotes the standard error).

We also compute R50 with an interpolated exact-50% cut as a cross-check. If it disagrees with the official rule beyond statistical error, we report both.

Known trap: the COMETA tutorial notebook (github.com/RobertLes/cometa-ML-tutorial, eval.ipynb) is a teaching example with bugs (it stores the efficiency instead of the cut for the alternative-signal working point, and fills weights with pT). Do not copy it.

## Research questions

**RQ1 Reproduce.** Retrain EFN, PFN and ParticleNet on the ATLAS-sized setting (~9M train jets) and match the paper's Table 4 and uncertainty plots within errors. Reference: ParticleNet R50 = 155.8 ± 3.8, EFN R50 = 23.8 ± 0.5 (inclusive, test set). This is a hard gate. Nothing in RQ2 counts until RQ1 passes.

**RQ2 Scale.** Main family: a Particle-Transformer-style model. Grid over D (about 0.3M, 1M, 3M, 9M, 30M, 92.8M) and N (4 to 5 widths, roughly 50k to 10M parameters). For each point record R50, every uncertainty component, the total, training compute and inference cost per jet. Plot the trajectory in the accuracy-precision plane (ATLAS Fig. 10b style). Fit scaling curves only where they actually fit. EFN and PFN stay as low-uncertainty reference points.

Outcomes we accept in advance:
- uncertainty grows with rejection (trade-off holds at 10x data, now quantified);
- uncertainty levels off or shrinks with D (scale buys precision);
- different components scale differently (likely: detector vs modelling).

**RQ3 Cheap mitigations (optional, decided after RQ2).** One or two interventions at a fixed compute point that do not train on systematic sets, e.g. input-feature ablations or detector-style augmentation. Question: do they change the slope of the uncertainty curve, or only its level?

## Statistical honesty

- The signal-modelling component, likely the largest, rests on ~190k jets per generator. Report its bootstrap interval and do not claim differences smaller than it.
- Seeds: 3 to 5 at key grid points, 1 elsewhere, stated in every table.
- No claim of "first". No claim of hardware or physics-analysis validity.

## Compute

- Laptop RTX 5070 (8 GB): pilots, small models, up to ~3M jets.
- Colab L4: mid grid.
- RunPod A100: 30M and 92.8M points. Download data directly to the RunPod volume.
- Size the grid after a pilot measures time per epoch.

## Deliverables

- Clean repo with one script per stage and a results table that regenerates from saved predictions.
- Short technical note (arXiv / ML4PS-style), figures, README.
- Contacts only after results: the 2024 paper's authors, the Pareto-frontier authors (arXiv:2509.19431), the scaling group (arXiv:2602.15781, 2610.06784).