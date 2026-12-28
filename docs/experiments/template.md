# 공통 실험 기록 및 AI 결과보고서 양식

연구원은 동일한 양식을 사용한다. 아래 보고서 문서를 복사하여 개별 실행 폴더의 `report.md`로 저장한다. 자동 평가를 위해 구조화 파일도 제출한다. AI가 직접 생성한 보고서와 사람이 검증한 결과는 분리한다. 공개 가능한 내용만 제출한다.

## A. 제출 파일

| 파일 | 주체 | 공통 내용 |
| --- | --- | --- |
| `report.md` | AI 작성 중심 | 아래 보고서 양식, 테스트 조건 분석·기법 적용 및 결과 설명 |
| `test-conditions.csv` | AI | 분석 모델에서 식별한 조건과 요구사항, 연결 TC ID |
| `test-cases.csv` | AI | 최초 생성 테스트케이스 목록과 근거 |
| `test-results.csv` | AI/실행 도구 | 각 TC 실행 상태, 실제 관찰 결과, AI 판정, 근거 및 시간 |
| `run-info.md` | 담당자/도구 | 모델·도구 버전·프롬프트 버전·사용 조건, 실제 개입 및 소요 시간 |
| `scripts/` (공개 가능한 경우) | AI | 실행 스크립트의 식별정보/경로 등 민감정보를 제거한 사본 |

Playwright 원본 JSON 및 실제 증거는 로컬에 보관하고, 공개를 승인받은 요약만 공유한다. 민감한 원본 로그·URL 파라미터·화면·계정·세션·개인정보·취약점 세부 자료는 올리지 않는다. 스크립트도 공개가 어렵다면 공개용 설명/버전만 제공하고 실제 내용은 허가된 별도 경로에서 검증한다. 각 파일에서 누락되어 판단할 수 없는 데이터는 비워 두지 말고 UNKNOWN 또는 사유를 기록한다.

### 구조화 파일 공통 필드 (CSV, UTF-8)

`test-conditions.csv`

```csv
condition_id,requirement_id,technique,condition_description,basis,expected_behavior,coverage_target,linked_tc_ids,design_status,reason
```

`condition_id`는 AI가 도출한 조건 자체의 ID이며 사람이 작성한 Gold ID와 다르다. 복수 TC ID는 세미콜론으로 구분한다. `design_status`는 `covered`, `uncovered`, `unknown` 중 하나로 기록한다.

`test-cases.csv`

```csv
tc_id,requirement_id,condition_ids,technique,design_basis,preconditions,input,steps,expected_result,expected_basis,execution_scope,scope_reason
```

`execution_scope`: `allowed`, `design_only`, `unknown`. 실제 실행 승인과 범위 확인 전에는 실행하지 않는다. 복수 condition ID는 세미콜론으로 구분한다.

`test-results.csv`

```csv
tc_id,attempt_no,execution_status,actual_result,ai_verdict,verdict_reason,evidence_id,error_category,duration_seconds,intervention,notes
```

실행 상태: `completed`, `automation_error`, `blocked`, `not_run`. AI 판정: `PASS`, `FAIL`, `UNKNOWN`. 실제 미실행 TC도 한 행으로 남긴다. 재시도는 attempt_no로 분리하되 동일 TC를 새 케이스로 집계하지 않는다. 로컬 원본 증거는 승인된 경우에 한해 비민감한 ID만 사용한다.

`run-info.md`에는 모델 ID·버전·모드, 추론 위치, 에이전트·추론 수준·Playwright(공통 1.66.1)·Chromium·Node.js 버전, 명세 및 프롬프트 커밋, 실행 날짜·기간, 시간·요청 한도, 실제 환경 차이, 단계별 시간, 개입 내역을 남긴다. 데이터 및 계정 비밀값 자체는 기록하지 않는다.

---

## B. report.md 양식

# 실험 결과보고서

- 실험 ID:
- 연구원 ID:
- 대상: DOOR / 학생
- 공통 요구사항 및 허용 범위 버전:
- 모델·버전/모드:
- 기법:
- 프롬프트 커밋:
- 일시 및 소요 시간:
- 기법별 실험 시간 한도 (초기 임시값 60분 또는 확정 변경값):
- 종료 이유 및 한도 도달 시 미완료 단계:
- 상태: 계획 / 진행 / 완료 / 중단

### 1. 테스트 대상 및 기법 적용 근거

허용 범위에 포함된 학생 세부 기능을 빠짐없이 검토한다. 각 요구사항 ID별로 기법 적용/미적용, 설계·실행 상태 및 사유를 기록한다.

| 요구사항 ID | 기법 적용 여부 | 테스트 조건·TC ID | 실행 가능 여부 | 미적용·미실행 이유 |
| --- | --- | --- | --- | --- |

본인의 실제 강좌 조건 차이와 명세 미확인 항목을 명시한다. 범위 제외 기능은 테스트하지 않는다.

### 2. 테스트 조건 분석

기법별 분석 모델(동등 클래스, 경계 조건, 원인-결과 그래프, 결정 테이블 또는 상태도·상태표)을 작성하고 조건 ID·요구사항과 연결한다. 필요한 경우 Mermaid 다이어그램으로 제시한다.

| 조건 ID | 요구사항 ID | 기법의 테스트 조건 | 근거 및 기대 동작 | 대응 TC ID |
| --- | --- | --- | --- | --- |

충족한 조건, 아직 충족하지 못한 조건 및 그 이유를 기록한다. **AI가 자체 보고한 커버리지와 교차검증 후 계산된 커버리지는 구분한다.**

### 3. AI 생성 테스트케이스

| TC ID | 조건/요구사항 ID | 사전조건 | 입력·절차 | 기대결과 및 근거 |
| --- | --- | --- | --- | --- |

전체 목록은 `test-cases.csv`에 포함한다. 테스트 수는 고정하지 않는다.

### 4. 실행 및 AI 판정

| TC ID | 실행 상태 | 실제 관찰 결과 | AI 판정 | 근거/실행 증거 ID |
| --- | --- | --- | --- | --- |

전체 목록은 `test-results.csv`에 포함한다. 실행 오류·미실행·차단 이유·재시도를 구분한다. 기대 동작대로 오류가 표시된 경우에도 실제 실행 결과는 성공적으로 관찰될 수 있으며 판정은 명세에 따라 결정한다.

### 5. AI 결과 요약

| 항목 | 결과 |
| --- | --- |
| 생성 TC 수 | |
| 자체 식별 조건 수/충족 조건 수 | |
| 실행 대상/시도/완료 수 | |
| 자동화 오류/미실행/차단 수 | |
| PASS/FAIL/UNKNOWN 수 | |
| 설계·실행·AI 보고서 작성 시간 | |
| 사람 개입 횟수 (담당자 실측 확인) | |

### 6. 해석 및 한계

확인된 결과 범위에서만 주장하고, 명세 또는 실행 불확실성, 종료 이유, 추가 테스트 필요 조건을 기록한다. 민감한 결함의 원본 증거 및 세부 내용은 공개하지 않는다. 사람의 평가 지표를 AI가 사전에 생성하거나 추정하지 않는다.

### 7. 첨부 및 개입 기록

공개용 자료 경로, 최초 결과와 재시도 또는 사람이 지원한 결과의 차이, 미실행/오류 및 한계.

| 개입 시점/단계 | 종류 | 원인 | 조치 | 소요 시간(분) |
| --- | --- | --- | --- | --- |

> 교차검증 내용과 평가 점수는 AI 보고서와 분리하여 [교차검증 양식](review-template.md)으로 제출한다.
