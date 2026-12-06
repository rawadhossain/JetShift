# Decisions

D1 (2026-12-06). Second project is an ATLAS top-tagging study of accuracy vs precision at scale. Replaces BitBridge (SOFIE), which depended on upstream merges.

D2. Boosted top tagging only, on record 80030. Flavour tagging (JetSet, JetSet2) is context, not a baseline or dataset.

D3. Uncertainties follow the approximate bottom-up procedure of JINST 19 P08018 as far as public data and code allow. Always described as approximate and not physics-analysis grade.

D4. ISR/FSR scale variations are included. The weights exist in `EventInfo_mcEventWeights` (27 columns, ratio to column 0). The column mapping comes from the official `calc.py` and gets a physics sanity check before use.

D5. RQ1 (reproduce EFN, PFN, ParticleNet at ~9M jets) is a hard gate before any scaling result.

D6. Main scaling family is a Particle-Transformer-style model. EFN and PFN are reference points.

D7. Systematic sets are never used for training, including in RQ3.

D8. Primary metric is R50 with an inclusive working point on test_nominal, plus pT-binned views.

D9. The official ATLAS code (gitlab.cern.ch/atlas/ATLAS-top-tagging-open-data, `master`, systematics merged at 3287baa) is the reference for the procedure. Where it differs from the paper text, the code wins and the difference is noted. The COMETA tutorial is not a reference.

D12 (2026-12-06). RQ1 uses the 3/3 PFN, which matches the paper's Table 2 count of 754,501 parameters. The repo's train.py has a 5/5 PFN; we train it only if the 3/3 model misses Table 4.

D13. The RQ1 gate is EFN + PFN, both fully specified by the official code. ParticleNet is reproduced only once the ATL-PHYS-PUB-2022-039 hyperparameters are in hand. Until then, any ParticleNet-sized model is labelled a "size-matched stand-in", never a reproduction.

D14. RQ1 setup: train on the first ~9M jets of train_nominal (paper's count), validate on 1M, evaluate on the first ~3.8M of test_nominal. Optimiser, batch, epochs and callbacks follow the official train.py. The loss is the Keras-style (w * BCE).mean(), matching the official code.

D15. The scale-weight column mapping (4/9 ISR, 6/7 FSR) passes a sanity check: up and down move constituent count in opposite directions, and x2 (smaller alpha_s, less radiation) gives fewer constituents.

D11 (2026-12-06). We adopt the official rules: the working point is re-chosen on every dataset, uncertainties are relative changes, the signal-modelling binned cutoff is 1350 GeV, references are pythia / angular / string, constituents are truncated to 80, and at most 6M jets are evaluated per set. We add bootstrap errors and seed spread, which the paper reports but the code does not.

D10. Compute is adaptive: laptop for pilots, Colab L4, RunPod A100 for the largest grid points.