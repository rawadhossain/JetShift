<div align="center">

# JetShift

**Can two boosted top taggers reach the same accuracy while carrying different modelling uncertainties?**

<br>

<a href="https://jet-shift.vercel.app">
  <img src="docs/media/atlas-hero.gif" alt="Stylised end-on illustration of the ATLAS detector showing a three-core top-quark jet and a single-core quark or gluon jet" width="480" />
</a>

</div>


---

## Why this question matters

In 2024, ATLAS released a public boosted top-tagging dataset with systematic variations built in and compared several neural-network taggers [1, 2]. Top taggers separate jets from hadronically decaying top quarks (typically three energy cores) from ordinary quark and gluon jets (typically one core), judged by background rejection at 50% signal efficiency (`R50`).

The ATLAS comparison showed a stark trade-off: the taggers that rejected background best also shifted most when the simulation changed. In ATLAS's benchmark values, ParticleNet reached `R50 = 156` with 42% total uncertainty, while an Energy Flow Network reached `R50 = 24` with 26%. If higher rejection always brings higher simulation sensitivity, part of the gain disappears once systematic uncertainties enter a physics analysis.

We wanted to test whether that fragility is tied to accuracy itself, or whether the route taken to reach that accuracy changes the uncertainty.

---

## What we investigated and how we tested it

Instead of comparing different architectures, we kept one network fixed—the 754,501-parameter Particle Flow Network (PFN) from the ATLAS paper—and varied three things:

- **Training-set size:** 0.3M, 1M, 3M and 9M jets from CERN Open Data record 80030 (up to 80 Unified Flow Object constituents per jet).
- **Input information (at 3M jets):** removing energy features, keeping only the 20 hardest constituents, or dropping constituents below 0.2% of the jet's constituent `pT` sum.
- **Random initialisation:** five independent trainings at 3M jets, plus three fresh runs per group for the matched-accuracy follow-up.

Every network was trained with per-jet training weights, early stopping (patience 10) and a 270M-jet compute cap, and never saw any systematic-variation sample during training. Every model was evaluated on the same 3.8M nominal test jets using ATLAS's approximate uncertainty procedure (verified to match the official `calc.py` to zero discrepancy on fixed predictions). On top of that procedure we added three statistical controls: random-halves noise floors, paired detector comparisons on matched jets, and a 200-replica joint bootstrap shared across models.

<p align="center">
  <img src="docs/media/pipeline.svg" alt="Experimental pipeline from ATLAS Open Data through the fixed Particle Flow Network to common evaluation and uncertainty controls" width="900" />
</p>

The initial study was pre-registered before its accuracy or uncertainty values were computed. After seeing those results, we wrote a separate follow-up protocol and locked its rules and stopping conditions in [docs/FOLLOWUP.md](docs/FOLLOWUP.md) before training any follow-up run.

---

## What we found

### 1. More training data raised accuracy, while uncertainty stayed flat

In the pre-registered sweep across training sizes, `R50` rose from **51.9** at 0.3M jets to **96.5** at 9M jets. Total uncertainty did not fall with it: it measured **32.9%** at 0.3M, **31.5%** at 1M, **36.1%** at 3M and **36.6%** at 9M (with modelling uncertainty at 27.8%, 25.4%, 28.7% and 29.3%).

Removing input features at 3M jets did not move any single run off that trend beyond the pre-registered threshold, so the accuracy-only hypothesis was **not rejected**. That outcome had low statistical power: the combined error was dominated by training variability estimated from only three seeds.

### 2. Training variability at 3M jets is much larger than single-run statistical error

Across five independent trainings of the 3M all-constituent PFN, `R50` scattered by **5.32** (standard deviation)—more than eight times the **0.65** bootstrap error of a single evaluation. Total uncertainty scattered by **1.89** percentage points (vs 0.81 bootstrap) and modelling uncertainty by **1.40** points (vs 0.68 bootstrap). Retraining the same seed on different hardware shifted `R50` by **−4.83 ± 0.49**, roughly the size of a fresh seed. No offset between laptop and Colab training was detected, though the bounds are wide (`|offset| < 19.32` in `R50`, `< 6.95` points in total uncertainty).

Looking at **accuracy and uncertainty across training runs** (descriptive, with no pass/fail test), seeds that reached higher `R50` did not show higher uncertainty: the slopes against `ln(R50)` were **−20.5 ± 12.6** for total uncertainty and **−14.6 ± 9.7** for modelling uncertainty, pointing opposite to the data-size trend. Quoting uncertainty from one trained network with bootstrap errors alone understates how much the numbers move on retraining.

### 3. Comparing configurations at similar accuracy

In the locked follow-up, we compared three fresh runs of the hardest-20 PFN trained on 3M jets (`R50 = 69.86`) against three fresh runs of the all-constituent PFN trained on 1M jets (`R50 = 72.73`), leaving out the initial seed-0 runs that suggested the comparison. The two groups are matched under the predefined `R50` criterion (difference **−2.87 ± 2.32**).

At that matching, the hardest-20 group's modelling uncertainty is **4.18 ± 1.14 percentage points lower** (20.68% vs 24.86%), beyond the locked one-sided threshold of 2.31, and remains beyond it after the predefined `R50` adjustment (**−2.82**). Total uncertainty is **4.35 ± 0.83** points lower (26.22% vs 30.57%, reported only).

<p align="center">
  <img src="docs/media/matched-accuracy.png" alt="Matched-accuracy comparison showing modelling and total uncertainty for hardest-20 3M PFNs versus all-constituent 1M PFNs" width="900" />
</p>

Because the two configurations differ in **both** input information (20 vs up to 80 constituents) and training-set size (3M vs 1M jets), this result does not identify constituent removal as the sole cause. An exploratory breakdown (recorded in [results/explore.log](results/explore.log)) places most of the gap in signal modelling and background parton shower, with background hadronisation moving the other way.

---

## Limitations and scope

- **Cause is not isolated:** input information and training-set size changed together in the matched-accuracy comparison.
- **Single architecture:** all tests use one PFN architecture; other tagger families were not tested.
- **Approximate uncertainties:** numbers follow ATLAS's published open-data procedure, and the signal modelling component rests on about 194k Pythia and 181k Herwig top jets.
- **Finite seed counts:** five runs at 3M jets and three per matched group leave seed-spread estimates uncertain by tens of percent.

The full methods, tables and discussion are in [docs/NOTE.md](docs/NOTE.md).

---

## Reproducing the experiments

Requirements: Python 3.11 with PyTorch 2.15.0, NumPy 2.4.6, SciPy 1.17.1, h5py 3.16.0 and matplotlib 3.11.2 (`scikit-learn` for tests). Datasets live outside the repository under `DATA_DIR`.

<details>
<summary>Show reproduction commands and repository layout</summary>

```bash
export DATA_DIR=/path/to/atlas_data
python src/download.py train_nominal 100       # also test_nominal, variation sets, and ttbar sets
bash scripts/stage2.sh pfn_s2_30f_s0           # train one run (all tags listed in the script)
python src/predict.py pfn_s2_30f_s0            # score nominal test set and all variation sets
python src/unc_check.py pfn_s2_30f_s0 200      # uncertainty components, noise floors, bootstrap
python src/paired.py pfn_s2_30f_s0 200         # paired detector components
python src/h0_test.py                          # pre-registered trend test
python src/followup.py                         # locked follow-up analyses
python src/explore.py > results/explore.log    # exploratory breakdowns
python src/figures.py                          # paper-style figures in docs/figures/
python tests/test_uncertainty.py               # equivalence with ATLAS's calc.py (requires DATA_DIR)
python tests/test_followup.py                  # follow-up statistics unit tests
```

| Path | Contents |
|---|---|
| `src/` | Data loading, PFN/EFN models, training, scoring, uncertainty procedure, statistical tests, figures |
| `scripts/` | Training run definitions (`stage2.sh`) and website data export (`export_site_data.py`) |
| `tests/` | Verification against ATLAS's `calc.py` and follow-up statistical checks |
| `docs/` | Technical note (`NOTE.md`), protocols (`SPEC.md`, `FOLLOWUP.md`), figures and README media |
| `results/` | Text logs backing every reported number |
| `web/` | Next.js source for [jet-shift.vercel.app](https://jet-shift.vercel.app) |

</details>

---

## References

1. ATLAS Collaboration, *"Accuracy versus precision in boosted top tagging with the ATLAS detector"*, JINST 19 (2024) P08018, [arXiv:2407.20127](https://arxiv.org/abs/2407.20127).
2. ATLAS Collaboration, *"ATLAS top tagging open data set with systematic uncertainties"*, CERN Open Data Portal (2024), record 80030, [DOI:10.7483/OPENDATA.ATLAS.SOAY.LABE](https://doi.org/10.7483/OPENDATA.ATLAS.SOAY.LABE).
