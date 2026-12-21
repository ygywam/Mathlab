# DECISIONS

- 2026-12-10 · 단일 5.2MB `index.html` 구조를 버리고 개별 앱 HTML + `iframe.srcdoc` 격리 실행기(`frame/app-runner.html`) 아키텍처로 전환 · 이유: 129개 앱의 `<style>`과 전역 스크립트 충돌, 재진입 시 캔버스/타이머 꼬임을 원천 차단하고, 추후 신규 앱을 템플릿 복사+매니페스트 1줄 추가만으로 확장하기 위함.
- 2026-12-10 · SaaS(대표자 시트/학번 로그인) 4종 및 AI 튜터(`tutor_gemini.html`) 제외, Firebase Realtime DB 유지 · 이유: 학생 실명·학번 및 교사 시트 편집 권한 노출 위험을 없애 개인정보 0건 원칙을 지키고, 기존 77개 앱의 명예의 전당 연동을 그대로 유지하기 위함.
- 2026-12-10 · 저작권 정책을 "교실 수업·학습 활용 허용 / 소스코드 수정·재사용·재배포 금지"로 확정하고 `privacy.html`, `terms.html`, `usage.html`, `dorms.json`, `llms.txt` 기본 탑재 · 이유: `dorms-check` 보안·개인정보·저작권 기준 충족.
- 2026-12-10 · 원본 메타데이터의 중복 `quadratic-cannon` 1건을 정리하여 고유 128개 앱(교과개념 35, 수학게임 85, 실생활응용 8)으로 단일화하고, 격리 실행기(`frame/app-runner.html`)에 `Chart.js`·`html2canvas`·`KaTeX` 공통 주입 · 이유: `loan-simulator` 등 차트 의존 앱의 `Chart is not defined` 오류 방지 및 전 앱 무수정 호환 실행.
- 2026-12-10 · GitHub `ygywam/Mathlab` `main` 브랜치에 v3.0 모듈형 전체 구조 및 `README.md` 강제 푸시(기존 2.0 대체) · 이유: 단일 HTML 번들 배포에서 개별 파일 모듈형 배포로 전환.
- 2026-12-10 · 128개 앱을 2022 개정 교육과정(초등 1~6학년군 14개 포함)으로 재매핑하고 Motion Prompt #255/#067/#247 UI·PIN SHA-256 관리자 편집기·전 앱 슬라이더 자동 재생을 적용, `usage.html`에 MIT 레퍼런스 저작권 고지 · 이유: 초등 앱 누락 해소, 4줄 필터 단순화, 관찰 학습 강화 및 보안·저작권 준수.
- 2026-12-10 · `app-bridge.js`에서 앱 내부 중복 홈 이동 버튼(텍스트·이모지·`id`/`class`/`onclick` 패턴)을 `MutationObserver`로 전수 숨김 처리하고, `spotlight-guide.js`가 `iframe` 내부 실제 DOM 요소를 직접 스포트라이트 비추도록 확장(`data/app-guides.json` + 지능형 DOM 분석 엔진) · 이유: 상단 공통 툴바와의 중복 및 먹통 버튼 제거, 실제 앱 조작 흐름 중심의 사용법 안내 제공.
- 2026-12-10 · `app-bridge.js`의 `hideDuplicateRankUI()`로 앱 내부 중복 '명예의 전당' 버튼과 하단 실시간 랭킹 보드를 전수 숨김 처리하고, `math-wordle` 등 5개 앱에서 학교·학년·반 입력/유도 문구를 제거해 128개 전 앱을 익명 닉네임 단독 수집으로 단일화 · 이유: 상단 공통 툴바 중복 UI 정리 및 개인정보 수집 최소화 원칙 준수.
- 2026-12-10 · `frame/app-runner.html`에 `[📐 한 화면 맞춤]`·`[⛶ 전체화면]` 버튼을 추가하고 `app-bridge.js`에 게임 앱 기본 무스크롤 맞춤 엔진(DOM/키패드 앱은 `zoom` 자동 비율 스케일링, 캔버스 게임은 포인터 좌표 보존을 위해 컨테이너 높이 자동 맞춤) 적용 · 이유: 전자칠판에서 세로 스크롤 없이 한 화면 전체가 즉시 보이도록 하기 위함.
- 2026-12-13 · `apps/games/games_kkomantle.html`을 수학실험실 Gen-3 규격(`MathLabGames.register`)으로 변환하고 `고등학교 · 인공지능수학` 단원(코사인 유사도)에 편입(총 129개 앱). 외부 Tailwind CDN 의존성을 제거하고 KaTeX 공식 + 각도 θ SVG 벡터 시뮬레이터가 포함된 '코사인 유사도 원리' 모달을 내장 · 이유: 교내망·CSP 안전성 확보 및 게임 속 인공지능수학 원리 학습 강화.
- 2026-12-21 · `firebase-bridge.js`와 `app-bridge.js`에 오름차순 최단 시간 랭킹 모드(`mode: 'time'`, `sortOrder: 'asc'`)와 미완주 0초 등록 차단 로직을 추가(기존 점수 내림차순 128개 앱 동작 유지)하고, `apps/games/games_slitherlink.html`을 기존 라이트모드 스타일 유지 하에 기본 10×10(6×6·8×8 선택)·루프 우선 생성+결정적 논리 정제·단일 판 최단 완주 시간 명예의 전당(`slitherlink_10x10`/`8x8`/`6x6`) 자동 팝업 구조로 전면 개편 · 이유: 기존 `submitRanking` 누락·0점 표시 버그 해결, 항상 해가 존재하는 대형 퍼즐 제공 및 타임어택 경쟁 유도.
