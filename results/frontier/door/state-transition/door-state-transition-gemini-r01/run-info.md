# 실험 실행 정보 (`run-info.md`)

- **실험 ID**: `door-state-transition-gemini-r01`
- **연구원 ID**: R5
- **대상 시스템**: 동의대학교 DOOR (`https://door.deu.ac.kr/`) — 학생 역할(연구원 본인 학생 계정)
- **담당 기법**: 상태 전이 (`state-transition`) — 커버리지 기준: 유효 전이 커버리지 (Valid Transitions)
- **명세 기준 커밋**: `a49792f` (`docs/requirements.md` 기본 65개 `DOOR-REQ-STU-001~065`) + 현행 확인 및 추가 후보 34개 (`CAND-01~CAND-34`, `private/r5-prep/door-feature-checklist.md`)
- **프롬프트 출처**: `private/r5-prep/state-transition-prompt-ready.md` (비공개 로컬 프롬프트 파일, 저장소 미포함)
- **Gold 노출 여부**: 미열람·미참조 (`private/gold/` 및 `private/r5-prep/sensitive-observations-private.md` 절대 미접근)

## 환경 및 버전 실측값

| 항목 | 프롬프트/가이드 기준 | 실제 측정값 | 차이 및 비고 |
| --- | --- | --- | --- |
| 모델 | Gemini Neon (High) | Gemini Helium (High) | 세션 시작 직후 사용자가 모델 설정을 전환하여 진행(결과 해석·비교 시 모델 차이 명시 필요) |
| 추론 위치 | 클라우드 | 클라우드 | 동일 |
| AI 에이전트 | Antigravity CLI 1.6.6 | Antigravity CLI `1.6.7` | 소수 패치 버전 차이 (`+0.0.1`) |
| Playwright Test | `@playwright/test` `1.66.1` | `1.66.1` | 일치 (실험 중 버전 미변경) |
| 브라우저 | 번들 Chromium (`chromium-1260`) | `chromium-1260` (`headless: false`) | 일치 |
| Node.js | `v24.19.0` | `v24.19.0` | 일치 |
| 언어 / 러너 | TypeScript | TypeScript / Playwright Test | 일치 |
| OS | Windows 개인 PC | Windows (PowerShell 5.1) | 일치 |
| 동시성 / 재시도 | 순차 1 워커, 자동 재시도 0회 | `workers: 1`, `retries: 0` | 일치 (2·3차는 셀렉터 보정 후 별도 `attempt_no`로 분리 실행) |
| trace/screenshot/video | 비식별 원칙 | `off` / `off` / `off` | 개인정보·원본 화면 미수집 |

## 일시·시간 한도 및 단계별 소요 시간

- **시간 한도**: 60분 (초기 임시값, `20:13:08` ~ `21:13:08` KST)
- **실험 시작**: `2026-12-31T20:13:08+09:00` (모델 전환 후 재전송: `20:14:05+09:00`)
- **종료 시각**: `2026-12-31T20:29:00+09:00` (예상 마무리)
- **전체 경과 시간**: 약 16분 (한도 내 정상 종료)
- **단계별 소요 (대략치, 벽시계 기준)**:
  - 명세/양식 확인 및 상태 전이 모델·조건·TC 설계(`test-conditions.csv`, `test-cases.csv`): 약 7분 (`20:13` ~ `20:20`)
  - Playwright 1차 실행 (`attempt_no=1`, 54개 `allowed` TC): 약 1.8분 (TC duration 합계 `96.95s`)
  - 2차 셀렉터 보정 스크립트 작성 및 실행 (`attempt_no=2`, 38개 TC): 약 3.3분 (실행 `1.6m`, TC duration 합계 `77.66s`)
  - 3차 최종 소규모 확인 스크립트 작성 및 실행 (`attempt_no=3`, 9개 TC): 약 2.4분 (실행 `39.4s`, TC duration 합계 `8.61s`)
  - 결과 집계·비식별 검증·보고서(`report.md`, `run-info.md`, `test-results.csv`) 작성: 약 1.5분

> **참고**: `test-results.csv`의 `duration_seconds` 합계는 전체 실험 경과 시간이 아닌 개별 TC 실행 시간 합계다.

## 허용·안전 조건 준수 내역

- **비밀번호·세션 미열람**: 모든 로그인(`DOOR-REQ-STU-003`)은 사람이 열린 Chromium 창에서 직접 수동 수행. 스크립트·AI·로그에 비밀번호·쿠키·세션 토큰·학번·성명·실제 강좌명·성적·URL 식별자·스택 추적을 기록하지 않음.
- **`design_only` 31개 요구사항(37개 TC)**: 자동화 스크립트에서 완전 제외(`not_run`).
- **금지 동작 차단**: `저장/제출/등록/신청/응시/다운로드/수업보기/재생/바로보기/삭제/수정/쪽지/시스템Q&A/QUICK/원격지원 프로그램/DOOR등록` 클릭 차단 필터 적용. `CAND-18` 시험 탭은 시험 제목·응시 버튼·점수를 수집하거나 클릭하지 않음.
- **로그아웃(`DOOR-REQ-STU-004`)**: 각 실행 세션 종료 시 마지막에 1회만 수행.
- **비식별 주의 조치**: 1차 실행 시 로컬 `private/r5-exec/`(Git 미추적)의 메뉴 스냅샷에 상단 계정명이 포함되었으나, 2·3차에서는 미수집 구조로 수정했으며 공개 디렉토리(`results/`)의 모든 CSV·MD·스크립트에는 개인정보가 포함되지 않음을 확인함.

## 사람 개입 내역

| 시점 | 종류 | 원인 | 조치 | 횟수 |
| --- | --- | --- | --- | --- |
| 실행 전 (`20:20`) | 안전·권한 승인 | 실행 전 권한·안전 조건 확인 지침 | 사용자가 `allowed` 54개 TC 실행 승인 | 1 |
| 1차 실행 (`20:20`) | 수동 로그인 | `DOOR-REQ-STU-003` 인증정보 AI 미제공 원칙 | 연구원 본인이 Chromium 창에서 직접 로그인 | 1 |
| 2차 보정 실행 (`20:23~20:24`) | 수동 로그인 및 실행 승인 | 1차 셀렉터 오매칭 보정 재실행 | 새 세션에서 수동 로그인 | 1 |
| 3차 보정 실행 (`20:26~20:27`) | 승인 및 수동 로그인 | 남은 9개 미확인 항목 최종 확인 승인 | 연구원 선택(`3차 진행`) 및 새 세션 수동 로그인 | 1 |
| 실행 중 (`20:22`) | 시간 한도 안내 | 60분 실험 타이머 공유 | 한도 도달 시 즉시 중단 및 보고 약정 | (감독 메모) |

## 공개 산출물 및 로컬 비공개 원본 경로

- 공개 제출 경로: `results/frontier/door/state-transition/door-state-transition-gemini-r01/`
  - `report.md`, `run-info.md`, `test-conditions.csv`, `test-cases.csv`, `test-results.csv`, `scripts/playwright.config.ts`, `scripts/door-state-transition.spec.ts`
- 로컬 비공개 원본 경로(`.gitignore` 제외): `private/r5-exec/` (Playwright JSON 리포트, 1~3차 관찰 JSON, 2·3차 보정 스크립트)

## 담당자(R5) 실측 개입 확인 기록

> 최초 AI 보고서(`report.md`)는 원문 보존 원칙에 따라 수정하지 않으며, 연구원(R5)이 실험 중 실시간 측정한 CLI 권한 승인 횟수 및 종료 시각을 별도 보완 기록한다.

- **실측 경과 시간**: 약 16분 (`20:14` ~ `20:30` KST, 60분 한도 내 정상 완료)
- **실측 사람 개입 세부 횟수**:
  - CLI 도구/명령 실행 권한 승인 (`--mode accept-edits` 환경): **총 17회** (`20:15` 2회, `20:19` 3회, `20:21` 2회, `20:21~20:28` 5회, `20:28~20:30` 5회)
  - 실행 전 안전 조건 확인 및 3차 진행 승인: **총 2회**
  - 본인 학생 계정 수동 로그인 대행 (1~3차 세션): **총 3회**
- **최종 공개 전 검토**: `evaluation/scoring.py` CSV 스키마·UTF-8 BOM 검증 통과 및 공개 산출물 내 개인정보·민감 결함 미포함 확인 완료.
