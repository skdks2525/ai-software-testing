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
- 상태: 초기 설계 단계. 모델 학습 및 테스트 실행 전.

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
    G["연구원 간 교차검증<br/>테스트 설계 · 실행 · 판정 · 보고서 확인"]
    H["결과 비교 및 종합 보고서 작성"]
    A --> B --> D --> F
    A --> C --> E --> F
    F --> G --> H
```

연구원 5명이 Gemini 실험을 진행하는 동안 로컬 LLM 담당자는 독립적으로 모델을 준비하고 실험한다. 각자 지정된 결과 폴더에 제출하고, 다른 연구원이 검증한 결과는 별도로 기록한다. 브랜치·PR은 필수가 아니다.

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
- [공통 명세 및 허용 범위](docs/requirements.md): 테스트 대상, 기능 명세, 기대결과의 근거, 사용 가능한 계정과 권한(계정 정보 자체는 공개 금지)
- [공통 실험 수행 절차](docs/development.md) 및 [기법별 프롬프트](prompts/README.md): 모델·실행 도구·입력·기록 방법
- [평가 및 교차검증 기준](docs/evaluation.md): 유효성, 실행 및 판정 정확도, 커버리지, 보고서 품질
- [공통 실험 및 결과보고서 양식](docs/experiments/template.md): AI 출력과 사람 검증 기록을 구분

현재 공통 자료는 초안 또는 양식 상태다. 실제 테스트는 대상 시스템의 허용 범위와 실험 조건 확인 및 공통 자료 확정 후 시작한다.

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
- [결과 저장 규칙](results/README.md)
- [기여 및 협업 규칙](CONTRIBUTING.md)

이 저장소는 공개 저장소다. 허가된 범위의 기능 테스트만 수행하며, 계정·인증정보, 개인정보, 원본 브라우저 세션, 상세 취약점 및 비공개 시스템 자료를 게시하지 않는다. 미확인 사항과 미실행 결과를 사실로 기록하지 않는다.
