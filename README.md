# ai-software-testing
프론티어 및 로컬 LLM을 활용한 AI 기반 소프트웨어 테스팅, 테스트 자동화 및 검증 연구

## 연구 목적

AI가 테스트케이스 설계, 테스트 실행, 결과 판정, 보고서 작성까지 수행할 수 있는지 실험하고, 사람이 검증한 기준과 비교해 성능 및 한계를 평가한다.

첫 번째 사례 연구는 DOOR 웹 시스템에 대한 블랙박스(명세 기반) 테스팅이다. 이후 다른 테스트 대상, 기법 및 모델로 확장할 수 있도록 구성한다.

## 현재 실험

- 기간: 1주일 이내 (연휴·주말 제외 실질 3~4일)
- 프론티어 LLM: Gemini (연구원 5명, 기법별 1명)
- 로컬 LLM: 테스팅 특화 모델 (연구원 1명, 5개 기법 적용)
- 실험 기법: 동등 분할, 경계값 분석, 원인-결과 그래프, 결정 테이블, 상태 전이
- 상태: 공통 실험 방법 및 문서 작성 완료. 실제 명세·권한·공통 환경 확인 및 모델 학습·테스트 실행 전.

## 실험 진행 방식

연휴와 주말을 고려해 실질적인 실험 기간은 3~4일로 운영한다. 별도의 서비스 개발이나 복잡한 Git 협업은 하지 않고, 공통 자료 배포부터 실험·교차검증·보고까지 집중한다.

```mermaid
flowchart TD
    A["공통 실험 자료 작성 및 배포<br/>실험 계획 · 명세 · 가이드 · 평가 기준 · 보고서 양식"]
    B["연구원 5명: Gemini<br/>각자 테스팅 기법 1개 담당"]
    C["연구원 1명: 테스팅 특화 로컬 LLM<br/>모델 구성 및 전체 5개 기법 실험"]
    D["프론티어 LLM 실험<br/>테스트 설계 → 실행 → 판정 → AI 보고서 작성"]
    E["로컬 LLM 실험<br/>테스트 설계 → 실행 → 판정 → AI 보고서 작성"]
    F["GitHub에 실험 결과 및 공개 가능한 증거 제출"]
    G["WebTestBench 기반 자동 평가 및 연구원 교차검증<br/>조건 대응 · 실행 · 판정 · 보고서 확인"]
    H["결과 비교 및 종합 보고서 작성"]
    A --> B --> D --> F
    A --> C --> E --> F
    F --> G --> H
```

연구원 5명이 Gemini 실험을 진행하는 동안 로컬 LLM 담당자는 독립적으로 모델을 준비하고 실험한다. 각자 지정된 결과 폴더에 제출하고, 다른 연구원이 검증한 결과는 별도로 기록한다. 브랜치·PR은 필수가 아니다.

### 개별 실험 수행 과정

```mermaid
flowchart TD
    A["공통 명세 및 담당 기법 제공"] --> B["AI 테스트 조건 분석"]
    B --> C["AI 테스트케이스 생성"]
    C --> D["AI 테스트 자동화 및 실행"]
    D --> E["AI 결과 판정"]
    E --> F["AI 결과보고서 작성"]
    F --> G["WebTestBench 기반 평가 · 연구원 교차검증"]
```

공통 자료에는 테스트 대상의 명세, 테스팅 기법의 지침, 실험 조건 및 평가 기준을 제공하되, 정답 테스트케이스는 제공하지 않는다. 각 연구원은 담당 기법에 따라 AI가 테스트 조건 분석부터 보고서 작성까지 수행하도록 한다. 사람은 결과를 독립적으로 교차검증하며, 실험 중 직접 개입한 경우 횟수와 이유를 기록한다.

### 기법 분담

| 연구원 | 모델 | 담당 기법 |
| --- | --- | --- |
| 1 | Gemini | 동등 분할 |
| 2 | Gemini | 경계값 분석 |
| 3 | Gemini | 원인-결과 그래프 |
| 4 | Gemini | 결정 테이블 |
| 5 | Gemini | 상태 전이 |
| 6 | 테스팅 특화 로컬 LLM | 전체 5개 기법 |

### 공통 자료 준비

연구원 5명이 같은 실험 조건에서 출발할 수 있도록 아래 내용을 확정하여 배포한다.

- [실험 계획](docs/experiment-plan.md): 목적, 담당 기법, 일정, 제출 방식
- [DOOR 공개 공식 자료](docs/door-sources.md): 교수자·학생 안내 자료 및 출처 목록
- [독립 Gold 작성 가이드](evaluation/reference/README.md): 검증자별 기준 조건 도출 및 동결 방법
- [공통 명세 및 허용 범위](docs/requirements.md): 테스트 대상, 기능 명세, 기대결과의 근거, 사용 가능한 계정과 권한(계정 정보 자체는 공개 금지). 완성된 테스트케이스는 제공하지 않음
- [공통 실험 수행 절차](docs/development.md) 및 [기법별 프롬프트](prompts/README.md): 모델·실행 도구·입력·기록 방법
- [평가 및 교차검증 기준](docs/evaluation.md): 유효성, 실행 및 판정 정확도, 커버리지, 보고서 품질
- [자동 평가 도구](evaluation/README.md): 교차검증 자료 준비, 지표 자동 산출, 결과 취합
- [공통 실험 및 결과보고서 양식](docs/experiments/template.md): AI 출력과 사람 검증 기록을 구분

위 자료는 [연구원 공통 문서 목차](docs/README.md)에서 한 번에 확인할 수 있다. 합의한 방법과 실행·평가 양식 및 공개 자료에 근거한 기능/요구사항 초안을 작성했다. 현행 DOOR 명세·허가 범위와 공통 모델/환경/시간 한도는 실행 전 확인해야 한다.

### 실험 및 평가 원칙

- 테스트 대상은 DOOR 전체 기능으로 설정하고, 기법별 적용 가능한 기능을 AI가 분석한다. 실제 실행은 승인된 범위에서만 진행한다.
- 테스트케이스 수는 고정하지 않고 담당 기법의 테스트 조건을 충족하도록 AI가 설계한다.
- 프론티어 LLM은 Gemini(클라우드 추론), 특화 로컬 LLM은 개인 PC 추론으로 실험하며, 양쪽의 공통 자동화 도구는 Playwright다.
- 평가는 ISTQB 커버리지, WebTestBench의 결함 탐지 지표, Playwright 실행 증거 및 독립 교차검증을 활용한다. 자체 종합 배점은 주 평가로 사용하지 않는다. 실제 결함 기준이 확정되지 않으면 Precision·Recall·F1은 N/A로 기록한다.

## 디렉토리 구조

```text
ai-software-testing/
├── .github/
│   └── pull_request_template.md
├── .gitignore
├── README.md
├── AGENTS.md
├── CONTRIBUTING.md
├── docs/
│   ├── README.md
│   ├── project.md
│   ├── requirements.md
│   ├── experiment-plan.md
│   ├── development.md
│   ├── evaluation.md
│   ├── decisions/
│   ├── experiments/
│   └── report/
├── prompts/
├── evaluation/
│   ├── scoring.py
│   ├── reference/
│   └── tests/
├── local-llm/
│   ├── configs/
│   ├── datasets/
│   └── src/
└── results/
    ├── frontier/
    │   └── door/
    ├── local/
    │   └── door/
    └── review/
        └── door/
```

## 문서 및 협업

- [연구 문서 목차](docs/README.md)
- [실험 계획](docs/experiment-plan.md)
- [실험 기록 양식](docs/experiments/template.md)
- [기법별 프롬프트](prompts/README.md)
- [로컬 LLM 구성](local-llm/README.md)
- [WebTestBench 기반 자동 평가 도구](evaluation/README.md)
- [결과 저장 규칙](results/README.md)
- [기여 및 협업 규칙](CONTRIBUTING.md)

이 저장소는 공개 저장소다. 허가된 범위의 기능 테스트만 수행하며, 계정·인증정보, 개인정보, 원본 브라우저 세션, 상세 취약점 및 비공개 시스템 자료를 게시하지 않는다. 미확인 사항과 미실행 결과를 사실로 기록하지 않는다.
