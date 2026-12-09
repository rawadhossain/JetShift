# What makes a top tagger fragile?

In 2024 ATLAS showed that the most accurate boosted top taggers also carry the largest systematic uncertainties [1]. This project asks where that trade-off comes from. It keeps one architecture, the particle flow network (PFN) from the ATLAS paper, and changes the amount of training data, the input information and the random seed. Each trained network is evaluated with ATLAS's approximate uncertainty procedure on the public dataset [2], with noise floors, paired detector variations and a joint bootstrap added. Decision rules were fixed before the results they judge, and the record of when is in [docs/DECISIONS.md](docs/DECISIONS.md).

This is an independent study using ATLAS Open Data. It is not an ATLAS result, and the uncertainties are not physics-analysis uncertainties.

![F2 figure](docs/figures/f2_figure.png)

*Locked follow-up F2. Hardest-20 PFNs trained on 3M jets (violet) against all-constituent PFNs trained on 1M jets (plum). The two groups differ in input information and in training-set size, and are matched under the predefined R50 criterion. Hollow markers are seed 0, which suggested the hypothesis and is not used in the deciding test. Uncertainties follow ATLAS's approximate procedure.*

## Findings

More training data improves tagging but not the uncertainty (pre-registered Stage 2). Going from 0.3M to 9M training jets raises R50 from 51.9 to 96.5, while the total uncertainty does not fall: it is 32.9% at 0.3M and 36.6% at 9M. Removing input information (energy features, soft constituents, all but the 20 hardest constituents) did not move any run off this trend beyond the pre-registered threshold, so the hypothesis that uncertainty depends only on R50 was not rejected. The test had little power: its error was dominated by training noise measured from only three seeds.

Training randomness is a large effect (locked follow-up F1, F3). Over five seeds at 3M jets, R50 scatters by 5.32, eight times the statistical error of one evaluation. Total and modelling uncertainty scatter by about twice their statistical error. No platform offset was detected between laptop and Colab training, but the bounds are wide (|offset| < 19.32 in R50, < 6.95 points in total uncertainty). Retraining the same seed on other hardware moved R50 about as much as a new seed. Uncertainties quoted for a single trained network therefore understate how much they would change on retraining.

Configurations matched in R50 can differ in modelling uncertainty (locked follow-up F2). Hardest-20 PFNs on 3M jets and all-constituent PFNs on 1M jets are matched under the predefined R50 criterion (difference −2.87 ± 2.32). The first group's modelling uncertainty is 4.18 ± 1.14 points lower, beyond the locked threshold of 2.31, and it stays beyond it after the locked R50 adjustment (−2.82). The groups differ in both input information and training-set size, so this does not show that removing soft constituents is the cause. An exploratory, not pre-registered, breakdown puts most of the difference in signal modelling and the background parton shower, with background hadronisation moving the other way.

The full account, with methods, limitations and references, is in [docs/NOTE.md](docs/NOTE.md).

## Reproduce

Requirements: Python 3.11 with PyTorch 2.15.0, NumPy 2.4.6, SciPy 1.17.1, h5py 3.16.0 and matplotlib 3.11.2 (scikit-learn for the tests). The data live outside the repository, in the folder named by `DATA_DIR`.

```bash
export DATA_DIR=/path/to/atlas_data
python src/download.py train_nominal 100       # also test_nominal, the variation sets and both ttbar sets
bash scripts/stage2.sh pfn_s2_30f_s0           # one training run; every tag is listed in the script
python src/predict.py pfn_s2_30f_s0            # scores test_nominal and every variation set
python src/unc_check.py pfn_s2_30f_s0 200      # uncertainty components, noise floors, bootstrap
python src/paired.py pfn_s2_30f_s0 200         # paired detector components
python src/h0_test.py                          # pre-registered rule 3, after all nine Stage 2 runs
python src/followup.py                         # locked follow-up F1-F3
python src/explore.py > results/explore.log    # exploratory numbers
python src/figures.py                          # figures in docs/figures
python tests/test_uncertainty.py               # equivalence with ATLAS's calc.py (needs DATA_DIR)
python tests/test_followup.py                  # follow-up statistics on made-up inputs
```

Training ran on a laptop RTX 5070 and on T4 GPUs through Colab Pro.

## Repository

| Path | Contents |
|---|---|
| `src/` | data loading, models, training, scoring, the ATLAS uncertainty procedure, statistical tests, figures |
| `scripts/stage2.sh` | every training run, with all flags written out |
| `tests/` | checks against the official ATLAS code and of the follow-up statistics |
| `docs/NOTE.md` | the technical note |
| `docs/SPEC.md`, `docs/DECISIONS.md`, `docs/FOLLOWUP.md` | the plan, every dated decision, the locked follow-up protocol |
| `docs/figures/` | figures |
| `results/` | text logs behind every reported number, with a README |

## Data and references

[1] ATLAS Collaboration, "Accuracy versus precision in boosted top tagging with the ATLAS detector", JINST 19 (2024) P08018, arXiv:2407.20127.

[2] ATLAS Collaboration, "ATLAS top tagging open data set with systematic uncertainties", CERN Open Data Portal (2024), record 80030, DOI:10.7483/OPENDATA.ATLAS.SOAY.LABE.
