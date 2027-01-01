# 수학실험실 v3 전 앱 개선 마스터 계획서 (Gen-3.5)

- **작성일**: 2026-12-26
- **대상**: 전체 130개 앱 (기완료 15개 · 잔여 115개) + 신규 한국어 수학 카드게임 1종 추가 예정
- **목표**: 모든 앱을 밝은 톤·전자칠판 무스크롤·오프라인 안전·KaTeX 원리·맞춤 포스트잇 가이드·범용 QR 참여 허브 v2 규격으로 통일

---

## 1. Gen-3.5 통일 7대 규격
1. **밝은 톤(Light Mode) + 무스크롤**: 데스크톱 `1280×800`(한 화면 맞춤 ON/OFF) 스크롤 0, 모바일 `390×844` 가로 오버플로 0.
2. **외부 리소스 0건**: 외부 CDN·폰트·효과음 URL(`fonts.googleapis.com`, `cdn.jsdelivr.net`, `actions.google.com`) 전량 제거. 3D/그래프는 순수 Canvas 2D·CSS 3D, 효과음은 Web Audio, 수식은 공통 KaTeX 사용.
3. **1:1 정사각 좌표평면 & DOM 고정 슬라이더**: 함수·기하 2D 평면은 `ppuX === ppuY` 정사각 비율 강제. 모든 `<input type="range">`는 `app-bridge.js` `▶` 자동재생과 호환되도록 DOM 고정 분리.
4. **교과용 간결 문구 & 인라인 피드백**: 불필요한 수식어·광고성 배지 제거, `alert`/`prompt`/`confirm` 전면 금지.
5. **KaTeX 원리 모달 + 맞춤 스포트라이트 가이드**: 모든 앱에 핵심 개념 모달 및 실제 조작 버튼을 짚는 3~4단계 가이드(`data/app-guides.json`).
6. **명예의 전당 및 개인정보 최소화**: 게임 앱은 익명 별명 단독 명예의 전당 연동, 비게임 개념·응용 앱은 `hideRanking: true`.
7. **선언적 범용 QR 리모컨 허브 v2**: `MathLabRemote.register({ controller: { type, ... } })` 선언만으로 6종 공용 아키타입 사용.

## 2. 범용 QR 리모컨 허브 v2 아키타입 (6종)
| `controller.type` | 용도 | 주요 액션 페이로드 |
|---|---|---|
| `choice` | 객관식·O/X·예측 투표 | `{ type: 'choice', value, round }` |
| `keypad` | 숫자·부호·소수 입력 | `{ type: 'answer', value, round }` |
| `slider` | 1~4개 매개변수 실시간 조작 | `{ type: 'slider', id, value, values }` |
| `grid-pad` | 방향키(D-pad) 또는 격자 클릭 | `{ type: 'dir', dir }` / `{ type: 'grid', r, c }` |
| `duel-buzzer` | 1:1/학급 1등 정답자 퀴즈 | `{ type: 'choice' \| 'answer', value, round }` |
| `crowd-poll` | 학급 동시 번호·수치 투표 | `{ type: 'poll', value, round }` |

## 3. 사용자 확정 중복 통합·유지 방침
1. **몬티홀 통합**: `몬티홀 딜레마`(`monty-hall`) + `몬티홀 딜레마 쇼`(`monty-hall-show`) → 단일 앱으로 통합 (3D 문 열기 + 반복 시뮬레이션 + 퀴즈 쇼 + QR 학급 투표).
2. **대출 통합**: `대출 상환 시뮬레이터`(`loan-simulator`)의 고유 기능을 `금융 수학 타임머신`(`finance-math`)으로 완전 흡수 후 통합.
3. **다항함수 해부학 통합**: `다항함수 해부학`(`polynomial-anatomy`) + `다항함수 해부학 2`(`cubic-anatomy-2`) → 단일 앱으로 통합 (2·3·4차 도함수·극값·변곡점 해부 기능 전량 보존).
4. **카드게임 방침**: `升级 (Sheng Ji) • 拖拉机`(`tractor-shengji`)는 **유지 및 고도화**, 별도로 **한국어 수학 카드게임** 신규 개발 추가.

## 4. 3D 고도화 후보 (18종)
- **교과개념(6)**: `3D 도형 공작소`, `경사하강법 골짜기 탈출`, `위상 링 풀기`, `닮음비 크기 조정기`, `프랙탈 트리 키우기`, `적분 면적 탐구`
- **실생활응용(2)**: `몬티홀 딜레마(통합)`, `인생 역전 로또 시뮬레이터`
- **수학게임(10)**: `다면체 면 타기 미로`, `입체 전개도 마스터`, `2D 루빅스 펼치기`, `하노이의 탑`, `각도기 포격전`, `삼각비 높이 탐정`, `방정식 시소 밸런스`, `가짜 동전 찾기`, `절댓값·원주율·함수 그래프 러너(3종)`

## 5. 8단계(Wave) 실행 로드맵
- **Phase 0**: 범용 QR 리모컨 허브 v2 구축 + 마스터 계획서·감사 리포트 생성
- **Wave 1 (14개 실측 감사 → 순차 개편·통합)**: `scatter-r-guesser`, `boxplot-mismatch`, `confidence-interval-fishing`, `trig-dj`, `monty-hall`, `monty-hall-show`, `loan-simulator`, `polynomial-anatomy`, `cubic-anatomy-2`, `tax-electricity-functions`, `liar-village`, `tractor-shengji`, `kakuro`, `bridges`
- **Wave 2 (8개)**: 실생활 응용 완결 + 확률·통계
- **Wave 3 (10개)**: 3D 기하·공간도형
- **Wave 4 (13개)**: 고교 함수·미적분·대수 1:1 좌표평면 통일
- **Wave 5 (10개)**: AI·게임이론·경제수학 개념
- **Wave 6 (20개)**: 초·중등 수와 연산·대수 게임 + QR
- **Wave 7 (22개)**: 도형·좌표·함수·확률 아케이드 게임 + QR
- **Wave 8 (20개)**: 클래식 논리·창의수학 퍼즐 + QR + 신규 한국어 수학 카드게임

### 70단계 · Wave 7 착수 기준

위 수량은 최초 기획 당시 추정치다. 현재 127개(개념 35·게임 85·응용 7) 가운데 Wave 6은 18개 완료했다. [실측 감사 보고서](AUDIT_REPORT.md)의 Wave 7 후보는 18개(4·5·5·4개 순), Wave 8 후보는 17개다. 한국어 수식 카드 대전은 이미 등록되어 있다. 다음 착수 전 신규·통합 앱과 가이드 등록 변화를 다시 대조한다.
