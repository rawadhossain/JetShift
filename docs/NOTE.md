# What makes a top tagger fragile?

### Training data, input information and training noise in ATLAS's accuracy-versus-precision trade-off

Rawad Hossain, Islamic University of Technology, Dhaka

**Abstract.** ATLAS found that the boosted top taggers with the best background rejection also carry the largest systematic uncertainties. We ask whether a tagger's uncertainty depends only on the accuracy it reaches or also on how it got there. With one architecture fixed, the particle flow network, we vary the training-set size, the input information and the random seed, and evaluate each network with ATLAS's approximate uncertainty procedure, adding noise floors, paired evaluation and a joint bootstrap. More training data raised R50 from 51.9 to 96.5 without lowering the uncertainty; a test fixed in advance did not reject accuracy-only dependence, but it had little power. Across five trainings, the standard deviation of R50 was 8.2 times the bootstrap error of a single evaluation. Two configurations matched in R50 under a rule fixed in advance differed by 4.18 ± 1.14 points in modelling uncertainty. They differ in both input information and training-set size, so the cause is not identified.

*This is an independent study that uses ATLAS Open Data. It is not an ATLAS result. All uncertainties here follow the approximate procedure that ATLAS published with the dataset. They are not physics-analysis uncertainties.*

## 1. Introduction

In 2024 ATLAS published a simulated dataset for boosted top tagging, with samples that vary the simulation, and used it to compare several taggers [1, 2]. A top tagger tells large-radius jets from hadronically decaying top quarks apart from jets started by light quarks and gluons. Its performance is measured as R50, the background rejection at 50% signal efficiency: the inverse of the fraction of background jets that pass when half the top jets are kept. Following [1], we call R50 the tagger's accuracy; it is a background rejection, not the fraction of jets classified correctly.

ATLAS then measured how much R50 moves when the simulation changes, for example with another parton-shower generator or a shifted calorimeter energy scale. That relative change is the tagger's systematic uncertainty. The taggers that reject background best carried the largest uncertainties: ParticleNet reaches R50 = 156 with a total uncertainty of 42%, the energy flow network (EFN) 24 with 26% [1, Fig. 10(b)].

This matters inside an analysis: if extra rejection comes with extra sensitivity to how the simulation models jets, part of the gain is lost once systematic uncertainties are propagated. It also raises a question of cause. Is the trade-off a property of accuracy itself, or does it depend on how the accuracy was obtained?

Favaro, Plehn, Qu and Spinner [3] evaluate resilience on this dataset for taggers of different sizes and architectures, estimate each uncertainty's error from three retrainings, and note that the evaluation is noisy. Gambhir, LeBlanc and Zhou [4] argue that choosing taggers on one performance metric can favour more model-dependent architectures, and describe the choice as a Pareto frontier between performance and resilience. Kumari and Sarkar [5] train seven top taggers on JetClass and apply them to a Z′→tt̄ search in CMS Open Data; the overall order is preserved and the gaps between groups of taggers hold under retraining, but within groups the order can change between seeds. Their uncertainties are statistical only.

We keep the architecture fixed, the particle flow network (PFN) of [1], and change how much training data it sees, how much input information it gets, and its random seed. Our starting hypothesis, the *accuracy-only hypothesis*, was that a tagger's uncertainty depends only on its R50, however that R50 was reached.

## 2. Data and model

The data are CERN Open Data record 80030 [2]. Each jet is a large-radius jet with at most 80 constituents, stored in order of decreasing transverse momentum (pT). The constituents are Unified Flow Objects (UFOs), which combine tracking and calorimeter information: charged ones are built from tracks (with calorimeter energy at high pT), neutral ones from calorimeter clusters [1]. This is why the track variations change the inputs at all.

We use the first 100 of the training files, 100,000 jets each, out of 92.8 million training jets. Training takes files from 000 upward, and validation always uses files 090-099. R50 and every uncertainty are measured on the first 3.8 million of the 10.3 million test jets, as in [1]. Each jet's loss term is multiplied by its training weight, and the systematic variation samples are never used for training. Each constituent has seven features, close to those of [1]: its position (η, φ) in a frame centred on the leading constituent, log pT, log E, the logarithms of its pT and energy as fractions of the jet's sums, and its angular distance R from the leading constituent (Appendix B).

The PFN applies the same small network to every constituent, sums the outputs and classifies the sum. We use the "3/3" PFN of [1], with 754,501 parameters.

## 3. Method

### 3.1 ATLAS's uncertainty procedure

Every variation is its own sample of jets. For each sample the cut on the tagger output is chosen again to keep 50% signal efficiency, and the component is |R_var / R_ref − 1|, the relative change of R50 against a reference sample. Of an up and a down shift, the larger is kept. Components are added in quadrature into four groups:

- cluster: energy scale, energy resolution and position resolution of the calorimeter part of the UFOs;
- track: efficiency and fake rate, which drop charged and merged UFOs, and a bias in the charge-over-momentum of charged UFOs;
- modelling: signal modelling (tt̄ jets showered with Pythia against Herwig), background parton shower (two shower algorithms) and background hadronisation (cluster against string model);
- scale: initial- and final-state radiation varied through event weights.

The total is the quadrature sum of the four. Where ATLAS's code and paper differ, we follow the code. Our implementation matches the official `calc.py` exactly: on a fixed set of saved predictions the largest difference over all components and pT bins is zero.

### 3.2 Three additions

The published procedure gives each component without a measure of its noise, which comparing taggers needs. We added three things.

Figure 1 shows where they sit in the chain from data to result.

![Pipeline](media/pipeline.svg)

*Figure 1. From the open dataset through training to evaluation and the statistical controls.*

*Noise floors.* Each variation is computed on a different jet sample, so sampling noise alone produces a positive "uncertainty", and keeping the larger of up and down inflates it further. To measure this, we split a sample into random halves, treat one half as a "variation" and compute the component. For one 1M-jet PFN, this floor of the official (unpaired) total is 4.1 ± 0.9%, against a measured 30.1%.

*Pairing.* For the detector variations most of that noise can be removed, because their samples are re-processed copies of jets in the nominal test set. We matched each varied jet to its nominal twin by event number, label and exact jet pT and η, and compare the two directly. The cluster samples pair almost completely, the track samples only in part (Appendix B). Paired values compare our models with each other; the official unpaired values are kept for comparisons with ATLAS.

*Joint bootstrap.* A difference between two models needs an error in which their shared sampling noise cancels. In each of 200 replicas every jet gets one random multiplicity, the same for every model, and paired variations reuse the multiplicities of their nominal twins, so a difference can be bootstrapped replica by replica. The spread over replicas is the *bootstrap error*, the statistical error of one evaluation.

One caveat on signal modelling: it rests on only 193,792 Pythia and 180,811 Herwig tt̄ jets, and above 1350 GeV the official procedure fills it in from lower pT rather than measuring it per bin.

### 3.3 Reproducing ATLAS

Before any new experiment we checked that we could reproduce the paper. Trained on 9M jets, our PFN reaches R50 = 91.4 ± 0.7, against 92.7 ± 1.8 in Table 4 of [1]. Its total uncertainty is 35.4 ± 1.0%, against 36.4% in ATLAS's benchmark file, and in 12 of 14 pT bins it agrees within two bootstrap errors with values read by eye from Fig. 10(a) of [1]. We required this agreement before starting any of the runs below.

The EFN did not reproduce. Our implementation gives the official Keras model's outputs to 5×10⁻⁷ for identical weights, yet every training we tried, up to 40 epochs, levels off at a validation loss of about 0.4245 and R50 ≈ 17.8, against 23.8 in the paper. We did not find the cause. The epoch-35 checkpoint, at R50 = 17.6, appears only as a reference point and plays no part in any test.

### 3.4 Runs

All runs use the same code and PFN, Adam, strict 32-bit arithmetic and early stopping on the validation loss. Training sizes are 0.3M, 1M, 3M and 9M jets; the reduced-input runs drop the energy features, keep the 20 hardest constituents, or drop constituents below 0.2% of the jet's constituent pT sum; every run uses batch 256, patience 10 and the same cap of 270M jets seen during training.

**Table 1. Runs.** The first five rows were trained before any run was evaluated; the last three were added after the results of Section 4.1, under rules fixed before they were trained. The five 3M all-constituent trainings are numbered 1-5; training 1 is the 3M data-size run.

| Section | Configuration | Training jets | Trainings |
|---|---|---|---|
| 4.1 | all constituents (data-size runs) | 0.3M, 1M, 3M, 9M | one each |
| 4.1 | no energy features | 3M | one |
| 4.1 | 20 hardest constituents | 3M | one |
| 4.1 | constituents above 0.2% of the jet pT sum | 3M | one |
| 4.1, 4.2 | all constituents | 3M | trainings 2 and 3 |
| 4.2 | all constituents | 3M | trainings 4 and 5, and a repeat of training 2 on the laptop |
| 4.3 | 20 hardest constituents | 3M | three new |
| 4.3 | all constituents | 1M | three new |

The 0.2% cut was fixed from the constituent pT-fraction distribution before any training. Trainings 2 and 3 and the 9M run used T4 GPUs on Colab; all other runs used the laptop. The new 1M and hardest-20 trainings use different seeds, since equal seeds would give the two networks identical starting weights.

Each results section states whether its test followed a rule fixed in advance; results outside such a rule are marked (exploratory). Appendix A records when each rule was fixed.

## 4. Results

### 4.1 More training data raised R50 but did not lower the uncertainty

If a tagger's uncertainty depends only on its accuracy, a network that loses input information should land on the same line as networks that differ only in how much data they saw. So we compared networks with reduced inputs against a trend traced by training size.

The decision rule for this test was fixed before any R50 or uncertainty of these runs was computed. The validation losses of all nine runs had been printed during training, so their accuracy ordering was visible, but nothing had been evaluated on the test set.

The four data-size runs define a trend, piecewise linear in log R50. Each reduced-input run is compared with the trend at its own R50, for total and for modelling uncertainty, on inclusive values. Its distance from the trend has an error with two parts: the joint bootstrap of that distance, and a training-noise term from the three 3M all-constituent trainings then available, taken about the slope of the trend so that noise in R50 also counts. A point counts as off the trend only if it sits more than 2.64 combined errors away (Appendix C).

More training data raised R50 from 51.9 to 96.5 without lowering the uncertainty. No reduced-input run moved off the data-size trend, but the test could not have resolved effects of several points.

**Table 2. One training per set-up. Inclusive values, approximate ATLAS procedure, detector components paired.**

| Run | Training jets | Inputs | R50 | Total (%) | Modelling (%) |
|---|---|---|---|---|---|
| Data size | 0.3M | all | 51.9 | 32.88 | 27.77 |
| Data size | 1M | all | 70.6 | 31.51 | 25.39 |
| Data size | 3M | all | 77.9 | 36.07 | 28.71 |
| Data size | 9M | all | 96.5 | 36.56 | 29.31 |
| Reduced input | 3M | no energy features | 58.5 | 30.99 | 24.18 |
| Reduced input | 3M | hardest 20 constituents | 71.6 | 26.68 | 20.71 |
| Reduced input | 3M | constituents with pT fraction > 0.002 | 76.1 | 33.90 | 29.36 |

In Figure 2, compare the orange reduced-input points with the blue data-size line. The hardest-20 point sits well below it in modelling uncertainty, but the test also counts noise in R50, and because the line is steep between 1M and 3M, a small shift in R50 moves the expected uncertainty a long way.

![Training size and inputs figure](figures/final_figure.png)

*Figure 2. R50 against total (left) and modelling uncertainty (right). Blue: data-size runs; orange: reduced-input runs; bars one standard deviation of one run (bootstrap and the spread of the three 3M all-constituent trainings). Outlined markers: means over trainings of the 3M all-constituent (5), hardest-20 (4) and 1M all-constituent (4) configurations, shifted slightly left so they do not cover the single runs; their values are unchanged. Crosses: ATLAS taggers from Fig. 10(b) of [1], total only and unpaired; our detector components are paired.*

Figure 2 also shows the means over trainings from Sections 4.2 and 4.3. The hardest-20 and 1M means include their earlier run, and those two configurations differ in training-set size as well as input information.

The uncertainties do not fall as R50 rises. The total is 32.9% at 0.3M, 31.5% at 1M, 36.1% at 3M and 36.6% at 9M; modelling uncertainty runs 27.8%, 25.4%, 28.7% and 29.3%. If anything, the better taggers are the more uncertain ones, which resembles the trade-off of [1] within one architecture. But each point is one training, and Section 4.2 shows that one training can sit several points from the average. The 9M R50 of 96.5 exceeds the 91.4 of the reproduction run, which used ATLAS's training settings; the gap is about the size of the training noise at 3M.

The reduced-input runs stay on the trend. Their distances from it, in combined errors, are 0.61, 0.96 and 0.19 for the total (no energy, hardest 20, pT-fraction cut) and 1.70, 1.23 and 0.36 for modelling uncertainty. All are below 2, so the accuracy-only hypothesis is not rejected for either quantity. Checks of the interpolation and jet sets (exploratory, Appendix C) leave these distances unchanged.

"Not rejected" is a weak statement here. The hardest-20 run sits 5.18 points below the trend in modelling uncertainty, a fifth of the trend value, but its combined error is 4.19, almost all of it training noise (3.15, against a bootstrap part of 0.53). Three trainings give a rough and possibly inflated standard deviation, and the 1M-3M segment is steep (33.3 points per unit ln R50), so the 5.7 spread of R50 at 3M becomes a large spread about the slope. An effect of the size this run suggests could not have been resolved.

Among the pairwise comparisons, the run without energy features has a cluster uncertainty 4.28 ± 0.58 points lower than the 3M data-size run. This fits the idea that energy features make a tagger sensitive to the calorimeter energy scale, but that run also has a much lower R50 (58.5 against 77.9).

### 4.2 Retraining changes the results more than their statistical error

The error of the test in Section 4.1 was set almost entirely by training noise, estimated from only three trainings. To measure that noise better we trained two more 3M all-constituent networks, trainings 4 and 5, and repeated training 2 on the laptop. These were added under rules fixed before they were trained.

Training noise is the standard deviation over trainings 1-5, compared with the bootstrap error of one evaluation. Trainings 1, 4 and 5 ran on the laptop and 2 and 3 on Colab, so a platform offset is also checked, counted only beyond the t threshold for 3 degrees of freedom (3.18 errors). The laptop repeat of training 2 is used only for a direct comparison with training 2. How uncertainty varies with R50 across the five trainings is described without a verdict.

Retraining with a new seed moved R50 by eight times the bootstrap error of one evaluation, and the total and modelling uncertainties by about twice theirs. An uncertainty quoted for one trained network with only a bootstrap error understates how much it would change on retraining.

**Table 3. Training noise at 3M jets, trainings 1-5. "Boot" is the mean bootstrap error of one evaluation. Detector components paired.**

| Quantity | Mean | Spread (s.d.) | Boot | Spread/boot |
|---|---|---|---|---|
| R50 | 86.50 | 5.32 | 0.65 | 8.24 |
| Total (%) | 34.91 | 1.89 | 0.81 | 2.34 |
| Modelling (%) | 27.94 | 1.40 | 0.68 | 2.07 |
| Cluster (%) | 12.56 | 1.75 | 0.52 | 3.38 |
| Signal modelling (%) | 23.72 | 1.30 | 0.49 | 2.66 |
| Background hadronisation (%) | 6.13 | 4.26 | 0.77 | 5.52 |
| Scale (%) | 15.85 | 0.38 | 1.33 | 0.29 |

Background hadronisation scatters by five and a half times its bootstrap error; for scale, statistics dominate (0.38 against 1.33).

No platform offset was seen, but the bounds are wide: |offset| < 19.32 in R50, < 6.95 points in the total and < 5.07 in modelling uncertainty (Appendix C).

Laptop training is deterministic (checked bitwise over two epochs), so the laptop repeat of training 2 differs from it only in hardware and possibly in Colab's unrecorded library versions. Their R50 differs by −4.83 ± 0.49, close to the spread over trainings, while the total differs by only −0.16 ± 0.61. Small floating-point differences may grow until the run behaves like a new seed, an untested working hypothesis; one pair cannot measure a systematic offset.

For scale, ATLAS quotes R50 = 92.7 ± 1.8 for the PFN, combining a bootstrap error with the standard error over ten trainings. If all of 1.8 came from training, one training would scatter by 1.8 × √10 = 5.7; removing a statistical part like our 0.70 leaves about 5.2. Our 5.32 is consistent in size, but this is not a test of agreement: ATLAS trained on 9M jets and we on 3M, and both standard deviations are uncertain by roughly 25% and 35%.

In Figure 3, compare the direction in which the numbered trainings spread with the slope of the blue data-size line.

![Training noise figure](figures/seed_figure.png)

*Figure 3. R50 against total (left) and modelling uncertainty (right) for trainings 1-5 at 3M jets (numbered) and the laptop repeat of training 2 (hollow diamond, not used for the slopes), with the data-size trend of Section 4.1. Bars: one bootstrap standard deviation.*

Across trainings 1-5, the slope of total uncertainty against ln R50 is −20.5 ± 12.6 and that of modelling uncertainty −14.6 ± 9.7, against +45.7 and +33.3 for the data-size trend between 1M and 3M (+2.3 and +2.8 between 3M and 9M). Trainings that reached a higher R50 did not have higher uncertainties; if anything the opposite, at about 1.5 to 1.6 standard errors, so training noise moves a run in a different direction from the data trend.

Training 1, the 3M data-size run, has the lowest R50 of the five (77.9; the others lie between 86.1 and 92.3), so a trend built from single trainings can be distorted. Averaging over trainings (exploratory), the 1M runs give R50 = 72.2 with 30.8% total uncertainty and the 3M runs 86.5 with 34.9%. The direction of the trend survives, but its steepness between 1M and 3M is not well determined.

### 4.3 Similar performance, different modelling uncertainty

In Section 4.1 the hardest-20 run on 3M jets reached R50 = 71.6, close to the 70.6 of the all-constituent run on 1M jets, yet its modelling uncertainty was 20.7% against 25.4%. If uncertainty depended only on R50, two configurations at the same R50 should not differ like this.

This comparison was suggested by two of the runs in 4.1, so it was tested on six new trainings, with a rule fixed before they were trained; the two runs that suggested it are not in the test. The rule also fixed that no runs would be added based on its results.

The rule has three parts. First, the groups must be matched in R50: the difference of their means must not exceed twice its error, or the outcome is "inconclusive". Second, the hardest-20 group's mean modelling uncertainty must be lower beyond a one-sided Welch t threshold, with an error combining the joint bootstrap of the difference with each group's spread over trainings. Third, it must stay beyond the threshold after an R50 adjustment, which subtracts the slope of the 1M-3M data-size segment, fixed in advance at 33.29 points per unit ln R50, times the difference in mean ln R50. Total uncertainty is reported, not tested.

At matched R50, the hardest-20 network trained on 3M jets had 4.18 ± 1.14 points lower modelling uncertainty than the all-constituent network trained on 1M jets, passing its rule fixed in advance.

**Table 4. Hardest 20 constituents on 3M jets minus all constituents on 1M jets, three new trainings each. Detector components paired.**

| Quantity | Hardest 20, 3M | All, 1M | Difference | Error | Threshold | Status |
|---|---|---|---|---|---|---|
| R50 | 69.86 | 72.73 | −2.87 | 2.32 | 2 × error | matched |
| Modelling (%) | 20.68 | 24.86 | −4.18 | 1.14 | 2.31 (ν = 4.83) | beyond |
| Modelling, R50-adjusted (%) | | | −2.82 | | 2.31 | beyond |
| Total (%) | 26.22 | 30.57 | −4.35 | 0.83 | 1.62 | reported only |

In Figure 4, look at the vertical gap between the two large markers, which sit at nearly the same R50.

![Matched-accuracy figure](figures/f2_figure.png)

*Figure 4. Modelling (left) and total uncertainty (right) against R50 for every training of the two configurations, with the means of the trainings used in the test and the 1M-3M data-size segment. Hollow: the earlier training of each configuration, not in the test. Small markers: bars one bootstrap standard deviation. Large markers: bars √(bootstrap of the mean² + training variance/3).*

The hardest-20 group is 2.87 ± 2.32 lower in R50, which counts as matched. Its modelling uncertainty is lower by about a sixth, beyond the threshold of 2.31 (ν = 4.83 degrees of freedom), as is the adjusted difference of −2.82. The adjusted condition has the smallest margin; Appendix C shows how it depends on the slope, and the verdict does not change. The total, 4.35 ± 0.83 points lower, was reported, not tested. Adding the two earlier runs, also reported only, gives a modelling difference of −4.31 ± 0.85 (adjusted −3.41) and a total difference of −4.47 ± 0.71.

Most of the difference sits in signal modelling, −4.87 ± 0.94 points, and the background parton shower, −3.93 ± 1.02 (exploratory; same groups and error formula). Background hadronisation moves the other way, +3.59 ± 1.64, so background modelling as a whole barely changes (−0.03 ± 1.17). Cluster (−1.10 ± 1.56), track (+0.08 ± 0.41) and scale (−1.22 ± 0.96) show no clear difference. By pT (bootstrap errors only), the modelling difference is negative in all 14 bins, from −2.15 to −8.02 points, though from 1350 GeV up the signal modelling part is filled in from lower pT, so those bins are not independent.

For this pair, R50 alone did not set the modelling uncertainty. The configurations differ in both input information and training-set size, so the comparison cannot say which difference matters.

A possible explanation is that soft constituents carry information that Pythia and Herwig describe differently. Our data cannot test it: the training size changes too, the soft-constituent cut of Section 4.1 did not lower modelling uncertainty in its single run (+1.45 points from the trend), and the opposite move of background hadronisation is unexplained. We list it as a hypothesis for future work.

## 5. Discussion

Anyone comparing taggers on this dataset has to deal with training noise. One trained network is one draw from a distribution several times wider than its bootstrap error, so comparisons without repeat trainings, noise floors and pairing can show differences that are only noise. [3] used three retrainings; our results suggest three is a minimum, and even then the spread itself stays uncertain by a large factor; in the test of Section 4.1 the training-noise term set almost the whole error.

On the original question the results are mixed. The test of Section 4.1 did not reject the accuracy-only hypothesis, but it had little power. The matched-accuracy test of Section 4.3 found two configurations, matched in R50 under a rule fixed in advance, that differ in modelling uncertainty by about four points: for this pair, R50 alone did not set it. That concerns one pair of combined configurations of one architecture, tested with a hypothesis formed after the results of Section 4.1, and is not a general rejection of the accuracy-only hypothesis.

## 6. Limitations and future work

This study does not establish:

- why the matched groups differ: input information and training-set size changed together;
- whether the effect exists for other architectures: only the PFN was trained;
- anything at physics-analysis level: the procedure is ATLAS's approximate one, and signal modelling rests on about 190,000 jets per generator;
- precise training-noise estimates: five trainings at 3M and three per matched group leave the spreads uncertain by tens of percent;
- the absence of a platform effect: the bounds are wide, and one same-seed pair only shows reseed-like behaviour.

Future work, untested here: training the hardest-20 PFN at other training sizes (1M, 9M), so that input information and training size can each be varied alone at matched R50; varying the number of kept constituents (20, 30, 40) at fixed training size; repeating the matched-accuracy test with a second architecture; and checking with larger tt̄ samples, if they become available, how much of the signal modelling difference survives.

## 7. Reproducibility

The code is plain Python 3.11 with PyTorch 2.15.0, NumPy 2.4.6, SciPy 1.17.1, h5py 3.16.0, matplotlib 3.11.2 and scikit-learn (ROC curves and tests); these are the laptop versions, and the Colab versions were not recorded. Data live outside the repository in a folder named by `DATA_DIR`. The README's reproduction section lists the steps. Training is in `src/train.py`, with every run's flags in `scripts/stage2.sh`; the uncertainty procedure, noise floors and pairing in `src/uncertainty.py`, `src/unc_check.py` and `src/paired.py`; the test of Section 4.1 in `src/h0_test.py` and those of Sections 4.2 and 4.3 in `src/followup.py`; tests against the official `calc.py` in `tests/`; and the text logs behind every number in `results/`.

```bash
export DATA_DIR=/path/to/atlas_data
python src/download.py train_nominal 100      # likewise test_nominal, the variation sets and both ttbar sets
bash scripts/stage2.sh pfn_s2_30f_s0          # one run; tags are listed in the script
python src/predict.py pfn_s2_30f_s0           # scores test_nominal and every variation set
python src/unc_check.py pfn_s2_30f_s0 200     # components, noise floors, bootstrap
python src/paired.py pfn_s2_30f_s0 200        # paired detector components
python src/h0_test.py                         # trend test of Section 4.1, once its nine runs are evaluated
python src/followup.py                        # Sections 4.2 and 4.3
python src/explore.py > results/explore.log
python src/figures.py
```

Training ran on a laptop GPU (NVIDIA RTX 5070, under WSL2) and on T4 GPUs through Colab Pro, and every model was scored on the laptop. A 3M all-constituent run took 35-50 minutes on the laptop and 1.2-1.6 hours on Colab, the 9M run 2.4 hours on Colab, and evaluating one run with 200 bootstrap replicas about half an hour.

## Appendix A. When the rules were fixed

The times come from git commits and file timestamps on the training machine. They are not independently certified, and one person both ran the experiments and wrote the rules. The D numbers refer to the decision record.

**Table A1. When the rules were fixed.**

| Date and time (+06:00) | Commit | Fixed | State of the data at that moment |
|---|---|---|---|
| 2026-12-07 21:57 | b74c164 | Decision rules for the runs of Section 4.1, in their first form (D30), NaN rule (D27) | None of the runs of Section 4.1 started |
| 2026-12-07 23:37 | 869c432 | Launch script with every flag (D31) | First of the runs of Section 4.1 started at 23:59 |
| 2026-12-08 10:31 | 547ab77 | Final trend-test rule: interpolation per replica, training-noise term, 2.64 threshold, 200 replicas (D32-D34) | All nine runs trained and scored; validation losses seen; no R50 or uncertainty computed. The first evaluation started at 11:09 |
| 2026-12-08 18:11 | 33ea9cc | Protocol for the runs added afterwards (D36); sensitivity checks of the runs of Section 4.1 (D35) | Results of the runs of Section 4.1 known; none of the runs added afterwards trained. The first started at 19:50 |
| 2026-12-09 09:36 | 31a90be | Results recorded (D37) | All runs evaluated |

## Appendix B. Preprocessing and pairing details

The dataset stores the constituents under branch names that begin with `fjet_clus_`. In our code (`src/data.py`) η and φ are first shifted so that the leading constituent, the first one stored, sits at the origin, with φ wrapped into the range −π to π. The jet is then rotated so that the second constituent lies on the negative φ axis, and reflected in η if the third constituent has negative η. R = √(η² + φ²) in this frame is the angular distance from the leading constituent. The paper calls R the distance from the jet axis but defines it in the same preprocessed frame, with the highest-pT constituent at the origin [1]. As in the official code, the pT and energy fractions are relative to the sums over the constituents kept, which for the hardest-20 and pT-fraction runs include only the constituents those runs keep.

In the cluster samples every jet has a twin, except in the energy-resolution sample, where 99.80% of the background jets and all signal jets do. The track efficiency and fake-rate samples have twins for 55.9-67.3% of the background jets and for no signal jet, so there the background is paired and each side keeps its own signal to set the threshold; we call this semi-paired. The track bias sample has twins for 65.2% of the background jets and all signal jets. It is paired on the matched jets only: background jets without a twin are left out of both the variation and the reference.

## Appendix C. Statistical details

*Slope of the R50 adjustment (Section 4.3).* The adjusted condition would fail for a slope above about 45.8 (exploratory). The fixed slope of 33.29 comes from two single runs, and the protocol put its error at about 45, so the margin of about 12 is well inside that error. Slopes from means over trainings are lower (exploratory): 12.62 from the five-training 3M mean against the 1M data-size run, giving an adjusted difference of −3.67, and 16.43 against the four-training 1M mean, giving −3.51, though that one reuses the tested 1M trainings. Lower slopes make the condition easier to pass, and the verdict, reached with 33.29, does not change.

*Threshold of the trend test (Section 4.1).* The threshold of 2.64 corrects for making six tests (three runs, two quantities; Bonferroni, about 5% family-wise). A distance between 2 and 2.64 is reported as tension. Pairwise comparisons of runs, at twice the combined error, add detail but sit at different R50 and do not test the hypothesis.

*Interpolation and jet sets (Section 4.1).* Three sensitivity checks of the interpolation and jet sets, added after the rule was fixed (exploratory), change no distance from the trend by more than 0.001.

*Platform offset (Section 4.2).* The laptop mean minus the Colab mean is −1.75 ± 5.52 in R50, −0.78 ± 1.94 points in the total and −0.42 ± 1.46 in modelling uncertainty, all inside the 3.18-error threshold. The bounds are |offset| < 19.32, < 6.95 and < 5.07, and an offset inside them would go unseen with five trainings.

## Acknowledgements

The code was developed with the assistance of AI coding tools. All experimental design decisions, rules and results, with their dates, are documented in `docs/DECISIONS.md`.

## References

[1] ATLAS Collaboration, "Accuracy versus precision in boosted top tagging with the ATLAS detector", JINST 19 (2024) P08018, arXiv:2407.20127.

[2] ATLAS Collaboration, "ATLAS top tagging open data set with systematic uncertainties", CERN Open Data Portal (2024), record 80030, DOI:10.7483/OPENDATA.ATLAS.SOAY.LABE.

[3] L. Favaro, T. Plehn, H. Qu and J. Spinner, "Virtues and Vices of Equivariant Transformers", arXiv:2608.02735 (2026).

[4] R. Gambhir, M. LeBlanc and Y. Zhou, "The Pareto Frontier of Resilient Jet Tagging", arXiv:2509.19431 (2025).

[5] M. Kumari and A. Sarkar, "Benchmarking Machine-Learning Top Taggers from JetClass to a Full-Simulation Z′→tt̄ Search: Transfer, Extrapolation, Sensitivity and Inference Cost", arXiv:2611.15274 (2026).
