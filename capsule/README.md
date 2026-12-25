# 캡슐 키친

`index.html` 하나로 돌아가요. 고칠 때는 `src/`를 고치고 다시 합쳐요.

```
pip install fonttools brotli
python3 build.py        # src/ → index.html (글꼴은 처음 한 번 받아요)
```

| 파일 | 하는 일 |
|---|---|
| `src/data.js` | 재료, 레시피, 손님, 사건, 개조, 임대료. 조건은 전부 `{when, v}` 한 가지 꼴이에요 |
| `src/rules.js` | 점수, 돈, 뽑기, 하루의 시작과 끝. 화면과 떨어져 있어서 따로 시험할 수 있어요 |
| `src/art_food.js` `src/art_folk.js` | 재료와 손님 그림 (SVG) |
| `src/scene.js` | 창밖 항구 마을과 가게 (캔버스, 시간 0 아침 ~ 3 밤) |
| `src/cook.js` | 조리 도구, 조리 무대, 완성 요리 그림 |
| `src/machine.js` `src/sound.js` | 캡슐 기계, 소리 |
| `src/ui.js` `src/style.css` | 화면과 진행 |

## 테스트

```
node test/sim.mjs plan 60           # 난이도: rand, novice, rec, plan, vet
npm i playwright && npx playwright install chromium
node test/play.mjs 390 844 phone    # 진짜 버튼으로 10일을 끝까지
node test/edge.mjs                  # 폐업, 이어하기, 재료 바닥, 예전 기록
```

이길 확률은 `rand` 0%, `novice` 2~5%, `rec`(한 손님만 보고 고르기) 45% 안팎, `plan`(셋을 보고 나누기) 100%에 맞췄어요. 임대료를 고치면 다시 재 보세요.

글꼴은 Do Hyeon과 IBM Plex Sans KR에서 쓰는 글자만 남긴 거예요 (SIL OFL 1.1, `fonts/`).
