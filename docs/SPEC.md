# Spec: what makes a top tagger fragile?

Working title: "What makes a top tagger fragile? Training data, input information and measurement noise in ATLAS's accuracy-vs-precision trade-off."

Rescoped 2026-12-07 (twice). Budget: laptop RTX 5070 + Colab, at most $10 RunPod (not expected to be needed).

## Question

ATLAS showed (JINST 19 P08018, arXiv:2407.20127, "the 2024 paper") that the most accurate top taggers carry the largest systematic uncertainties. Favaro, Plehn, Qu and Spinner (arXiv:2608.02735, Aug 2026) then studied model size (about 40k to 50M parameters) and architecture against these uncertainties on the same dataset, at fixed training data, and called their uncertainty evaluation noisy (three retrainings).

We take the parts they left open:

- **A. Data:** does more training data cost precision, at fixed model?
- **B. Information:** which input information makes a tagger fragile? (ATLAS's 2022 note suggests IRC-unsafe information such as soft constituents and energies.)
- **C. Noise:** how large is the seed-to-seed spread of each uncertainty component, and so which differences are resolvable at all?

We do not repeat a model-size or architecture sweep. We cite 2608.02735 as complementary work.

Scope: boosted top tagging on the 2024 dataset only. The 2022 note (ATL-PHYS-PUB-2022-039) is used only for training details the 2024 paper refers to.

## Data

ATLAS Top Tagging Open Data Set with systematic uncertainties, CERN Open Data record 80030 (DOI 10.7483/OPENDATA.ATLAS.SOAY.LABE). On disk in ~/atlas_data/raw (.h5 only):

- train_nominal 000–099. Training files start at 000; **validation is always files 090–099**, whatever the training size.
- test_nominal 000–037 (3.8M jets).
- Evaluation sets, 20 files (~2M jets) each: esup, esdown, cer, cpos, teg, tej, tfl, tfj, bias, angular, dipole, cluster, string. All files of ttbar_pythia and ttbar_herwig.

Rules: every jet's loss is weighted by its training weight. Systematic sets are never used for training.

## Uncertainty procedure

Official ATLAS code (master, systematics merged at 3287baa, calc.py) is the reference; where it differs from the paper text, the code wins (D9, D11). src/uncertainty.py matches calc.py exactly (max difference 0). We add bootstrap errors and seed spread. Always described as ATLAS's approximate procedure, never as physics-analysis uncertainties.

Any input restriction used in training (Exp B) is applied identically to every evaluation set.

## Stage 1: reproduction (gate)

- PFN 3/3 (754,501 params): reproduced. Single run, R50 91.4 vs paper 92.7 ± 1.8.
- EFN (959,251 params): implementation verified identical to official Keras (outputs to 5e-7, 2-epoch side-by-side pilot). Two 30-epoch runs reach R50 ~17.8 vs paper 23.8. Leading explanation: undertrained (the 2022 note trains until val loss has not improved for 20 epochs; our best epoch was 29/30). Being tested by resuming for 10 more epochs. EFN is the IRC-safe reference point in Exp B.
- Uncertainty check: all components for PFN and EFN on the evaluation sets, compared with the 2024 paper. Must agree before Stage 2 results are trusted.

## Stage 2: the research

All runs use PFN 3/3 and the same code: Adam (eps 1e-7, paper lr), batch 256, strict fp32, weighted BCE, best-val checkpoint, early stopping on validation loss (patience 10), and the same maximum training budget of 270M jets seen (= 9M jets x 30 epochs), so small datasets can train longer but no run gets more compute than the 9M run.

| Exp | Runs | Training data |
|---|---|---|
| A. Data | PFN on 0.3M, 1M, 3M, 9M jets (files 000–002, 000–009, 000–029, 000–089) | as listed |
| B. Information | PFN without energy features (drop log E and log E fraction); PFN on the hardest 20 constituents; PFN on the hardest 40 constituents | 3M |
| B (optional) | PFN with soft constituents removed (pT threshold fixed from the constituent pT distribution before any training) | 3M |
| C. Noise | 3 extra seeds of the 1M run | 1M |

Reference points: EFN (IRC-safe) and PFN at 9M from Stage 1.

About 10–11 runs. Measured speed: PFN ~33k jets/s on Colab T4 and the laptop; runs at 3M or less should take about an hour or less with early stopping, the 9M run about 2.5 h. Every new configuration gets a short speed test first.

## Analysis

- Main figure: R50 against total uncertainty, one point per model, arrows for data size (A) and information (B), seed spread shown (C).
- Per-component breakdown (cluster, track, signal modelling, background modelling, scale), inclusive and per pT bin.
- A difference counts only if it exceeds the seed spread from C and the bootstrap error.

## Statistical honesty

- Signal modelling rests on ~190k ttbar jets per generator; report its bootstrap interval.
- One seed per point except Exp C; say so in every table.
- If differences fall inside the errors, the conclusion is "not resolvable at this scale". That is a valid result.
- Never claim "first", hardware validity or physics-analysis-grade uncertainties.

## Deliverables

- Main figure, results table, per-component breakdown.
- Short technical note, clean README, code that reproduces ATLAS's numbers first.
- Contacts only after results: the 2024 paper's authors, the 2608.02735 authors, and the 2509.19431 authors.