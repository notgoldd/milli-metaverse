#!/bin/bash
# 밀리의 서재 학습만화 동창회 메타버스 - 개발 서버 실행 (더블클릭)
cd "$(dirname "$0")"
export PATH="$PWD/.tools/node/bin:$PATH"
if [ ! -d node_modules ]; then
  echo "처음 실행: 라이브러리를 설치합니다..."
  npm install
fi
echo ""
echo "  🎒 밀리초등학교 등교 준비 중... 잠시 후 브라우저가 열립니다."
echo "  주소: http://127.0.0.1:5173"
echo "  종료하려면 이 창에서 Ctrl + C"
echo ""
(sleep 2 && open "http://127.0.0.1:5173") &
npm run dev
