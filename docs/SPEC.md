# Spec: what makes a top tagger fragile?

Working title: "What makes a top tagger fragile? Training data and input information in ATLAS's accuracy-vs-precision trade-off."

Rescoped 2026-12-07. Budget: laptop RTX 5070 + Colab, at most $10 RunPod (not expected to be needed).

## Question

ATLAS showed (JINST 19 P08018, arXiv:2407.20127, "the 2024 paper") that the most accurate top taggers carry the largest systematic uncertainties. Favaro, Plehn, Qu and Spinner (arXiv:2608.02735, Aug 2026) studied model size (about 40k to 50M parameters) and architecture against these uncertainties on the same dataset, at fixed training data, and called their uncertainty evaluation noisy (three retrainings). We vary what they held fixed: training data and input information.

**Hypothesis H0:** a tagger's uncertainty depends only on its accuracy (R50), however that accuracy was gained.

On the R50-vs-uncertainty plane we move along R50 in two ways:
- **A. Data:** more training jets, same model and inputs.
- **B. Information:** same model and data, less input information.

ATLAS's architecture points from the 2024 paper (Fig. 10b, approximate values read off the figure) give a third route at no compute cost.

- If A and B points fall on one curve (within errors), the trade-off is a property of accuracy itself.
- If B points sit clearly below the A curve, specific input information causes fragility, and B names which.

Seed repeats are not a separate claim. They supply the error bars that decide whether points differ.

Scope: boosted top tagging on the 2024 dataset only. The 2022 note (ATL-PHYS-PUB-2022-039) is used only for training details the 2024 paper refers to. We do not repeat a model-size or architecture sweep; 2608.02735 is cited as complementary work.

## Data

ATLAS Top Tagging Open Data Set with systematic uncertainties, CERN Open Data record 80030 (DOI 10.7483/OPENDATA.ATLAS.SOAY.LABE). On disk in ~/atlas_data/raw (.h5 only):

- train_nominal 000–099. Training files start at 000; **validation is always files 090–099**, whatever the training size.
- test_nominal 000–037 (3.8M jets).
- Evaluation sets, 20 files (~2M jets) each: esup, esdown, cer, cpos, teg, tej, tfl, tfj, bias, angular, dipole, cluster, string. All files of ttbar_pythia and ttbar_herwig. Whether to extend to 6M jets per set (the official cap) is decided from the noise-floor test.

Rules: every jet's loss is weighted by its training weight. Systematic sets are never used for training.

## Uncertainty procedure

Official ATLAS code (master, systematics merged at 3287baa, calc.py) is the reference; where it differs from the paper text, the code wins (D9, D11). src/uncertainty.py matches calc.py exactly (max difference 0). Always described as ATLAS's approximate procedure, never as physics-analysis uncertainties.

Each component is |R_var / R_ref - 1|, computed on different jet samples, and the max(up, down) rule is applied. Statistical noise therefore biases components upward. We measure this directly:

- **Noise floor (null test):** split a sample into two random halves, treat one as a "variation", and compute the component. For detector and background components use test_nominal halves; for signal modelling use ttbar_pythia halves (each half is half the real size, so this floor is conservative by about sqrt(2)).
- **Pairing check:** whether variation sets contain the same events as test_nominal (event number plus jet pT/eta); if yes, use paired comparisons. Also check that no variation set overlaps the training files.
- Bootstrap errors on every component.
- **Paired detector components (D24):** Stage 2 comparisons use matched jets with a joint bootstrap; cluster sets and bias are paired, the track efficiency and fake sets only on background (semi-paired). Official unpaired values are kept for the ATLAS comparison.
- **pT and scale (D25):** fjet_pt is not varied, so pT bins use nominal jet pT. Scale reweights the same jets, has no noise floor and is judged by its bootstrap error.
- **Gate (D26):** passed for PFN, total 35.4 ± 1.0% vs ATLAS 36.4%, 12 of 14 pT bins agree.

Any input restriction used in training (Exp B) is applied identically to every evaluation set.

## Stage 1: reproduction (gate)

- PFN 3/3 (754,501 params): reproduced. Single run, R50 91.4 vs paper 92.7 ± 1.8.
- EFN (959,251 params): implementation verified identical to official Keras (outputs to 5e-7, 2-epoch side-by-side pilot). Runs with old settings, with eps 1e-7 + strict fp32, and extended to 40 epochs all plateau at val loss ~0.4245, R50 ~17.8 vs paper 23.8. Cause not identified. Kept as an "angles + log-pT only, no energy" reference model. Not IRC-safe: the official EFN weights particles by log pT, and IRC safety needs the linear pT fraction.
- Uncertainty check: all components for PFN and EFN, with noise floors, compared with the 2024 paper. Must agree before Stage 2 results are trusted.

## Stage 2: the research

All runs use PFN 3/3 and the same code: Adam (eps 1e-7, paper lr), batch 256, strict fp32, weighted BCE, best-val checkpoint, early stopping on validation loss (patience 10), and the same maximum training budget of 270M jets seen (= 9M jets x 30 epochs).

| Exp | Runs | Training data |
|---|---|---|
| A. Data | PFN on 0.3M, 1M, 3M, 9M jets (files 000–002, 000–009, 000–029, 000–089). The 9M point is retrained with Stage 2 code. | as listed |
| B. Information | (1) no energy features: drop log E and log E fraction. Hypothesis: energy features carry calorimeter energy-scale sensitivity, so cluster uncertainty drops. (2) hardest 20 constituents only. (3) soft-constituent cut: drop constituents below a fixed fraction of jet pT, `--min-frac 0.002` (D21). Hypothesis for (2) and (3): soft and multiplicity information drives modelling uncertainty. | 3M |
| C. Error bars | 2 extra seeds of the 3M run (3 seeds total at the point where A and B meet) | 3M |

Reference points: EFN and Stage 1 PFN.

About 9 runs. Measured: the laptop runs took 20–62 min each, about 4.2 h in total; Colab about 1.5–3 h per run. Every new configuration gets a short speed test first.

## Pre-registered decision rules

Fixed before any Stage 2 result is seen:

1. A variation is resolved if its signed R50 shift exceeds 2x its bootstrap error, paired where available. For unpaired sets it must also clear the noise floor: |signed shift| - floor > 2x bootstrap error. Scale has no floor (D25). A component is resolved if any of its variations is.
2. Two models differ in a component only if their difference, computed on the same jets with a joint bootstrap, exceeds 2x sqrt(bootstrap_diff^2 + 2 x seed_spread^2). seed_spread is the 3-seed standard deviation at 3M from Exp C, per quantity and pT bin: the training noise of one run, so a difference of two independently trained runs carries it twice. It comes from only 3 runs and is itself uncertain; we report it but do not inflate it further.
3. H0 is tested on total uncertainty and on the modelling uncertainty separately, on the inclusive value (D32, D33, D34). Per-pT-bin values are reported descriptively and never decide H0. The A trend is piecewise linear in log R50 between neighbouring A points. In each joint bootstrap replica the two neighbouring A points are interpolated at the B point's R50, and bootstrap(B - trend) is the spread of (B - trend) over the replicas. The combined error is sqrt(bootstrap(B - trend)^2 + (1 + w^2 + (1-w)^2) x seed_spread_rule3^2), where w and 1-w are the interpolation weights of the two A points, and seed_spread_rule3 is the standard deviation over the 3 seed runs of (u_i - slope x log R50_i), slope being that of the A segment used for the B point, so that R50 noise is included. H0 is rejected for a quantity only if a B point sits off the trend, in either direction, by more than 2.64x the combined error (Bonferroni for 6 tests, 3 B points x 2 quantities, two-sided, about 5% family-wise). Between 2 and 2.64 combined errors is reported as tension, not as a rejection. A B point outside the R50 range of the A points is reported but not used. The seed-0 runs share initial weights (except the no-energy run, whose input layer has another size) and, at equal training size, file order, so their training noise may be correlated; correlated alike across all pairs, that only makes this threshold wider than needed (conservative). No correction is made. Rule 2 comparisons keep 2x with the plain seed_spread and are reported as single comparisons. The evaluation uses 200 bootstrap replicas on every run.
4. The soft-constituent threshold in B(3) is fixed from the constituent pT-fraction distribution before training and not changed afterwards.

## Analysis

- Main figure: R50 against uncertainty (total and modelling), one point per model, A as a trend, B as separate points, 2024-paper architectures as reference, error bars from C.
- Per-component breakdown (cluster, track, signal modelling, background modelling, scale), inclusive and per pT bin, each next to its noise floor.

## Statistical honesty

- Signal modelling rests on ~190k ttbar jets per generator; report its bootstrap interval and noise floor.
- If differences fall inside the errors, the conclusion is "not resolvable at this scale". That is a valid result.
- Never claim "first", hardware validity or physics-analysis-grade uncertainties.

## Deliverables

- Main figure, results table, per-component breakdown.
- Short technical note, clean README, code that reproduces ATLAS's numbers first.
- Contacts only after results: the 2024 paper's authors, the 2608.02735 authors, and the 2509.19431 authors.