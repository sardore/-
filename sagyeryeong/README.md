# 사계령

고개 하나를 넘는 동안 하루가 가고 사계절이 지나는 3D 검술 액션. 봄 아침 벚꽃 골짜기에서 출발해 여름 숲, 가을 억새밭, 겨울 달밤을 지나 산마루에서 해돋이를 본다. 계절마다 길을 막는 우두머리가 하나씩 있고, 이기면 문이 열린다.

![사계령](preview.jpg)

## 조작

| | PC | 모바일 |
|---|---|---|
| 걷기 · 달리기 | WASD · Shift | 왼쪽 스틱 |
| 베기 (3연속) | 왼쪽 클릭 · J | 베기 |
| 세게 베기 (누르고 있으면 모음) | Q · K | 세게 |
| 막기 · 쳐내기 | 오른쪽 클릭 · L | 막기 |
| 구르기 | Space | 구르기 |
| 검기 | R | 검기 |
| 약 | F | 약 |
| 겨누기 | Tab | 자동 |
| 정자에서 쉬기 | E | 화면의 글자를 누름 |

게임패드도 된다.

- 맞기 직전에 막으면 쳐낸다. 쳐내면 상대 자세(노란 줄)가 크게 무너지고, 날아온 단검은 던진 사람에게 돌아간다.
- 칼에 붉은 빛이 돌면 막을 수 없다. 굴러서 피한다.
- 자세가 다 무너져 붉은 점이 뜬 적을 베면 한 번에 끝낸다. 우두머리는 큰 피해를 입는다.
- 검기는 우두머리를 이길 때마다 한 줄기, 두 줄기, 온 둘레로 커진다.
- 쓰러지면 마지막으로 이긴 자리에서 다시 시작한다.

## 만들기

`npm install` 뒤 `npm run build`를 하면 `index.html` 하나로 묶인다. 주소 끝에 `#q=high`, `#q=mid`, `#q=low`를 붙이면 그래픽 단계를 고를 수 있다.

- `src/terrain.js` 길과 산의 높이, `src/env.js` 해와 하늘과 안개, `src/world.js` 풀·나무·물, `src/props.js` 문·정자·석등
- `src/chars.js` 인물과 옷자락, `src/fight.js` 칼싸움과 적, `src/fx.js` 꽃잎과 칼 궤적, `src/audio.js` 소리(전부 즉석에서 합성)
- `src/main.js` 진행과 카메라와 조작

`assets.mjs`는 아래 원본 꾸러미에서 `out/*.glb`를 뽑을 때 쓴 것이라 다시 만들 때만 필요하다.

## 출처

- 나무·꽃 모형: Quaternius, Stylized Nature MegaKit (CC0)
- 인물과 동작: Quaternius, Universal Base Characters · Universal Animation Library 1, 2 (CC0)
- 글꼴: 고운바탕, 동해독도 (SIL Open Font License)
- three.js, meshoptimizer (MIT)

지형, 풀과 억새, 하늘, 물, 건물, 갓과 탈과 무기, 옷, 소리는 직접 만들었다.
