# ai-software-testing
프론티어 및 로컬 LLM을 활용한 AI 기반 소프트웨어 테스팅, 테스트 자동화 및 검증 연구

## 연구 목적

AI가 테스트케이스 설계, 테스트 실행, 결과 판정, 보고서 작성까지 수행할 수 있는지 실험하고, 사람이 검증한 기준과 비교해 성능 및 한계를 평가한다.

첫 번째 사례 연구는 DOOR 웹 시스템에 대한 블랙박스(명세 기반) 테스팅이다. 이후 다른 테스트 대상, 기법 및 모델로 확장할 수 있도록 구성한다.

## 현재 실험

- 기간: 1주일 (세부 일정 미정)
- 프론티어 LLM: Gemini (연구원 5명, 기법별 1명)
- 로컬 LLM: 테스팅 특화 모델 (연구원 1명, 5개 기법 적용)
- 실험 기법: 동등 분할, 경계값 분석, 원인-결과 그래프, 결정 테이블, 상태 전이
- 상태: 초기 설계 단계. 모델 학습 및 테스트 실행 전.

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
