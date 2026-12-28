# 공통 실험 자료

연구원은 동일한 버전의 명세·프롬프트·평가 기준을 사용한다.

| 순서 | 문서 |
| --- | --- |
| 1 | [실험 계획서](experiment-plan.md) |
| 2 | [학생 기능 요구사항](requirements.md) · [공식 자료](door-sources.md) |
| 3 | [공통 실험 수행 가이드](development.md) |
| 4 | [공통 및 기법별 프롬프트](../prompts/README.md) |
| 5 | [결과보고서 양식](experiments/template.md) |
| 6 | [평가 및 교차검증 기준](evaluation.md) |
| 7 | [Gold 작성 가이드](../evaluation/reference/README.md) |
| 8 | [자동 평가 도구](../evaluation/README.md) · [교차검증 양식](experiments/review-template.md) |
| 9 | [결과 제출 규칙](../results/README.md) |

## 실행 전 확인

- [ ] 학생 기능 초기 명세 배포 및 실제 실행 허용 범위 확인 (현행 기능은 연구원별 확인)
- [x] 공통 모델: Gemini Neon
- [x] 공통 Playwright Test: 1.66.1 / Chromium
- [ ] 권장 Antigravity CLI 및 High 추론 설정의 공통 사용 가능 여부·버전 확인
- [x] 기법별·모델별 실험 시간 한도 초기값: 60분 (임시값)
- [x] 교차검증: 모델·기법별 전체 TC 전수검증
- [ ] 공통 실행 환경 동작, 허용 실행량 및 최종 시간 한도 확인
- [ ] 기법 및 교차검증 담당자 배정
- [ ] 독립 Gold 기준 작성 및 동결(검증 대상 AI 결과 열람 전)
- [ ] Python 3.10 이상에서 평가 도구 실행 확인

[연구 개요](project.md) · [설계 결정 기록](decisions/README.md) · [실험 기록](experiments/README.md) · [종합 보고서](report/README.md)
