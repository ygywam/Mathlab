# DECISIONS

- 2026-12-10 · 단일 5.2MB `index.html` 구조를 버리고 개별 앱 HTML + `iframe.srcdoc` 격리 실행기(`frame/app-runner.html`) 아키텍처로 전환 · 이유: 129개 앱의 `<style>`과 전역 스크립트 충돌, 재진입 시 캔버스/타이머 꼬임을 원천 차단하고, 추후 신규 앱을 템플릿 복사+매니페스트 1줄 추가만으로 확장하기 위함.
- 2026-12-10 · SaaS(대표자 시트/학번 로그인) 4종 및 AI 튜터(`tutor_gemini.html`) 제외, Firebase Realtime DB 유지 · 이유: 학생 실명·학번 및 교사 시트 편집 권한 노출 위험을 없애 개인정보 0건 원칙을 지키고, 기존 77개 앱의 명예의 전당 연동을 그대로 유지하기 위함.
- 2026-12-10 · 저작권 정책을 "교실 수업·학습 활용 허용 / 소스코드 수정·재사용·재배포 금지"로 확정하고 `privacy.html`, `terms.html`, `usage.html`, `dorms.json`, `llms.txt` 기본 탑재 · 이유: `dorms-check` 보안·개인정보·저작권 기준 충족.
- 2026-12-10 · 원본 메타데이터의 중복 `quadratic-cannon` 1건을 정리하여 고유 128개 앱(교과개념 35, 수학게임 85, 실생활응용 8)으로 단일화하고, 격리 실행기(`frame/app-runner.html`)에 `Chart.js`·`html2canvas`·`KaTeX` 공통 주입 · 이유: `loan-simulator` 등 차트 의존 앱의 `Chart is not defined` 오류 방지 및 전 앱 무수정 호환 실행.
- 2026-12-10 · GitHub `ygywam/Mathlab` `main` 브랜치에 v3.0 모듈형 전체 구조 및 `README.md` 강제 푸시(기존 2.0 대체) · 이유: 단일 HTML 번들 배포에서 개별 파일 모듈형 배포로 전환.
- 2026-12-10 · 128개 앱을 2022 개정 교육과정(초등 1~6학년군 14개 포함)으로 재매핑하고 Motion Prompt #255/#067/#247 UI·PIN SHA-256 관리자 편집기·전 앱 슬라이더 자동 재생을 적용, `usage.html`에 MIT 레퍼런스 저작권 고지 · 이유: 초등 앱 누락 해소, 4줄 필터 단순화, 관찰 학습 강화 및 보안·저작권 준수.
