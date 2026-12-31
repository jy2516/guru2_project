# 이사 후보 동네 비교

서울 행정동 가운데 이사 후보 2~3곳을 골라 전월세, 점포 수, 역까지 거리 등을 나란히 비교하는 시연용 웹사이트입니다. 설치 없이 `index.html`을 브라우저에서 열면 동작합니다.

## 파일

| 위치 | 내용 |
|---|---|
| `index.html`, `style.css` | 화면 틀과 모양 |
| `data/dongs.js` | 동네별 수치 |
| `data/map.js`, `data/stations.js` | 구와 동의 경계, 역 위치 |
| `data/quiz.js`, `data/checklist.js`, `data/links.js` | 타입 테스트 문항, 체크리스트, 외부 링크 |
| `js/items.js` | 비교 항목의 이름, 단위, 출처, 기준 시점 |
| `js/start.js`, `js/map.js` | 조건 고르기, 지도 |
| `js/compare.js`, `js/change.js`, `js/result.js` | 비교, 변화, 1순위 결과 |
| `js/type.js`, `js/check.js` | 타입 테스트, 체크리스트 |
| `js/common.js`, `js/sign.js`, `js/main.js` | 공통 함수, 표지판 그림, 화면 전환 |

## 고치는 방법

- 수치 갱신: `data/dongs.js`를 새 값으로 바꾸고 `js/items.js`의 `date`를 고칩니다.
- 비교 항목 추가: `data/dongs.js`의 각 동에 값을 넣고 `js/items.js`의 `ITEMS`에 같은 이름으로 항목을 추가합니다.
- `lease`의 네 숫자는 거래 수, 보증금 중간값, 월세 중간값(만 원), 2026년 3분기 값인지(1) 최근 4개 분기 값인지(0)입니다. 순서는 전체, 20㎡ 이하, 20~40㎡, 40~60㎡, 60㎡ 초과입니다.

수치는 공공데이터를 내려받아 계산한 값이며 자동으로 갱신되지 않습니다. 출처와 기준 시점은 화면에 적었습니다. 글꼴 Pretendard의 사용 조건은 `fonts/LICENSE.txt`에 있습니다.
