# 신규 앱 추가 가이드 (수학실험실 v3.0)

1. `apps/_template/app-template.html`을 복사하여 카테고리 폴더(`apps/concepts/`, `apps/games/`, `apps/applications/`)에 새 파일(예: `games_new_puzzle.html`)로 저장합니다.
2. 파일 안의 `APP_ID`를 고유한 영문 ID(예: `'new-puzzle'`)로 바꾸고, `mount` / `reset` / `destroy` 내부를 구현합니다. (라이트모드 유지, 개인정보 저장 금지)
3. `data/apps-manifest.json`의 `apps` 배열에 아래 형식으로 1개 항목을 추가합니다:
   - `curriculumBand`: `'elem-1-2' | 'elem-3-4' | 'elem-5-6' | 'middle' | 'high' | 'all'`
   - `curriculumSubject`:
     - 초등: `'수와 연산' | '변화와 관계' | '도형과 측정' | '자료와 가능성'`
     - 중학: `'수학1' | '수학2' | '수학3'`
     - 고등: `'공통수학1' | '공통수학2' | '대수' | '미적분1' | '확률과 통계' | '기하' | '미적분2' | '경제수학' | '인공지능수학' | '수학과 문화' | '수학과제 탐구'`
   - `appType` / `curriculumRole`: `'concept' | 'application' | 'game'`
4. `index.html`은 건드리지 않아도 검색, 2022 교육과정 뷰, 기존 카테고리 뷰, 맥 독 캐러셀, 공통 상단 툴바, 명예의 전당에 자동 반영됩니다.
