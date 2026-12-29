#!/bin/bash
# 오려내기를 4개로 나눠 동시에: bash src/tools/art/build.sh unit|mob [id ...]
T=/c/Users/USER/anaconda3/envs/triposr/python.exe; what=$1; shift; ids=("$@")
export PYTHONPATH=src/tools/art PYTHONUTF8=1 OMP_NUM_THREADS=2
[ ${#ids[@]} = 0 ] && ids=($($T -c "from roster import *;print(*(UNITS if '$what'=='unit' else [*MOBS,*('boss%d'%i for i in range(10))]))" | tr -d '\r'))
for k in 0 1 2 3; do g=(); for i in "${!ids[@]}"; do ((i % 4 == k)) && g+=("${ids[i]}"); done
  [ ${#g[@]} -gt 0 ] && $T src/tools/art/build.py $what "${g[@]}" & done; wait
$T src/tools/art/build.py meta
