# 수학실험실 v3 버튼 전수 실측 감사 리포트

- **목적**: 각 웨이브 착수 전 브라우저 에이전트로 모든 앱을 직접 열고 버튼을 하나하나 눌러 콘솔 에러·먹통 버튼·레이아웃·다크모드·통합 시 보존할 고유 기능을 실측 기록한다.
- **등급 기준**:
  - `A`: 정상 동작 · 디자인/기능 양호 (소폭 정비)
  - `B`: 동작은 하나 구형 디자인/가이드/QR/CDN 제거 필요
  - `C`: 일부 버튼 오작동·레이아웃 깨짐·논리 버그·심각한 겹침
  - `D`: 실행 불가·치명적 콘솔 에러·핵심 기능 누락

## Wave 1 실측 감사 (14개 앱 + `remote.html`) — **완료 (2026-12-26)**
| 앱 ID | 제목 | 유형 | 콘솔 에러 | 버튼 실측 결과 및 주요 결함 | 등급 | 권장 QR / 통합 시 보존할 고유 기능 |
|---|---|---|---|---|---|---|
| `scatter-r-guesser` | 산점도 상관계수 추측기 | game | 0건 | 전 버튼 정상. `🔄` 초기화가 `▶` 자동재생을 멈추지 않음, 모달 `Escape` 닫기 미지원, `한 화면 맞춤 ON` 시 포인터 오프셋 주의 | **A** | `slider` (보조 `choice`) |
| `boxplot-mismatch` | 상자수염 그림 미스매치 | game | 0건 | 전 버튼 정상. 세로 스크롤 과다(1000px+)로 하단 버튼 잘림, `게임방법` 모달 높이 초과로 제목·`확인` 잘림 | **B** | `grid-pad` (보조 `choice`) |
| `confidence-interval-fishing` | 모평균 신뢰구간 낚시 | game | 0건 | **개편 완료**: 2열 무스크롤(`1280×800` Fit ON/OFF 겹침 0·모바일 0), `90%→초기화→95%` 동기화, `n` 슬라이더 `▶` 자동재생, 100구간 바코드 차트, KaTeX 모달(`Escape`), QR 허브 v2(`ML-5705`) 정상 | **A (완료)** | `slider` (연동 완료) |
| `trig-dj` | 삼각함수 DJ | concept | 0건 | 4슬라이더·`▶` 정상. `tan` 점근선 수직 연결선 오류, 기본값 `--0.04)` 이중 마이너스 표기, `x/-x` 셀렉트 공백 과다, 세로 스크롤 | **B** | `slider` (1:1 좌표평면 전환) |
| `monty-hall` | 몬티홀 딜레마 | application | 0건 | **통합 개편 완료**: 3D 여닫이 문·자유 실험(`+100/+1,000회`)·1인 쇼·2인 팀 대결·누적 승률 비교·KaTeX 모달(`Escape`)·QR 허브 v2(`choice`) | **A (완료)** | `choice` (연동 완료) |
| `monty-hall-show` | 몬티홀 딜레마 쇼 | game | 0건 | **`monty-hall`로 완전 통합** (구 URL 별칭 자동 연결 확인) | **통합됨** | `monty-hall` 흡수 |
| `loan-simulator` | 대출 상환 시뮬레이터 | application | 0건 | **`finance-math`로 완전 통합** (구 URL 별칭 자동 연결·대출 QR 투표 연동 확인) | **통합됨** | `finance-math` 흡수 |
| `polynomial-anatomy` | 다항함수 해부학 | concept | 0건 | **통합 개편 완료**: 상하 연동 `f(x)/f'(x)` + `x₀` `▶` 자동재생 + 3·4차 6모드(`2:1`, `3:1`, `1:√2`) + 개형 이론/퀴즈 + 탐구 문제 4선 + KaTeX 모달(`Escape`) + `hideRanking: true` + QR 허브 v2(`slider`) | **A (완료)** | `slider` (연동 완료) |
| `cubic-anatomy-2` | 다항함수 해부학 2 | concept | 0건 | **`polynomial-anatomy`로 완전 통합** (구 URL 별칭 자동 연결 확인) | **통합됨** | `polynomial-anatomy` 흡수 |
| `tax-electricity-functions` | 생활 속 함수 | application | 0건 | 탭·슬라이더·다자녀 할인 정상. 개념 가이드 모달 **흰 배경 노란 글씨 대비 불량**, Chart.js 범례 흐림 | **B** | `slider` (무스크롤 2열 전환) |
| `liar-village` | 거짓말쟁이 마을 추리 | game | 0건 | **개편 완료**: 내장 12문항+랜덤 60문항 전수 유일해(`uniqueCount===1`) 수학 검증 통과, 항진 자기언급 제거, `참말/거짓말` 진리 검증 해설, 고정 높이 배너, `🎲 랜덤 문제`, KaTeX 모달(`Escape`), QR 허브 v2(`ML-5705`) 정상 | **A (완료)** | `choice` (연동 완료) |
| `tractor-shengji` | 升级 (Sheng Ji) • 拖拉机 | game | 0건 | 4인 트릭 진행·카운팅·새 게임 정상. 트릭1 첫 패 전 `힌트` 무반응, 손패 정렬 기준 변경(문양→숫자), 중·영·한 혼재 제목 | **B** | `choice` (**유지 + 한국어 신규 카드게임 별도 추가**) |
| `kakuro` | 가쿠로 (Kakuro) | game | 0건 | 다크 테마, **쉬움·보통에 비표준 1칸 런(`\1`, `\3`) 존재**, 칸 선택 시 런 진행 카드가 키패드를 800px 아래로 밀어냄 | **B** | `keypad` (라이트 톤·무스크롤) |
| `bridges` | 다리 놓기 (Bridges) | game | 0건 | 다크 테마, **`도전` 탭 선택 시 활성 녹색 알약이 `보통`에 고정**, **라운드 변경 후 퀴즈 정답 배너 잔존**, 섬 격자 좌측 치우침 | **B** | `grid-pad` + `keypad` |
| `remote.html` | 범용 QR 리모컨 허브 v2 | infra | 0건 | **PASS** (HTTP 200, 콘솔 에러 0건, 입장 폼·방 코드·별명·역할·개인정보 안내 정상 렌더) | **PASS** | 6종 공용 아키타입 대기 준비 완료 |

### Wave 1 요약 통계
- **실측 완료**: 14개 앱 + `remote.html` (총 15건) — **콘솔 에러 0건 (15/15)**
- **등급 분포**: `A` 3건 / `B` 9건 / `C` 2건 / `D` 0건
- **최우선 수정 대상(Wave 1 개편 1차)**:
  1. **논리/UI 버그 `C`등급 2종**: `confidence-interval-fishing`, `liar-village`
  2. **중복 통합 3쌍**: `monty-hall` + `monty-hall-show` (3D 문 열기 + QR), `loan-simulator` → `finance-math`, `polynomial-anatomy` + `cubic-anatomy-2` (1:1 좌표평면 + QR)
  3. **초소형·구형 차트·다크 테마 정비**: `scatter-r-guesser`, `boxplot-mismatch`, `trig-dj`, `tax-electricity-functions`, `kakuro`, `bridges`, `tractor-shengji` (+ 신규 한국어 수학 카드게임)

### Wave 1 Batch 3 Gen-3.5 완료 (2026-12-26)
| 앱 ID | 앱 이름 | 상태 | 콘솔 에러 | 핵심 개선 및 검증 결과 | QR 허브 v2 |
| --- | --- | --- | --- | --- | --- |
| `trig-dj` | 삼각함수 DJ | **Gen-3.5 완료** | 0건 | Chart.js→HiDPI Canvas, `tan` 점근선 단절·점선 표시, `--` 이중 마이너스 해소, 6종 각 변환 칩, 1:1 축척, KaTeX 모달(`Escape`), 모바일 헤더 줄바꿈, `hideRanking: true`, Fit OFF/ON 무스크롤 PASS | `slider` |
| `tax-electricity-functions` | 생활 속 함수 | **Gen-3.5 완료** | 0건 | Chart.js→HiDPI 구간별 일차함수 Canvas, 소득세(연속)/전기요금(불연속)+다자녀 30% 할인(상한 16,000원, `800kWh`: `183,045→167,045원`), 고대비 KaTeX 모달(`Escape`), `hideRanking: true`, Fit OFF/ON 무스크롤 PASS | `slider` |
| `scatter-r-guesser` | 산점도 상관계수 추측기 | **Gen-3.5 완료** | 0건 | 시작 정답 사전 노출 제거(`0.00`), `🔄` 클릭 시 `▶` 자동재생 정지 연동, 중복 홈·명예의 전당 제거, 회귀선 힌트·오차 바·도전 타이머·KaTeX 슬라이드(`Escape`), Fit OFF/ON 무스크롤 PASS | `slider` |
| `boxplot-mismatch` | 상자수염 그림 미스매치 | **Gen-3.5 완료** | 0건 | 공통 x축 비교·이상치 생성 보장, `도전(5쌍)` Fit OFF/ON 무스크롤 PASS, 5수 요약 피드백·힌트, 2줄 KaTeX 원리 모달(`Escape`), 중복 크롬 제거, QR 모달(`ML-5705`) 실측 PASS | `choice` |

### Wave 1 Batch 4 Gen-3.5 완료 (2026-12-26) — **Wave 1 전체 완료 (14/14 + 신규 1종)**
| 앱 ID | 앱 이름 | 상태 | 콘솔 에러 | 핵심 개선 및 검증 결과 | QR 허브 v2 |
| --- | --- | --- | --- | --- | --- |
| `kakuro` | 가쿠로 | **Gen-3.5 완료** | 0건 | 라이트 테마 전환, **1칸 런 0건(6개 시드 전수 검증)**, 2열 고정 런 패널(키패드 밀림 제거), 메모 모드, KaTeX 모달(`Escape`), Fit OFF/ON 무스크롤 PASS, 모바일 `7×7` `--kk-cs: 40px` 보정 | `keypad` |
| `bridges` | 다리 놓기 | **Gen-3.5 완료** | 0건 | 라이트 테마 전환, **`도전` 탭 활성 알약 고정 해소**, **라운드 전환 시 퀴즈 입력/배너 완전 초기화**, SVG 정중앙 대칭 배치, KaTeX 악수 보조정리 모달(`Escape`), Fit OFF/ON 무스크롤·모바일 PASS | `keypad` |
| `tractor-shengji` | 승급 트랙터 카드 | **Gen-3.5 완료** | 0건 | 중국 전통 4인 2:2(`升级`) 유지 + 한국어 제목 정비, **트릭 1 첫 패 전 힌트 강조 및 손패 정렬 변형 버그 수정**, 2×13 컴팩트 손패, 중복 홈/랭킹 제거, Fit OFF/ON 무스크롤·모바일 PASS | `choice` |
| `math-card-duel` | 정수 수식 카드 대전 | **신규 추가 완료** | 0건 | 한국어 수학 전략 카드게임(1인 vs AI / 2인 대결, 5라운드, 목표 수 거리 `\|V-T\|`, 특수 카드 `\|결과\|`·`×(-1)`), KaTeX 모달(`Escape`), QR 모달 실측 PASS, Fit OFF/ON 무스크롤·모바일 PASS | `choice` |

---

## Wave 2 실측 감사 (10개 앱) — **완료 (2026-12-26)**
| 앱 ID | 제목 | 유형 | 콘솔 에러 | 버튼 실측 결과 및 주요 결함 | 등급 | 권장 QR / 3D 고도화 포인트 |
|---|---|---|---|---|---|---|
| `lotto-simulator` | 인생 역전 로또 시뮬레이터 | application | 0건 | 전 버튼·3슬라이더·`▶` 정상. 누적 차트 y축 라벨 중복 반올림(`100만원, 100만원, 99만원, 99만원`), Fit OFF/ON 세로 스크롤 | **B** | `slider` · 3D 회전 로또 추첨기 |
| `lotto-network` | 로또 숫자 관계망 분석기 | application | 0건 | 전 버튼·2슬라이더·물리 토글 정상. 기본값(`30회`/`최소 5회`)에서 **초기 엣지 0개**, Fit OFF/ON 세로 스크롤 | **B** | `grid-pad`/`slider` · 3D 구형 네트워크 |
| `random-walk-stock` | 랜덤 워크 주식 시장 | application | 0건 | 전 버튼·3탭·KaTeX 정상. 다크 `#0f172a` 캔버스 차트, Fit ON 시 **차트 비율 찌그러짐·세로 스크롤** | **B** | `choice`/`duel-buzzer` · 3D 몬테카를로 리본 |
| `stats-concept-lab` | 통계 개념 탐구실 | concept | 0건 | 5탭·슬라이더·신뢰구간 100개 정상. `사용 방법` 모달 `Escape`/배경 닫기 미지원, Fit OFF/ON 세로 스크롤 | **A** | `slider`/`crowd-poll` · 3D 이변량 정규분포 |
| `bayes-bag-detective` | 베이즈 정리와 조건부 확률 | concept | 0건 | 전 탭·주머니 확인 정상. 온보딩 슬라이드 1~3 **닫기/X 버튼 및 `Escape` 부재**, Tab 1 KaTeX 분수 세로 겹침, Fit ON 하단 잘림 | **B** | `choice`+`keypad` · 3D 반투명 구슬 주머니 |
| `data-center-spy` | 이상치 검출과 대푯값 탐구 | concept | 0건 | 전 버튼 정상. Tab 2 퀴즈 문자열 완전 일치(`'30'`) 비교, 레거시 `@import` KaTeX 0.16.8·Google Fonts 제거 필요, Fit OFF 스크롤 | **A** | `choice`+`keypad` · 3D 평균-중앙값 시소 |
| `birthday-paradox` | 생일 패러독스 방 탈출 | game | 0건 | 전 버튼 정상. `Escape` 닫기 미지원, **`명예의 전당 미사용` 배너와 최종 방 CTA 불일치**, 힌트 페널티(70점 상한), Fit OFF 스크롤 | **A** | `slider` · 3D 생일 일치 아크 |
| `large-numbers-betting` | 대수의 법칙 베팅 챌린지 | game | 0건 | 다크 테마, **중복 하단 명예의 전당 노출**, **`1000회 45~55%` 배당 `1.0배`(순이익 0)**, **`parseFloat(maxVal) \|\| 100` 버그**, Fit ON 하단 잘림 | **B** | `slider`/`keypad` · 3D 몬테카를로 타워 |
| `markov-weather-chain` | 마르코프 날씨 체인 도박 | game | 0건 | **중복 하단 명예의 전당 노출**, **`1P~9P` 소프트락**(최소 10P 필요·0P만 종료), 힌트 SVG `1일 후` 라벨 겹침 | **B** | `choice` · 3D 날씨 상태 섬 |
| `z-score-survival` | 정규분포 z점수 서바이벌 | game | 0건 | 전 버튼 정상. `z표 보기` 펼침 시 Fit ON에서 `대피!` 버튼 하단 밀림, `다시하기` 시 `도전` 모드 유지 | **A** | `keypad`+`choice` · 3D 정규분포 지형 |

### Wave 2 요약 통계 및 개편 순서
- **실측 완료**: 10개 앱 — **콘솔 에러 0건 (10/10)**, 모바일 `390×844` 가로 넘침 `0건`
- **등급 분포**: `A` 4건 / `B` 6건 / `C` 0건 / `D` 0건
- **개편 배치**:
  1. **Wave 2 Batch 1 (핵심 버그·다크 테마 우선 3종)**: `large-numbers-betting`, `markov-weather-chain`, `bayes-bag-detective`
  2. **Wave 2 Batch 2 (실생활 응용 3종)**: `lotto-simulator`, `lotto-network`, `random-walk-stock`
  3. **Wave 2 Batch 3 (통계 개념·게임 4종 마무리)**: `stats-concept-lab`, `data-center-spy`, `birthday-paradox`, `z-score-survival`

### 명예의 전당 ID 격리 · 사용자 피드백 정비 · Wave 2 Batch 1 완료 (2026-12-27)
| 앱 ID | 앱 이름 | 상태 | 콘솔 에러 | 핵심 개선 및 실측 검증 결과 | QR 허브 v2 |
| --- | --- | --- | --- | --- | --- |
| `app-bridge.js` | 공통 랭킹 ID 격리 | **수정 완료** | 0건 | `resolveSafeId()`로 한글 제목/빈 ID/`general` 유입 시 현재 앱 ASCII ID로 강제 치환(`?v=3.7`) + Batch 3/4 6개 게임 `APP_ID`·`setRunnerScore` 통일 | 공통 |
| `math-card-duel` | 정수 수식 카드 대전 | **보강 완료** | 0건 | 전용 랭킹 격리(`has525=false`), `-9~+9`(19장) 중 **동일 5장 공정 배분**, 상세 4항목 `📖 게임 방법 · 원리` 모달(`Escape`), 중복 `새 대결` 버튼 제거, Fit OFF/ON 무스크롤·모바일 PASS | `choice` |
| `birthday-paradox` | 생일 패러독스 방 탈출 | **전면 재기획 완료** | 0건 | 푸시-유어-럭 파티 게임(1인 탈출 5R / 2인 치킨게임), 원형 파티 방·거미줄·충돌 스파크, **`○월 ○일` 한국어 표기**, **100% KaTeX 직접 렌더**, `1,000회 분포` 모달(`Escape`), Fit OFF/ON 무스크롤·모바일 PASS | `choice` |
| `large-numbers-betting` | 대수의 법칙 베팅 챌린지 | **Gen-3.5 완료** | 0건 | 라이트 테마, 중복 랭킹 제거, `1000회 45~55%` 배당 **`1.29배`**(순이익 보장), `0` 입력 버그 해소, Fit OFF/ON 무스크롤·모바일 PASS | `slider` |
| `markov-weather-chain` | 마르코프 날씨 체인 도박 | **Gen-3.5 완료** | 0건 | 라이트 테마, 중복 랭킹 제거, `1~9P` 소프트락 해소, 확률 트리 SVG 라벨 겹침 0건, 장기 수렴 모달(`Escape`), Fit OFF/ON 무스크롤·모바일 PASS | `choice` |
| `bayes-bag-detective` | 베이즈 정리와 조건부 확률 | **Gen-3.5 완료** | 0건 | 외부 CDN 0건, `hideRanking: true`, 슬라이드 1~4 상단 `✕`/`Escape` 닫기, Tab 1 KaTeX 분수 행 분리(겹침 0건), Fit OFF/ON 무스크롤·모바일 PASS | `choice` |

### Wave 2 Batch 2 실생활 응용 3종 완료 (2026-12-27)
| 앱 ID | 앱 이름 | 상태 | 콘솔 에러 | 핵심 개선 및 실측 검증 결과 | QR 허브 v2 |
| --- | --- | --- | --- | --- | --- |
| `lotto-simulator` | 인생 역전 로또 시뮬레이터 | **Gen-3.5 완료** | 0건 | 순수 Canvas 3D 음영 회전 추첨 드럼 + 최근 6+보너스 볼, 범위 적응형 y축(`3.7만원`~`111.8만원`, 중복 0), `+1,000장 즉시`, `hideRanking: true`, KaTeX 원리 모달(`Escape`), Fit OFF/ON 무스크롤·모바일 PASS | `slider` |
| `lotto-network` | 로또 숫자 관계망 분석기 | **Gen-3.5 완료** | 0건 | 기본 `150회/최소 3회`로 **초기 연결 `395개`**, stray `<br>`·내부 홈 버튼 제거, **2D 그래프/3D 구형 회전 뷰 토글**, 노드 클릭 하이라이트, TOP 8·9×5 번호판, `hideRanking: true`, KaTeX 모달(`Escape`), Fit OFF/ON 무스크롤·모바일 PASS | `slider` |
| `random-walk-stock` | 랜덤 워크 주식 시장 | **Gen-3.5 완료** | 0건 | 외부 Google Fonts·KaTeX CDN 0건, 라이트 HiDPI Canvas(`ResizeObserver`, Fit ON 비율 정상), 매수/매도 마커·B&H 비교·`+1틱`, Tab 2·Tab 3 KaTeX 정상, `hideRanking: true`, Fit OFF/ON 무스크롤(우측 압축 보정 후 재검증 PASS)·모바일 PASS | `choice` |

### Wave 2 Batch 3 통계 개념·게임 3종 완료 (2026-12-27) — **Wave 2 전체 완료 (10/10)**
| 앱 ID | 앱 이름 | 상태 | 콘솔 에러 | 핵심 개선 및 실측 검증 결과 | QR 허브 v2 |
| --- | --- | --- | --- | --- | --- |
| `stats-concept-lab` | 통계 개념 탐구실 | **Gen-3.5 완료** | 0건 | 5탭 HiDPI Canvas(`ResizeObserver`), `np/nq` 배지, `1,000개` 표본평균/`5,000회` n−1/`100개` 신뢰구간, 정리 노트 모달, `hideRanking: true`, KaTeX 모달(`Escape`), Fit OFF/ON 무스크롤·모바일 PASS | `slider` |
| `data-center-spy` | 이상치 검출과 대푯값 탐구 | **Gen-3.5 완료** | 0건 | 외부 Google Fonts·KaTeX CDN 0건, 평균-중앙값 시소 수직선, 이상치 검거 전후 `Δx̄`/`Δm` KaTeX, 수치 허용 퀴즈(`" 30.0 "` PASS), 4슬라이드(`✕`/`Escape`), `hideRanking: true`, Fit OFF/ON 무스크롤·모바일 PASS | `choice` |
| `z-score-survival` | 정규분포 z점수 서바이벌 | **Gen-3.5 완료** | 0건 | 중복 홈/랭킹 제거 + `setRunnerScore`/`showRankingModal(APP_ID)` 격리, **고정 높이 z표 카드(Fit ON 밀림 0건)**, `도전`+`다시하기` 동기화, KaTeX 모달(`Escape`), Fit OFF/ON 무스크롤·모바일 PASS | `keypad` |

---

## Wave 3 실측 감사 (10개 앱: 3D 기하·공간도형) — **완료 (2026-12-27)**
| 앱 ID | 제목 | 유형 | 콘솔 에러 | 버튼 실측 결과 및 주요 결함 | 등급 | 권장 QR / 3D 고도화 포인트 |
|---|---|---|---|---|---|---|
| `polyhedron-net` | 3D 도형 공작소 | concept | 0건 | 8종 입체·펼침 슬라이더·오일러 지표(`V−E+F=2`) 정상. **다크 캔버스**, Fit OFF/ON 하단 3D 캔버스 잘림, 모바일 버튼 줄바꿈 깨짐 | **B** | `slider` · 밝은 3D 정다면체/준정다면체 전개 |
| `net-master` | 입체 전개도 마스터 | game | 0건 | **다크 테마**. **① OX 질문에 `[T자 과밀 충돌 오류]` 정답 스포일러 노출**, **② `도전` 주사위 면 숫자 중복(`[6,5,1,2,1]`)**, 토스트 겹침, `Escape` 미지원, 외부 URL 3건 | **C** | `choice` · 3D 접히는 전개도 미리보기 |
| `polyhedron-maze` | 다면체 면 타기 미로 | game | 0건 | **다크 테마**. `alert`/`confirm` 사용, Fit ON 세로 스크롤, 모바일 탭 가로 스크롤·토스트 겹침, `Escape` 미지원, 외부 URL 6건(Google 사운드 포함) | **B** | `grid-pad` · 3D 정다면체+2D 전개도 연동 |
| `rubiks-2d` | 2D 루빅스 펼치기 | game | 0건 | **다크 테마**. `alert`/`confirm` 사용, `Escape` 미지원, 모바일 제목 끝 글자 줄바꿈 | **B** | `grid-pad` · 라이트 톤 3×3/4×4 토러스 퍼즐 |
| `similarity-scaler` | 닮음비 크기 조정기 | concept | 0건 | **다크 테마**. **① 직각삼각형 변 라벨 뒤바뀜(`144.2`가 세로변, `80.0`이 빗변)**, **② `"길이 수치 보기"` 초기 라벨 반전**, **③ 모바일 390 심각한 가로 넘침**, `Escape` 미지원 | **C** | `slider` · 3D 닮음비/넓이비($k^2$)/부피비($k^3$) |
| `topology-rings` | 위상 링 풀기 | concept | 0건 | **다크 테마**. 시간 종료 시 중복 내부 랭킹 노출, `Escape` 미지원, 모바일 글자 중간 줄바꿈, 외부 URL 4건 | **B** | `grid-pad`/`choice` · 평면 그래프 교차 수 + 2인 VS |
| `fractal-tree` | 프랙탈 트리 키우기 | concept | 0건 | **다크 테마**. **Fit ON 세로 스크롤·미션 잘림**, **캔버스 테두리 넘침**, **모바일 390 가로 스크롤**, `Escape` 미지원, 숨겨진 홈 버튼 | **C** | `slider` · 라이트 톤 재귀 트리/시어핀스키 |
| `chaos-game-gasket` | 카오스 게임과 프랙탈 구조 | concept | 0건 | **다크 캔버스**. Fit ON 하단 버튼 잘림, 슬라이드 1~3 `✕`/`Escape`/배경 닫기 부재, 외부 중복 KaTeX CDN(`0.16.8`+`0.16.9`) | **B** | `slider` · 카오스 게임(`r`, `N`) + 하우스도르프 차원 |
| `trig-detective` | 삼각비 높이 탐정 | game | 0건 | **다크 테마**. **모바일 Fit OFF 가로 넘침(CASE 카드 잘림)**, `조기 정산` 시 중복 내부 랭킹, `Escape`/배경 닫기 미지원, `다음 사건으로` 3줄 줄바꿈 | **C** | `keypad` · 라이트 톤 시선각 삼각비 측정 씬 |
| `tessellation-tiler` | 테셀레이션 타일러 | game | 0건 | **`힌트 보기` 원시 LaTeX 미렌더(`$ \text{한 내각} = \frac{(n-2)...} $`)**, 중복 내부 `명예의 전당(Top 5)` 사이드바·`다시 시작` 버튼, `Escape` 미지원 | **C** | `choice`/`grid-pad` · 꼭짓점 360° 각 합 스냅 캔버스 |

### Wave 3 요약 통계 및 개편 순서
- **실측 완료**: 10개 앱 — **콘솔 에러 0건 (10/10)**
- **등급 분포**: `A` 0건 / `B` 5건 / `C` 5건 / `D` 0건
- **개편 배치**:
  1. **Wave 3 Batch 1 (논리·미렌더·모바일 넘침 C등급 우선 3종)**: `net-master`, `similarity-scaler`, `tessellation-tiler`
  2. **Wave 3 Batch 2 (C등급 2종 + 핵심 3D 1종)**: `fractal-tree`, `trig-detective`, `polyhedron-net`
  3. **Wave 3 Batch 3 (B등급 4종 마무리)**: `polyhedron-maze`, `rubiks-2d`, `topology-rings`, `chaos-game-gasket`

### Wave 3 Batch 1 C등급 3종 완료 (2026-12-27)
| 앱 ID | 앱 이름 | 상태 | 콘솔 에러 | 핵심 개선 및 실측 검증 결과 | QR 허브 v2 |
| --- | --- | --- | --- | --- | --- |
| `net-master` | 입체 전개도 마스터 | **Gen-3.5 완료** | 0건 | **OX 스포일러 제거**, **주사위 `1~6` 중복 차단(`4,2,3,1,5`)**, 3D 회전 큐브 미리보기, 우측 고정 해설 카드, `11종 사전`·KaTeX 모달(`Escape`), `setRunnerScore`/`showRankingModal(APP_ID)` 격리, Fit OFF/ON 무스크롤·모바일 PASS | `choice` |
| `similarity-scaler` | 닮음비 크기 조정기 | **Gen-3.5 완료** | 0건 | **변 길이 동적 계산(`144.2/120.0/80.0` 정확)**, 초기 버튼 `"길이 수치 숨기기"`, `k/k²/k³` 실시간 스트립, `hideRanking: true`, KaTeX 힌트·모달(`Escape`), Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `slider` |
| `tessellation-tiler` | 테셀레이션 타일러 | **Gen-3.5 완료** | 0건 | **원시 LaTeX 제거(직접 KaTeX·레이아웃 고정)**, 중복 사이드바 랭킹/리셋 제거, 360° 각도기 SVG·게이지, `setRunnerScore`/`showRankingModal(APP_ID)` 격리, KaTeX 모달(`Escape`), Fit OFF/ON 무스크롤·모바일 PASS | `choice` |

### Wave 3 Batch 2 3종 완료 (2026-12-27)
| 앱 ID | 앱 이름 | 상태 | 콘솔 에러 | 핵심 개선 및 실측 검증 결과 | QR 허브 v2 |
| --- | --- | --- | --- | --- | --- |
| `fractal-tree` | 프랙탈 트리 키우기 | **Gen-3.5 완료** | 0건 | 라이트 테마, HiDPI Canvas(`ResizeObserver` 경계 클립), 트리/시어핀스키/자유 샌드박스(4테마), `hideRanking: true`, `분기 규칙 표`·KaTeX 모달(`Escape`), Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `slider` |
| `trig-detective` | 삼각비 높이 탐정 | **Gen-3.5 완료** | 0건 | 라이트 주간 측량 SVG, 중복 하단 랭킹/내부 모달 제거 + `setRunnerScore`/`showRankingModal(APP_ID)` 격리, `삼각비 표` 하이라이트·KaTeX 모달(`Escape`), 단일행 `다음 사건 ▶`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `keypad` |
| `polyhedron-net` | 3D 도형 공작소 | **Gen-3.5 완료** | 0건 | `poly-net-concept` 등록 유지, 8종 입체 힌지 전개 엔진 보존 + **라이트 HiDPI 3D 스튜디오(드래그 회전·자동 펼치기)**, 오일러 지표 스트립·KaTeX 모달(`Escape`), `hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `slider` |

### Wave 3 Batch 3 최종 4종 완료 — Wave 3 10/10 완료 (2026-12-27)
| 앱 ID | 앱 이름 | 상태 | 콘솔 에러 | 핵심 개선 및 실측 검증 결과 | QR 허브 v2 |
| --- | --- | --- | --- | --- | --- |
| `polyhedron-maze` | 다면체 면 타기 미로 | **Gen-3.5 완료** | 0건 | 외부 Google 효과음 URL 제거(Web Audio 합성음), 라이트 HiDPI 3D 정다면체 5종·BFS 도달성 보석 배치, 오일러 퀴즈·KaTeX 모달(`Escape`), `setRunnerScore`/`showRankingModal(APP_ID)` 격리, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `choice` |
| `rubiks-2d` | 2D 루빅스 펼치기 | **Gen-3.5 완료** | 0건 | 라이트 테마, `alert`/`confirm` 제거, `3×3`/`4×4` 토러스 화살표·목표 미니판·힌트/되돌리기·섞기, 군론 KaTeX 모달(`Escape`), `setRunnerScore`/`showRankingModal(APP_ID)` 격리, `summary` 보완, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `choice` |
| `topology-rings` | 위상 링 풀기 | **Gen-3.5 완료** | 0건 | 라이트 테마, `1인`·`2인` 멀티터치 VS 아레나, 평면 그래프 생성·실시간 교차 카운트·얽힌 중심 힌트, 오일러 부등식 KaTeX 모달(`Escape`), 매니페스트 오기 설명(나이트 투어) 교정 & `hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `choice` |
| `chaos-game-gasket` | 카오스 게임과 프랙탈 구조 | **Gen-3.5 완료** | 0건 | 외부 중복 KaTeX CDN 제거, 라이트 HiDPI Canvas 3탭, `⚡ +5,000점` 시에르핀스키 생성, 4슬라이드 모달(`✕`/`Escape`), 차원 퀴즈(`1.585`)·응용 Q1~Q4 KaTeX 토글, `hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `slider` |

---

## Wave 4 실측 감사 결과 (고교 함수·미적분·대수 13개 앱, 2026-12-27)

2-에이전트 병렬 라이브 감사(`http://127.0.0.1:4188/frame/app-runner.html?app=<id>`, 데스크톱 `1280×800` Fit OFF/ON·모바일 `390×844`·1:1 좌표평면·KaTeX·모달 `✕`/`Escape`·버튼 동작)를 완료했습니다.

| 앱 ID | 앱 이름 | 콘솔/네트워크 에러 | 주요 발견 결함 (실측) | 등급 | 권장 QR / 개편 방향 |
| --- | --- | --- | --- | --- | --- |
| `extrema-coaster` | 다항함수의 극대·극소와 롤러코스터 곡률 해부학 | `0` / `0` | **모달 갇힘(`✕`/`닫기`/`Escape` 없음)**, **모바일 `390px` 가로 넘침·탭 6줄 줄바꿈**, **비-1:1 좌표평면**, Fit ON 수직 스크롤, 라벨 겹침(`카트 x0`/`극소`), `hideRanking` 미설정 | **C** | `slider` · 1:1 좌표평면, 모달 `✕`/`Escape`, 모바일 유동 그리드 |
| `asymptote-escape` | 유리함수 점근선 탐구 해부학 | `0` / `0` | **모달 갇힘(`✕`/`닫기`/`Escape` 없음)**, **모바일 `390px` 가로 넘침·탭 5줄 줄바꿈**, **비-1:1 좌표평면**, Fit ON 수직 스크롤, `hideRanking` 미설정 | **C** | `slider` · 1:1 점근선 대칭축, 모달 `✕`/`Escape`, 모바일 유동 그리드 |
| `log-scale-voyage` | 로그 스케일과 상용로그 항해 | `0` / `1` (`Pretendard` 400) | **원시 LaTeX 미렌더(`10^{0}`, `$10^{26}$`, `\dots`)**, 외부 폰트 오류, 다크 캔버스, **모바일 `390px` 가로 넘침**, Fit ON 수직 스크롤, 모달 `✕`/`Escape` 없음, `hideRanking` 미설정 | **C** | `slider` · 외부 CDN 제거, 라이트 톤, 직접 KaTeX·무스크롤 |
| `taylor-series` | 테일러 급수와 다항 근사 해부학 | `0` / `0` | **원시 LaTeX(`$P_N(x)$`)**, **비-1:1 오토스케일**, **모바일 `390px` 가로 넘침**, Fit ON 수직 스크롤, 모달 `✕`/`Escape` 없음, `hideRanking` 미설정 | **B** | `slider` · 격자/눈금 보강, 직접 KaTeX, 무스크롤 |
| `intersection-sniper` | 두 그래프의 교점과 실근 해부학 | `0` / `0` | **원시 LaTeX(`$x$`)**, 오탈자(`연립방정식 방정식`), **비-1:1 좌표평면**, **모바일 `390px` 가로 넘침**, Fit ON 수직 스크롤, 모달 `✕`/`Escape` 없음, `hideRanking` 미설정 | **B** | `slider` · 1:1 좌표평면, 오탈자 수정, 직접 KaTeX |
| `sine-surfing` | 사인파 서핑과 삼각함수의 그래프 | `0` / `1` (`Pretendard` 400) | 외부 폰트 오류, 다크 파도 캔버스, **모바일 `390px` 가로 넘침**, Fit ON 수직 스크롤, 모달 `✕`/`Escape` 없음, `hideRanking` 미설정 | **B** | `slider` · 외부 CDN 제거, 라이트 톤, 무스크롤 |
| `synthetic-division` | 다항식의 조립제법과 인수분해 | `0` / `1` (`Pretendard` 400) | 외부 폰트 오류, 오탈자(`피젯식`→`피제식`), **모바일 `390px` 가로 넘침**, 모달 `✕`/`Escape` 없음, `hideRanking` 미설정 | **B** | `keypad` · 외부 CDN 제거, 반응형 표, 무스크롤 |
| `newton-raphson` | 뉴턴-랩슨 루트 파인더 | `0` / `0` | **비-1:1 좌표평면**, `다음 x ≈` 라벨 겹침, 모달 `✕`/`Escape` 없음, `hideRanking` 미설정 (Fit OFF/ON 무스크롤·모바일 PASS) | **B** | `slider` · 1:1 좌표평면, 라벨 충돌 회피, `Escape` |
| `formula-roots` | 근의 공식 실험실 | `0` / `0` | 부제목에 개발 명세 문구 노출(`슬라이더를 움직이는 동안...`), Fit OFF 수직 스크롤, 불릿 정렬 불균형, `hideRanking` 미설정 | **B** | `keypad` · 교과 문구 정제, Fit OFF/ON 무스크롤 |
| `angle-transform` | 각변환 마법사 | `0` / `0` | 3단계 확장 시 Fit ON 수직 스크롤, Step 2 문구 어색함, `명예의 전당` `Escape` 미지원, `hideRanking` 미설정 (1:1 단위원 양호) | **B** | `choice` · 3단계 높이 고정 무스크롤, `hideRanking: true` |
| `integral-tetris` | 적분 면적 탐구 | `0` / `0` | 2D 전용(3D 후보), **비-1:1 좌표평면**, 원시 `lim_{n→∞}` 텍스트, Fit ON 수직 스크롤, 모달 `✕`/`Escape` 없음, `hideRanking` 미설정 | **B** | `slider` · 라이트 3D 리만 직육면체/아이소메트릭 보강, 직접 KaTeX |
| `function-mbti` | 나와 닮은 함수는 | `0` / `0` | **QR 워드클라우드 정상(`ML-3672`)**, Fit ON+QR 배지 시 배너 2줄 래핑(`95px`), `alert()` 폴백 1건, 모달 `Escape` 미지원, `hideRanking` 미설정 | **B** | `crowd-poll` · **워드클라우드 보존**, 토스트 대체, 배너 높이 대응 |
| `func-limit-continuity` | 함수의 극한·연속·미분 시각화 | `0` / `0` | Fit ON 수직 스크롤(판정 대시보드 하단), 모달 `Escape` 미지원, `hideRanking` 미설정 (**1:1 격자·모바일 양호**) | **A** | `slider` · 2열 압축 무스크롤, `Escape`, `hideRanking: true` |

### Wave 4 요약 통계 및 개편 순서
- **실측 완료**: 13개 앱 — **콘솔 에러 0건 (13/13)**, 외부 폰트 네트워크 오류 3건(`synthetic-division`·`log-scale-voyage`·`sine-surfing`)
- **등급 분포**: `A` 1건 / `B` 9건 / `C` 3건 / `D` 0건
- **공통 결함**: 13/13 개념 앱에 `hideRanking: true` 누락, 12/13 모달 `Escape` 미지원(2종은 `✕`/`닫기`도 없음), 7/13 모바일 iframe 가로 넘침, 6/13 비-1:1 좌표평면
- **개편 배치**:
  1. **Wave 4 Batch 1 (C등급 우선 3종)**: `extrema-coaster`, `asymptote-escape`, `log-scale-voyage`
  2. **Wave 4 Batch 2 (원시 LaTeX·외부 CDN·모바일 넘침 3종)**: `taylor-series`, `intersection-sniper`, `sine-surfing`
  3. **Wave 4 Batch 3 (비-1:1·외부 폰트·문구 정제 3종)**: `synthetic-division`, `newton-raphson`, `formula-roots`
  4. **Wave 4 Batch 4 (핵심 마무리 4종 — 3D 후보 & QR 워드클라우드 보존)**: `angle-transform`, `integral-tetris`, `func-limit-continuity`, `function-mbti`

### Wave 4 Batch 1 C등급 3종 완료 (2026-12-28)
| 앱 ID | 앱 이름 | 상태 | 콘솔/네트워크 에러 | 핵심 개선 및 실측 검증 결과 | QR 허브 v2 |
| --- | --- | --- | --- | --- | --- |
| `extrema-coaster` | 다항함수의 극대·극소와 롤러코스터 곡률 해부학 | **Gen-3.5 완료** | `0` / `0` | 외부 CDN 제거, **1:1 정사각 좌표평면 HiDPI Canvas**, 카트 배지 분리(라벨 겹침 해소), `4차 더블 룹` 코스 동기화, `✕`/`Escape` 3슬라이드, `공식·퀴즈`(`극대` 통과)·Q1 KaTeX, `hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로(외곽 `runner.css` 긴 제목 ellipsis 전역 보정) PASS | `slider` |
| `asymptote-escape` | 유리함수 점근선 탐구 해부학 | **Gen-3.5 완료** | `0` / `0` | 외부 CDN 제거, **1:1 정사각 좌표평면 & 정확한 ±45° 대칭축**, 일반형↔표준형 실시간 대수 변환(`d=k-ab`), Q2 `**` 마크다운 제거, `✕`/`Escape` 3슬라이드, `이론·퀴즈`(`2` 통과), `ResizeObserver` `rAF` 래핑(0 에러), `useCases[0]` `공통수학2` 교정·`hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `slider` |
| `log-scale-voyage` | 로그 스케일과 상용로그 항해 | **Gen-3.5 고도화 완료** | `0` / `0` | **연속 지수 줌 Canvas 2D 엔진(`10⁻¹⁵m`~`10²⁷m`)** + **27종 자체 벡터 일러스트** + 동심원 `10ⁿ m` 눈금, 마우스 휠/핀치/`▶ 자동 항해`, 클릭 비교 카드(`✕`/`Escape`)·기준 고정, 비행 이동 도감(27개), `hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로(하단 3버튼 잘림 해소) PASS | `slider` |

### Wave 4 Batch 2 3종 완료 (2026-12-28)
| 앱 ID | 앱 이름 | 상태 | 콘솔/네트워크 에러 | 핵심 개선 및 실측 검증 결과 | QR 허브 v2 |
| --- | --- | --- | --- | --- | --- |
| `taylor-series` | 테일러 급수와 다항 근사 해부학 | **Gen-3.5 완료** | `0` / `0` | 외부 CDN 제거, **1:1 정사각 격자 HiDPI Canvas**, `ln(1+x)` 일반 중심 `a` 전개 수정, `#ca2-modal` 닫기 버그 수정, 원시 `$P_N(x)$` 제거, `✕`/`닫기`/`Escape` 3슬라이드, `공식·퀴즈`(`2` 통과)·Q1 KaTeX, `hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `slider` |
| `intersection-sniper` | 두 그래프의 교점과 실근 해부학 | **Gen-3.5 완료** | `0` / `0` | 외부 CDN 제거, **1:1 정사각 격자 HiDPI Canvas**, `sin vs 직선` 슬라이더 버그 수정, 오탈자(`연립방정식 방정식`) 및 원시 `$x$`·`$\implies$` 제거, `✕`/`Escape` 3슬라이드, `이론·퀴즈`(`1` 통과)·Q3 KaTeX, `hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `slider` |
| `sine-surfing` | 사인파 서핑과 삼각함수의 그래프 | **Gen-3.5 완료** | `0` / `0` | 외부 폰트 CDN 제거(`Pretendard` 400 오류 해소), **라이트 주간 파도 좌표 캔버스(`π`/`2π`/`3π`, `±1`/`±2`)**, `▶ 서핑 시작`/`⏸ 정지` 서퍼 애니메이션, `✕`/`Escape` 4슬라이드, `공식·퀴즈`(`4` 통과)·Q1 KaTeX, `hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `slider` |

### Wave 4 Batch 3 3종 완료 (2026-12-29)
| 앱 ID | 앱 이름 | 상태 | 콘솔/네트워크 에러 | 핵심 개선 및 실측 검증 결과 | QR 허브 v2 |
| --- | --- | --- | --- | --- | --- |
| `synthetic-division` | 다항식의 조립제법과 인수분해 | **Gen-3.5 완료** | `0` / `0` | 외부 폰트·KaTeX CDN 제거, 오탈자(`피젯식`→`피제식`) 교정, 3행 조립제법 격자표·3×4 키패드·실시간 항등식 KaTeX, 4슬라이드 모달(`✕`/`Escape`), `정리·수식` 퀴즈(`9` 통과)·`탐구 4선` KaTeX 해설, `hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `keypad` |
| `newton-raphson` | 뉴턴-랩슨 루트 파인더 | **Gen-3.5 완료** | `0` / `0` | **1:1 정사각 격자 HiDPI Canvas(`ResizeObserver` `rAF` 래핑)**, 플로팅 `#nr-next-badge` pill 분리(축/점 라벨 겹침 해소), `▶ 다음 턴`·이분법 비교 시연(`[-0.90, -0.45]`), 3슬라이드 모달(`✕`/`Escape`), `hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `slider` |
| `formula-roots` | 근의 공식 실험실 | **Gen-3.5 완료** | `0` / `0` | **`launchId: 'formula-roots-concept'` 보존**, 깨진 CSS(`#2c3e150`)·내부 `대시보드` 버튼·개발자 스펙 문구 제거, 5개 DOM-고정 슬라이더, **1:1 실제 그래프 미리보기 HiDPI Canvas(곡선+실근+y절편)**, 정렬된 근 칩 카드, Durand-Kerner 복소근 근사, Quadratic/Cardano/Ferrari 공식 유도 모달(`✕`/`Escape`, 원시 `$...$` 0건), `summary` 보완·`hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `slider` |

### Wave 4 Batch 4 최종 4종 완료 — **Wave 4 13/13 완료!** (2026-12-29)
| 앱 ID | 앱 이름 | 상태 | 콘솔/네트워크 에러 | 핵심 개선 및 실측 검증 결과 | QR 허브 v2 |
| --- | --- | --- | --- | --- | --- |
| `angle-transform` | 각변환 마법사 | **Gen-3.5 완료** | `0` / `0` | **`launchId: 'concept-angle'` 보존**, 내부 `대시보드` 버튼 제거, 1:1 단위원 HiDPI 캔버스(`ResizeObserver` `rAF`), 고정 높이 3단계 스텝퍼(단계 진행 시 확장·스크롤 없음), `그래프 비교` 겹침 시각화, 어색한 Step 2 문구 교정, `📖 각변환 공식` 모달(`✕`/`Escape`), `summary` 보완·`hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `choice` |
| `integral-tetris` | 적분 면적 탐구 | **Gen-3.5 + 3D 완료** | `0` / `0` | 내부 `홈으로` 버튼 제거, **2D 정밀 평면 + 회전형 3D 입체 기둥(드래그 회전) + 수렴 그래프 3모드 HiDPI 캔버스**, DOM-고정 `n` 슬라이더, 원시 `lim_{n→∞}` → 직접 KaTeX, `📖 개념·사용법` 모달(`✕`/`Escape`), `hideRanking: true`, Fit OFF/ON 무스크롤·모바일 `390px` 0 오버플로 PASS | `slider` |
| `func-limit-continuity` | 함수의 극한·연속·미분 시각화 | **Gen-3.5 완료** | `0` / `0` | 내부 `홈으로` 버튼 제거, **1280×800 3단 압축 레이아웃** 및 판정 배지 문구 축약(잘림 해소), `ResizeObserver` `rAF` 래핑, `#flcGuideModal` 5슬라이드 모달(`✕`/`Escape`, `style.display` 명시 보강), `hideRanking: true`, Fit OFF/ON·모바일 `390px` 0 오버플로 PASS | `slider` |
| `function-mbti` | 나와 닮은 함수는 | **Gen-3.5 완료** | `0` / `0` | **`launchId: 'mbti-concept'` 및 QR 워드클라우드(`crowd` 슬롯) 완전 보존**, `alert()` → 토스트 대체, `mathDesc` 13개 수식 직접 KaTeX(`\\(...\\)`, JS 템플릿 리터럴 무손상), 상단바·결과 카드 압축(Fit ON 무스크롤·모바일 `390px` 0 오버플로), `Escape` 닫기, `summary` 보완·`hideRanking: true` PASS | `crowd-poll` |

### 통합 개편: `extrema-coaster` → `polynomial-anatomy` (2026-12-29, 총 127개 앱)
- `다항함수의 극대·극소와 롤러코스터 곡률 해부학`(`extrema-coaster`)을 `다항함수 해부학`(`polynomial-anatomy`)에 완전 통합하고 `MERGED_ALIASES`에 구 URL 별칭(`app-bridge.js?v=3.9`)을 연결.
- 상하 X축 동기화 캔버스에 **마우스 휠 확대·축소(`8`~`160 px/u`)·드래그 이동·적응형 격자**와 `f(x)`/`f'(x)` 부호 음영/`f''(x)` 점선/극대·극소/변곡점/접선의 방정식/곡률 `κ` 동시 관찰, 비율 관계 6모드 확대·축소, 통합 퀴즈 2종 & 탐구 문제 6선을 구현해 실측 검증 PASS(콘솔/네트워크 에러 0건).

---

## Wave 5 실측 감사 결과 (AI·게임이론·경제수학·탐구 10개 앱, 2026-12-29)

2-에이전트 병렬 라이브 감사(`http://127.0.0.1:4188/frame/app-runner.html?app=<id>&autostart=1`, 데스크톱 `1280×800` Fit OFF/ON·모바일 `390×844`·테마·중복 UI·KaTeX·모달 `✕`/`Escape`·버튼 동작)를 완료했습니다.

| 앱 ID | 앱 이름 | 콘솔/네트워크 에러 | 주요 발견 결함 (실측) | 등급 | 권장 QR / 개편 방향 |
| --- | --- | --- | --- | --- | --- |
| `econ-calc-opt` | 미분과 경제 | `0` / `0` | **깨진 LaTeX 이스케이프(`₩rac{C(q)}{q}`, `♂arepsilon`, `pi''(q)<0`)**, Fit ON 그래프 하단 잘림, 외부 CDN 3건, `hideRanking` 미설정 | **C** | `slider` · 이스케이프 전면 교정, 무스크롤, 외부 CDN 제거 |
| `binary-defense` | 바이너리 디펜스 | `0` / `0` | **다크 테마**, **모바일 2P 심각한 가로 넘침**, 모바일 `게임 중단`/`게임 방법` 1글자 줄바꿈, 1P Fit OFF 키패드 잘림, 모달 `Escape` 미지원, 내부 숨은 랭킹/홈 코드 잔존 | **C** | `keypad` · 라이트 테마, 모바일 2P 세로 스택, 1P 무스크롤, `Escape` |
| `gradient-descent` | 경사하강법 골짜기 탈출 | `0` / `0` | Fit ON 상단 탭 잘림 및 `고도 z` 바·아코디언 겹침, 개념 모달 `✕`/`Escape` 부재, 외부 CDN 2건, `hideRanking` 미설정 | **B** | `slider` · 3D/등고선 라이트 고도화, 모달 `✕`/`Escape`, 무스크롤 |
| `prisoners-dilemma-ai` | 죄수의 딜레마 AI 대전 | `0` / `0` | Fit ON 라운드 누적 시 상단 헤더 잘림, 개념 모달 `✕`/`Escape` 부재, 모바일 탭 단어 중간 줄바꿈, 외부 CDN 3건, `hideRanking` 미설정 | **B** | `choice` · 모달 `✕`/`Escape`, 라운드 로그 내부 스크롤, `keep-all` |
| `matching-pennies` | 동전 맞추기 게임이론 | `0` / `0` | 온보딩 모달 `✕`/`Escape` 부재, 숨은 레거시 nav 마크업 잔존, 외부 CDN 3건, `hideRanking` 미설정 | **B** | `choice` · 모달 `✕`/`Escape`, 레거시 nav 정리, QR 참여 |
| `pigeonhole-fruit` | 비둘기집 원리 | `0` / `0` | **탭3 문제 1·4·5 원시 LaTeX 미렌더(`\lceil 13/12 \rceil`, `S_{min}`, `\lceil 5/2 \rceil`)**, 모달 `Escape` 미지원, 모바일 단어 중간 줄바꿈, 외부 CDN 3건, `hideRanking` 미설정 | **B** | `choice` · 직접 KaTeX, `Escape`, `keep-all` |
| `econ-math-life` | 수와 생활 경제 | `0` / `0` | Fit ON 하단 카드 잘림, 모바일 상태 배지 단어 중간 줄바꿈(`상/대`), `hideRanking` 미설정 | **B** | `slider` · `keep-all`, 카드 압축, `hideRanking: true` |
| `econ-func-market` | 함수와 경제 | `0` / `0` | **탭3 원시 마크다운 `**경계 꼭짓점**` 노출**, Fit ON 하단 그래프 잘림, 외부 CDN 3건, `hideRanking` 미설정 | **B** | `slider` · `<strong>` 교정, 외부 CDN 제거, `hideRanking: true` |
| `dijkstra-delivery` | 다익스트라 택배 배달 | `0` / `0` | 경로 선택 시 하단 버튼(`되돌리기`/`힌트`/`제출`) 잘림, 토스트가 헤더/배지 가림, `게임 방법` 모달 `✕`/`Escape` 부재 및 내부 스크롤 | **B** | `choice` · 토스트 위치 보정, 캔버스 높이 고정, `✕`/`Escape` |
| `econ-seq-finance` | 수열과 금융 | `0` / `0` | Fit ON 카드 1-1 하단 소폭 잘림, 외부 CDN 3건, `hideRanking` 미설정 (KaTeX·모바일 양호) | **A** | `slider` · 외부 CDN 제거, `hideRanking: true`, 카드 압축 |

**공통 실행기(Runner) 발견 사항**: 공용 `🏆 명예의 전당` 모달은 `✕` 버튼은 있으나 `Escape` 키 닫기가 미연결됨 → Wave 5 Batch 1에서 `app-bridge.js` 함께 보완 예정.

### Wave 5 요약 통계 및 개편 순서
- **실측 완료**: 10개 앱 — **콘솔 에러 0건 (10/10)**, **네트워크 에러 0건 (10/10)**
- **등급 분포**: `A` 1건 / `B` 7건 / `C` 2건 / `D` 0건
- **개편 배치**:
  1. **Wave 5 Batch 1 (C등급 2종 + 핵심 3D 1종 + 공용 명예의 전당 Escape)**: `econ-calc-opt`, `binary-defense`, `gradient-descent`
  2. **Wave 5 Batch 2 (경제수학 3종 + 최단경로 1종)**: `econ-math-life`, `econ-func-market`, `econ-seq-finance`, `dijkstra-delivery`
  3. **Wave 5 Batch 3 (게임이론·비둘기집 마무리 3종)**: `prisoners-dilemma-ai`, `matching-pennies`, `pigeonhole-fruit`

### Wave 5 Batch 1 3종 완료 (2026-12-30)
- **검증 환경**: `http://127.0.0.1:4188`, 데스크톱 `1280×800` & 모바일 `390×844` 실측 (**3/3 PASS**, 콘솔·네트워크 오류 0건).
- **`econ-calc-opt`**: 외부 KaTeX CDN 3종 및 내부 `#ecoBtnHome` 제거, Tab 1(`1-1`·`1-2`)·Tab 2·Tab 5 raw `$...$` 및 깨진 이스케이프(`₩rac`/`♂arepsilon`)를 직접 `katex.render`로 교체, 데스크톱 `100vh-14px` 무스크롤·모바일 가로 넘침 0, QR `slider` 어댑터 등록, `hideRanking: true`, 4단계 포스트잇 가이드 추가.
- **`binary-defense`**: Gen-3.5 라이트모드 전면 재구축, 내부 홈/하단 명예의 전당 제거, `setRunnerScore`/`showRankingModal` 연동, 1P/2P 데스크톱 무스크롤 & 모바일 2P 세로 스택 가로 넘침 0, `📖 게임 방법` `Escape` 닫기, QR `keypad` 어댑터 등록, 요약·4단계 가이드 보강.
- **`gradient-descent`**: 외부 KaTeX CDN 제거, `2D 등고선 + 1D 단면` & 드래그 회전 `3D 입체 지형` 탭, `ResizeObserver` `rAF`, 8방향 패드·자동 시연, 4장 `📖 개념·증명 슬라이드` KaTeX 및 `Escape` 닫기, 데스크톱 무스크롤 & 모바일 가로 넘침 0, QR `slider` 어댑터 등록, `hideRanking: true`, 4단계 가이드 갱신.
- **공용 `assets/js/firebase-bridge.js` (`?v=3.9`)**: `showRankingModal`에 `Escape` 키 닫기 및 `closeModal()` 리스너 정리 추가(실측 PASS).

### `asymptote-escape` → `rational-irrational-functions` 통합 완료 (2026-12-30)
- **총 앱 수**: `127` → `126`개 (`games_asymptote_escape.html` 삭제, `MERGED_ALIASES`에 `'asymptote-escape': 'rational-irrational-functions'` 추가, `app-bridge.js?v=4.0`).
- **탐구 중심 통합 (정적 퀴즈·실전문제 제외)**:
  - **Tab 1 (`유리함수`)**: `표준형 ↔ 일반형(a,b,c,d)` 전환 토글(특이점 가드 포함), 3줄 실시간 KaTeX 수식 카드(표준형·일반형·다항식 나눗셈 변형), `렌즈 f=2` 프리셋, 점근선 라벨·`±45° 대칭축` 직각 표시·절편·플로팅 배지, 극한 거동 및 지나지 않는 사분면 판별, 6개 KaTeX 해설 카드.
  - **Tab 2 (`무리함수`)**: 4방향·정의역/치역 영역·절편 표시 및 해설 보강.
  - **Tab 3 (`역함수 대칭`)**: `무리 ↔ 반쪽 이차` / `유리 ↔ 유리 역함수` 서브모드 추가, `f⁻¹(x)=(-dx+b)/(cx-a)` 및 `자기 역함수 (p=q ⇔ a+d=0)` 배지 강조.
  - **Tab 4 (`직선 위치관계`)**: `숨겨진 반쪽 포물선` 점선 및 무연근(빈 빨간 원) 시각 탐구 추가.
  - **원리 모달 & QR**: 6장 KaTeX 모달(`Escape` 닫기), `MathLabRemote` `slider` 어댑터 등록.
- **실검증 (`http://127.0.0.1:4188`)**: `rational-irrational-functions` 및 `asymptote-escape` 별칭 모두 콘솔·네트워크 오류 0건, 데스크톱 `1280×800` 외부 세로 스크롤 0, 모바일 `390×844` 가로 넘침 0 (**PASS**).

### Ready·Set·Go 정책 최적화 · 마인스위퍼 · 메이크 24 · Wave 5 Batch 2 · 로마 숫자 퍼즐 완료 (2026-12-30)
- **시작 화면 정책 (`assets/js/app-bridge.js?v=4.1`)**: `needsReadyGate: true`가 설정된 즉시 카운트다운 **14개 게임**에서만 Ready·Set·Go 준비 화면을 띄우고, 나머지 개념/퍼즐/응용 앱은 즉시 진입하도록 개선(실측 PASS).
- **마인스위퍼 빈 화면 수정 & 개편 (`minesweeper`)**: `hideDuplicateRankUI`의 `[id^="board-"]` 루프가 `#board-minesweeper-wrapper`의 부모 `.game-minesweeper` 전체를 숨기던 버그 수정 + 라이트모드·무스크롤·노게싱·`Escape` 모달·QR `choice` 연동(실측 PASS).
- **메이크 24 전면 재구축 (`make24`)**: GAS 미정의 CSS/내부 홈/`eval`/`prompt` 제거, 4장 트럼프 카드 UI, 안전한 사칙연산 파서, 백스페이스(`⌫ 지우기`), AI 대결, `Escape` 모달, QR 리모컨 연동(실측 PASS).
- **Wave 5 Batch 2 4종 (`econ-math-life`, `econ-func-market`, `econ-seq-finance`, `dijkstra-delivery`)**: 외부 CDN·내부 홈 버튼 제거, `**경계 꼭짓점**`·raw `$...$` → 직접 KaTeX, 데스크톱 무스크롤·모바일 `keep-all`, `dijkstra-delivery` 하단 토스트·`✕`/`Escape` 모달·QR 연동, 경제수학 3종(`econ-func-market`, `econ-seq-finance`, `econ-calc-opt`) 하단 중복 마운트 가드 수정(실측 4/4 PASS).
- **로마 숫자 퍼즐 양방향 개편 (`roman-puzzle`)**: 라이트 양피지 테마, `로마→아라비아`(0~9 키패드) / `아라비아→로마`(7기호 `M·D·C·L·X·V·I` 직접 조립 + 규칙 위반 진단) / `혼합 도전`, 매 문제 자릿수 분해 해설, `Escape` 모달, QR 연동(실측 PASS).

### 핵심 4대 수학 게임 고도화 (Phase A·B, 2026-12-30)
- **`trig-detective` (삼각비 높이 탐정)**: `3D 현장 관찰`(드래그 회전 입체 건물·직각삼각형·레이저 시선) / `관측자 시점` / `2D 측량 도면` 3뷰 HiDPI Canvas + 기본 **`✏️ 스스로 식 세우기`** 3슬롯 빌더(기준 값·삼각비 연산·눈높이 보정, 첫 시도 +20 보너스) + `Escape` 모달 + QR `keypad` (**PASS**, 0 에러).
- **`card-master` (순열 조합 카드 마스터)**: 외부 이미지(`pokeball.jpg` 404) 완전 제거, 밝은 야외 **3D 몬스터 배틀 필드**(입체 음영 몬스터 6종, 3D 에너지 카드 발사, 파티클 폭발, 캡처볼 포획, 도감 수집) + `nPr`/`nCr` 2단계 공격 + `Escape` 모달 + QR `choice` (**PASS**, 0 에러).
- **`graph-runner` (함수 그래프 러너)**: 60fps 라이트 좌표평면 서핑 러너 전면 재설계 — **3개 함수 월드**(일차·이차·사인파), **2개 모드**(`실시간 러너`/`정밀 설계`), KaTeX 수식 HUD, 기울기 서퍼·레이저 게이트·좌표 코인, `Escape` 모달 + QR `slider` (**PASS**, 0 에러).
- **`tangent-shooter` (미분계수 접선 슈터)**: **1:1 정사각 좌표계** 물리 교정(접선 레이저와 탄환 벡터 100% 일치), `직접 조준`/`자동 순찰`, `좌향`/`우향` 발사, 초록 **LOCK-ON**, 혜성 꼬리 플라즈마 탄환, 특수 드론(`f'=0`/`f'>0`), `Escape` 모달 + QR `slider` (**PASS**, 0 에러).

### 확률·정규분포 2앱 역할 분리 + 경사하강법 3D(1·3인칭) + 신규 푸리에 급수 실험실 (2026-12-30)
- **`stats-concept-lab` (확률분포 탐구 실험실 — 이산·연속확률변수)**: 게임 요소 제외, `이산확률변수 & E(X)·V(X)`, `이항분포 B(n,p)`, `연속확률변수 & 넓이`, `표본분산과 n−1(200회 추출)` 4탭 개편 (**PASS**, 0 에러).
- **`z-score-survival` (정규분포 탄생과 통계적 추정 실험실)**: 게임 요소 완전 제거(`appType: concept`, `hideRanking: true`, `needsReadyGate` 해제), `정규분포 & Z`, `이항→정규근사(np≥5, nq≥5 배지)`, `중심극한정리(CLT)`, `모평균·모비율 20개 신뢰구간 추정` 4탭 개편 및 모바일 `390px` 축 라벨 겹침 해소 (**PASS**, 0 에러).
- **`gradient-descent` (경사하강법 3D 탐구실)**: Painter 알고리즘 3D 음영 메쉬 + **`3인칭 3D 조감` / `1인칭 탐험가` / `2D 등고선`** 3뷰 + **`왜 기울기가 그래디언트(∇f)인가?`** 방향도함수 `D_u f` 컴퍼스·게이지 강화 (**PASS**, 0 에러).
- **`fourier-series` (신규 — 푸리에 급수 & 테일러 비교 실험실, 총 127개 앱)**: `푸리에 급수 & 에피사이클`, `푸리에 vs 테일러 비교(RMSE)`, `나만의 파형 합성기` 3탭 및 KaTeX 원리 모달 구현 (**PASS**, 0 에러).

### Wave 5 Batch 3 3종 완료 — Wave 5 10/10 마무리 (2026-12-30)
- **검증 환경**: `http://127.0.0.1:4188`, 데스크톱 `1280×800` (Fit OFF & ON) & 모바일 `390×844` 실측 (**3/3 PASS**, 콘솔·네트워크 오류 0건, `#runner-rank-btn` 숨김, 원시 LaTeX 0건).
- **`prisoners-dilemma-ai` (죄수의 딜레마 AI 대전)**: 외부 CDN 3종 제거, 3탭(HiDPI 누적 점수 그래프+보수 행렬 하이라이트 / 할인인자 `δ` 실험실 / 6대 전략 20라운드 리그+실생활 4선), `Escape` 모달, `hideRanking: true`, QR `choice` (`C`/`D`) (**PASS**).
- **`matching-pennies` (동전 맞추기 게임이론)**: 외부 CDN 3종 제거, 3탭(0합 대결+50% 수렴 그래프 / 2D 안장점 히트맵+슬라이더 / 실생활 4선), 4슬라이드 KaTeX `Escape` 모달, `hideRanking: true`, QR `choice` (`H`/`T`) (**PASS**).
- **`pigeonhole-fruit` (비둘기집 원리)**: 외부 CDN 3종 제거, `AbacusEduApp`→`PigeonholeApp` 정리, 3탭(최악 배치+`S_min` 계산기 / 동적 귀류법+시각 다이어그램 / 정삼각형 5점·램지 수 `R(3,3)=6` 인터랙티브 5선), 문제 1·4·5 원시 LaTeX(`\lceil`, `S_{min}`) 전량 직접 KaTeX 전환, `Escape` 모달, `hideRanking: true`, QR `choice` (**PASS**).

---

## Wave 6 실측 감사 결과 (초·중등 수와 연산·대수 게임 18개 앱, 2026-12-30)

2-에이전트 병렬 감사(`http://127.0.0.1:4188/frame/app-runner.html?app=<id>&autostart=1`, 데스크톱 `1280×800` Fit OFF/ON · 모바일 `390×844` · 정적 사전 스캔 병행)를 완료했습니다.

| 앱 ID | 앱 이름 | 정적 신호 (`ext`/`pop`/`dark`) | 콘솔/네트워크 | 등급 | 주요 발견 결함 및 개편 방향 |
| --- | --- | --- | --- | --- | --- |
| `multiplication-countdown` | 구구단 카운트다운 | `0` / `3` / `21` | `0` / `0` | **C** | **다크 테마**, `confirm`/`alert` 3건, 내부 가이드 `곱셈 문제(aimesb)` 오탈자 및 `Escape` 미지원, 게임오버 내부 정산 모달 |
| `kenken` | 켄켄 퍼즐 | `0` / `0` / `14` | `0` / `0` | **C** | **다크 테마**, 모바일 `390px`에서 `지우기` 세로 줄바꿈·버튼 넘침, 하단 액션 버튼 배치 불량 |
| `operator-sniper` | 연산자 블라인드 스나이퍼 | `0` / `0` / `29` | `0` / `0` | **C** | **다크 테마**, 데스크톱 난이도 버튼 줄바꿈(`쉬움 (2\n개)`, `도전 (속\n사+괄호)`), 가이드 모달 `Escape` 미지원 |
| `prime-hunter` | 소수 헌터 | `0` / `0` / `4` | `0` / `0` | **C** | **전체 다크 테마(`#0b1120`)**, 가이드 모달 `Escape` 미지원 |
| `pi-runner` | 원주율 타이핑 러너 | `0` / `0` / `15` | `0` / `0` | **C** | **전체 다크 테마**, Fit OFF 세로 스크롤로 하단 키패드 잘림, 가이드 모달 `Escape` 미지원 |
| `change-tycoon` | 거스름돈 타이쿤 | `0` / `0` / `0` | `0` / `0` | **B** | `도전(품절)` 중간 줄바꿈, 품절 도장·`50원`/`10원` 겹침, 가이드 모달 `Escape` 미지원 |
| `fraction-pizza-tycoon` | 분수 피자 타이쿤 | `0` / `0` / `0` | `0` / `0` | **B** | 조각 버튼 중간 줄바꿈(`1조\n각`..`6조\n각`), 가이드 아코디언만 존재 |
| `factor-multiple-chain` | 약수 배수 체인 | `0` / `1` / `0` | `0` / `0` | **B** | `alert` 1건, Fit OFF 좌측 정렬 및 세로 스크롤, 가이드 모달 `Escape` 미지원 |
| `number-countdown` | 넘버 카운트다운 | `1` / `0` / `0` | `0` / `0` | **B** | 외부 Google Fonts(`Pretendard`) 1건, 가이드 모달 `Escape` 미지원 |
| `prime-factorization-hunter` | 소인수분해 헌터 | `0` / `1` / `1` | `0` / `0` | **B** | `alert` 1건, 캔버스 다크 네이비(`#0f172a`), Fit OFF 하단 잘림, 모바일 토스트가 2P UI 가림·`Escape` 미지원 |
| `equation-seesaw` | 방정식 시소 밸런스 | `0` / `1` / `6` | `0` / `0` | **B** | `alert` 1건, Fit OFF 하단 `양변 동일 연산` 잘림, 가이드 모달 `Escape` 미지원 |
| `fake-coin-detective` | 가짜 동전 찾기 | `0` / `1` / `0` | `0` / `0` | **B** | `confirm` 1건, `보통(12개)`에서 1~8번 동전만 노출, 모바일 `난이도:` 세로 줄바꿈, Fit OFF 잘림, `Escape` 미지원 |
| `comparison-scale-battle` | 크기 비교 저울 배틀 | `0` / `0` / `0` | `0` / `0` | **B** | Fit OFF 세로 스크롤·버튼 줄바꿈, 기운 저울 카드가 설명 배너와 소폭 겹침, `Escape` 미지원 |
| `absolute-value-runner` | 절댓값 수직선 러너 | `0` / `0` / `0` | `0` / `0` | **B** | Fit OFF 하단 버튼 잘림, 모바일 모달 제목(`러\n너`) 줄바꿈·이중 스크롤, `Escape` 미지원 |
| `zero-trip` | 정수 탈출 | `0` / `0` / `0` | `0` / `0` | **B** | Fit OFF 하단 격자·버튼 잘림, 인라인 규칙만 존재(모달/QR/가이드 보강 필요) |
| `factor-breaker` | 다항식 인수분해 브레이커 | `0` / `0` / `0` | `0` / `0` | **B** | 가이드 모달 내부 스크롤로 닫기 버튼 가려짐, `Escape` 미지원 |
| `make-10` | 텐 메이커 | `0` / `0` / `0` | `0` / `0` | **A** | 라이트·동작 양호, 모바일 힌트 버튼 2줄 줄바꿈(모달/QR/가이드 보강 예정) |
| `eratosthenes-sieve` | 에라토스테네스의 체 정화 | `0` / `0` / `3` | `0` / `0` | **A** | 라이트·동작 양호, Fit OFF 소폭 스크롤·모바일 버튼 2줄 줄바꿈(모달/QR/가이드 보강 예정) |

### Wave 6 요약 통계 및 개편 배치
- **실측 완료**: 18개 앱 — **콘솔 에러 0건 (18/18)**, **네트워크 에러 0건 (18/18)**
- **등급 분포**: `A` 2건 / `B` 11건 / `C` 5건 / `D` 0건
- **공통 결함**: 18개 앱 전부 QR(`MathLabRemote`) 미연동, 17개 앱 `data/app-guides.json` 미등록, 가이드 모달이 있는 앱 전량 `Escape` 닫기 미지원, 대다수 앱 `setRunnerScore` 누락(구 `submitRanking` 의존).
- **개편 배치**:
  1. **Wave 6 Batch 1 (C등급 5종)**: `multiplication-countdown`, `kenken`, `operator-sniper`, `prime-hunter`, `pi-runner`
  2. **Wave 6 Batch 2 (초등 B등급 4종)**: `change-tycoon`, `fraction-pizza-tycoon`, `factor-multiple-chain`, `number-countdown`
  3. **Wave 6 Batch 3 (중등 대수·추론 B등급 4종)**: `prime-factorization-hunter`, `equation-seesaw`, `fake-coin-detective`, `comparison-scale-battle`
  4. **Wave 6 Batch 4 (잔여 B·A등급 5종)**: `absolute-value-runner`, `zero-trip`, `factor-breaker`, `make-10`, `eratosthenes-sieve`

### 66단계 · Wave 6 Batch 1 개편 후 재검증

기존 감사 표는 개편 전 상태다. 5종 모두 로컬 HTTP 실행기에서 Chrome으로 검증했다. 데스크톱 1280×800 맞춤 ON/OFF 및 모바일 390×844에서 앱 문서의 가로·세로 넘침은 0px이었다. 공통 KaTeX 렌더링, 수학 원리 창과 Escape, 포스트잇 시작, QR 버튼과 명예의 전당 점수 표시를 확인했다.

| 게임 | 추가 확인 |
|---|---|
| 구구단 카운트다운 | 교실 화면에서 키패드 제거. 8명 동시 입력과 9번째 대기, 참가자별 점수 분리, 입력 중 숫자 보존, 같은 세션 재접속 및 혼자 연습 10점 정산 |
| 켄켄 | 퍼즐 30개 해 존재, 중복 표시, 힌트와 지우기, 미완성 제출 거절, 해답 입력 후 완주 점수 |
| 연산자 블라인드 스나이퍼 | 우선순위·괄호·정수 나눗셈, 힌트 후 정답, 원리 창을 닫으면 도전 타이머 재개 |
| 소수 헌터 | 2인 개별 선택과 양쪽 각 10점 반영 |
| 원주율 타이핑 러너 | 내장 소수 1,000자리 독립 계산 대조, 10자리 25점, 기억력 종료, 60초 질주 카운트다운 |

구구단은 실제 전자칠판용 페이지와 QR 링크의 휴대폰용 페이지를 Chrome에서 구동하고 Firebase 방 전송만 로컬 테스트 채널로 대체했다. 다른 4종은 브라우저에서 어댑터에 리모컨 액션을 전달했다. 실제 휴대폰·운영 Firebase 방 및 공개 순위 쓰기는 검증 범위에서 제외했다. 자동 검사 명령은 `node --test scripts/arithmetic.test.cjs`와 `node scripts/app-counts.cjs`이다.

화면 갱신 속도에 따라 대결 시간이 늘어나는 현상을 수정했다. 2인과 8인 모두 60초 종료를 확인했고, 8인 경기에서 재접속한 3번은 20점으로 1위, 나머지 7명은 10점으로 공동 2위가 되었다. 다음 경기 대기실에는 8명이 다시 표시됐다.

### 67단계 · Wave 6 Batch 2 개편 후 재검증

교실에서 사용할 때는 게임 안의 **QR 대결 → QR 입장**을 누른다. 학생은 휴대폰으로 링크를 열고 별명을 입력한다. 교사는 QR 안내를 닫아 연결을 유지하고, 번호와 별명을 확인한 뒤 **대결 시작**을 누른다. 경기 도중에는 전자칠판에 개인 조작판을 표시하지 않는다.

| 앱 | 개인 연습 확인 | 8인 QR 대결 확인 |
|---|---|---|
| 거스름돈 타이쿤 | 화폐 담기와 개별 제거, 오답 기회 차감, 최소 화폐 정답, 품절 배치 | 화폐 선택부터 제출까지 8명 각 18점 |
| 분수 피자 타이쿤 | 조각 선택·취소, 부족한 양 피드백, 동치분수 막대와 서빙 | 8명 각 100점 |
| 약수 배수 체인 | 연결 힌트, 유효한 카드와 소수 보너스, 어려움 24장 배치 | 8명 각 110점 |
| 넘버 카운트다운 | 계산 취소, 목표 수 달성 후 제출, 남은 수로 채점 | 8명 각 100점 |

- 로컬 HTTP 서버와 Chrome에서 1280×800 맞춤 ON/OFF, 390×844 앱 및 학생 화면의 가로·세로 넘침 0px 확인. 4종 모두 수학 원리 KaTeX, Escape, 포스트잇 시작, QR 버튼과 개인 점수 모달을 확인했다.
- 게임별 2인 경기에서 순위와 다음 경기 전환을 확인했다. 8인 테스트에서는 교사용 페이지 하나와 학생용 페이지 9개를 연결해 개인 입력과 점수 분리, 9번째 대기를 확인했다. 첫 세 게임은 대결 도중 나갔다 다시 입장해 점수 유지도 확인했다.
- Chrome에서 실제 게임과 리모컨 페이지를 사용하고 Firebase 방 전송은 로컬 테스트 채널로 대체했다. 실제 휴대폰의 카메라 스캔, 운영 Firebase 연결과 공개 점수 등록은 검증하지 않았다.
- 회귀 검사는 `node --test scripts/arithmetic.test.cjs scripts/contest.test.cjs`로 실행한다. 9건 모두 통과했다.

### 68단계 · Wave 6 Batch 3 개편 후 재검증

네 게임에서 **QR 대결 → QR 입장 → 대결 시작** 순으로 진행한다. 학생마다 휴대폰에 개별 조작판을 표시하고 전자칠판에서 문제 순서와 점수를 관리한다.

| 게임 | 개인 연습 및 조작 확인 | 8인 첫 문제 실측 |
|---|---|---|
| 소인수분해 헌터 | 실제 마우스 드래그로 합성수 분해, 소수 선택 시 기회 차감, 전자칠판 분할 2인 점수 분리 | 첫 분해 각 10점 |
| 방정식 시소 밸런스 | 정수로 나눌 수 없는 연산 거절, 되돌리기, 양변 연산으로 해 구하기 | 한 단계 해결 각 24점 |
| 가짜 동전 찾기 | 8·12·16개 선택, 빈 저울 검사, 비교 기록을 이용한 번호와 무게 추론 | 세 번 비교 후 2번 가벼움 제출, 각 150점 |
| 크기 비교 저울 배틀 | 분수·소수·백분율 동치 힌트와 대소·균형 판정 | 정답 각 10점 |

- 로컬 HTTP 서버에서 실제 Chrome으로 1280×800 맞춤 ON/OFF, 390×844 모바일 앱과 리모컨에서 가로·세로 넘침 0px을 확인했다. KaTeX 원리, Escape, 맞춤 가이드 시작 및 명예의 전당 점수 표시를 검증했다.
- 게임별 교사 화면 하나와 QR 링크의 학생 화면 9개로 8명 동시 입력, 9번째 대기, 첫 참가자 입력 시 다른 7명 점수 유지 확인. 2인 경기에서는 결과와 다음 경기 전환까지 확인했다. Firebase 방 전송은 로컬 테스트 채널로 대체했다. 실물 휴대폰 스캔, 운영 Firebase 연결과 공개 순위 등록은 검증하지 않았다.
- 공통 코드 변경 후 67단계 게임 4종의 개인 연습을 Chrome에서 다시 플레이하고 점수 표시를 확인했다. `node --test scripts/arithmetic.test.cjs scripts/contest.test.cjs` 13건 통과. 가짜 동전의 위치·무게 72가지 경우와 방정식 300개의 해 보존을 포함한다.

## 69단계 · Wave 6 Batch 4 완료 (18/18)

| 게임 | 개선 내용 | Chrome 개인 연습 점수 예시 |
| --- | --- | --- |
| 절댓값 수직선 러너 | 기준점 양쪽의 해, 10단계 수직선과 좌표 선택 | 15점 |
| 정수 탈출 | 4×4~6×6 최단 경로 보장, 누적 합과 되돌리기 | 150점 |
| 다항식 인수분해 브레이커 | 전개식 비교, 오답 시 낙하 가속, 개인 연습 일시정지 | 10점 |
| 텐 메이커 | 타일 밀기와 짝 힌트, 다중 제거 보너스 | 10점 |
| 에라토스테네스의 체 정화 | 1 제거 후 2·3·5·7의 배수 지우기, 50 이하 15개 및 100 이하 25개 소수 | 76점 |

- 실제 Chrome에서 1280×800 맞춤 ON/OFF, 390×844 모바일 앱과 리모컨의 문서 넘침 0px을 확인했다. 맞춤 가이드 시작, KaTeX 원리, Escape 닫기, 명예의 전당 점수 표시, 마우스 스와이프와 일시정지·재개도 확인했다.
- 5종 각각 QR 링크로 Chrome 학생 화면 9개를 열어 8명 동시 대결, 9번째 대기, 첫 참가자 득점 시 다른 7명 점수 유지, 전원 득점을 확인했다. 별도 2인 경기에서 결과·공동 순위와 다음 경기 전환을 확인했다. 방 전송은 로컬 채널로 대체했다. 실물 휴대폰 QR 스캔, 운영 Firebase 통신과 공개 순위 등록은 검증하지 않았다.
- 68단계 4종 개인 연습 및 소인수분해 헌터 분할 대결을 Chrome에서 다시 확인했다. `node --test scripts/arithmetic.test.cjs scripts/contest.test.cjs` 18건 통과. 정수 경로와 인수분해 문제 각 300건 포함. 앱 127개, 맞춤 가이드 92개.

## 70단계 · Wave 7 사전 감사

### 대상 대조

- 기준 커밋 `c66a4d3`. 마스터 계획은 22개라는 추정치와 주제만 제시했다. 당시의 개별 ID 목록이 없어 4개가 삭제·통합됐다고 추정하지 않았다.
- 현재 매니페스트 127개 중 게임 85개. `apps/games`의 HTML 86개에는 개념 앱 `z-score-survival`도 포함된다. 게임 중 맞춤 가이드가 있는 50개와 없는 35개를 구분한 뒤 단원·기존 작업 기록·실제 게임 방식을 대조했다. 가이드 유무는 후보 선정 단서이며 품질 판정과 구분한다.
- 잔여 35개 중 도형·좌표·함수·수열과 실시간 반응·주사위 게임 18개를 Wave 7로 제안한다. 과일 합체와 짝꿍 매치는 실시간 대결 때문에 포함했다. 포물선 대포(`quadratic-cannon`)와 포트리스는 서로 다른 앱이다. 기존에 다룬 포물선 대포·벡터 레이싱·함수 그래프 러너·야추 다이스 등은 중복 배정하지 않았다.
- Wave 8 후보 17개는 규칙 추론·경로·타일 배치 중심이다. `1024-master`, `nim`, `math-wordle`, `euler-path`, `magic-square`, `sudoku-classic`, `nonogram`, `killer-sudoku`, `knight-tour`, `akari`, `sliding-fifteen`, `four-color-map`, `eight-queens`, `einstein-logic`, `hanoi-tower`, `pentomino`, `binary-tree-maze`. 한국어 카드 게임 `math-card-duel`은 이미 등록되어 있다.

### Chrome 실측

로컬 HTTP에서 실제 Chrome 헤드리스로 `/frame/app-runner.html?app=<id>&autostart=1`을 열었다. PC 1280×800에서 맞춤 OFF와 ON, 모바일 390×844에서 ON을 측정했다. 아래 수치는 앱 iframe 내부 문서의 초과 픽셀이다. PC는 세로 OFF/ON이며 가로는 모두 0이다. 모바일은 가로/세로이고 ‘조작 후’는 별도 실행의 표본이다. 모바일 세로 길이만으로 C를 부여하지 않았다. 문제·입력·판정이 떨어져 있는 경우 수업 중 접근성을 함께 고려했다.

**18개 실행, B 12개, C 6개.** PC 세로 초과는 OFF 14개, ON 6개다. 모바일 가로 초과는 초기 2개, 포트리스 시작 후까지 포함하면 3개다. 전 앱 첫 로드에서 미처리 JS 예외는 관찰되지 않았다.

| 차수 | 앱과 ID | 등급 | PC 세로 | 모바일 초기 | 조작 후 | 확인한 조작 | 발견 사항과 보존할 기능 | QR 제안 |
|---|---|---|---:|---:|---:|---|---|
| 1 | 음함수 레이저 가이드 (`implicit-laser`) | C | 239/161 | 1/767 | 1/767 | 레이저 발사 | 버튼 중앙을 가리는 요소가 입력을 받음. 수식 패널을 분리하고 별 관통 판정 검증 | 개별 매개변수·발사 |
| 1 | 이차함수 포트리스 대포 (`quadratic-fortress`) | C | 247/247 | 0/863 | 66/932 | 1인 대 AI | 4P 카드와 전장 오른쪽 잘림. 모드 변경 confirm 제거, 바람과 탄도·상점 유지 | 기존 1~4인 턴별 조준 |
| 1 | 지수적 좀비 확산과 지수함수 디펜스 (`exponential-zombies`) | C | 114/36 | 18/642 | 18/642 | 웨이브 시작 | 오른쪽 그래프와 조작부 넘침. 로그 폭탄·도달 시간 예측 유지 | 같은 조건에서 동시 예측 |
| 1 | 과일 드롭 2048 (`fruit-drop-2048`) | C | 256/97 | 0/782 | 0/1003 | 동시 듀얼 | 두 점수판 아래로 게임판과 조작부가 밀림. 한 상자 턴제와 동시 모드 유지 | 같은 과일 순서로 독립 조작 |
| 2 | 삼각측량 GPS 탐정 (`triangulation-gps`) | C | 169/90 | 0/906 | 0/906 | 두 원 교점 힌트 | 기지국 레이블 줄바꿈. 지도·반경·지목 버튼을 함께 배치 | 같은 지도에 개별 좌표 제출 |
| 2 | 삼각형의 중심 조준경 (`triangle-centers`) | C | 20/20 | 0/667 | 0/642 | 작도선 힌트 | 맞춤 ON에서도 세로 넘침. 조준 그림·힌트·확인을 묶고 5심 유지 | 같은 삼각형에 개별 지목 |
| 2 | 피타고라스 블록 퍼즐 (`pythagoras-blocks`) | B | 568/0 | 0/107 | 0/163 | 공식 힌트 | 맞춤 OFF에서 세로 초과 최대. 블록과 답 입력을 함께 배치 | 변 길이·직각 판정 |
| 2 | 좌표평면 보물찾기 (`coordinate-treasure`) | B | 0/0 | 0/92 | 0/109 | 보통 전환 | 사분면 힌트·직선거리·대칭점 보존. 기록과 입력 영역 분리 | 각자 좌표 추리 |
| 2 | 원의 방정식 타겟 슈터 (`circle-shooter`) | B | 0/0 | 0/124 | 0/124 | 정수 스냅 전환 | 스냅과 금지 타겟 보존. 중심·반지름 조절과 포획 결과 동시 표시 | 개별 원 제출 |
| 3 | 대칭 매칭 (`symmetry-matching`) | B | 85/0 | 0/27 | 0/29 | 2인 전환 | 휴대폰에서 두 번째 판 하단이 밀림. 대칭축과 시간 제한 유지 | 동일 문제 독립 격자 |
| 3 | 각도기 포격전 (`angle-artillery`) | B | 0/0 | 0/0 | 0/72 | 포탄 발사 | 움직이는 도움말 버튼을 고정. 단위별 조준과 탄도 피드백 유지 | 같은 표적에 각도 제출 |
| 3 | 넓이 땅따먹기 (`area-conquest`) | B | 0/0 | 0/193 | 0/209 | P1 대 P2 | 격자 아래 점령·패스가 첫 화면 밖에 위치. 다각형·AI 유지 | 턴별 꼭짓점 선택 |
| 3 | 주사위 직사각형 연결 (`dice-rect-connect`) | B | 59/0 | 0/29 | 0/60 | 안내 닫고 주사위 굴리기 | 배치 후보가 하단에 걸림. 변 연결·패스 규칙 유지 | 턴별 후보와 위치 선택 |
| 3 | 레디셋고 짝꿍 매치 (`ready-set-match`) | B | 165/0 | 0/0 | 0/0 | 게임 시작 | 실제 제시어와 교과 설명 불일치. AI·선착순 보너스 유지 | 개인 반응 버튼과 동률 처리 |
| 4 | 행렬 변환 디스토션 (`matrix-distortion`) | B | 71/0 | 0/438 | 0/444 | 행렬식 힌트 | 모바일에서 복구 판정과 행렬 화면 분리. 변환 전후 비교 유지 | 개별 행렬 입력 |
| 4 | 극한값 타겟 슈팅 (`limit-shooting`) | B | 135/0 | 0/75 | 0/61 | 미리보기 잠금 | 잠금 피드백이 조절부와 겹침. 발산 판정 유지 | 개별 예측·발사 |
| 4 | 수열 크러시 (`sequence-pop`) | B | 243/0 | 0/0 | 0/0 | 시간제 보드 시작 | 맞춤 OFF에서 보드 하단 정리 필요. 연속 선택과 재배치 유지 | 동일 보드 독립 선택 |
| 4 | 복소평면 오리엔티어링 (`complex-orienteering`) | B | 76/0 | 0/0 | 0/0 | 오른쪽 이동 | PC 맞춤 OFF만 세로 초과. 회전과 이동 이력 보존 | 같은 미로 독립 이동 |

### 판정 근거와 다음 작업

1. **71단계 · 입력과 화면 복구 4개.** 음함수 레이저부터 처리한다. 모바일에서 발사 버튼을 가운데로 스크롤한 뒤 중앙을 3회 클릭하자 다른 div가 입력을 받았다. 별도 실행에서는 버튼이 정상적으로 감지돼 조건부 겹침으로 분류했다. 포트리스는 대전 시작 후 66px 가로 초과, 지수함수 디펜스는 초기 18px 초과가 재현됐다. 과일 드롭은 두 화면을 세로로 쌓는 대결 구성을 먼저 조정한다.
2. **72단계 · 좌표와 도형 5개.** GPS와 삼각형부터 그림과 조작을 동시에 보이게 한다. 좌표평면은 x·y 단위 길이와 터치 좌표 역변환을 맞춤 전후 모두 검증한다. 삼각형·GPS·행렬의 초기 캔버스 종횡비는 유지됐다. 포트리스는 내부 600×420과 모바일 표시 296×418이 달라 별도 검증이 필요하다. 캔버스 비율만으로 수학적 축척을 판정하지 않았다.
3. **73단계 · 격자와 반응 게임 5개.** 동시 대결은 공통 2~8인 QR 시스템에서 전자칠판에 진행·점수만 표시한다. 공동 보드 턴제는 현재 참가자만 입력할 수 있게 하고 기존 로컬 대전과 AI를 유지한다.
4. **74단계 · 행렬·극한·수열·복소수 4개.** 맞춤 ON에서 PC 문서 초과가 없는 묶음이다. 풀이 설명과 입력 가독성, 공동 출제·개인별 판정에 집중한다.

### 공통 점검과 검증 범위

- 대칭 매칭부터 넓이 땅따먹기까지 원래 목록의 어두운 게임 9개(대칭·포트리스·각도기·보물찾기·원·삼각형·GPS·피타고라스·넓이)를 밝은 톤으로 전환한다. 포트리스 모드 변경에서 브라우저 confirm 한 건을 찾았다.
- 지수함수 디펜스와 음함수 레이저는 각각 Google Fonts 1개와 외부 KaTeX 2개를 참조한다. 두 앱 모두 Pretendard 요청이 `ERR_BLOCKED_BY_ORB`로 실패했다. 공통 폰트와 수식 렌더러를 사용하고 외부 연결 차단 환경에서 재확인한다.
- 18개 모두 맞춤 가이드 항목과 게임 소스의 MathLabRemote 등록이 없다. 내장 안내를 연 17개는 Escape 후에도 안내가 남았다. 대칭 매칭에서는 별도 안내 버튼을 찾지 못했다. 핵심 원리와 실제 조작을 연결한 3~4단계 가이드를 추가한다.
- 포트리스·각도기·원·GPS·행렬·극한·음함수의 첫 표시 슬라이더는 방향키 입력 후 값이 바뀌고 기존 DOM도 유지됐다. 자동재생 지속 여부와 모든 난이도의 수식 정확도는 후속 검증 대상이다.
- 공통 showRankingModal 직접 호출은 행렬·복소수·극한·과일 4개에서 확인했다. 나머지의 자체 랭킹 코드도 실제 종료 점수와 익명 별명 전달을 검증한다. 이번 감사는 대표 조작과 안내 확인 범위다. 전 버튼·완주·공개 순위 저장·실기기 QR 통신은 검증하지 않았다.
- 메타데이터 정정 후보는 과일 드롭의 소인수분해·소수 선별 설명(실제 거듭제곱 합체), 넓이 땅따먹기의 1인 표기(2인전 지원), 짝꿍 매치의 수학 개념 설명(실제 동물·색상·사물)이다. 개편 시 교과 내용과 인원 표기를 실제 동작과 함께 맞춘다.

## 71단계 · Wave 7 1차 개편 (4/18)

| 앱 | 개인 연습·교실 대결 | Chrome 득점 예시 |
|---|---|---|
| `implicit-laser` | 같은 축척의 원·타원·쌍곡선, 조절 가능한 값으로 만든 별 세 개, 실시간 식과 점근선 힌트. 개인 5판 및 2~8인 QR | 28점 |
| `quadratic-fortress` | 포신 기준 포물선, 바람·지형·상점·AI 3대 및 2~4인 로컬 교대. QR 2~4인, 턴당 20초·전체 4분, 생존 우선 | 330점 |
| `exponential-zombies` | 5웨이브, 실제 시간에 따른 증가와 로그 폭탄, 웨이브별 한 번만 도달 시간 예측. 2~8인 QR | 20점 |
| `fruit-drop-2048` | 원형 충돌·연쇄 합체, 같은 시드, 10분·무제한 연습 및 2인 교대·동시 모드. 2~8인 QR 및 칠판 혼합 | 4점 |

- 동시 QR 경기는 60초 또는 전원 종료 시 마친다. 레이저와 디펜스는 전광판과 개인 조작판을 분리한다. 과일 드롭의 **QR 대결**은 실제 게임판을 전원 표시한다. **칠판 + QR**은 2~8판을 선택하고 QR 참가자와 직접 터치할 학생을 함께 받는다. 데스크톱에서 2~4판은 한 줄, 5~8판은 두 줄이다.
- 로컬 HTTP에서 실제 Chrome으로 PC 1280×800 맞춤 ON/OFF 및 모바일 390×844 초기 문서 넘침 0px 확인. 모바일에서 4종 모두 주요 입력과 점수 표시, 맞춤 가이드 시작, KaTeX와 Escape를 확인했다. 게임 파일에 개별 외부 리소스 URL을 넣지 않았다. 공통 실행기에서 제공하는 수식 렌더러를 사용한다.
- 독립 Chrome 페이지로 휴대폰을 모사했다. 레이저·디펜스 8인 개별 득점 및 9번째 대기, 포트리스 4인 차례 전환 및 5번째 대기 확인. 과일 드롭 8판(4열×2행)에서 기기별 5회씩 총 40회 낙하와 개별 점수 반영을 확인했다.
- 과일 드롭 3판에서 휴대폰 1대와 칠판 두 위치의 동시 터치 이벤트를 함께 보내 각 4회 입력, 연결 이탈 시 터치 전환, 재접속 복귀, 공동 순위와 다음 경기까지 확인했다. 2인 키보드도 게임판에 포커스를 둔 뒤 각각 4점을 확인했다.
- Firebase 데이터 전달은 로컬 테스트 채널로 대체했다. 실물 전자칠판·휴대폰 QR 스캔, 운영 Firebase 통신과 공개 순위 저장은 미검증이다.
- `node --test scripts/arithmetic.test.cjs scripts/contest.test.cjs` 24건 통과. 69단계 5종과 소인수분해 헌터 로컬 2인 조작·QR 대기실 회귀 확인. 매니페스트 127개, 맞춤 가이드 96개. 과일 드롭의 단원과 설명을 거듭제곱 합체로 정정했다.

### 71단계 후속 · 과일 드롭 조작과 시각 개선

- 칠판과 QR 리모컨의 게임판을 누른 뒤 놓으면 해당 위치에 한 번 낙하한다. 드래그하면 예상 착지점이 따라오고 포인터 취소 시에는 낙하하지 않는다. 각 판이 포인터를 따로 관리한다.
- 색·잎·표정·표면 질감을 달리한 과일 11종을 구면 조명으로 그려 캔버스에 재사용한다. 합체 위치에서 점수와 입자를 표시한다. 판정과 애니메이션에는 같은 물리 계산을 사용한다.
- 실제 Chrome에서 1280×800 PC와 390×844 모바일 개인 연습, 탭 및 드래그, 칠판 3판과 8판 배치를 점검했다. 로컬 테스트 채널의 QR 리모컨 한 곳과 칠판 두 곳의 동시 터치로 각각 4회 낙하·20점 반영을 확인했다. 실물 터치 장비와 운영 Firebase는 미검증이다.

### 71단계 후속 · 66~71단계 게임 21개 시각 재정비

- 대상은 구구단 카운트다운, 소수 헌터, 켄켄 퍼즐, 연산자 블라인드 스나이퍼, 원주율 타이핑 러너, 거스름돈 타이쿤, 분수 피자 타이쿤, 약수 배수 체인, 넘버 카운트다운, 소인수분해 헌터, 방정식 시소 밸런스, 가짜 동전 찾기, 크기 비교 저울 배틀, 절댓값 수직선 러너, 정수 탈출, 다항식 인수분해 브레이커, 텐 메이커, 에라토스테네스의 체 정화, 음함수 레이저 가이드, 이차함수 포트리스 대포, 지수적 좀비 확산과 지수함수 디펜스. 과일 드롭은 앞선 후속 작업에 포함했다.
- 입체 소재 23개와 배경 7종을 제작했다. 피자 선택 조각, 저울의 식과 동전 번호, 수직선 로봇, 포탄 궤적처럼 조작 결과를 게임판에 표시한다.
- 로컬 Chrome에서 21개 모두 대표 입력 후 1280×800과 390×844에서 문서 가로·세로 넘침 0을 확인했다. 한 화면 맞춤을 전환하고 움직이는 구슬은 화면 좌표를 눌렀다. 가짜 동전과 포트리스는 각각 리모컨 2개로 입장해 동전 선택 및 발사 후 턴 변경을 확인했다.
- 외부 요청을 차단한 로컬 실행기와 QR 테스트 채널을 사용했다. 운영 Firebase, 실물 전자칠판 및 휴대폰은 미검증이다. 산술·대결 자동 테스트 26건 통과.

## 72단계 · Wave 7 좌표·도형 (누적 9/18)

| 게임 | 교구와 판정 | Chrome 득점 예시 |
|---|---|---|
| 삼각측량 GPS 탐정 | 입체 기지국 3개, 자동·수동 반경, 두 교점과 측정 오차 | 힌트 후 오차 0 km, 15점 |
| 삼각형의 중심 조준경 | 컴퍼스와 삼각판, 5심 작도선 애니메이션과 거리별 부분 점수 | 힌트 후 15점 |
| 피타고라스 블록 퍼즐 | 변 길이·블록 수·직각 판정·제곱근, 정사각형 전체 꼭짓점 기준 배치 | 힌트 후 15점 |
| 좌표평면 보물찾기 | 입체 보물상자, 사분면·격자 거리·대칭점·직선거리와 발굴 이력 | 도전 40점 |
| 원의 방정식 타겟 슈터 | 별과 행성, 1·0.5 간격 조준, 금지 표적, 동시 포획 | 2개 25점 |

- 실제 Chrome 1280×800 및 모바일 크기 390×844에서 5개 게임의 입력·판정·다음 판을 확인했다. GPS·삼각형·보물찾기에서 화면 맞춤 전환 전후 같은 칸을 눌러 좌표를 대조했다. 360×740에서 하단 버튼과 안내가 겹치던 문제를 수정하고 15개 난이도 조합에서 각각 간격 14px를 확인했다.
- QR 입장 링크를 별도 브라우저 페이지로 열어 GPS 8인, 다른 게임 각 2인으로 대결했다. 첫 휴대폰 제출 후 다른 휴대폰 상태가 그대로인지 확인했다. 외부 요청은 차단하고 로컬 채널을 사용했다. 실제 기기·카메라 QR 스캔, 운영 Firebase 및 공개 순위 등록은 미검증이다.
- node --test scripts/geometry.test.cjs scripts/arithmetic.test.cjs scripts/contest.test.cjs 32건 통과. 생성 문제 2,250개 정답 도달과 상태 분리, 중심 좌표, 점수와 횟수 제한, 시간 보너스 등을 확인했다.

## 73단계 · Wave 7 격자·반응 게임 (누적 14/18)

| 게임 | 개편과 확인 사항 | QR Chrome 실측 |
|---|---|---|
| 대칭 매칭 | 가로·세로축과 입체 타일, 4·6·8칸 격자, 같은 화면 2인, 오답 3초 차감 | 8인 입장과 10점 반영, 별도 2인 검사에서 상대 제출 중 선택 유지 |
| 각도기 포격전 | 장약과 각도 조절, 포탄 궤적, 18개 표적의 도달 가능성 검사 | 8인 입장, 첫 발 30°로 25점 |
| 넓이 땅따먹기 | 직사각형·삼각형·사각형, 겹침 판정과 AI, 교대 대전 | 4인 입장, 점령 후 2번으로 차례 이동 |
| 주사위 직사각형 연결 | 약수 쌍 선택, 배치 미리보기, 가장 큰 변 연결 영역, AI 및 패스 | 4인 입장, 배치 후 2번으로 차례 이동 |
| 레디셋고 짝꿍 매치 | 도형·연산·분수와 기존 그림, 연습, AI, 같은 화면 2~4인 키보드와 터치 | 8인 입장, 일치 판정 15·10점 확인 |

- 로컬 HTTP에서 실제 Chrome PC 1280×800, 모바일 크기 390×844와 360×740 조작·배치 확인. 360×740에서 15개 모드 조합의 문서 넘침 0px. 넓이 도형의 꼭짓점과 실제 격자점 중심 간 오차는 화면 맞춤 전후 측정한 첫 점에서 각 축 0.01px 미만이다.
- 로컬 테스트 채널에 연결한 별도 Chrome 페이지를 휴대폰으로 사용했다. 실물 기기 스캔 및 멀티터치, 운영 Firebase 지연과 공개 순위 저장은 확인하지 않았다.
- 산술·대결·좌표·격자 규칙 테스트 39건 통과. 5개 앱의 인원과 포스트잇 가이드를 변경했다. 앱 수는 127개로 동일하다.

## 74단계 · Wave 7 마지막 4개 완료 (18/18)

| 게임 | 보존 기능과 개선 | Chrome 8인 대결 첫 문제 |
|---|---|---|
| 행렬 변환 디스토션 | 확대·대칭·전단·합성 6판. 원본, 왜곡, 복구 도형 및 A·B 끝점 표시. 행렬식 힌트, 직접 입력과 슬라이더, 도전의 행렬 숨김 | 8명 각 40점 |
| 극한값 타겟 슈팅 | 유리식·등비항·발산 5판. 계수와 그래프, 예측 숨김, 궤적, 발산 판정. 등비항 밑이 1인 상수 수열을 수렴 처리 | 8명 각 50점 |
| 수열 크러시 | 6×6 풍선 드래그 및 개별 탭, 대각선·되돌리기, 새 배치와 중력, 연속·피버. 같은 출발판과 보충 순서 | 8명 각 160점 |
| 복소평면 오리엔티어링 | 5판. 회전·평행이동과 좌표 이력, 바위와 이동 한도, 경로 힌트와 최단 경로 보너스 | 8명 각 45점 |

- 로컬 Chrome 1280×800 화면 맞춤 전환과 390×844 개인 조작·득점 확인. 360×740의 11개 모드 조합에서 문서 넘침 0px, 조작부와 하단 안내 간격 19px. 원리 창과 Escape, 행렬식 힌트, 수열 드래그 및 재배치, 복소수 경로 힌트와 이동을 확인했다.
- 고정 발산 문제에서 입력칸이 없을 때 발산 판정이 막히던 오류를 수정했다. 개인 및 QR 2인 환경에서 두 번째 판 발산 판정으로 50점에서 55점이 되는 것을 확인했다.
- Chrome의 별도 학생 페이지 8개를 각 게임의 QR 입장 링크로 열고 첫 학생 득점 시 두 번째 학생의 상태 문구가 그대로인지 확인한 뒤 전원 제출했다. Firebase 대신 로컬 테스트 채널을 사용했다. 실제 카메라 스캔, 전자칠판과 휴대폰 실기기, 운영 Firebase와 공개 점수 등록은 미검증이다.
- 산술·대결·좌표·격자·이번 4종의 자동 검사 46건 통과. 360개 행렬 문제의 역행렬, 극한 문제 300개, 100회 수열 보충과 점수 독립성, 복소수 미로 300개의 도달 가능성을 포함한다. 127개 앱 유지.
