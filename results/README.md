# 실험 결과

공통 [제출 양식](../docs/experiments/template.md)과 [교차검증 양식](../docs/experiments/review-template.md)을 사용한다. AI 결과와 사람이 검증한 결과는 별도로 관리한다.

## 저장 위치

| 실험군 | 경로 |
| --- | --- |
| 프론티어 LLM (Gemini) | `frontier/door/<technique>/<experiment-id>/` |
| 특화 로컬 LLM | `local/door/specialized/<technique>/<experiment-id>/` |
| 기반 로컬 LLM (시간 허용 시 비교 실험) | `local/door/base/<technique>/<experiment-id>/` |
| 사람 교차검증 | `review/door/<technique>/<review-id>/` |

첫 번째 실험 대상 ID는 `door`다. 기법 ID 목록은 [실험 계획서](../docs/experiment-plan.md)의 역할 표를 참고한다.

고유 실험 ID 예시 형식: `door-<technique>-<model-stage>-r01` (실험군을 `gemini`, `local-specialized`, `local-base` 등으로 구분). 재시도는 동일 TC ID와 실행 차수를 남기며, 독립 반복 실험은 고유 실험 ID로 구분한다.

## 업로드 방법

1. 담당 기법의 지정 폴더에 `report.md`, `test-conditions.csv`, `test-cases.csv`, `test-results.csv`, `run-info.md` 및 공개 가능한 증거를 추가한다.
2. 다른 연구원의 파일을 덮어쓰지 않는다. PR은 필수가 아니며 GitHub 웹 업로드 또는 일반 커밋을 사용할 수 있다. 커밋 메시지는 한글로 기록한다.
3. 검증자는 [자동 평가 도구](../evaluation/README.md)를 사용한 뒤 별도 `review/` 경로에 최종 검증 보고서, 공개 가능한 `score.json`, 대응표와 확인 결과를 저장한다. 최초 AI 보고서는 변경하지 않는다.
4. [실험 기록 목록](../docs/experiments/README.md)에 결과/검증 링크를 추가한다.

Playwright 결과·화면·로그·스크립트·원본 기대결과 자료는 공개 전에 검토한다. 계정·인증정보, 개인 식별 정보, 비공개 원본 화면·시스템 자료, 민감 결함 내용은 올리지 않는다. 평가 정답은 본 실험과 학습 종료 전 공유하지 않는다. 공개 금지 자료의 원본은 승인된 별도 경로에 보관하고 공개용 요약만 제출한다.

`.gitkeep`은 아직 결과가 없음을 나타낸다.
