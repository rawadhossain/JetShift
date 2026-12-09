# What makes a top tagger fragile?

### Training data, input information and training noise in ATLAS's accuracy-versus-precision trade-off

Rawad Hossain, Islamic University of Technology, Dhaka

**Abstract.** ATLAS found that the boosted top taggers with the best background rejection also carry the largest systematic uncertainties. We ask whether a tagger's uncertainty depends only on its accuracy or also on how that accuracy was reached. With one architecture, the particle flow network, fixed, we vary the training-set size, the input information and the random seed, and evaluate each network with ATLAS's approximate uncertainty procedure on the public dataset, adding noise floors, paired evaluation and a joint bootstrap. More training data raised R50 from 51.9 to 96.5 without lowering the uncertainty, and the pre-registered test did not reject accuracy-only dependence, though it had little power (pre-registered Stage 2). Over five seeds, R50 scattered by eight times its bootstrap error (locked follow-up). Two configurations matched under a predefined R50 criterion differed by 4.18 ± 1.14 points in modelling uncertainty (locked follow-up). They differ in both input information and training-set size, so the cause is not identified.

*This is an independent study that uses ATLAS Open Data. It is not an ATLAS result. All uncertainties here follow the approximate procedure that ATLAS published with the dataset. They are not physics-analysis uncertainties.*

Each result belongs to one of three categories, and the label is given every time:

- **pre-registered Stage 2**: decision rules fixed before any Stage 2 accuracy or uncertainty was computed;
- **locked follow-up (F1-F3)**: a second protocol, written after Stage 2 and fixed before any of its runs was trained;
- **exploratory, not pre-registered**: everything else.

## 1. Introduction

In 2024 ATLAS published a simulated dataset for boosted top tagging, together with samples that vary the simulation, and used it to compare several taggers [1, 2]. A top tagger separates jets from hadronically decaying top quarks from jets started by light quarks and gluons. The paper measures accuracy as R50, the background rejection at 50% signal efficiency. It then asks how much R50 moves when the simulation changes: another parton-shower generator, a shifted calorimeter energy scale, different track reconstruction. The taggers that reject background best turned out to carry the largest uncertainties. In ATLAS's benchmark values, ParticleNet reaches R50 = 156 with a total uncertainty of 42%, while the energy flow network (EFN) reaches 24 with 26% [1, Fig. 10(b)].

This matters because a tagger is used inside an analysis. If extra rejection comes with extra sensitivity to how the simulation models jets, part of the gain is lost once systematic uncertainties are propagated. It also raises a question about cause. Is the trade-off a property of accuracy itself, so that every route to a better tagger leads to a more fragile one? Or does it depend on how the accuracy was obtained?

Favaro, Plehn, Qu and Spinner [3] study Lorentz-equivariant transformers. An appendix of their paper evaluates resilience on the ATLAS dataset for taggers of different sizes and architectures. They estimate the error on each uncertainty by retraining three times and note that the evaluation is noisy. Gambhir, LeBlanc and Zhou [4] argue that choosing taggers on a single performance metric can favour architectures that are more model-dependent than competitive alternatives, and describe the choice as a Pareto frontier between performance and resilience. Kumari and Sarkar [5] train seven top taggers on JetClass and apply them to a Z′→tt̄ search in CMS Open Data. They report that the overall order of the taggers is preserved, and that the gaps between groups of taggers hold under retraining and within statistical uncertainties. Within groups the order can change between seeds. Their uncertainties are statistical only, and they leave detector and calibration systematics, such as the jet energy scale and resolution, for future work.

This study keeps the architecture fixed and changes three other things: how much training data the network sees, how much input information it gets, and the random seed. The architecture is the particle flow network (PFN) of [1]. The starting hypothesis, H0, was that a tagger's uncertainty depends only on its R50, however that R50 was reached. Three findings came out. More training data raises R50 without lowering the uncertainty, and the pre-registered test did not reject H0, although it had little power. Retraining with a new seed moves R50 and the uncertainties far more than the statistical error of one evaluation. And two configurations matched in R50 can differ in modelling uncertainty by about four percentage points.

## 2. Data, reproduction and method

### Dataset and inputs

The data are CERN Open Data record 80030 [2]. Each jet is a large-radius jet whose constituents are Unified Flow Objects (UFOs), at most 80 per jet, stored in order of decreasing pT. UFOs combine tracking and calorimeter information: charged constituents are built from tracks (with calorimeter energy at high pT), and neutral constituents are calorimeter clusters [1]. That is why the track efficiency and fake-rate variations change the inputs at all: they remove charged and merged UFOs from the jet. The dataset stores the constituents under branch names that begin with `fjet_clus_`. The full nominal training set holds 92.8 million jets and the nominal test set 10.3 million. We downloaded the first 100 training files of 100,000 jets each. Training uses files from 000 upward (3, 10, 30 or 90 files, that is 0.3M to 9M jets), and validation always uses files 090-099, whatever the training size. R50 and every uncertainty are measured on the first 3.8 million test jets, as in [1]. Each jet carries a training weight, and its loss term is multiplied by it. The systematic variation samples are never used for training.

Each constituent is described by seven features, close to those of [1]. In our code (`src/data.py`) η and φ are first shifted so that the leading constituent, the first one stored, sits at the origin, with φ wrapped into the range −π to π. The jet is then rotated so that the second constituent lies on the negative φ axis, and reflected in η if the third constituent has negative η. The other features are log pT, log E, the logarithms of the constituent's pT and energy divided by their sums over the constituents kept in that run, and R = √(η² + φ²) in this frame, which is the angular distance from the leading constituent. The paper calls R the distance from the jet axis but defines it in the same preprocessed frame, with the highest-pT constituent at the origin [1]. As in the official code, the fractions are relative to the sums over the constituents kept, which for the hardest-20 and pT-fraction runs include only the constituents those runs keep. The PFN applies the same small network to every constituent, sums the outputs and classifies the sum. We use the "3/3" PFN of the 2024 paper, with 754,501 parameters.

### Uncertainty procedure

Every variation is its own sample of jets. For each sample the threshold is chosen again to keep 50% signal efficiency, and the component is |R_var / R_ref − 1|, the relative change of R50 against a reference sample. When a variation comes as an up and a down shift, the larger change is kept. Components are added in quadrature into four groups:

- cluster: energy scale, energy resolution and position resolution of the calorimeter part of the UFOs;
- track: efficiency and fake rate, which drop charged and merged UFOs, and a bias in the charge-over-momentum of charged UFOs;
- modelling: signal modelling (tt̄ jets showered with Pythia against Herwig), background parton shower (two shower algorithms) and background hadronisation (cluster against string model);
- scale: initial- and final-state radiation varied through event weights.

The total is the quadrature sum of the four. Where ATLAS's code and the paper text differ, we follow the code. Our implementation matches the official `calc.py` exactly: on a fixed set of saved predictions the largest difference over all components and pT bins is zero.

We added three things to the published procedure, because a single number |R_var/R_ref − 1| hides how noisy it is.

First, noise floors. Because each variation is computed on a different jet sample, sampling noise alone produces a positive "uncertainty", and taking the larger of up and down pushes it further up. We measure this directly: a sample is split into random halves, one half is treated as a "variation", and the component is computed. The result is the floor that statistics alone would give. For the 1M-jet PFN with seed 11, for example, the floor of the official (unpaired) total is 4.1 ± 0.9% against a measured 30.1%.

Second, pairing. The detector variation samples are re-processed copies of jets in the nominal test set. We matched them by event number, label and the exact jet pT and η. In the cluster samples every jet has a twin, except in the energy-resolution sample, where 99.80% of the background jets and all signal jets do. Comparing each varied jet with its own twin removes most of the sampling noise. The track efficiency and fake-rate samples have twins for 55.9-67.3% of the background jets and for no signal jet, so there the background is paired and each side keeps its own signal to set the threshold. We call this semi-paired. The track bias sample has twins for 65.2% of the background jets and all signal jets. It is paired on the matched jets only: background jets without a twin are left out of both the variation and the reference. Paired values are used to compare our models with each other. The official unpaired values are kept for comparisons with ATLAS.

Third, a joint bootstrap. In each of 200 replicas every jet gets one random multiplicity, the same for every model, and the paired variations reuse the multiplicities of their nominal twins. A difference between two models can then be bootstrapped replica by replica, and the shared sampling noise cancels in it.

The signal modelling component deserves a warning. It rests on only 193,792 Pythia and 180,811 Herwig tt̄ jets, and above 1350 GeV the official procedure does not measure it per bin but fills it in from lower pT.

### Reproduction

Before any new experiment we checked that we could reproduce the paper. Trained on 9M jets, our PFN reaches R50 = 91.4 ± 0.7 (bootstrap error), against 92.7 ± 1.8 in Table 4 of [1]. Its total uncertainty is 35.4 ± 1.0%, against 36.4% in ATLAS's benchmark file, and in 12 of 14 pT bins it agrees within two bootstrap errors with values read by eye from Fig. 10(a) of [1]. We treated this as the gate for everything that follows.

The EFN did not reproduce. Our implementation gives the same outputs as the official Keras model to 5×10⁻⁷ for identical weights, and a two-epoch side-by-side run agreed. Yet every training we tried, with different numerical settings and up to 40 epochs, levels off at a validation loss of about 0.4245 and R50 ≈ 17.8, against 23.8 in the paper. The checkpoint we kept, from epoch 35, gives R50 = 17.6 on our 3.8M test jets. We did not find the cause. The EFN appears only as a reference point and plays no part in any test.

## 3. How the analysis was run

Stage 2 had three parts, all with the same code and the same PFN. Experiment A varies the training data: 0.3M, 1M, 3M and 9M jets. Experiment B removes input information at a fixed 3M jets: (1) no energy features, (2) only the 20 hardest constituents, (3) no constituent below 0.2% of the jet's constituent pT sum. Experiment C adds two more seeds of the 3M run, to measure training noise. Every run uses batch 256, Adam, strict 32-bit arithmetic, early stopping with patience 10 on the validation loss, and the same cap of 270M jets seen during training. The 0.2% cut was fixed from the constituent pT-fraction distribution before any Stage 2 training.

H0 was tested with a pre-registered rule (rule 3). The A points define a trend, piecewise linear in log R50. Each B point is compared with the trend interpolated at its own R50, separately for total and for modelling uncertainty, on inclusive values. The error combines the joint bootstrap of (B − trend) with a seed term from the three 3M seeds, taken about the slope of the A segment so that seed noise in R50 also counts. Six tests are made (three B points, two quantities), so a B point rejects H0 only if it sits more than 2.64 combined errors off the trend, a Bonferroni threshold for about 5% family-wise. Between 2 and 2.64 is reported as tension.

The follow-up was written after Stage 2, from what Stage 2 showed. Before the final rule 3 lock (D34), the validation losses of all nine Stage 2 runs had been printed during training, and these reveal the accuracy ordering, but no R50 or uncertainty had been computed. The follow-up was fixed in `docs/FOLLOWUP.md` and `src/followup.py` before any follow-up run was trained, and it includes a stopping rule: no runs are added based on follow-up results. Table 1 shows when each rule was fixed relative to the data. The times come from git commits and file timestamps on the training machine. They are not independently certified, and one person both ran the experiments and wrote the rules.

**Table 1. When the rules were fixed.**

| Date and time (+06:00) | Commit | Fixed | State of the data at that moment |
|---|---|---|---|
| 2026-12-07 21:57 | b74c164 | Rules 1-3 in their first form (D30), NaN rule (D27) | No Stage 2 run started |
| 2026-12-07 23:37 | 869c432 | Launch script with every flag (D31) | First Stage 2 run started at 23:59 |
| 2026-12-08 10:31 | 547ab77 | Final rule 3: interpolation per replica, seed term, 2.64 threshold, 200 replicas (D32-D34) | All nine runs trained and scored; validation losses seen; no R50 or uncertainty computed. The first evaluation started at 11:09 |
| 2026-12-08 18:11 | 33ea9cc | Follow-up protocol F1-F3 (D36); sensitivity checks of Stage 2 (D35) | Stage 2 results known; no follow-up run trained. The first started at 19:50 |
| 2026-12-09 09:36 | 31a90be | Results recorded (D37) | All runs evaluated |

## 4. Findings

### 4.1 More data improves tagging but not the uncertainty (pre-registered Stage 2)

The A runs behave as expected for accuracy. R50 rises from 51.9 at 0.3M jets to 96.5 at 9M (Table 2). The 9M value is above the 91.4 of the reproduction run in Section 2. That run used the settings of ATLAS's training script, while every Stage 2 run uses the settings of Section 3, and the gap is about the size of the seed scatter measured at 3M (Section 4.2). We did not study it further. The uncertainties do not fall with it. The total is 32.9% at 0.3M, 31.5% at 1M, 36.1% at 3M and 36.6% at 9M; modelling uncertainty runs 27.8%, 25.4%, 28.7% and 29.3%. Across the range the better taggers are, if anything, the more uncertain ones, which resembles the trade-off of [1] within a single architecture. Figure 1 shows the A trend, the B points and ATLAS's published taggers. Each A point is a single seed-0 run, however, and Section 4.2 shows that a single run can sit several points away from its seed average.

**Table 2. Stage 2 runs (pre-registered Stage 2, seed 0). Inclusive values, approximate ATLAS procedure, detector components paired.**

| Run | Training jets | Inputs | R50 | Total (%) | Modelling (%) |
|---|---|---|---|---|---|
| A | 0.3M | all | 51.9 | 32.88 | 27.77 |
| A | 1M | all | 70.6 | 31.51 | 25.39 |
| A | 3M | all | 77.9 | 36.07 | 28.71 |
| A | 9M | all | 96.5 | 36.56 | 29.31 |
| B1 | 3M | no energy features | 58.5 | 30.99 | 24.18 |
| B2 | 3M | hardest 20 constituents | 71.6 | 26.68 | 20.71 |
| B3 | 3M | constituents with pT fraction > 0.002 | 76.1 | 33.90 | 29.36 |

![Final figure](figures/final_figure.png)

*Figure 1. R50 against total (left) and modelling uncertainty (right). Pre-registered Stage 2 (seed 0): the A trend and the three B points, bars one standard deviation of one run (bootstrap and three-seed spread). Locked follow-up: seed means of the 3M all-constituent (5 seeds), hardest-20 (4 seeds, including seed 0) and 1M all-constituent (4 seeds, including seed 0) groups, drawn 10 pt to the left of their R50 so they do not cover the seed-0 points. The hardest-20 and 1M groups differ in training-set size as well as input information. ATLAS points from Fig. 10(b) of [1], total only. Our detector components are paired; the ATLAS points are unpaired.*

The B points ask whether removing information moves a tagger off this trend. The pre-registered answer is no. The rule 3 pulls for no energy, hardest 20 and the pT-fraction cut are 0.61, 0.96 and 0.19 for the total, and 1.70, 1.23 and 0.36 for modelling uncertainty. All are below 2, so H0 is not rejected for either quantity. Three sensitivity checks added after the results (exploratory, not pre-registered: dropping bootstrap replicas in which a B point falls outside its A segment, clamping the interpolation weight, and using one common set of jets in the cluster-resolution sample) change no pull by more than 0.001 (the D35 sensitivity run of 2026-12-08).

"Not rejected" is a weak statement here. The hardest-20 run sits 5.18 points below the trend in modelling uncertainty, which is a fifth of the value, but its combined error is 4.19. Almost all of that error is the seed term, 3.15, while the bootstrap part is 0.53. The seed term is large for two reasons. Three seeds give a rough and possibly inflated standard deviation, and the 1M-3M segment is steep (33.3 percentage points of modelling uncertainty per unit of ln R50), so the 5.7 seed spread of R50 at 3M turns into a large spread about the slope. With this design, an effect of the size the hardest-20 point suggests could not have been resolved.

The pairwise comparisons of rule 2 add some detail, but each compares runs at different R50 and so does not test H0. Without energy features, for example, the cluster uncertainty is 4.28 ± 0.58 points lower than in the 3M run, which is consistent with the hypothesis that energy features make a tagger sensitive to the calorimeter energy scale. But that run also has a much lower R50 (58.5 against 77.9).

### 4.2 Training randomness is a large effect (locked follow-up F1 and F3)

The follow-up added two laptop seeds of the 3M run (s3, s4) to the three from Stage 2 (s0 on the laptop, s1 and s2 on Colab), giving five distinct seeds. A sixth run, s1lap, repeats seed 1 on the laptop and is used for one cross-check only.

The spread over five seeds is far larger than the statistical error of a single evaluation (Table 3). For R50 the seed standard deviation is 5.32, eight times the bootstrap error of 0.65. For the total and modelling uncertainties it is about twice the bootstrap error, and for background hadronisation five and a half times. A few components behave the other way. The scale uncertainty has a seed spread of 0.38 against a bootstrap error of 1.33, so there statistics dominate.

**Table 3. Training noise at 3M jets (locked follow-up F1). Five seeds; "boot" is the mean bootstrap error of one run. Detector components paired.**

| Quantity | Mean | Seed s.d. | Boot | s.d./boot |
|---|---|---|---|---|
| R50 | 86.50 | 5.32 | 0.65 | 8.24 |
| Total (%) | 34.91 | 1.89 | 0.81 | 2.34 |
| Modelling (%) | 27.94 | 1.40 | 0.68 | 2.07 |
| Cluster (%) | 12.56 | 1.75 | 0.52 | 3.38 |
| Signal modelling (%) | 23.72 | 1.30 | 0.49 | 2.66 |
| Background hadronisation (%) | 6.13 | 4.26 | 0.77 | 5.52 |
| Scale (%) | 15.85 | 0.38 | 1.33 | 0.29 |

An uncertainty quoted for one trained network, with only a bootstrap error, understates how much it would change on retraining by a factor of about two for the total, and much more for some components. Comparing two taggers this way can find differences that are training noise.

Of the five seeds, three (s0, s3, s4) were trained on the laptop and two (s1, s2) on Colab, so we checked for a platform offset; s1lap is not part of this comparison. The laptop mean minus the Colab mean is −1.75 ± 5.52 in R50, −0.78 ± 1.94 points in the total and −0.42 ± 1.46 in modelling uncertainty. With 3 degrees of freedom the threshold is 3.18 errors, and no platform offset is detected in any quantity. The bounds are wide, though: |offset| < 19.32 for R50, < 6.95 for the total and < 5.07 for modelling uncertainty. This does not show that the platforms are equivalent: an offset inside these bounds would go undetected with five seeds.

The same-seed check is more direct. Laptop training is deterministic (checked bitwise over two epochs), so s1lap and s1 differ only in hardware and possibly library versions on Colab, which were not recorded. Their R50 differs by −4.83 ± 0.49, close to the five-seed spread of 5.32, while the total differs by only −0.16 ± 0.61. Our working hypothesis, not tested here, is that small floating-point differences grow during training until the run behaves like a new seed. One pair can show such reseed-like behaviour but cannot measure a systematic offset.

For scale, ATLAS quotes R50 = 92.7 ± 1.8 for the PFN, as the combination of a bootstrap error and the standard error over ten trainings. If all of 1.8 came from training, one training would scatter by 1.8 × √10 = 5.7; removing a statistical part like our 0.70 leaves about 5.2. Our 5.32 is consistent in size with these. It is not a test of agreement: ATLAS trained on 9M jets and we on 3M, and both standard deviations are themselves uncertain by roughly 25% and 35%.

F3 is descriptive. Across the five seeds, the slope of total uncertainty against ln R50 is −20.5 ± 12.6 and that of modelling uncertainty −14.6 ± 9.7 (Fig. 2). The A trend has slopes of +45.7 and +33.3 between 1M and 3M, and +2.3 and +2.8 between 3M and 9M. Within one configuration, the seeds that reached a higher R50 did not have higher uncertainties; if anything the opposite, at about 1.5 to 1.6 standard errors. So training noise moves a run in a different direction from the one the data trend suggests. This also bears on the A trend itself: the 3M seed-0 run has the lowest R50 of the five 3M seeds (77.9; the others lie between 86.1 and 92.3), so a trend built from single seeds can be distorted. Averaging over seeds (exploratory, not pre-registered), the 1M runs give R50 = 72.2 with 30.8% total uncertainty, and the 3M runs give 86.5 with 34.9%. The direction of the A trend survives, but its steepness between 1M and 3M is not well determined.

![Seed figure](figures/seed_figure.png)

*Figure 2. Locked follow-up F3, descriptive. The five 3M seeds and the same-seed laptop repeat s1lap (hollow diamond, not used in F3), with the pre-registered seed-0 A trend for reference. Bars: one bootstrap standard deviation of one run.*

### 4.3 At matched R50, configurations can differ in modelling uncertainty (locked follow-up F2)

The follow-up hypothesis came from Stage 2 seed 0. The hardest-20 PFN trained on 3M jets reached R50 = 71.6, and the all-constituent PFN trained on 1M jets reached 70.6, close in R50. Yet their modelling uncertainties were 20.7% and 25.4%. Since this was noticed after the fact, it was turned into a separate test with new runs. F2 compares mean modelling uncertainty over seeds 1, 2 and 3 of the hardest-20 configuration with seeds 11, 12 and 13 of the 1M configuration. Seed 0 is left out of the deciding test because it suggested the hypothesis. The 1M group uses other seed numbers because the two configurations have the same architecture and input size, so equal seeds would give identical starting weights.

The two configurations differ in two ways at once: the input information (20 constituents against up to 80) and the training-set size (3M against 1M jets). F2 compares these combined configurations. It cannot say which difference matters.

The locked rule had three parts. The groups must be matched in R50: their difference must not exceed twice its error, or the outcome is "inconclusive". The modelling difference must be negative beyond a one-sided Welch t threshold, with an error that combines the joint bootstrap of the difference of means with each group's seed variance. And it must stay beyond the threshold after an R50 adjustment, which subtracts the slope of the 1M-3M A segment (fixed in advance at 33.29) times the difference in mean ln R50.

**Table 4. F2 (locked follow-up). Hardest 20 on 3M jets, seeds 1-3, minus all constituents on 1M jets, seeds 11-13. Detector components paired.**

| Quantity | Hardest 20, 3M | All, 1M | Difference | Error | Threshold | Status |
|---|---|---|---|---|---|---|
| R50 | 69.86 | 72.73 | −2.87 | 2.32 | 2 × error | matched under the predefined criterion |
| Modelling (%) | 20.68 | 24.86 | −4.18 | 1.14 | 2.31 (ν = 4.83) | beyond |
| Modelling, R50-adjusted (%) | | | −2.82 | | 2.31 | beyond |
| Total (%) | 26.22 | 30.57 | −4.35 | 0.83 | 1.62 | reported only |

Both conditions hold, so F2 is confirmed under the locked rule (Table 4, Fig. 3). The groups are matched under the predefined R50 criterion, with the hardest-20 group 2.87 ± 2.32 lower in R50. At that matching, its modelling uncertainty is 4.18 ± 1.14 points lower, about a sixth of the 1M group's value. The total is 4.35 ± 0.83 points lower, but the total was reported, not tested. Including the seed-0 runs, which is also reported only, gives a modelling difference of −4.31 ± 0.85 (adjusted −3.41) and a total difference of −4.47 ± 0.71.

![F2 figure](figures/f2_figure.png)

*Figure 3. Locked follow-up F2. Every run of the two groups, with the means of the deciding seeds and the pre-registered 1M-3M A segment. Hollow markers are seed 0, which suggested the hypothesis and is not in the test. Small markers: one run, bars one bootstrap standard deviation. Large markers: mean of the deciding seeds, bars √(bootstrap of the mean² + seed variance/3). The groups differ in input information and in training-set size.*

The adjusted condition has the smallest margin. It would fail for an adjustment slope above about 45.8 (exploratory, not pre-registered). The fixed slope of 33.29 comes from two single runs, and the protocol already estimated its error at about 45, so the margin of about 12 sits well inside that error. The slope can be estimated less noisily from seed means (exploratory, not pre-registered). Using the five-seed 3M mean against the 1M seed-0 run gives a slope of 12.62 and an adjusted difference of −3.67. Using it against the four-seed 1M mean gives 16.43 and −3.51, but that estimate reuses the deciding 1M seeds. Both estimates are lower than the locked slope, so they make the adjusted condition easier to pass. The locked verdict was reached with 33.29 and does not change.

The component breakdown (exploratory, not pre-registered; same groups and error formula) puts most of it in signal modelling, −4.87 ± 0.94 points, and in the background parton shower, −3.93 ± 1.02. Background hadronisation moves the other way, +3.59 ± 1.64, so the background modelling total barely changes (−0.03 ± 1.17). The detector components show no clear difference (cluster −1.10 ± 1.56, track +0.08 ± 0.41), and neither does scale (−1.22 ± 0.96). By pT (exploratory, not pre-registered, bootstrap errors only, no seed term), the modelling difference is negative in all 14 bins, from −2.15 to −8.02 points. From 1350 GeV up, the signal modelling part of those bins is filled in from lower pT, so they are not independent measurements.

A natural hypothesis is that soft constituents carry information that the Pythia and Herwig showers describe differently, so a network that never sees them depends less on the choice of generator. Our data do not show this. The training size changes too, and the soft-constituent cut of Stage 2 (pT fraction > 0.002) did not lower modelling uncertainty in its single run (+1.45 points from the trend). Background hadronisation moving the other way is also unexplained. We list the soft-constituent idea as a hypothesis for future work.

## 5. Discussion

For anyone comparing taggers on this dataset, the main lesson concerns noise. One trained network gives one draw from a distribution whose width, for R50 and for some uncertainty components, is several times the bootstrap error. Uncertainties compared without seed repeats, noise floors and paired evaluation can show differences that come from training noise or sampling noise rather than from the taggers. Three retrainings, as in [3], are a sensible minimum, but with three runs the seed spread itself is uncertain by a large factor. In our pre-registered test the seed term set almost the whole error.

On the original question the results are mixed, and they should be read with their labels. The pre-registered Stage 2 test did not reject H0, but it had little power. The locked follow-up then found that two configurations matched under the predefined R50 criterion differ in modelling uncertainty by about four points. For this one pair, R50 alone did not set the modelling uncertainty. That is a statement about one pair of combined configurations of one architecture, tested with hypotheses formed after Stage 2. It is not a general rejection of H0.

What the study does not establish:

- why the F2 groups differ: input information and training-set size changed together;
- whether the effect exists for other architectures: only the PFN was trained;
- anything at physics-analysis level: the procedure is ATLAS's approximate one, and the signal modelling component rests on about 190,000 jets per generator;
- precise training-noise estimates: five seeds at 3M and three per F2 group leave the seed spreads uncertain by tens of percent;
- the absence of a platform effect: the bounds are wide, and one same-seed pair only shows reseed-like behaviour.

Hypotheses for future work, untested here: training the hardest-20 PFN at other training sizes (1M, 9M), so that input information and training size can each be varied alone and compared at matched R50; varying the number of kept constituents (20, 30, 40) at fixed training size; repeating F2 with a second architecture; and using larger tt̄ samples for signal modelling, if they become available, to check how much of the signal modelling difference survives with less sampling noise.

## 6. Reproducibility

The code is plain Python 3.11 with PyTorch 2.15.0, NumPy 2.4.6, SciPy 1.17.1, h5py 3.16.0, matplotlib 3.11.2 and scikit-learn (tests only). These are the laptop versions; the Colab versions were not recorded. Data live outside the repository in a folder named by `DATA_DIR`. The main pieces are:

- `src/download.py`: downloads files of record 80030;
- `src/data.py`, `src/models.py`, `src/train.py`: preprocessing, PFN and EFN, training;
- `scripts/stage2.sh`: every Stage 2 and follow-up run, with all flags written out;
- `src/predict.py`: scores the test set and every variation sample;
- `src/uncertainty.py`, `src/unc_check.py`, `src/paired.py`: the ATLAS procedure, noise floors, paired components and the joint bootstrap;
- `src/compare.py`, `src/h0_test.py`: rules 2 and 3;
- `src/followup.py`, `src/explore.py`, `src/figures.py`: F1-F3, exploratory numbers and figures;
- `tests/`: equivalence with the official `calc.py` and checks of the follow-up statistics;
- `docs/SPEC.md`, `docs/DECISIONS.md`, `docs/FOLLOWUP.md`: the plan, every decision with its date, and the locked follow-up;
- `results/`: the text logs every number here comes from.

A full run, from the repository root:

```bash
export DATA_DIR=/path/to/atlas_data
python src/download.py train_nominal 100      # likewise test_nominal, the variation sets and both ttbar sets
bash scripts/stage2.sh pfn_s2_30f_s0          # one run; tags are listed in the script
python src/predict.py pfn_s2_30f_s0           # scores test_nominal and every variation set
python src/unc_check.py pfn_s2_30f_s0 200     # components, noise floors, bootstrap
python src/paired.py pfn_s2_30f_s0 200        # paired detector components
python src/h0_test.py                         # rule 3, once all nine Stage 2 runs are evaluated
python src/followup.py                        # F1-F3
python src/explore.py > results/explore.log
python src/figures.py
```

All training ran on a laptop GPU (NVIDIA RTX 5070, under WSL2) and on T4 GPUs through Colab Pro (the 9M run and 3M seeds 1 and 2); no other cloud compute was used. A 3M all-constituent run took 35-50 minutes on the laptop and 1.2-1.6 hours of training on Colab, the 9M run 2.4 hours on Colab. Evaluating one run with 200 bootstrap replicas takes about half an hour on the laptop. Every Colab model was scored on the laptop.

## Acknowledgements

The code was developed with the assistance of AI coding tools. All experimental design decisions, rules and results, with their dates, are documented in `docs/DECISIONS.md`.

## References

[1] ATLAS Collaboration, "Accuracy versus precision in boosted top tagging with the ATLAS detector", JINST 19 (2024) P08018, arXiv:2407.20127.

[2] ATLAS Collaboration, "ATLAS top tagging open data set with systematic uncertainties", CERN Open Data Portal (2024), record 80030, DOI:10.7483/OPENDATA.ATLAS.SOAY.LABE.

[3] L. Favaro, T. Plehn, H. Qu and J. Spinner, "Virtues and Vices of Equivariant Transformers", arXiv:2608.02735 (2026).

[4] R. Gambhir, M. LeBlanc and Y. Zhou, "The Pareto Frontier of Resilient Jet Tagging", arXiv:2509.19431 (2025).

[5] M. Kumari and A. Sarkar, "Benchmarking Machine-Learning Top Taggers from JetClass to a Full-Simulation Z′→tt̄ Search: Transfer, Extrapolation, Sensitivity and Inference Cost", arXiv:2611.15274 (2026).
