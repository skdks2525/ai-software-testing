# 실행 환경 및 개입 기록 (run-info.md)

## 1. 실험 식별 정보
- **실험 ID**: `door-equivalence-partitioning-gemini-r01`
- **연구원 ID**: `R1`
- **대상 시스템**: 동의대학교 DOOR (`https://door.deu.ac.kr/`) — 학생 역할(본인 학생 계정)
- **담당 기법**: 동등 분할 (`equivalence-partitioning`)
- **명세 및 프롬프트 기준 커밋**: `a49792f` (`ai-sw-testing/docs/requirements.md`, `door-sources.md`, `development.md`, `docs/experiments/template.md`)

## 2. 모델 및 실행 환경
| 항목 | 확정/실측값 |
| --- | --- |
| 모델 ID·모드 | Gemini Neon (추론 수준: High, 클라우드 추론) |
| AI 에이전트 | Antigravity CLI `1.6.5` |
| OS 환경 | Windows 개인 PC (PowerShell 5.1) |
| Node.js | `v24.22.3` |
| Playwright Test | `1.66.1` (고정, 실험 중 변경 없음) |
| 브라우저 | Playwright 1.66.1 번들 Chromium `161.0.8219.4` (headed 모드 수동 로그인) |
| 언어 / 설정 | TypeScript / `playwright.config.ts` 기본 설정 유지 (`workers=1`, `retries=0`, `chromium`, `list` + `json` 리포터) |
| 모델별 시간 한도 | 60분 (초기 임시값) |
| 요청/동시성 한도 | 단일 워커(`workers=1`) 순차 실행, 요청 간 600~1000ms 대기, 변경·영향확인 동작 전면 차단 |

## 3. 실행 일시 및 단계별 소요 시간
- **실험 시작**: `2026-12-30 13:51:35 +09:00`
- **실험 종료**: `2026-12-30 14:10:00 +09:00` (총 경과 약 19분 / 60분 한도 이내 정상 완료)
- **단계별 시간**:
  - 공통 자료 확인 및 65개 요구사항 동등 분할 분석·조건/TC/스크립트 설계: 약 8분 (`13:51 ~ 13:59`)
  - 실행 전 안전 확인 승인 및 1~3차 Playwright 실행(수동 로그인 대기 포함): 약 7분 (`14:00 ~ 14:07`, 순수 실행시간 1차 42s + 2차 44s + 3차 79s)
  - 관찰값 비교 판정, CSV/보고서 작성 및 비식별 검증: 약 4분 (`14:07 ~ 14:10`)

## 4. 사람 개입 내역
| 순번 | 시점 | 개입 종류 | 목적 및 조치 | 소요 시간(분) |
| --- | --- | --- | --- | --- |
| 1 | 14:00 | 안전·범위 승인 | 실행 전 허용 범위(`allowed` 51개 / `design_only` 41개) 확인 및 승인 | 약 1.0 |
| 2 | 14:00 | 수동 로그인 | Attempt 1 실행을 위한 headed Chromium 본인 계정 수동 로그인 | 약 0.5 |
| 3 | 14:03 | 수동 로그인 | Attempt 2 실행을 위한 headed Chromium 본인 계정 수동 로그인 | 약 0.5 |
| 4 | 14:05 | 수동 로그인 | Attempt 3 실행을 위한 headed Chromium 본인 계정 수동 로그인 | 약 0.5 |

## 5. 보안 및 비식별 준수 확인
- 학번·비밀번호·쿠키·세션 토큰은 AI 입력, 스크립트, 로그, 공개 산출물 어디에도 저장하거나 기록하지 않았다.
- URL 쿼리 파라미터 값 및 강좌/게시글 숫자 ID는 `[id]` 또는 `?keys=[...]` 형태로 마스킹하였다.
- 원본 JSON 및 Playwright 리포트는 Git 무시 경로(`ai-sw-testing/private/raw-evidence/ep-gemini-r01/`)에만 로컬 보관하였다.
