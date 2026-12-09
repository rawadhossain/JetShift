<div align="center">

# JetShift

**Does a better boosted top tagger have to be a more fragile one?**

An independent study of training data, input information and retraining noise on ATLAS Open Data.

[Interactive Website](https://jet-shift.vercel.app) · [Technical Note](docs/NOTE.md) · [Study Protocol](docs/SPEC.md) · [CERN Open Data](https://opendata.cern.ch/record/80030)

<br>

<a href="https://jet-shift.vercel.app">
  <img src="docs/media/atlas-hero.gif" alt="Stylised end-on illustration of the ATLAS detector comparing a three-core top-quark jet and a single-core quark or gluon jet" width="480" />
</a>

<sub>Stylised end-on illustration of the ATLAS detector showing a three-core top-quark jet and a single-core quark or gluon jet. Illustrative animation only, not a real or simulated collision event. Click to explore the full story at <a href="https://jet-shift.vercel.app">jet-shift.vercel.app</a>.</sub>

</div>

<br>

*Independent study using ATLAS Open Data. This is not an official ATLAS result. All uncertainties follow ATLAS's approximate open-data procedure rather than a full physics-analysis evaluation.*

---

## The question

Can two boosted top taggers reach similar accuracy while carrying different modelling uncertainties?

In 2024, ATLAS published an open boosted top-tagging dataset with systematic variations built in and benchmarked several neural-network taggers [1, 2]. Top taggers separate three-core jets from hadronically decaying top quarks from single-core quark and gluon jets, measured by background rejection at 50% signal efficiency (`R50`).

The benchmark revealed a sharp tension: the strongest taggers also moved the most when the simulation changed. ParticleNet reached `R50 = 156` with 42% total uncertainty, while an Energy Flow Network reached `R50 = 24` with 26%. If higher rejection always carries higher sensitivity to simulation choices, gains in raw tagging power are partly lost once systematic uncertainties enter an analysis.

---

## What we did

To separate training choices from architecture differences, we held one model fixed—the 754,501-parameter Particle Flow Network (PFN) from the ATLAS paper—and varied three levers:

- **Training-set size:** 0.3M, 1M, 3M and 9M jets (up to 80 Unified Flow Object constituents per jet).
- **Input information (at 3M jets):** removing energy features, keeping only the 20 hardest constituents, or dropping constituents below 0.2% of the jet's constituent `pT` sum.
- **Random initialisation:** five independent trainings at 3M jets, plus three fresh runs per group in a subsequent matched-accuracy test.

Every network trained with per-jet weights, early stopping (patience 10) and a 270M-jet cap, and never saw any systematic-variation sample during training.

---

## How we tested it

All runs use CERN Open Data record 80030 and are evaluated on the same 3.8M nominal test jets. Uncertainties follow ATLAS's approximate procedure—verified to match the official `calc.py` to zero discrepancy on fixed predictions—extended with three statistical controls: random-halves noise floors, paired detector variations on matched jets, and a 200-replica joint bootstrap shared across models.

<p align="center">
  <img src="docs/media/pipeline.svg" alt="Experimental pipeline from ATLAS Open Data through the fixed Particle Flow Network to common evaluation and statistical controls" width="900" />
</p>

The first sweep across data sizes and input sets was pre-registered before its `R50` or uncertainty values were computed. After reviewing those results, we locked a second follow-up protocol—covering training variability, accuracy-vs-uncertainty slopes, and a fresh matched-accuracy comparison—before training any follow-up run.

---

## What we found

### 1. More data, not lower uncertainty

<p align="center">
  <img src="docs/media/finding-data-size.png" alt="R50 rises from 51.9 to 96.5 across 0.3M to 9M training jets while total uncertainty moves from 32.9% to 36.6%" width="900" />
</p>

Growing the training set 30× raised `R50` from **51.9** to **96.5**, while total uncertainty moved from **32.9%** to **36.6%** (modelling uncertainty from **27.8%** to **29.3%**). In the same pre-registered sweep, removing input information at 3M jets did not push any single run off that trend beyond the pre-registered threshold, so the accuracy-only hypothesis was **not rejected**. Because that test relied on single runs and a three-seed spread estimate, it had low statistical power and does not establish that accuracy alone sets uncertainty.

### 2. Training variability at 3M jets

<p align="center">
  <img src="docs/media/finding-variability.png" alt="Five independent 3M-jet trainings scatter by 5.32 in R50 versus 0.65 single-run bootstrap error, an 8.2x ratio" width="900" />
</p>

Over five independent 3M-jet trainings, `R50` scattered by **5.32** (standard deviation)—more than eight times the **0.65** bootstrap error of a single evaluation. Total uncertainty scattered by **1.89** percentage points (vs **0.81** bootstrap) and modelling uncertainty by **1.40** points (vs **0.68** bootstrap). Retraining the same seed on different hardware moved `R50` by **−4.83 ± 0.49**, close to a fresh seed, while laptop-vs-Colab offsets were not detected within wide bounds (`|offset| < 19.32` in `R50`, `< 6.95` points in total uncertainty).

Examining **accuracy and uncertainty across training runs** (descriptive only, with no pass/fail rule), seeds that landed at higher `R50` did not show higher uncertainty: slopes against `ln(R50)` were **−20.5 ± 12.6** for total uncertainty and **−14.6 ± 9.7** for modelling uncertainty. Error bars from a single trained network therefore understate how much results shift on retraining.

### 3. Comparing configurations at similar accuracy

<p align="center">
  <img src="docs/media/matched-accuracy.png" alt="Hardest-20 3M PFNs show 4.18 ± 1.14 percentage points lower modelling uncertainty than all-constituent 1M PFNs at matched R50" width="900" />
</p>

In the locked follow-up, three fresh trainings of the hardest-20 PFN on 3M jets (`R50 = 69.86`) matched three fresh trainings of the all-constituent PFN on 1M jets (`R50 = 72.73`) under the predefined `R50` criterion (difference **−2.87 ± 2.32**, excluding the initial seed-0 runs). At that matching, the hardest-20 group showed **4.18 ± 1.14 percentage points lower modelling uncertainty** (20.68% vs 24.86%), exceeding the locked one-sided threshold of 2.31 and remaining beyond it after the predefined `R50` adjustment (**−2.82**). Total uncertainty was **4.35 ± 0.83** points lower (26.22% vs 30.57%, reported only).

Because the two configurations differ in **both** input information (20 vs up to 80 constituents) and training-set size (3M vs 1M jets), this test does not isolate constituent removal as the cause. Exploratory breakdowns ([results/explore.log](results/explore.log)) place most of the gap in signal modelling and background parton shower, with background hadronisation shifting the other way.

---

## Limitations

- **Confounded variables:** input information and training-set size changed together in the matched-accuracy comparison; isolating the cause requires varying one at a time.
- **One architecture:** all tests use a single PFN architecture and do not show whether other tagger families behave the same way.
- **Approximate uncertainties:** all numbers come from ATLAS's open-data procedure, and the signal modelling component rests on roughly 194k Pythia and 181k Herwig top jets.
- **Small seed counts:** five runs at 3M jets and three per matched group leave seed-spread estimates uncertain by tens of percent.

The complete methodology, tables and discussion are in [docs/NOTE.md](docs/NOTE.md).

---

## Reproducing the experiments

Datasets live outside the repository under `DATA_DIR` (CERN Open Data record 80030). Training runs are defined with fixed flags in `scripts/stage2.sh`, and evaluation scripts write the text logs stored under `results/`.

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
| `docs/` | Technical note (`NOTE.md`), study protocol (`SPEC.md`), figures and README media |
| `results/` | Text logs backing every reported number |
| `web/` | Next.js source for [jet-shift.vercel.app](https://jet-shift.vercel.app) |

</details>

---

## Stack and compute

| Layer | Tools and environment |
|---|---|
| Data and preprocessing | Python 3.11, HDF5, h5py 3.16.0, NumPy 2.4.6, CERN Open Data (record 80030) |
| Model and training | PyTorch 2.15.0, Particle Flow Network (754,501 params), Adam |
| Evaluation and statistics | SciPy 1.17.1, scikit-learn (tests), matplotlib 3.11.2, 200-replica joint bootstrap |
| Training hardware | Lenovo Legion 7i (NVIDIA RTX 5070 Laptop GPU), NVIDIA T4 GPUs via Google Colab Pro |
| Research website | Next.js 16.5, React 19, TypeScript 6, Tailwind CSS 4, Canvas 2D, D3 (`d3-scale`, `d3-shape`), Motion, Vercel |

---

## References

1. ATLAS Collaboration, *"Accuracy versus precision in boosted top tagging with the ATLAS detector"*, JINST 19 (2024) P08018, [arXiv:2407.20127](https://arxiv.org/abs/2407.20127).
2. ATLAS Collaboration, *"ATLAS top tagging open data set with systematic uncertainties"*, CERN Open Data Portal (2024), record 80030, [DOI:10.7483/OPENDATA.ATLAS.SOAY.LABE](https://doi.org/10.7483/OPENDATA.ATLAS.SOAY.LABE).
