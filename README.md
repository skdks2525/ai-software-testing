# ai-software-testing

프론티어 및 로컬 LLM을 활용한 AI 기반 소프트웨어 테스팅·자동화·검증 연구.

## 연구 목적

AI가 테스트 조건 분석부터 테스트케이스 설계, 자동화 실행, 결과 판정 및 보고서 작성까지 수행할 수 있는지 평가한다. 사람의 독립 검증과 비교하여 정확도, 커버리지, 개입 수준 및 후속 연구 방향을 분석한다.

## 사례 연구: DOOR

- 대상: [동의대학교 DOOR](https://door.deu.ac.kr/)
- 범위: 학생에게 제공되는 기능 중 테스트가 허가된 전체 기능의 **블랙박스(명세 기반) 테스팅**
- 환경: 본인의 학생 계정, 개인 PC의 Playwright Test 1.66.1(Chromium·TypeScript)
- Gemini 실행 도구: Antigravity CLI 통일 권장 (편집기 자유 선택)
- 비교: 대학생 Google AI Pro의 Gemini Neon과 테스팅 특화 로컬 LLM
- 기법: 동등 분할, 경계값 분석, 원인-결과 그래프, 결정 테이블, 상태 전이

| 연구원 | 모델 | 담당 기법 |
| --- | --- | --- |
| R1 | Gemini Neon | 동등 분할 |
| R2 | Gemini Neon | 경계값 분석 |
| R3 | Gemini Neon | 원인-결과 그래프 |
| R4 | Gemini Neon | 결정 테이블 |
| R5 | Gemini Neon | 상태 전이 |
| R6 | 특화 로컬 LLM | 전체 5개 기법 |

## 실험 진행 방식

```mermaid
flowchart TD
    A["학생 기능 명세 · 허용 범위 · 공통 자료"]
    A --> B["Gemini 연구원 5명: 기법별 실험"]
    A --> C["특화 로컬 LLM: 전체 기법 실험"]
    B --> D["AI 테스트 조건 · TC 설계"]
    C --> D
    D --> E["Playwright 실행 · AI 판정 · 보고서"]
    E --> F["GitHub 공개용 결과 제출"]
    A --> G["교차검증자: 독립 Gold 작성 · 동결"]
    F --> H["WebTestBench 기반 자동 평가 및 교차검증"]
    G --> H
    H --> I["모델·기법별 비교 및 종합 보고서"]
```

### 개별 실험

```mermaid
flowchart LR
    A["명세 · 기법"] --> B["조건 분석"]
    B --> C["TC 생성"]
    C --> D["자동화 실행"]
    D --> E["결과 판정"]
    E --> F["AI 보고서"]
```

테스트케이스 개수는 고정하지 않고 기법별 조건 충족을 목표로 한다. 평가용 Gold는 AI에 제공하지 않으며 모델·기법별 전체 생성 TC의 설계, 실행 증거 및 AI 판정을 전수검증한다.

## 연구 문서

| 문서 | 내용 |
| --- | --- |
| [공통 자료 목차](docs/README.md) | 연구원 실험 시작 안내 |
| [실험 계획](docs/experiment-plan.md) | 연구 질문, 역할, 통제 조건, 교차검증 |
| [학생 기능 요구사항](docs/requirements.md) | 세부 기능 ID·명세 근거·허용 범위 |
| [공식 공개 자료](docs/door-sources.md) | DOOR 학생 기능의 출처 |
| [공통 수행 가이드](docs/development.md) · [프롬프트](prompts/README.md) | 모델 사용 및 테스트 자동화 |
| [평가 기준](docs/evaluation.md) · [자동 평가 도구](evaluation/README.md) | 독립 Gold, 커버리지, 정확도 및 결함 탐지 |
| [실험 보고서 양식](docs/experiments/template.md) · [교차검증 양식](docs/experiments/review-template.md) | 제출 형식 |
| [로컬 LLM 구성](local-llm/README.md) · [결과 저장 규칙](results/README.md) | 모델과 산출물 관리 |

## 디렉토리

```text
docs/         공통 명세·실험 계획·평가·보고서 양식
prompts/      공통 및 기법별 AI 지시문
evaluation/   자동 평가 도구·Gold 빈 양식·단위시험
local-llm/    모델 설정·데이터셋·학습/추론 코드
results/      프론티어·로컬·교차검증 결과
```

실제 테스트는 허가된 학생 기능만 수행한다. 인증정보, 개인정보, 원본 세션 및 민감한 결함 정보는 공개하지 않는다. 학생 기능 요구사항 후보를 공통 초기 명세로 사용하고 연구원별 현행 확인 결과를 반영한다. 테스트 허용 범위는 실제 실행 전 확인한다.
