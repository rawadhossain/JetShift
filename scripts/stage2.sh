#!/usr/bin/env bash
# bash scripts/stage2.sh <tag>
# One Stage 2 run. The flags live here and nowhere else; rerun the same line to resume.
set -euo pipefail
: "${DATA_DIR:?set DATA_DIR first}"
PY=${PY:-$HOME/envs/atlas/bin/python}  # plain python on the laptop is the wrong env

case "${1:-}" in
  # laptop
  pfn_s2_30f_s0)      f="--train 30 --seed 0 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --test 38" ;;
  pfn_s2_30f_noE_s0)  f="--train 30 --seed 0 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --no-energy --test 38" ;;
  pfn_s2_30f_c20_s0)  f="--train 30 --seed 0 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 20 --min-frac 0 --test 38" ;;
  pfn_s2_30f_f002_s0) f="--train 30 --seed 0 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0.002 --test 38" ;;
  pfn_s2_3f_s0)       f="--train 3 --seed 0 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --test 38" ;;
  pfn_s2_10f_s0)      f="--train 10 --seed 0 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --test 38" ;;
  # follow-up study, laptop (docs/FOLLOWUP.md). s1lap is the Colab seed-1 run again
  pfn_s2_30f_s3)      f="--train 30 --seed 3 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --test 38" ;;
  pfn_s2_30f_s4)      f="--train 30 --seed 4 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --test 38" ;;
  pfn_s2_30f_s1lap)   f="--train 30 --seed 1 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --test 38" ;;
  pfn_s2_30f_c20_s1)  f="--train 30 --seed 1 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 20 --min-frac 0 --test 38" ;;
  pfn_s2_30f_c20_s2)  f="--train 30 --seed 2 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 20 --min-frac 0 --test 38" ;;
  pfn_s2_30f_c20_s3)  f="--train 30 --seed 3 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 20 --min-frac 0 --test 38" ;;
  pfn_s2_10f_s11)     f="--train 10 --seed 11 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --test 38" ;;
  pfn_s2_10f_s12)     f="--train 10 --seed 12 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --test 38" ;;
  pfn_s2_10f_s13)     f="--train 10 --seed 13 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --test 38" ;;
  # Colab, which has one test file; predict.py scores these properly afterwards on the laptop
  pfn_s2_30f_s1)      f="--train 30 --seed 1 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --test 1" ;;
  pfn_s2_30f_s2)      f="--train 30 --seed 2 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --test 1" ;;
  pfn_s2_90f_s0)      f="--train 90 --seed 0 --batch 256 --val-files --patience 10 --max-jets 270000000 --max-const 80 --min-frac 0 --test 1" ;;
  *) echo "unknown tag '${1:-}'. Known: pfn_s2_{3f,10f,30f,30f_noE,30f_c20,30f_f002}_s0, pfn_s2_30f_s{1,2}, pfn_s2_90f_s0, follow-up pfn_s2_30f_{s3,s4,s1lap,c20_s1,c20_s2,c20_s3}, pfn_s2_10f_s{11,12,13}" >&2; exit 2 ;;
esac

cd "$(dirname "$0")/.."
mkdir -p "$DATA_DIR/logs"
$PY -u src/train.py pfn $f --tag "$1" 2>&1 | tee -a "$DATA_DIR/logs/$1.log"
