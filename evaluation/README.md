# WebTestBench 기반 자동 평가 도구

허가된 DOOR 학생 기능의 실험을 교차검증하기 위한 로컬 CLI다. Python 3.10 이상 표준 라이브러리를 사용한다.

- **자동:** 공통 CSV 형식·ID 연결 검증, 같은 요구사항 안의 조건 대응 후보 추천, 전체 검토 목록 생성, 정량 지표 계산, 모델별 결과 CSV 취합
- **사람 확인:** 독립 Gold 기준 작성, 후보 의미 대응 확정, 기법과 기대결과 유효성, 실제 실행 증거 및 결함 여부, AI 보고서 충실도
- 문장 유사도는 조건 대응 후보 추천에만 쓴다. 실제 의미·기대결과·실행의 옳고 그름을 판정하지 않는다.
- 공개된 WebTestBench v0.0의 커버리지·결함 분류·Precision/Recall/F1 평가 개념을 독립적으로 구현했다. 원본 코드의 LLM 판정 API나 전체 벤치마크를 설치하지 않는다. 원본과 동일한 벤치마크 점수 또는 검증된 제품으로 주장하지 않는다.
- 참고: [WebTestBench 논문 3.3절](https://arxiv.org/html/2603.25226v1), [원본 저장소 및 라이선스](https://github.com/friedrichor/WebTestBench), [v0.0 평가 코드](https://github.com/friedrichor/WebTestBench/blob/v0.0/eval/scoring.py), [ISTQB CTFL v4.0.1](https://istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/).

## 진행 순서

```mermaid
flowchart TD
    A["공통 명세"] --> B["AI 실험 보고서 및 CSV 제출"]
    A --> C["다른 연구원: 독립 Gold 기준 작성"]
    B --> D["prepare: 형식 검증 · 전체 검토 목록 · 조건 대응 후보"]
    C --> D
    D --> E["연구원: 대응 확정 · 전체 TC 검증 · 결함 확인"]
    E --> F["score: 커버리지 · 정확도 · 결함 탐지 지표 계산"]
    F --> G["교차검증 보고서 + 평가 JSON 제출"]
    G --> H["aggregate: 모델 및 기법별 비교 CSV"]
```

## 1. 입력 준비

- 실험 폴더: [공통 결과보고서 양식](../docs/experiments/template.md)의 `test-conditions.csv`, `test-cases.csv`, `test-results.csv`, `report.md`, `run-info.md`.
- Gold: [독립 Gold 작성 가이드](reference/README.md)를 먼저 확인하고 [reference/gold-summary.csv](reference/gold-summary.csv)의 빈 헤더를 복사해 **모델 결과를 보기 전에** 사람이 독립적으로 작성한다. 같은 기법의 Gemini·로컬 실험에 동일 파일을 사용한다. 확정된 학생 요구사항 ID에 연결된 확인된 기준 조건만 입력한다. 범위 밖 기능과 미확인 후보는 제외한다. 실행이 허용되는 조건은 `execution_allowed=yes`, 그 외는 `no` 또는 `unknown`. 독립적으로 실제 판정이 확인된 경우에만 `human_verdict=PASS/FAIL`, 미확인 시 `UNKNOWN`. PASS/FAIL에는 `verification_basis`가 필요하다.
- Gold 원본과 실제 검증 자료는 로컬 `private/` 등 승인된 경로에 보관한다. 공개 저장소에는 평가 기준 답안, 인증정보, 원본 실행 로그, 민감한 결함 세부내용을 올리지 않는다.
- 각 실행에는 고유 실험 ID 및 기법 ID가 필요하다.

## 2. prepare — 검토 자료 만들기

저장소 루트에서 실행한다. 아래 값은 경로 예시이며 실제 실험 ID와 경로로 바꾼다. Python 3 명령이 `python3`인 환경에서는 이를 사용한다.

```powershell
python evaluation/scoring.py prepare --run "results/frontier/door/equivalence-partitioning/door-ep-gemini-r01" --gold "private/gold-ep.csv" --experiment-id "door-ep-gemini-r01" --technique equivalence-partitioning --out "private/review-ep-gemini" --sample-size 0
```

이번 DOOR 사례 연구는 전수검증으로 확정했다. `--sample-size 0`(기본값)을 사용해 전체 TC의 검토 목록을 생성한다. 도구에 표본 추출 옵션도 있으나 이번 실험에서는 사용하지 않는다. 조건 대응 후보는 전체 TC에서 만들되 문장 유사도만으로 확정하지 않는다.

생성 파일:

- `tc-review.csv`: 검토 대상 TC, 기법 및 설계/실행/판정 확인 체크리스트
- `condition-mapping.csv`: 같은 요구사항에서 유사한 기준 조건 후보 (최대 3개/TC, 초기 상태 pending)
- `report-review.csv`: 5가지 보고서 충실도 항목
- `review-meta.json`: 전체 TC 수 및 검토 대상 ID (도구의 표본 관련 메타데이터 포함)

준비 단계는 기존 검토 파일을 덮어쓰지 않는다. 대상 폴더를 새로 지정한다.

## 3. 사람 교차검증

동일 기법의 Gemini·로컬 결과는 같은 검증자가 같은 Gold로 확인한다. 자동화된 후보는 누락 또는 오매칭 가능성이 있으므로 반드시 필요한 조건 대응을 확인한다. 모든 확인 항목의 `yes/no/unknown`을 결정한다. 명세 불명확 또는 증거 불충분은 `unknown`/ `UNKNOWN`으로 남긴다.

### tc-review.csv
- `review_status`: pending / completed. 검토를 완료한 행만 지표 산출에 사용된다.
- 6개 설계 체크: yes/no/unknown. `design_class`: 중복이면 duplicate, 하나라도 불충족이면 invalid, 모두 충족하면 valid, 그렇지 않으면 unknown.
- `execution_correct`: 의도한 테스트 절차 및 실제 결과가 독립 확인되었는지.
- `human_verdict`: PASS/FAIL/UNKNOWN. `ai_verdict`는 최초 실행 데이터 그대로 유지.
- `reason`: 근거와 불확실 사항.

### condition-mapping.csv
- `match_status`: 검증 전 pending, 실제 의미 대응이 맞으면 accepted, 아니면 rejected.
- 추천되지 않은 유효한 대응을 직접 추가한다. 각 실험 ID·TC ID·Gold ID 조합은 한 번만 입력한다. 대응이 없는 행은 제거하거나 rejected로 확정한다.
- `design_covered`: 기준 조건을 실제로 만족하는 유효한 테스트 설계인지.
- `execution_covered`: 승인 범위에서 해당 조건을 실제로 의도대로 실행했는지.
- `defect_signal`: 해당 Gold와 연결된 실제 AI 결함 주장(완료된 FAIL 관찰)이 있는지. 제품의 실제 결함 여부 자체는 Gold에 기록한다.
- 각 accepted 행의 `match_basis`에 사람이 확인한 근거를 적는다(자동 후보 문자열만 남기면 오류 처리). 위 세 항목은 yes/no/unknown.

### report-review.csv
각 항목별 실제 충족 여부와 근거를 작성한다. 파일의 존재 여부만으로 사실 충실도를 확정하지 않는다.

## 4. score — 자동 정량 평가

```powershell
python evaluation/scoring.py score --run "results/frontier/door/equivalence-partitioning/door-ep-gemini-r01" --gold "private/gold-ep.csv" --experiment-id "door-ep-gemini-r01" --technique equivalence-partitioning --model gemini --review "private/review-ep-gemini" --out "private/review-ep-gemini/score.json" --mapping-complete
```

**`--mapping-complete`는 전체 기준 조건과 대응을 사람이 실제로 확인했을 때만 지정한다.** 전체 TC의 타당성 검토와 전체 조건 대응 검토는 별개이며 둘 다 완료해야 한다. 미검토 항목이 남으면 전수검증 완료로 주장하지 않는다. pending 또는 unknown 대응이 남으면 최종 커버리지/결함 지표를 확정하지 않는다. 이 플래그가 없으면 커버리지는 확인된 하한만 표시하고 결함 탐지 Precision/Recall/F1은 N/A 처리한다.

출력 값은 비율 0~1이며 `numerator`, `denominator`, `value`를 함께 저장한다. 분모가 0이면 null(N/A)이다. 결함을 양성(positive)으로 두고, 확정된 실행 가능 Gold 조건에서 TP/FP/FN/TN을 계산한다. 미탐지는 결함 신호 없음으로 보되 제품이 정상 실행되었다고 주장하지 않는다. 독립적으로 실제 결함이 있는 기준 조건이 없으면 Recall과 F1은 N/A이며, Precision은 확인된 AI 결함 주장 분모가 있을 때만 값이 생긴다.

TC 평가에는 최초 기록된 시도 및 검토 대상의 분모를 적용한다. 재시도 횟수를 별도 보고한다. 최초 시도에 사람이 개입했는지는 도구가 자동 판별하지 않으므로 `run-info.md` 기록과 함께 검증한다. 실행 시간 합은 전체 실험 경과 시간이 아니다. 보고서 미충족/unknown, 미실행, 승인 범위 위반 의심 등은 별도 표시한다.

## 5. 제출 및 종합

- 최초 AI 보고서를 수정·덮어쓰지 않는다.
- 사람의 [교차검증 보고서](../docs/experiments/review-template.md)에 자동 평가 결과와 확인 사항을 기록한다.
- 공개용으로 검토한 `score.json`(ID·경고 등에 민감한 내용이 없는지 확인)과 검증 보고서 및 공개 가능한 대응표를 `results/review/door/<technique>/<review-id>/`에 제출한다. 원본 Gold·민감한 증거는 공개 금지.
- 모델별 지표를 기법 단위로 모으려면 다음 명령을 사용한다.

```powershell
python evaluation/scoring.py aggregate --inputs "private/review-ep-gemini/score.json" "private/review-ep-local/score.json" --out "private/comparison.csv"
```

종합 CSV는 실행별 지표·분자·분모·상태(N/A, LOWER_BOUND, REVIEWED)를 보존한다. 기법별 비교 및 공통 기법의 평균은 보고서 작성 단계에서 비교 조건과 미검증 항목을 확인하여 실시한다. 검증된 조건의 결과를 사이트 전체 정확도로 일반화하지 않는다.

## 시험

```powershell
python -m unittest discover -s evaluation/tests -v
```

가상의 데이터로 지표 계산, 미확인 조건, 불완전한 검증 상태를 시험한다. DOOR 실서비스에 접속하거나 계정을 사용하는 코드가 아니다.
