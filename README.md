# 🧪 수학 실험실 v3.0 (MathLab v3.0)

> **"눈으로 보고 직접 조작하며 깨닫는 인터랙티브 수학 탐구 플랫폼"**

교실 수업, 전자칠판, 태블릿, 모바일 환경에서 누구나 별도 설치 없이 바로 조작하며 수학 원리를 탐구할 수 있는 **모듈형 정적 웹 플랫폼**입니다. 기존 단일 `index.html` 번들(v2.0)을 해체해 **127개 고유 앱**(교과 수학 개념 35 · 수학 게임 85 · 실생활 응용 7)을 개별 HTML 파일로 분리하고, 격리 실행기와 2022 개정 교육과정 탐색 체계를 도입했습니다.

---

## 🌟 v3.0 핵심 특징

- **개별 파일 동적 로드 & 격리 실행기 (`frame/app-runner.html`)**: 각 앱을 개별 파일로 분리해 초기 로딩을 경량화하고, 화이트리스트 검증(`data/apps-manifest.json`) 기반 `iframe.srcdoc` 격리 실행으로 앱 간 CSS/JS 충돌과 재진입 오류를 차단했습니다.
- **화면 탐색 기준 전환 (`2022 교육과정별 ↔ 기존 카테고리별`)**:
  - **2022 개정 교육과정별**: 수학 게임을 독립 탭으로 두고, 교과 개념·실생활 응용은 **초등 1~2/3~4/5~6학년군**, **중학교(`수학1·2·3`)**, **고등학교(`공통수학1·2`, `대수`, `미적분1`, `확률과 통계`, `기하`, `미적분2`, `경제수학`, `인공지능수학`, `수학과 문화`, `수학과제 탐구`)** 안에서 개념 탐구/실생활 응용으로 나누어 탐색합니다.
  - **기존 카테고리별**: 전체 / 교과 수학 개념 / 수학 게임 / 실생활 응용 탭으로 바로 확인합니다.
- **레이아웃 전환 (`🍎 맥 독 캐러셀 ↔ ⊞ 전체 카드 보기`)**: 커서 근접 확대 효과가 적용된 macOS Dock 스타일 캐러셀 + 중앙 프리뷰 스테이지(실시간 명예의 전당 TOP 3 포함)와 반응형 전체 카드 그리드를 자유롭게 전환합니다.
- **스포트라이트 포스트잇 가이드**: 메인 대시보드 첫 방문·`📌 사용법 투어` 및 각 앱 상단 `📌 포스트잇 사용법` 클릭 시 화면 해당 영역을 밝게 비추며 단계별 포스트잇으로 사용법을 안내합니다.
- **전용 SVG 아이콘 & PWA 매니페스트**: `assets/icons/mathlab-icon.svg`와 `manifest.webmanifest`를 브라우저 탭, 헤더 로고, 모바일 홈 화면 바로가기 아이콘에 통합 적용했습니다.
- **개인정보 0건 원칙 & 보안·법적 준수**: 회원가입·로그인·학번·성명 수집 없이 익명 닉네임(15자 이내)과 점수만 Firebase Realtime Database로 연동하며, `privacy.html`, `terms.html`, `usage.html`, `dorms.json`, `llms.txt`, `vercel.json` 보안 헤더를 기본 탑재했습니다.

---

## 📂 폴더 구조

```text
수학실험실_v3/
├─ index.html                  ← 경량 홈 대시보드 (라이트모드)
├─ manifest.webmanifest        ← PWA / 모바일 홈 화면 바로가기 설정
├─ vercel.json                 ← 정적 배포 및 보안 응답 헤더 설정
├─ privacy.html                ← 개인정보처리방침
├─ terms.html                  ← 이용약관
├─ usage.html                  ← 저작권 및 이용 범위 안내
├─ dorms.json                  ← 도름스체크 호환 권리·법적 메타 정보
├─ llms.txt                    ← AI 도구·크롤러 대상 저작권 안내
├─ data/
│  └─ apps-manifest.json       ← 앱 메타데이터 & 2022 교육과정 매핑
├─ assets/
│  ├─ icons/mathlab-icon.svg   ← 전용 SVG 아이콘
│  ├─ css/                     ← tokens.css, home.css, runner.css, spotlight-guide.css
│  └─ js/                      ← home.js, app-bridge.js, firebase-bridge.js, spotlight-guide.js
├─ frame/
│  └─ app-runner.html          ← 공통 상단 툴바 + 화이트리스트 격리 실행기
├─ apps/
│  ├─ concepts/                ← 교과 수학 개념 35개 (.html)
│  ├─ games/                   ← 수학 게임 85개 (.html)
│  ├─ applications/            ← 실생활 응용 8개 (.html)
│  └─ _template/               ← 신규 앱 추가용 표준 템플릿 및 가이드
└─ docs/
   ├─ TASKS.md
   ├─ DECISIONS.md
   └─ FIREBASE_RULES.json      ← Firebase Realtime DB 최소 권한 보안 규칙
```

---

## 🚀 실행 및 배포 방법

### 1. 로컬에서 실행하기
`data/apps-manifest.json`과 개별 앱 HTML을 동적으로 불러오므로 `file://` 직접 열기 대신 로컬 HTTP 서버로 실행하세요.

```bash
npx -y http-server -p 4173 -c-1
```
실행 후 브라우저에서 `http://127.0.0.1:4173/index.html`로 접속합니다.

### 2. Vercel 배포하기
1. GitHub 저장소(`ygywam/Mathlab`)를 Vercel 프로젝트에 연결합니다.
2. 별도 빌드 명령(`Build Command`) 없이 정적 루트(`.`) 그대로 배포하면 `vercel.json` 보안 헤더와 함께 즉시 서비스됩니다.

### 3. Firebase 보안 규칙 적용
Firebase 콘솔의 Realtime Database → Rules 탭에 `docs/FIREBASE_RULES.json` 내용을 붙여넣고, Google Cloud 콘솔에서 웹 `apiKey`의 HTTP 리퍼러를 배포 도메인으로 제한하세요.

### 4. 신규 앱 추가 방법
`apps/_template/README.md` 안내에 따라 `apps/_template/app-template.html`을 복사해 새 앱 파일을 만들고 `data/apps-manifest.json`에 항목 1개를 추가하면 홈·검색·2022 교육과정 뷰·맥 독·공통 실행기에 자동 반영됩니다.

---

## 앱 추가·통합 및 집계

앱 수는 `data/apps-manifest.json`의 `apps` 목록을 기준으로 계산합니다. 앱 HTML과 맞춤 가이드도 함께 정리하세요.

1. Node.js 20 이상에서 `node scripts/app-counts.cjs --write`로 매니페스트와 README의 집계를 갱신합니다.
2. `node scripts/app-counts.cjs`로 ID, 경로, 실제 파일, 가이드와 집계가 일치하는지 확인합니다.
3. 변경 파일을 스테이징합니다. 이 저장소의 검사 훅은 `git config --local core.hooksPath .githooks`로 각 작업 사본에서 한 번 활성화합니다. 훅은 커밋할 내용만 읽고 불일치하면 커밋을 중단합니다.

## © 저작권 및 이용 범위

- **제작자**: 기록조율사 (서울외국어고등학교 교사 조용희) · Instagram `@record_tuner`
- **허용**: 교실 수업, 학생 자기주도 탐구, 학급 내 비영리 학습 목적의 웹 접속 및 실행은 자유롭게 이용할 수 있습니다.
- **금지**: 원작자의 명시적 서면 허락 없이 본 서비스의 소스코드, 개별 앱 파일, 구조, 디자인을 수정·개작, 재사용, 복제 또는 재배포하는 행위를 금지합니다. (상세: `usage.html`)
