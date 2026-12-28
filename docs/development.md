# 공통 실험 수행 가이드

## 1. 실험 환경

| 항목 | Gemini Neon | 특화 로컬 LLM |
| --- | --- | --- |
| 추론 | Gemini Neon · Google AI Pro (클라우드) | 개인 PC |
| AI 에이전트 | Antigravity CLI (전원 동일 사용 권장) | 로컬 실행 도구 · 확정 필요 |
| 브라우저 테스트 | Playwright Test 1.66.1 · Chromium | Playwright Test 1.66.1 · Chromium |
| 스크립트 | TypeScript · Node.js | TypeScript · Node.js |
| 사용자 | 본인의 학생 계정 | 본인의 학생 계정 |

### AI 에이전트 통일 권장 이유

편집기(VS Code 등)는 자유롭게 선택하되, Gemini 연구원 5명은 **Antigravity CLI**를 같은 버전으로 사용하는 것을 권장한다. 같은 LLM이라도 에이전트의 시스템 지시문, 파일·터미널 도구, 컨텍스트 구성 및 오류·재시도 처리 방식이 다르면 결과에 영향을 줄 수 있다. 모델 외 변수를 줄이고 재현성을 확보하기 위한 통제 조건이다. VS Code의 터미널에서도 같은 CLI를 사용할 수 있다.

Gemini Neon을 직접 선택하고 모델 자동 전환 및 다른 모델을 사용하는 오케스트레이션은 사용하지 않는다. 추론 수준은 High를 권장하며 공통 수준을 확정해 기록한다. 다른 에이전트 사용이 불가피하면 이름·버전·이유와 실행 방식 차이를 기록하고 모델 간 비교의 제한으로 명시한다. 수동으로 코드를 실행한 경우 AI 자율 실행과 구분한다.

[Antigravity CLI 설치 및 시작](https://antigravity.google/docs/getting-started/?tab=cli) · [모델 설정](https://antigravity.google/docs/models/)

### Playwright 버전 고정

2026-12-29 확인 기준 최신 안정 릴리스인 **@playwright/test 1.66.1**을 두 실험군에 동일하게 적용한다. 브라우저는 해당 패키지가 설치하는 Chromium을 사용한다. 같은 테스트 러너·브라우저를 사용하면 자동 대기 및 assertion, 실행 결과 수집 등의 차이를 줄일 수 있다. 실험 중 신규 버전이 배포되어도 임의로 업데이트하지 않는다.

연구원은 개인 PC의 실험 작업 폴더에 설치한다. Node.js 24.x 최신 패치 버전을 권장한다. `package.json`이 없으면 `npm init -y`로 생성한 뒤 다음 명령을 실행한다.

```bash
npm install --save-dev --save-exact @playwright/test@1.66.1
npx playwright install chromium
npx playwright --version
node --version
agy --version
```

Playwright 버전 출력이 `1.66.1`인지 확인하고 `package-lock.json`과 실제 Node.js·Chromium·에이전트 버전을 기록한다. 에이전트 명령은 Gemini 실험군에만 해당한다. 실행 허용 조건 내에서 한 워커를 기본으로 하고 자동 재시도 없이 최초 실행 결과를 기록한다.

[Playwright 설치 문서](https://playwright.dev/docs/intro) · [v1.66.1 릴리스](https://github.com/microsoft/playwright/releases/tag/v1.66.1) · [공식 npm 패키지](https://www.npmjs.com/package/@playwright/test/v/1.66.1)

```mermaid
flowchart TD
    A["Gemini Neon 클라우드 추론"] <--> B["개인 PC: Antigravity CLI 권장"]
    C["개인 PC: 로컬 LLM"] --> D["로컬 실행 도구"]
    B --> E["Playwright"]
    D --> F["Playwright"]
    E <--> G["DOOR: 허용된 학생 기능"]
    F <--> G
    E --> H["비식별 결과 · GitHub"]
    F --> H
```

인증은 연구원 본인이 안전하게 수행하고 계정·세션 비밀값은 AI에 제공하지 않는다. Gemini에 입력될 DOM·화면·로그에 개인정보나 비공개 자료가 포함되지 않도록 제한한다. 전달이 허용되지 않는 자료가 필요한 기능은 실행·판정 불가 사유를 기록한다.

## 2. 공통 환경 확정표

| 항목 | 확정값/상태 |
| --- | --- |
| 명세 및 프롬프트 버전 | 확인 필요 |
| Gemini 모델 | Gemini Neon (확정) |
| Gemini 추론 수준 | High 권장 (공통 설정 확인) |
| Gemini AI 에이전트 | Antigravity CLI 권장 (공통 버전 확인) |
| 로컬 모델 리비전·특화 방법·실행 도구 | 확인 필요 |
| Playwright Test | 1.66.1 (확정, 양 실험군 공통) |
| 브라우저·언어 | Playwright 1.66.1에 포함된 Chromium · TypeScript |
| Node.js | 24.x 권장, 실제 버전 기록 |
| 경계값 분석 | 2-value/3-value 선택 (3-value 권장) |
| 상태 전이 | 유효 전이/전체 전이 선택 (유효 전이 권장) |
| 모델별 동일 기법 시간 한도 | 60분 (초기 임시값, 실험 전 조정 가능) |
| 자동화 실행량·빈도·동시성 | 허가 범위 확인 필요 |
| 학생 기능 범위·비교 가능한 강좌 조건 | 확인 필요 |
| 교차검증 | 모델·기법별 전체 TC 전수검증 (확정) |

도구 동작 확인은 본 실험과 분리하여 수행한다. 실행 조건이 확정되기 전에 DOOR 자동화 테스트를 시작하지 않는다.

## 3. 실험 순서

1. [공통 요구사항](requirements.md)에서 공통 초기 학생 기능 명세, 담당 기법 및 실행 조건을 확인한다. 현행 기능 확인은 각 연구원이 수행하고 변경·미확인 항목을 기록한다. 허용 범위 밖 테스트는 실행하지 않는다.
2. [공통 프롬프트](../prompts/common.md), [기법별 프롬프트](../prompts/README.md)와 확정된 공통 명세를 AI에 제공한다.
3. AI가 포함된 전체 기능의 기법 적용 여부를 분석하고 테스트 조건·TC를 생성한다. 미적용 기능과 이유를 기록한다.
4. TC ID가 연결된 Playwright 스크립트를 생성하고 실행 전 허용 범위와 학업 기록에 대한 영향을 검토한다.
5. 승인된 기능과 안전한 동작에 한해 순차 실행(한 워커 기본)한다. 요청 한도를 준수하고 권한·데이터·환경상의 미실행 사유를 기록한다.
6. AI가 관찰값과 명세상 기대결과를 비교하여 판정하고 [결과보고서](experiments/template.md)를 작성한다.
7. [결과 저장 규칙](../results/README.md)에 맞춰 공개용 결과를 제출한다.
8. 교차검증자는 [Gold 작성 가이드](../evaluation/reference/README.md)에 따라 대상 AI 결과를 읽기 전에 독립 기준을 동결한다. 결과 제출 후 [자동 평가 도구](../evaluation/README.md)의 prepare (`--sample-size 0`) → 전체 TC·조건 대응·증거 사람 확인 → score 순서로 전수검증한다.

```mermaid
flowchart TD
    A["학생 명세 · 기법별 지시문"] --> B["AI: 포함 기능 분석 · 테스트 조건"]
    B --> C["TC · Playwright 스크립트"]
    C --> D{"허용 범위 및 안전 확인"}
    D -->|허용| E["실제 테스트 실행"]
    D -->|불가 또는 미확인| F["미실행 사유"]
    E --> G["AI 판정"]
    G --> H["AI 보고서 및 공개용 증거"]
    F --> H
    H --> I["독립 교차검증 · 지표 계산"]
```

## 4. 실행 증거 및 상태

[Playwright JSON Reporter](https://playwright.dev/docs/test-reporters) 등으로 TC ID·상태·시간·오류를 수집하고 지원되는 실제 관찰 근거를 남긴다. 원본은 로컬에 보관하고 공개 가능한 비식별 요약만 제출한다.

| 구분 | 값 |
| --- | --- |
| 실행 상태 | completed / automation_error / blocked / not_run |
| AI 제품 판정 | PASS / FAIL / UNKNOWN |

`completed`는 의도한 실행을 완료했다는 의미이며 제품 PASS와 다르다. 스크립트나 환경 오류는 제품 결함과 구분한다.

## 5. 시간 및 사람 개입

기법별·모델별 AI 실험 시간 한도의 **초기 임시값은 60분(1시간)**이다. 환경 설치, 공통 명세 배포, 로컬 모델 학습 및 독립 교차검증은 한도에서 제외하고, 최초 실험 프롬프트 입력부터 조건 분석·TC 설계·자동화 실행·AI 판정·보고서 작성까지의 경과 시간을 측정한다. 중간 대기와 사람 개입은 경과 시간에 포함하며 별도 기록한다. 한도 도달 시 안전하게 실행을 중단하고 미완료 단계와 미충족 조건을 기록한다. 조정 시 본 실험 전 기준을 확정해 같은 기법의 두 실험군에 동일하게 적용하며, 조정 전 실험 결과와 혼용하지 않는다.

설계·실행·보고서 작성 단계별 시간, 전체 경과 시간, 교차검증 시간을 구분한다. 안전 감독·수동 로그인, 설계/코드/판정 수정, 수동 실행 등 사람이 개입한 시점·목적·횟수·시간을 기록한다. 최초 AI 결과와 재시도 또는 지원 후 결과는 분리 보존한다.
