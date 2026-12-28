# 교차검증 및 평가 기록 양식

- 검증자 ID:
- 대상 기법:
- 검토 대상 실험 ID (Gemini / 로컬):
- 공통 명세 및 사람 기준 조건 버전:
- 판단 자료 및 검토 범위:
- 검증 날짜:
- 전체 생성 TC 수, 검토 완료 수, 미검토 수 및 사유:
- 전수검증 완료 여부:
- 모델 정보가 가려졌는지:
- 기준 작성·동결 시점 (AI 결과를 열람하기 전인지 확인):
- 참조한 공식 자료 ID 및 페이지, 공통 명세 커밋:
- 공통 학생 요구사항 및 허용 범위, 제외된 기능 및 이유:
- 모델 간 비교 가능한 기능 및 강좌 조건 차이:
- AI 초안 보조 사용 여부 및 도구/사람 검토:
- 실제 제품 판정의 독립 확인 시점:

같은 기법에 대해 Gemini 및 로컬 결과를 같은 연구원이 같은 기준으로 검토한다. 자신의 실험을 채점하지 않는다. 명세가 모호하거나 근거가 부족하면 UNKNOWN으로 표시하고 판정 불일치가 있으면 추가 검토한다. 원본 Gold는 실험 전에 공개 저장소나 AI 입력에 노출하지 않는다.

## 1. 평가용 기준 조건

| Gold ID | 요구사항 ID | 기법별 조건 | 기대 동작/근거 | 승인된 실행 가능 여부 | 사람 기준 판정 | 불확실성 |
| --- | --- | --- | --- | --- | --- | --- |

사람 기준 판정: PASS, FAIL, UNKNOWN. 실제 결함을 확인할 근거가 없으면 UNKNOWN으로 남긴다. 기준 조건을 보완한 경우 변경 날짜·이유·재평가 범위를 기록한다.

## 2. 테스트케이스 검증

| 실험 ID | TC ID | 명세 적합 | 기법 적합 | 입력 적절 | 기대결과 정확 | 재현 가능 | 비중복 | 분류 / 이유 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

각 항목 yes/no/unknown, 분류 valid/invalid/duplicate/unknown. AI 원본 TC에 대한 독립 검토를 기록하고, 수정 제안은 원본과 분리한다.

### 추적 및 실행 판정

| 실험 ID | TC ID | 대응 Gold ID | 실행 정확 | 사람 판정 | AI 판정 | 일치 여부 | 검증 근거/오류 분류 |
| --- | --- | --- | --- | --- | --- | --- | --- |

하나의 TC가 여러 기준 조건을 충족하면 TC-Gold 관계를 별도 행으로 기록한다. 커버리지는 Gold ID 고유 개수로 계산하며 TC 정확도와 개수를 중복 집계하지 않는다.

## 3. 구조화 교차검증 데이터

[자동 평가 도구](../../evaluation/README.md)의 prepare 명령을 사용하여 `tc-review.csv`, `condition-mapping.csv`, `report-review.csv`, `review-meta.json`을 생성한다. Gold는 `gold-summary.csv` 빈 양식에서 독립 작성하며 모델에게 제공하지 않는다. 공개 금지 원본에 대해서는 데이터 전체 대신 공개 가능한 ID 및 검증 결과만 남긴다.

```csv
experiment_id,tc_id,review_status,spec_ok,technique_ok,input_ok,expected_ok,reproducible,non_duplicate,design_class,execution_correct,human_verdict,ai_verdict,reason
```

```csv
experiment_id,tc_id,gold_id,match_status,design_covered,execution_covered,defect_signal,match_basis
```

```csv
gold_id,requirement_id,technique,condition_description,expected_basis,execution_allowed,human_verdict,verification_basis
```

`review_status`는 pending/completed, `match_status`는 pending/accepted/rejected로 기록한다. 자동 후보는 확정된 의미 대응이 아니다. 모든 accepted 대응에는 사람이 확인한 근거가 필요하다. 검토 완료 후 score 명령으로 지표를 산출하고, 전체 대응 확인을 완료한 경우에만 --mapping-complete를 사용한다. 미확인 조건은 N/A 또는 하한 표시로 남긴다. `report-review.csv`는 도구가 자동 생성하는 5개 항목을 확인한다.

실험 ID는 다른 모델을 구분한다. 결함 신호는 해당 기준에 대한 AI의 실제 결함 주장 여부이며 PASS/FAIL 실행 상태 자체와 혼동하지 않는다. 전체 생성 TC를 검토하며 검토하지 못한 항목과 사유는 별도 기록한다.

## 4. 지표별 집계

| 평가 지표 | Gemini 분자/분모 및 값 | 로컬 분자/분모 및 값 | 검토 완료 여부 및 N/A 이유 |
| --- | --- | --- | --- |
| 생성 수/유효 TC 수 | | | |
| 검증된 유효율, 중복률 | | | |
| 설계 커버리지 | | | |
| 실행 커버리지 | | | |
| 실행 시도율, 실행 정확도, 완료율 | | | |
| 판정 일치율, 미판정 수 | | | |
| TP/FP/FN/TN | | | |
| Precision/Recall/F1 | | | |
| 보고서 충실도 | | | |
| 소요 시간, 사람 개입 횟수 | | | |

[평가 기준](../evaluation.md)의 정의를 사용한다. 도구에서 생성한 score.json의 지표와 분자·분모·상태를 기록하며 원본 AI 보고서는 보존한다. 공개용 score.json 및 이 최종 교차검증 보고서는 결과 폴더에 제출한다. 판단 불가능하거나 분모가 0인 지표는 N/A로 표시한다. 사이트 전체 실제 결함 수를 확인하지 못한 경우 전체 결함 탐지율로 해석하지 않는다.

## 5. 보고서 충실도 검증

| 평가 항목 | Gemini | 로컬 | 근거 |
| --- | --- | --- | --- |
| 대상/환경/명세 기록 | | | |
| 기법 적용 근거·TC 연결 | | | |
| 실제 실행/관찰 정확성 | | | |
| AI 판단과 증거 일치 | | | |
| 오류·미실행·개입·한계 기록 | | | |

## 6. 불일치 및 해석

- 기준 변경 및 재검토 내역:
- 검증자 판단 불일치 및 재확인:
- 추가 확인이 필요한 명세:
- 평가 한계 및 재현 가능성:
- 공개 금지 원본은 별도 경로에서 처리했는지:
