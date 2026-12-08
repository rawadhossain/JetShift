# Decisions

D1 (2026-12-06). Second project is an ATLAS top-tagging study of accuracy vs precision. Replaces BitBridge (SOFIE), which depended on upstream merges.

D2. Boosted top tagging only, on record 80030. Flavour tagging (JetSet, JetSet2) is context, not a baseline or dataset.

D3. Uncertainties follow the approximate bottom-up procedure of JINST 19 P08018 as far as public data and code allow. Always described as approximate and not physics-analysis grade.

D4. ISR/FSR scale variations are included. The weights exist in `EventInfo_mcEventWeights` (27 columns, ratio to column 0). The column mapping comes from the official `calc.py` and gets a physics sanity check before use.

D5. (Superseded by D13, D17.) RQ1 reproduces EFN, PFN, ParticleNet at ~9M jets as a hard gate.

D6. (Superseded by D19.) Main scaling family is a Particle-Transformer-style model.

D7. Systematic sets are never used for training.

D8. Primary metric is R50 with an inclusive working point on test_nominal, plus pT-binned views.

D9. The official ATLAS code (gitlab.cern.ch/atlas/ATLAS-top-tagging-open-data, `master`, systematics merged at 3287baa) is the reference for the procedure. Where it differs from the paper text, the code wins and the difference is noted. The COMETA tutorial is not a reference.

D10. (Superseded by D17.) Compute: laptop for pilots, Colab L4, RunPod A100 for the largest grid points.

D11 (2026-12-06). We adopt the official rules: the working point is re-chosen on every dataset, uncertainties are relative changes, the signal-modelling binned cutoff is 1350 GeV, references are pythia / angular / string, constituents are truncated to 80, and at most 6M jets are evaluated per set. We add bootstrap errors and seed spread, which the paper reports but the code does not.

D12. The reproduction uses the 3/3 PFN, which matches the 2024 paper's Table 2 count of 754,501 parameters. The official train.py has a 5/5 PFN.

D13. The reproduction gate is EFN + PFN, both fully specified by the official code. ParticleNet is not reproduced.

D14. Reproduction setup: train on the first ~9M jets of train_nominal, validate on 1M, evaluate on the first ~3.8M of test_nominal. Optimiser, batch, epochs and callbacks follow the official train.py. The loss is the Keras-style (w * BCE).mean().

D15. The scale-weight column mapping (4/9 ISR, 6/7 FSR) passes a sanity check: up and down move constituent count in opposite directions, and x2 (smaller alpha_s, less radiation) gives fewer constituents.

D16 (2026-12-07). EFN reproduction: implementation verified identical to official (Keras output equivalence 5e-7, 2-epoch side-by-side pilot). Runs: 30 epochs with old settings, 30 epochs with eps=1e-7 + strict fp32, extended to 40 epochs. All plateau at val loss ~0.4245, R50 ~17.8 vs paper 23.8. The fixes removed the late collapse; more epochs did not help. Cause not identified. EFN (efn_fix_90f_s0, epoch-35 checkpoint) is kept as an "angles + log-pT only, no energy" reference model, without claiming it matches the paper. It is not IRC-safe (log-pT weights). PFN reproduces the paper.

D17. Rescoped to laptop + Colab + at most $10 RunPod. ParticleNet and the transformer grid dropped.

D18. Stage 2 validation is always train_nominal files 090–099, regardless of training size.

D19. Stage 2 tests H0 ("uncertainty depends only on accuracy") with data (A) and information (B) experiments, error bars from 3 seeds at 3M (C), and pre-registered decision rules; see SPEC. Model-size and architecture sweeps dropped because arXiv:2608.02735 covers them. Hardest-40 replaced by a soft-constituent pT-fraction cut.

D20. Uncertainty components are compared with noise floors from a null test (random halves), because |R_var/R_ref - 1| and max(up, down) turn statistical noise into a positive "uncertainty".

D21 (2026-12-07). Exp B(3) soft-constituent cut is fixed at `--min-frac 0.002`, chosen before any Stage 2 training from the pT-fraction distribution (train_nominal files 000/020/040/060/080). The fraction is relative to the pT sum of the first 80 constituents. Rationale: 0.005 keeps ~24 constituents, too close to hardest-20; 0.002 gives a dose ladder: no cut (~52) -> 0.002 (~39) -> hardest-20.

D22. Early-stopping patience is 10 epochs at every data size (each model trains until it stops improving on its own data); the 270M-jet cap keeps the maximum compute equal.

D23. ATLAS reference points for the H0 plot come from docs/atlas2024_fig10b.csv (Fig. 10b, matching the official bg50_benchmarks.npz). Plot figure R50 against figure uncertainty; the figure's PFN R50 (85.3) differs from Table 4 (92.7).

D24 (2026-12-07). Detector variation sets are re-processed copies of test_nominal jets (pairing check). Stage 2 model comparisons use paired detector components (matched jets, joint bootstrap); official unpaired values are kept for the ATLAS comparison. Exception: in teg, tej, tfl and tfj only background jets have a twin (56-67% of them, no signal jet), so there the background is paired and each side sets its 50% threshold from its own signal (semi-paired).

D25. fjet_pt is not varied in the systematic sets (checked on every jet with a twin), so pT bins use nominal jet pT. Scale uncertainty reweights the same jets and has no noise floor; it is judged by its bootstrap error.

D26. Stage 1 gate passed for PFN: total uncertainty 35.4 ± 1.0% vs 36.4% in ATLAS's benchmark file; total per pT bin agrees in 12 of 14 (within 2 bootstrap errors of values read by eye from Fig. 10a). Updated 2026-12-08 with 200 replicas and one random generator per set; first recorded as 35.4 ± 1.1% and 11 of 14 (100 replicas).

D27. Jets with NaN scores (negative smeared energy) are dropped per model, as in the official evaluate.py. If any model loses more than 0.1% of a set, drop the union across the compared models.

D28. All evaluation scores (test_nominal and every variation set) are computed by src/predict.py on the laptop, wherever a model was trained.

D29. Track efficiency and fake-rate sets have no signal twins and only partial background twins. Stage 2 uses semi-paired values for eff and fake (background paired, each side's 50% threshold from its own signal); paired track values describe the matched-background subset. Official unpaired values are kept for the ATLAS comparison.

D30. Decision rules amended before any Stage 2 result (see SPEC).

D31 (2026-12-07). Stage 2 runs start only through `bash scripts/stage2.sh <tag>`, which holds every flag, so none are typed by hand. train.py stores the settings in config.json and last.pt, refuses to resume if any differ, and leaves a finished run alone. last.pt also holds the RNG states, so a resumed run repeats the uninterrupted one (bitwise on the CPU test and in a 2-epoch GPU kill test on the laptop; not checked on Colab). Every train_nominal file used (000-099) holds exactly 100,000 jets, so every run's cap is exactly 270M jets.

D32 (2026-12-08). (Rule 3 threshold and seed term superseded by D34.) Rule 3 locked before any Stage 2 R50 or uncertainty was seen: the A trend is piecewise linear in log R50 between neighbouring A points, with its error taken from those two points; a B point off the trend in either direction by more than the rule 2 threshold rejects H0 for that quantity; a B point outside the A range of R50 is reported but not used.

D33 (2026-12-08, before any Stage 2 R50 or uncertainty was seen). (Rule 3 threshold and seed term superseded by D34.) Rule 1: unpaired sets need |signed shift| - floor > 2x bootstrap error. Rule 3: the A trend is interpolated inside each joint bootstrap replica and the error is the spread of (B - trend); this makes D32 precise. Seed term corrected: seed_spread is the noise of one run, so rule 2 uses 2 x seed_spread^2 and rule 3 uses (1 + w^2 + (1-w)^2) x seed_spread^2. Three seeds make seed_spread itself uncertain; it is reported, not inflated.

D34 (2026-12-08, before any Stage 2 R50 or uncertainty was seen). (1) The rule 3 verdict uses the inclusive value; pT bins are descriptive. (2) The rule 3 seed term is the 3-seed standard deviation of u - slope x log R50, with the slope of the A segment used, so R50 noise counts; rule 2 keeps the plain seed_spread. (3) Rule 3 makes 6 tests, so H0 is rejected only beyond 2.64 combined errors; 2 to 2.64 is tension. Rule 2 comparisons stay at 2x, as single comparisons. (4) Seed-0 runs share initialisation and data order only in part (the no-energy run starts from other weights, other training sizes use other file lists); the correlation is not corrected for. It is conservative if all pairs are correlated alike. (5) 200 bootstrap replicas in unc_check.py and paired.py for every run; compare.py and h0_test.py refuse anything else.

D35 (2026-12-08). After Stage 2 results: rule 3 is also reported excluding extrapolating replicas and with w clamped, and with a common cer jet set (`--common-cer`). These are sensitivity checks; the pre-registered result and D27 stand.

D36. Follow-up study (docs/FOLLOWUP.md and src/followup.py) locked on 2026-12-08, before any follow-up run was trained. Separate from the pre-registered Stage 2 test; its hypotheses were formed after seeing Stage 2. F2's deciding test uses only seeds trained after the hypothesis was formed, independent seeds between groups, t-based thresholds, and must hold with and without R50 adjustment. No runs are added based on follow-up results.
