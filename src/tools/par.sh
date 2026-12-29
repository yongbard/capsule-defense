# 방법 6개를 프로세스 6개로 나눠 돌린다: bash src/tools/par.sh 판수 [난이도]
for s in bow cannon magic gamble mixed novice; do npm run -s sim -- "$1" "$s" "${2:-1}" | tail -1 & done; wait
