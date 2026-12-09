# Results

Text logs behind the conclusions in docs/DECISIONS.md (D37), copied unchanged from `$DATA_DIR/logs/eval/`, except explore.log. All uncertainties follow ATLAS's approximate procedure. They are not physics-analysis uncertainties.

| File | What it is | Category |
|---|---|---|
| h0_test.log | Rule 3 on the nine Stage 2 runs: pulls, H0 verdicts, per-pT values (descriptive). Written before the D35 sensitivity block was added. | pre-registered Stage 2 |
| compare_*.log (6) | Rule 2 comparisons between two seed-0 runs, every component and pT bin. | pre-registered Stage 2 |
| followup.log | F1, F2 and F3 of docs/FOLLOWUP.md. | locked follow-up (F1-F3) |
| explore.log | F2 groups by component and by pT bin (src/explore.py). No verdicts. | exploratory (not pre-registered) |
| unc_pfn_90f_s0_200.log, unc_efn_fix_90f_s0_200.log | The 9M PFN and EFN reproduction runs: R50, components, noise floors (src/unc_check.py, 200 replicas). Copied unchanged from `$DATA_DIR`. | Stage 1 reproduction |
| `<run>_unc.log`, `<run>_paired.log` | Per-run components, noise floors and rule 1 labels. `unc` is unpaired, `paired` has the detector terms on matched jets. | see below |

Per-run logs, all names starting `pfn_s2_`:

| Runs | Category |
|---|---|
| 3f_s0, 90f_s0, 30f_noE_s0, 30f_f002_s0 | pre-registered Stage 2 |
| 10f_s0, 30f_s0, 30f_s1, 30f_s2, 30f_c20_s0 | pre-registered Stage 2, and reused by the locked follow-up (F1-F3) |
| 30f_c20_s1, _s2, _s3, 10f_s11, _s12, _s13, 30f_s3, _s4, _s1lap | locked follow-up (F1-F3) |
