# Follow-up study

Locked on 2026-12-08, before any follow-up run was trained (D36). This study is separate from the pre-registered Stage 2 test. That test stays as reported (H0 not rejected for total and for modelling uncertainty, SPEC rule 3), and nothing here changes it. The hypotheses below come from looking at the Stage 2 results.

All uncertainties follow the same approximate procedure as Stage 2 (D3). Values are inclusive.

## New runs

All on the laptop, with the Stage 2 code and settings, started only through `bash scripts/stage2.sh <tag>`. They are trained in this order.

| Order | Tags | Training jets | Inputs | Seeds |
|---|---|---|---|---|
| 1 | pfn_s2_30f_c20_s1, _s2, _s3 | 3M | hardest 20 | 1, 2, 3 |
| 2 | pfn_s2_10f_s11, _s12, _s13 | 1M | all constituents | 11, 12, 13 |
| 3 | pfn_s2_30f_s3, _s4, _s1lap | 3M | all constituents | 3, 4, and 1 again |

The 1M group has its own seed numbers because the hardest-20 and all-constituent PFNs have the same architecture and input size, so equal seeds would give identical initial weights.

Evaluation is as in Stage 2: predict.py, unc_check.py and paired.py with 200 replicas, NaN jets dropped per model (D27). src/followup.py computes F1 to F3.

## Stopping rule

No further follow-up runs or seeds will be added based on follow-up results. If a run fails, it is retrained with the same tag, and nothing else is added.

## F1: training noise and platform

Five distinct seeds at 3M: s0, s3, s4 (laptop) and s1, s2 (Colab).

- For R50 and each uncertainty component: the standard deviation over all five seeds, the standard deviation pooled within platform, and the ratio of the five-seed value to the mean bootstrap error of one run.
- Platform offset: mean(laptop) minus mean(Colab). Its error is s × √(1/3 + 1/2), with s the pooled standard deviation (3 degrees of freedom). The offset counts as detected only if |offset| > t(0.975, 3) × error, with t = 3.18. Otherwise we report the bound |offset| + 3.18 × error.
- Same-seed cross-check: s1lap minus s1, with its joint bootstrap error. s1lap is used for nothing else. It is not in the spread, the platform groups or F3.

Laptop training repeats bitwise (D31, checked on a 2-epoch kill and resume test on the GPU), so s1lap minus s1 isolates hardware arithmetic, together with any library versions that differ on Colab, which were not recorded. Training runs diverge from small differences, though, so one pair can only show whether the hardware acts like a reseed. It cannot show a systematic offset. The two config.json files differ in `test` (38 and 1), a flag that only picks the files scored after training and touches neither the weights nor the random state.

### R50 spread against ATLAS

The Table 4 error (92.7 ± 1.8) is the quadrature sum of a statistical part from a 100-replica bootstrap and the standard error over 10 trainings (different initialisations and batching), on 3.8M test jets like ours. So 1.8 × √10 = 5.7 is an upper estimate of ATLAS's standard deviation for one training. Removing a statistical part like our 0.70 at the same test size gives √(1.8² − 0.70²) × √10, about 5.2.

ATLAS trained on 9M jets and these runs use 3M. Both standard deviations are themselves uncertain (about 25% for ATLAS and 35% for ours), so the most this comparison can support is "consistent in size". It cannot show agreement.

## F2: hardest 20 at matched accuracy

Hypothesis, from seed 0 (R50 71.6 against 70.6, modelling uncertainty 20.7% against 25.4%): at about the same R50, the hardest-20 PFN trained on 3M jets has lower modelling uncertainty than the all-constituent PFN trained on 1M jets.

The deciding test uses only new seeds, because seed 0 suggested the hypothesis: c20 s1, s2, s3 and 10f s11, s12, s13.

- Difference: mean modelling uncertainty of the c20 runs minus that of the 10f runs.
- Error: e = √(b² + sd_c20²/3 + sd_10f²/3), where b is the joint bootstrap error of the difference of means.
- Test: one-sided Welch, threshold t(0.95, ν) × e. The Welch-Satterthwaite degrees of freedom are ν = e⁴ / [(sd_c20²/3)²/2 + (sd_10f²/3)²/2], which treats b as having very many degrees of freedom.
- R50 adjustment: adjusted = difference − 33.29 × (mean ln R50 of c20 − mean ln R50 of 10f). The slope, 33.29 percentage points of modelling uncertainty per unit ln R50, is that of the A-trend segment from 1M to 3M in the Stage 2 seed-0 runs. It is fixed here.
- Matching: the R50 means are matched if they differ by no more than twice the error of their difference, computed like e.

Outcomes:

- "inconclusive" if the R50 means are not matched. This is not a refutation.
- "confirmed" if they are matched and both the difference and the adjusted difference are below −t(0.95, ν) × e.
- "not confirmed" otherwise.

Reported but not decisive: total uncertainty, and the same numbers with the seed-0 runs included (four runs per group).

## F3: accuracy and uncertainty across seeds (descriptive)

Over the five seeds at 3M, the least-squares slope of total and of modelling uncertainty against ln R50, with its standard error from the residuals. Beside it, the slopes of the two A-trend segments that meet at 3M (1M to 3M and 3M to 9M, seed 0). No verdict.

## Limits

- With two or three runs per group, the seed standard deviations are very uncertain.
- The platform groups hold different seeds, so the offset mixes platform with seed noise.
- The F2 slope comes from two single runs. With rule 3's seed term for that segment (3.15 points of modelling uncertainty, R50 noise included) on each run, its error is √2 × 3.15 / 0.0997, about 45, which is larger than the slope. The adjusted test treats it as exact.
- The seed-0 hardest-20 and 1M runs share initial weights, one more reason the version with seed 0 is reported only.
- The F2 groups differ in training size as well as in inputs. Matching R50 does not match anything else.
- "Matched" only means the R50 difference is not resolved.

## Commands

From the repo root:

```bash
export DATA_DIR=$HOME/atlas_data
PY=$HOME/envs/atlas/bin/python
NEW="pfn_s2_30f_c20_s1 pfn_s2_30f_c20_s2 pfn_s2_30f_c20_s3 pfn_s2_10f_s11 pfn_s2_10f_s12 pfn_s2_10f_s13 pfn_s2_30f_s3 pfn_s2_30f_s4 pfn_s2_30f_s1lap"

for r in $NEW; do bash scripts/stage2.sh $r || break; done
$PY src/predict.py $NEW
for r in $NEW; do $PY src/unc_check.py $r > $DATA_DIR/logs/eval/${r}_unc.log && $PY src/paired.py $r > $DATA_DIR/logs/eval/${r}_paired.log || break; done
$PY src/followup.py | tee $DATA_DIR/logs/eval/followup.log
```

## Time estimate

From the logged Stage 2 times on the laptop:

| Step | Per run | Total |
|---|---|---|
| Training, 3M hardest 20 | 44 min, three runs | 2.2 h |
| Training, 1M | 21 min, three runs | 1.1 h |
| Training, 3M all constituents | 47 min, three runs | 2.4 h |
| predict.py | all nine together | 0.7 h |
| unc_check.py | 21 min | 3.2 h |
| paired.py | 9.5 min | 1.4 h |
| Total | | about 11 h |
