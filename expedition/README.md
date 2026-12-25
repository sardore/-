# 깊은 성채

최대 4명이 함께하는 도트 2D 격자 실시간 협동 로그라이크. 빌드 없이 정적 파일로 돌아간다.

- 층마다 건물 한 채를 새로 설계한다. 현관 → 대회랑 → 왕좌의 방, 양옆 별관에는 용도가 있는 방(연회장, 감옥, 서고 …)이 벽을 맞댄다. `js/dungeon.js`
- 열쇠를 찾아 왕좌의 방을 열고, 성주를 쓰러뜨리고, 세 층을 내려가면 이긴다. 금 간 벽 뒤에는 숨은 금고가 있다.
- 쓰러지면 동료가 옆에서 4초 버텨야 살아난다. 못 살리고 내려가면 그 캐릭터는 끝이고 새 캐릭터로 합류한다. 모두 쓰러지면 끝.
- 온라인은 `cp32-online-relay` 를 그대로 쓴다. 주소는 `js/net.js` 의 `DEFAULT_RELAY` 한 줄. 방장이 적·문·상자·아이템을 정하고, 내 이동과 맞았는지는 내 기기에서 정한다.
- 방장이 나가면 그 판은 끝난다(방장 교체 없음).

검사: `npm test` · 로컬 실행: `python3 -m http.server`

그림: [Ninja Adventure Asset Pack](https://pixel-boy.itch.io/ninja-adventure-asset-pack) (Pixel-Boy, AAA. CC0). 16도트 그림을 `tools/atlas.py` 로 한 장에 모았다. 침대만 직접 찍었다.
글꼴: Galmuri11 (OFL, `fonts/OFL.txt`), 한글 2350자만 남긴 것.
