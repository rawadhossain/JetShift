<div align="center">

# JetShift

### **Does a better boosted top tagger have to be a more fragile one?**

A study of how training data and input information affect the accuracy, retraining noise and modelling robustness of particle-jet taggers using ATLAS Open Data.

[Website](https://jet-shift.vercel.app) · [Technical Note](docs/NOTE.md) · [CERN Open Data](https://opendata.cern.ch/record/80030)

<br>

<a href="https://jet-shift.vercel.app">
  <img src="docs/media/atlas-hero.gif" alt="Stylised end-on illustration of the ATLAS detector comparing a three-core top-quark jet and a single-core quark or gluon jet" width="480" />
</a>
</div>

---

## The question

Top quarks are central to Standard Model measurements and to searches for new physics. At high momentum, a top quark's decay products merge into one large jet. A top tagger is a neural network that tells these jets apart from the far more common jets from light quarks and gluons. It is trained on simulation, and simulation is never perfect, so ATLAS measures how much each tagger's performance shifts when the simulation changes. That shift is its systematic uncertainty. A tagger whose performance shifts a lot is fragile in this sense.

In 2024 ATLAS compared six taggers on the same open dataset [1, 2] and found that the better a tagger rejected background, the larger its uncertainty tended to be. ParticleNet reached `R50 = 156` with 42% total uncertainty; the simpler EFN reached `R50 = 24` with 26%. (`R50`, the background rejection at 50% signal efficiency: `R50 = 156` means that when the tagger keeps half the top jets, only one background jet in 156 gets through.)

We wanted to know where that pattern comes from. Does a tagger's sensitivity to simulation depend only on the performance it reaches, or also on the training data and inputs that got it there?

---

## What we did

We kept one model fixed, the Particle Flow Network (PFN) from the ATLAS paper, and changed three things:

- Training-set size: 0.3M, 1M, 3M and 9M jets.
- Input information, at 3M jets: no energy features, only the 20 hardest constituents, or no constituents below 0.2% of the jet's constituent `pT` sum.
- Random seed: five trainings at 3M jets, plus three fresh trainings per group in the matched-accuracy test.

---

## How we tested it

Every network is scored on the same 3.8M nominal test jets and on every variation set in CERN Open Data record 80030, with uncertainties from ATLAS's approximate procedure. To tell real differences from statistical noise, we added three controls: a noise floor measured from random halves of the test set, each jet compared with its own detector variation, and bootstrap errors shared across all models.

<p align="center">
  <img src="docs/media/pipeline.svg" alt="Pipeline from ATLAS Open Data through the fixed Particle Flow Network to common evaluation and statistical controls" width="900" />
</p>

### Why you can trust the conclusions

- We reproduced ATLAS's PFN (`R50 = 91.4 ± 0.7` against 92.7 ± 1.8 in the paper) before running any new experiment.
- Our uncertainty code gives exactly the same numbers as ATLAS's official `calc.py` on a fixed set of saved predictions.
- Each test's decision rule was written down before the `R50` and uncertainty values it judges were computed. The trainings that first suggested the matched-accuracy effect were left out of that test, which used only new trainings.
- Every number from our own trainings traces to a text log in `results/` or a saved bootstrap file, and the website's build checks each of its numbers against that source. ATLAS's values come from the paper.

---

## What we found

### 1. More training data raised R50 but did not lower the uncertainty

<p align="center">
  <img src="docs/media/finding-data-size.png" alt="R50 rises from 51.9 to 96.5 across 0.3M to 9M training jets while total uncertainty moves from 32.9% to 36.6%" width="900" />
</p>

From 0.3M to 9M training jets, `R50` rose from 51.9 to 96.5, while total uncertainty did not fall (32.9% to 36.6%). So a more accurate PFN was no less dependent on simulation. Removing input information did not move any network off this trend by more than the threshold set in advance. The test did not reject the idea that this dependence follows accuracy alone, but with one training per set-up it had little power, so effects of several points could have gone undetected.

### 2. Retraining alone changes the results more than their statistical error

<p align="center">
  <img src="docs/media/finding-variability.png" alt="Five independent 3M-jet trainings scatter by 5.32 in R50 versus 0.65 statistical error of one evaluation, an 8.2x ratio" width="900" />
</p>

Five trainings that differed only in their random seed scattered in `R50` by 5.32, eight times the statistical error of one evaluation, while their uncertainties scattered by about twice their own errors. The statistical error of one evaluation does not include this variation from retraining, so comparing taggers by one training each can show differences that are only training luck.

### 3. Similar performance, different modelling uncertainty

<p align="center">
  <img src="docs/media/matched-accuracy.png" alt="Hardest-20 3M PFNs show 4.18 ± 1.14 percentage points lower modelling uncertainty than all-constituent 1M PFNs at matched R50" width="900" />
</p>

In the matched-accuracy comparison, PFNs trained on the 20 hardest particles of 3M jets matched all-particle PFNs trained on 1M jets in `R50` (difference −2.87 ± 2.32), yet had 4.18 ± 1.14 points lower modelling uncertainty.

Two set-ups with comparable `R50` leaned on simulation by different amounts, so similar tagging performance does not necessarily mean similar sensitivity to simulation. They differ in both inputs and training-set size, so this result cannot say which one matters. Training the 20-particle network on 1M and 9M jets too would change one thing at a time and separate the two.

---

## Limitations

- Input information and training-set size changed together in the matched-accuracy comparison, so isolating the cause needs one varied at a time.
- All tests use a single PFN architecture and do not show whether other tagger families behave the same way.
- All numbers come from ATLAS's approximate open-data procedure, and the signal modelling component rests on roughly 194k Pythia and 181k Herwig top jets.
- Five runs at 3M jets and three per matched group leave the seed-spread estimates uncertain by tens of percent.

The full method and every table are in [docs/NOTE.md](docs/NOTE.md).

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
python src/h0_test.py                          # first analysis: trend test
python src/followup.py                         # retraining and matched-accuracy analyses
python src/explore.py > results/explore.log    # exploratory breakdowns
python src/figures.py                          # paper-style figures in docs/figures/
python src/readme_figures.py                   # README figures in docs/media/
python tests/test_uncertainty.py               # equivalence with ATLAS's calc.py (requires DATA_DIR)
python tests/test_followup.py                  # unit tests for the retraining statistics
```

| Path | Contents |
|---|---|
| `src/` | Data loading, PFN/EFN models, training, scoring, uncertainty procedure, statistical tests, figures |
| `scripts/` | Training run definitions (`stage2.sh`) and website data export (`export_site_data.py`) |
| `tests/` | Verification against ATLAS's `calc.py` and checks of the matched-accuracy statistics |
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
| Evaluation and statistics | SciPy 1.17.1, scikit-learn (ROC curves, tests), matplotlib 3.11.2, 200-replica joint bootstrap |
| Training hardware | Lenovo Legion 7i (NVIDIA RTX 5070 Laptop GPU), Google Colab NVIDIA T4 GPUs |
| Tech Stack | Next.js, React, TypeScript, Tailwind CSS, Canvas 2D, D3 (`d3-scale`, `d3-shape`), Motion |

---

## References

1. ATLAS Collaboration, *"Accuracy versus precision in boosted top tagging with the ATLAS detector"*, JINST 19 (2024) P08018, [arXiv:2407.20127](https://arxiv.org/abs/2407.20127).
2. ATLAS Collaboration, *"ATLAS top tagging open data set with systematic uncertainties"*, CERN Open Data Portal (2024), record 80030, [DOI:10.7483/OPENDATA.ATLAS.SOAY.LABE](https://doi.org/10.7483/OPENDATA.ATLAS.SOAY.LABE).
3. L. Favaro, T. Plehn, H. Qu and J. Spinner, *"Virtues and Vices of Equivariant Transformers"*, arXiv preprint (2026), [arXiv:2608.02735](https://arxiv.org/abs/2608.02735).
4. R. Gambhir, M. LeBlanc and Y. Zhou, *"The Pareto Frontier of Resilient Jet Tagging"*, arXiv preprint (2025), [arXiv:2509.19431](https://arxiv.org/abs/2509.19431).
5. M. Kumari and A. Sarkar, *"Benchmarking Machine-Learning Top Taggers from JetClass to a Full-Simulation Z′→tt̄ Search: Transfer, Extrapolation, Sensitivity and Inference Cost"*, arXiv preprint (2026), [arXiv:2611.15274](https://arxiv.org/abs/2611.15274).
