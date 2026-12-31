# 실험 결과보고서

- **실험 ID**: `door-state-transition-gemini-r01`
- **연구원 ID**: R5
- **대상**: DOOR / 학생 (`https://door.deu.ac.kr/`)
- **공통 요구사항 및 허용 범위 버전**: 기본 공식 목록 65개(`docs/requirements.md` 커밋 `a49792f`, `DOOR-REQ-STU-001~065`) + 현행 확인·추가 후보 34개(`CAND-01~CAND-34`, `private/r5-prep/door-feature-checklist.md`) = **총 99개** (`allowed` 68개 / `design_only` 31개)
- **모델·버전/모드**: Gemini Helium (High) *(프롬프트 기준값 Gemini Neon (High)에서 세션 시작 시 사용자 전환됨)* · Antigravity CLI `1.6.7` *(프롬프트 안내값 `1.6.6`)* · Playwright Test `1.66.1` (`chromium-1260`, TypeScript, `workers: 1`, `retries: 0`)
- **기법**: 상태 전이 (`state-transition`) — 커버리지 기준: 유효 전이 커버리지 (Valid Transitions)
- **프롬프트 출처**: `private/r5-prep/state-transition-prompt-ready.md` (비공개 로컬 프롬프트; GitHub 미포함)
- **일시 및 소요 시간**: `2026-12-31T20:13:08+09:00` ~ `2026-12-31T20:29:00+09:00` (전체 약 16분; 개별 TC 실행 시간 합계: 1차 `96.95s`, 2차 `77.66s`, 3차 `8.61s`)
- **기법별 실험 시간 한도**: 60분 (초기 임시값)
- **종료 이유 및 미완료 단계**: 실행 가능한 `allowed` 조건 대부분 소진 및 유효 전이 설계·검증 완료로 한도 내 정상 종료 (`TC-ST-054` 1건만 조회 강좌 5개 내 데이터 미발견으로 `blocked / UNKNOWN`)
- **상태**: 완료

> **비식별화·독립성 고지**: `private/gold/` 및 `private/r5-prep/sensitive-observations-private.md`는 전혀 열람하지 않았습니다. 학번, 성명, 실제 강좌명, 성적, URL 쿼리/식별자, 쿠키/세션 및 서버 내부 오류 상세는 본 보고서와 CSV·스크립트에 포함하지 않았습니다.

---

### 1. 테스트 대상 및 기법 적용 근거

총 **99개** 학생 세부 기능(기본 65개 + 추가 후보 34개)을 모두 검토했습니다.
- **상태 전이 직접 적용 (88개)**: 화면·메뉴·탭·필터·세션·워크플로우 간 상태 전이를 유발하는 기능 (`DOOR-REQ-STU-012`·`013`은 현행 UI에서 단일 통합 드롭다운으로 제공되므로 `TR-021`로 통합).
- **부분 적용 — 단일 상태 내 표시 검증 (11개)**: `DOOR-REQ-STU-024`, `025`, `028`, `030`, `033`, `CAND-01`, `CAND-02`, `CAND-03`, `CAND-04`, `CAND-14`, `CAND-15`. 독립적인 이벤트 기반 상태 전이가 아닌 진입 상태 내부의 조회 패널·필드이므로 인위적 전이를 생성하지 않고, 부모 진입 TC(`TC-ST-003`, `023`, `035`, `036`)에서 표시 여부를 보조 검증했습니다.
- **주요 현행 확인 제약 반영**: `/Account/Index` 로그인 화면, 세션 만료 기준 미확인(`005`), 테마별 분류 미발견(`007`), 계열 단위 분류 제공(`008`), 연도·학기 통합 드롭다운(`012`·`013`), 강좌 없는 학기 데이터 없음(`014`), 제출기간 열린 과제 및 평가 공개 사례 없음(`031`~`036`), 등록 퀴즈 0건(`037`~`042`), 종료 토론 상세 미열림·진행 중 토론 없음(`055`·`056`), 팀장 제출 제약 및 열린 팀 프로젝트 없음(`059`).

| 요구사항 ID | 세부 기능 | 기법 적용 여부 | 테스트 조건 / TC ID | 실행 범위 | 미적용·미실행·보조 사유 |
| --- | --- | --- | --- | --- | --- |
| DOOR-REQ-STU-001 | DOOR 접속 | 적용 | TR-001 / TC-ST-001 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-002 | 로그인 화면 열기 | 적용 | TR-002 / TC-ST-002 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-003 | 학생 로그인 | 적용 | TR-003; TR-INV-001 / TC-ST-003; TC-ST-087 | allowed | 유효 로그인은 사람 수동 수행(allowed), 무효 로그인은 계정 잠금 방지(design_only) |
| DOOR-REQ-STU-004 | 로그아웃 | 적용 | TR-004; TR-INV-002 / TC-ST-004; TC-ST-088 | allowed | 로그아웃 1회는 마지막에 실행(allowed), 비인증 보호URL 접근은 design_only |
| DOOR-REQ-STU-005 | 세션 만료 처리 | 적용 | TR-005; TR-006 / TC-ST-005; TC-ST-006 | design_only | 실험 범위 지정(design_only): 만료 시간 미확인 및 60분 한도 제약 |
| DOOR-REQ-STU-006 | 콘텐츠 메뉴 열기 | 적용 | TR-010 / TC-ST-010 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-007 | 테마별 콘텐츠 분류 조회 | 적용 | TR-011 / TC-ST-011 | design_only | 실험 범위 지정(design_only): 현행 테마 분류 미확인 |
| DOOR-REQ-STU-008 | 전공별 콘텐츠 분류 조회 | 적용 | TR-012 / TC-ST-012 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-009 | 콘텐츠 선택 | 적용 | TR-014 / TC-ST-014 | design_only | 열람 시 조회수 증가 영향 가능으로 실행 제외(design_only) |
| DOOR-REQ-STU-010 | 콘텐츠 검색 | 적용 | TR-013 / TC-ST-013 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-011 | 강의실 메뉴 열기 | 적용 | TR-020 / TC-ST-020 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-012 | 수강 연도 선택 | 적용 (012·013 통합 단일 드롭다운) | TR-021 / TC-ST-021 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-013 | 수강 학기 선택 | 적용 (012·013 통합 단일 드롭다운) | TR-021 / TC-ST-021 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-014 | 수강 강좌 목록 조회 | 적용 | TR-021; TR-022 / TC-ST-021; TC-ST-022 | allowed | 복수 학기 강좌 목록 조회는 allowed(TC-ST-021), 강좌 없는 학기 분기는 데이터 없음(TC-ST-022 design_only) |
| DOOR-REQ-STU-015 | 강의실 입장 | 적용 | TR-023 / TC-ST-023 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-016 | 강의실 홈 조회 | 적용 | TR-023 / TC-ST-023 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-017 | 수업계획서 조회 | 적용 | TR-025 / TC-ST-025 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-018 | 주차별 수업 목록 조회 | 적용 | TR-026 / TC-ST-026 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-019 | 차시 상세 화면 열기 | 적용 | TR-029 / TC-ST-029 | design_only | 실험 범위 지정(design_only): 열람 기록 영향 및 본인인증 가능 |
| DOOR-REQ-STU-020 | 강의실 나가기 | 적용 | TR-032 / TC-ST-032 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-021 | 온라인 강의 목록 조회 | 적용 | TR-028 / TC-ST-028 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-022 | 영상 강의 열기 | 적용 | TR-030 / TC-ST-030 | design_only | 실험 범위 지정(design_only): 열람 기록 영향 및 본인인증 가능 |
| DOOR-REQ-STU-023 | 영상 재생 | 적용 | TR-031 / TC-ST-031 | design_only | 실험 범위 지정(design_only): 학습시간·출결 기록 변경 |
| DOOR-REQ-STU-024 | 학습 현황 조회 | 부분 적용 (단일 상태 내 표시) | TR-023 / TC-ST-023 | allowed | 독립 상태 전이 없음; 진입 TC에서 영역 표시 보조 확인 |
| DOOR-REQ-STU-025 | 출결 상태 조회 | 부분 적용 (단일 상태 내 표시) | TR-023 / TC-ST-023 | allowed | 독립 상태 전이 없음; 진입 TC에서 영역 표시 보조 확인 |
| DOOR-REQ-STU-026 | 과제 목록 조회 | 적용 | TR-035 / TC-ST-035 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-027 | 과제 상세 열기 | 적용 | TR-036 / TC-ST-036 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-028 | 과제 주제 조회 | 부분 적용 (단일 상태 내 표시) | TR-036 / TC-ST-036 | allowed | 독립 상태 전이 없음; 진입 TC에서 영역 표시 보조 확인 |
| DOOR-REQ-STU-029 | 과제 첨부자료 열람 | 적용 | TR-037 / TC-ST-037 | design_only | 실험 범위 지정(design_only): 다운로드/열람 영향 가능 |
| DOOR-REQ-STU-030 | 과제 제출기간 조회 | 부분 적용 (단일 상태 내 표시) | TR-036 / TC-ST-036 | allowed | 독립 상태 전이 없음; 진입 TC에서 영역 표시 보조 확인 |
| DOOR-REQ-STU-031 | 과제물 첨부 | 적용 | TR-038 / TC-ST-038 | design_only | 실험 범위 지정(design_only): 학업 기록 변경 및 열린 과제 없음 |
| DOOR-REQ-STU-032 | 과제물 저장 | 적용 | TR-039 / TC-ST-039 | design_only | 실험 범위 지정(design_only): 학업 기록 변경 및 열린 과제 없음 |
| DOOR-REQ-STU-033 | 과제 제출 상태 조회 | 부분 적용 (단일 상태 내 표시) | TR-035 / TC-ST-035 | allowed | 독립 상태 전이 없음; 진입 TC에서 영역 표시 보조 확인 |
| DOOR-REQ-STU-034 | 과제 최종 제출 | 적용 | TR-040; TR-INV-003 / TC-ST-040; TC-ST-089 | design_only | 실험 범위 지정(design_only): 학업 기록 변경 및 열린 과제 없음 |
| DOOR-REQ-STU-035 | 과제 재제출 | 적용 | TR-041 / TC-ST-041 | design_only | 실험 범위 지정(design_only): 학업 기록 변경 및 조건 해당 과제 없음 |
| DOOR-REQ-STU-036 | 과제 평가 결과 조회 | 적용 | TR-042 / TC-ST-042 | design_only | 실험 범위 지정(design_only): 공개된 과제 평가 사례 없음 |
| DOOR-REQ-STU-037 | 퀴즈 목록 조회 | 적용 | TR-043 / TC-ST-043 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-038 | 퀴즈 상세 정보 조회 | 적용 | TR-044 / TC-ST-044 | design_only | 실험 범위 지정(design_only): 등록된 퀴즈 데이터 없음 |
| DOOR-REQ-STU-039 | 퀴즈 응시 시작 | 적용 | TR-045 / TC-ST-045 | design_only | 실험 범위 지정(design_only): 퀴즈 데이터 없음 및 응시 기록 영향 |
| DOOR-REQ-STU-040 | 퀴즈 답안 입력 | 적용 | TR-046 / TC-ST-046 | design_only | 실험 범위 지정(design_only): 퀴즈 데이터 없음 및 응시 기록 영향 |
| DOOR-REQ-STU-041 | 퀴즈 답안 제출 | 적용 | TR-047 / TC-ST-047 | design_only | 실험 범위 지정(design_only): 퀴즈 데이터 없음 및 성적 영향 |
| DOOR-REQ-STU-042 | 퀴즈 응시 상태 조회 | 적용 | TR-047 / TC-ST-047 | design_only | 실험 범위 지정(design_only): 퀴즈 데이터 없음 및 성적 영향 |
| DOOR-REQ-STU-043 | 학습평가 메뉴 열기 | 적용 | TR-034 / TC-ST-034 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-044 | 공지 목록 조회 | 적용 | TR-058 / TC-ST-058 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-045 | 공지 상세 조회 | 적용 | TR-060 / TC-ST-060 | design_only | 실험 범위 지정(design_only): 열람 시 조회수 증가 가능 |
| DOOR-REQ-STU-046 | 강의자료 목록 조회 | 적용 | TR-061 / TC-ST-061 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-047 | 강의자료 상세 조회 | 적용 | TR-063 / TC-ST-063 | design_only | 실험 범위 지정(design_only): 열람 시 조회수 증가 가능 |
| DOOR-REQ-STU-048 | 강의자료 첨부파일 이용 | 적용 | TR-064 / TC-ST-064 | design_only | 실험 범위 지정(design_only): 다운로드 영향 가능 |
| DOOR-REQ-STU-049 | Q&A 목록 조회 | 적용 | TR-065 / TC-ST-065 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-050 | Q&A 상세 조회 | 적용 | TR-068 / TC-ST-068 | design_only | 실험 범위 지정(design_only): 조회수 증가 및 타인 개인정보 노출 가능 |
| DOOR-REQ-STU-051 | Q&A 질문 등록 | 적용 | TR-069 / TC-ST-069 | design_only | 실험 범위 지정(design_only): 게시글 생성 변경 동작 |
| DOOR-REQ-STU-052 | 1:1 교수상담 목록 조회 | 적용 | TR-070 / TC-ST-070 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-053 | 1:1 교수상담 요청 | 적용 | TR-071 / TC-ST-071 | design_only | 실험 범위 지정(design_only): 교수자 요청 전달 변경 동작 |
| DOOR-REQ-STU-054 | 토론 목록 조회 | 적용 | TR-050 / TC-ST-050 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-055 | 토론 상세 조회 | 적용 | TR-051; TR-INV-004 / TC-ST-051; TC-ST-090 | design_only | 실험 범위 지정(design_only): 진행 중 토론 없음 |
| DOOR-REQ-STU-056 | 토론 의견 등록 | 적용 | TR-052 / TC-ST-052 | design_only | 실험 범위 지정(design_only): 게시글 생성 및 진행 중 토론 없음 |
| DOOR-REQ-STU-057 | 팀 프로젝트 목록 조회 | 적용 | TR-053 / TC-ST-053 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-058 | 팀 프로젝트 상세 조회 | 적용 | TR-054 / TC-ST-054 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-059 | 팀 프로젝트 결과물 제출 | 적용 | TR-055; TR-INV-005 / TC-ST-055; TC-ST-091 | design_only | 실험 범위 지정(design_only): 기간 열린 항목 없음 및 학업 기록 변경 |
| DOOR-REQ-STU-060 | 비교과 메뉴 열기 | 적용 | TR-074 / TC-ST-074 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-061 | 나의 비교과 과정 목록 조회 | 적용 | TR-077 / TC-ST-077 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-062 | 등록된 비교과 과정 입장 | 적용 | TR-078 / TC-ST-078 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-063 | 내부교육 메뉴 열기 | 적용 | TR-079 / TC-ST-079 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-064 | 학습지원 메뉴 열기 | 적용 | TR-082 / TC-ST-082 | allowed | 실행 완료(세부 상태는 4절 참조) |
| DOOR-REQ-STU-065 | D-MOOC 메뉴 열기 | 적용 | TR-086 / TC-ST-086 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-01 | 홈 나의 강의 목록 조회 | 부분 적용 (단일 상태 내 표시) | TR-003 / TC-ST-003 | allowed | 독립 상태 전이 없음; 진입 TC에서 영역 표시 보조 확인 |
| CAND-02 | 홈·강의실 나의 할일 조회 | 부분 적용 (단일 상태 내 표시) | TR-003 / TC-ST-003 | allowed | 독립 상태 전이 없음; 진입 TC에서 영역 표시 보조 확인 |
| CAND-03 | 홈 추천 DOOR 조회 | 부분 적용 (단일 상태 내 표시) | TR-003 / TC-ST-003 | allowed | 독립 상태 전이 없음; 진입 TC에서 영역 표시 보조 확인 |
| CAND-04 | 홈 공지사항 조회 | 부분 적용 (단일 상태 내 표시) | TR-003 / TC-ST-003 | allowed | 독립 상태 전이 없음; 진입 TC에서 영역 표시 보조 확인 |
| CAND-05 | 공지 팝업 닫기 | 적용 | TR-007 / TC-ST-007 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-06 | QUICK 바로가기 이용 | 적용 | TR-008 / TC-ST-008 | design_only | 외부 사이트 이동 방지를 위해 실행 제외(design_only) |
| CAND-07 | 쪽지함 조회 | 적용 | TR-009 / TC-ST-009 | design_only | 읽음 처리 영향 가능성으로 실행 제외(design_only) |
| CAND-08 | 콘텐츠 정렬 변경 | 적용 | TR-015 / TC-ST-015 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-09 | 콘텐츠 목록 페이지 이동 | 적용 | TR-016 / TC-ST-016 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-10 | 관심 DOOR 조회 | 적용 | TR-017 / TC-ST-017 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-11 | 나의 DOOR 조회 | 적용 | TR-018 / TC-ST-018 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-12 | 나의 DOOR의견 조회 | 적용 | TR-019 / TC-ST-019 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-13 | 강의실 내 강좌 전환 | 적용 | TR-024 / TC-ST-024 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-14 | 강의실 최근게시글 조회 | 부분 적용 (단일 상태 내 표시) | TR-023 / TC-ST-023 | allowed | 독립 상태 전이 없음; 진입 TC에서 영역 표시 보조 확인 |
| CAND-15 | 강의실 Home 최근 공지사항 조회 | 부분 적용 (단일 상태 내 표시) | TR-023 / TC-ST-023 | allowed | 독립 상태 전이 없음; 진입 TC에서 영역 표시 보조 확인 |
| CAND-16 | 주차별 DOOR콘텐츠 목록 조회 | 적용 | TR-027 / TC-ST-027 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-17 | 학습평가 유형별 탭 전환 | 적용 | TR-035; TR-043; TR-048; TR-050; TR-053 / TC-ST-035; TC-ST-043; TC-ST-048; TC-ST-050; TC-ST-053 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-18 | 시험 목록 및 응시 상태 조회 | 적용 | TR-048 / TC-ST-048 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-19 | 시험 점수 조회 | 적용 | TR-049 / TC-ST-049 | design_only | 개인 성적 노출 방지로 실행 제외(design_only) |
| CAND-20 | 수업활동일지 목록 및 제출 상태 조회 | 적용 | TR-056 / TC-ST-056 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-21 | 제출 양식 다운로드 | 적용 | TR-057 / TC-ST-057 | design_only | 다운로드 영향 방지로 실행 제외(design_only) |
| CAND-22 | 팀별게시판 목록 조회 | 적용 | TR-072 / TC-ST-072 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-23 | 멘토링게시판 조회 | 적용 | TR-073 / TC-ST-073 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-24 | 공지사항 검색 | 적용 | TR-059 / TC-ST-059 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-25 | 강의자료 검색 | 적용 | TR-062 / TC-ST-062 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-26 | Q&A 검색 및 내 질문만 보기 | 적용 | TR-066; TR-067 / TC-ST-066; TC-ST-067 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-27 | 메인으로 이동 | 적용 | TR-033 / TC-ST-033 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-28 | 비교과 전체 목록 조회 | 적용 | TR-075 / TC-ST-075 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-29 | 비교과 학기 선택 | 적용 | TR-076 / TC-ST-076 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-30 | 내부교육 과정 검색 | 적용 | TR-080 / TC-ST-080 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-31 | 나의 내부교육 과정 조회 | 적용 | TR-081 / TC-ST-081 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-32 | 학습지원 공지사항 검색 | 적용 | TR-083 / TC-ST-083 | allowed | 실행 완료(세부 상태는 4절 참조) |
| CAND-33 | 시스템Q&A 목록 조회 | 적용 | TR-084 / TC-ST-084 | design_only | 타인 작성자명 노출 가능성으로 실행 제외(design_only) |
| CAND-34 | 원격지원 안내 조회 | 적용 | TR-085 / TC-ST-085 | allowed | 실행 완료(세부 상태는 4절 참조) |

---

### 2. 테스트 조건 분석

상태 기계는 기능 영역별로 `SM1`~`SM7` 7개로 분해했습니다. 확정 기준인 **유효 전이 커버리지(Valid Transitions)**를 충족하도록 유효 전이 **86개(`TR-001`~`TR-086`)**를 도출하고, 명세 및 안전 제약 확인이 중요한 무효 전이 **5개(`TR-INV-001`~`TR-INV-005`)**를 설계에 추가(안전상 실행 제외)했습니다.

```mermaid
flowchart LR
    subgraph SM1["SM1: 인증 및 세션"]
        A0["S_ANON_INIT"] -->|"TR-001"| A1["S_HOME_PUBLIC / /Account/Index"]
        A1 -->|"TR-002"| A2["S_LOGIN_FORM"]
        A2 -->|"TR-003 (수동)"| A3["S_AUTH_HOME"]
        A3 -->|"TR-004 (마지막 1회)"| A4["S_LOGGED_OUT"]
        A3 -.->|"TR-005 (design_only)"| A5["S_SESSION_EXPIRED"]
        A5 -.->|"TR-006 (design_only)"| A2
    end
    subgraph SM2["SM2: 홈·팝업·공통"]
        A3 -->|"TR-007 (CAND-05)"| B1["S_AUTH_HOME_POPUP_CLOSED"]
        A3 -.->|"TR-008 (CAND-06)"| B2["S_EXTERNAL_SITE"]
        A3 -.->|"TR-009 (CAND-07)"| B3["S_MESSAGE_INBOX"]
    end
    subgraph SM3["SM3: DOOR 콘텐츠"]
        A3 -->|"TR-010"| C0["S_CONTENTS_MENU (/Door/Index)"]
        C0 -->|"TR-012 계열"| C1["S_CONTENTS_FILTERED_MAJOR"]
        C0 -->|"TR-013 검색"| C2["S_CONTENTS_SEARCHED"]
        C0 -->|"TR-015 정렬"| C3["S_CONTENTS_SORTED"]
        C0 -->|"TR-016 페이지"| C4["S_CONTENTS_PAGE_N"]
        C0 -->|"TR-017/018/019"| C5["관심·나의 DOOR·의견"]
        C0 -.->|"TR-011 테마 / TR-014 바로보기"| C6["design_only"]
    end
```

```mermaid
flowchart LR
    subgraph SM4["SM4: 강의실·수업정보"]
        H["S_AUTH_HOME"] -->|"TR-020"| L["S_CLASSROOM_LIST (/MyPage/Index)"]
        L -->|"TR-021 연도·학기"| LB["S_CLASSROOM_LIST_TERM_B"]
        L -.->|"TR-022 빈 학기"| LE["S_CLASSROOM_LIST_EMPTY"]
        L -->|"TR-023 입장"| CH["S_COURSE_HOME (/CRoom/Index)"]
        CH -->|"TR-024 강좌전환"| CO["S_COURSE_OTHER_HOME"]
        CH -->|"TR-025/026/027/028"| CI["계획서·주차별·DOOR·온라인목록"]
        CI -.->|"TR-029~031"| CV["차시상세·영상열기·재생"]
        CH -->|"TR-032 나가기"| L
        CH -->|"TR-033 메인으로"| H
    end
    subgraph SM5["SM5: 학습평가·활동"]
        CH -->|"TR-034"| E["S_EVAL_HOME (/CRoom/Estimation)"]
        E -->|"TR-035 과제"| A["S_ASSIGN_LIST"]
        A -->|"TR-036 상세"| AD["S_ASSIGN_DETAIL_CLOSED"]
        AD -.->|"TR-037~042"| AX["첨부·저장·제출·재제출·평가"]
        E -->|"TR-043 퀴즈 / TR-048 시험"| QE["S_QUIZ_LIST / S_EXAM_LIST"]
        QE -.->|"TR-044~047, 049"| QX["퀴즈응시·시험점수"]
        E -->|"TR-050 토론 / TR-053 팀 / TR-056 일지"| DT["토론·팀·활동일지 목록"]
        DT -->|"TR-054 팀상세"| TD["S_TEAM_DETAIL"]
        DT -.->|"TR-051/052/055/057"| DX["토론상세·의견·제출·양식다운"]
    end
```

```mermaid
flowchart LR
    subgraph SM6["SM6: 자료·소통"]
        CH2["S_COURSE_HOME"] -->|"TR-058/059"| N["공지·검색"]
        CH2 -->|"TR-061/062"| M["강의자료·검색"]
        CH2 -->|"TR-065/066/067"| Q["Q&A·검색·내질문"]
        CH2 -->|"TR-070/072/073"| B["1:1상담·팀별·멘토링"]
        N -.->|"TR-060"| ND["상세(design_only)"]
        M -.->|"TR-063/064"| MD["상세·첨부(design_only)"]
        Q -.->|"TR-068/069"| QD["상세·등록(design_only)"]
        B -.->|"TR-071"| BD["상담요청(design_only)"]
    end
    subgraph SM7["SM7: 비교과·내부교육·학습지원·D-MOOC"]
        H2["S_AUTH_HOME"] -->|"TR-074/075/076/077/078"| NC["비교과·전체·학기·나의·입장"]
        H2 -->|"TR-079/080/081"| IE["내부교육·검색·나의"]
        H2 -->|"TR-082/083/085"| SP["학습지원공지·검색·원격안내"]
        SP -.->|"TR-084"| SQ["시스템Q&A(design_only)"]
        H2 -->|"TR-086"| DM["D-MOOC (/KMOOC/Index)"]
    end
```

| 조건 ID | 요구사항 ID | 기법의 테스트 조건 | 기대 동작 (`design_status`) | 대응 TC ID |
| --- | --- | --- | --- | --- |
| TR-001 | DOOR-REQ-STU-001 | [SM1] S_ANON_INIT --(DOOR URL 접속)--> S_HOME_PUBLIC | DOOR 웹 시스템 메인(공개) 화면이 정상 로드된다. (`covered`) | TC-ST-001 |
| TR-002 | DOOR-REQ-STU-002 | [SM1] S_HOME_PUBLIC --(로그인 이동)--> S_LOGIN_FORM | 로그인 입력 화면(/Account/Index)이 표시된다. (`covered`) | TC-ST-002 |
| TR-003 | DOOR-REQ-STU-003;CAND-01;CAND-02;CAND-03;CAND-04 | [SM1] S_LOGIN_FORM --(유효 학생 로그인)--> S_AUTH_HOME (진입 시 홈 영역 CAND-01~04 보조 확인) | 학생 세션이 시작되고 로그인 메인 홈 화면 및 기본 홈 영역(나의 강의 목록, 나의 할일, 추천 DOOR, 공지사항)이 표시된다. (`covered`) | TC-ST-003 |
| TR-004 | DOOR-REQ-STU-004 | [SM1] S_AUTH_HOME --(로그아웃 클릭)--> S_LOGGED_OUT | 학생 세션이 종료되고 비로그인 화면 또는 로그인 화면으로 복귀한다. (`covered`) | TC-ST-004 |
| TR-005 | DOOR-REQ-STU-005 | [SM1] S_AUTH_HOME --(세션 유휴 시간 경과)--> S_SESSION_EXPIRED | 안내된 만료 시간 경과 시 세션이 자동 종료된다(정확한 시간/UI는 UNKNOWN). (`unknown`) | TC-ST-005 |
| TR-006 | DOOR-REQ-STU-005 | [SM1] S_SESSION_EXPIRED --(보호 화면 재요청)--> S_LOGIN_FORM | 세션 만료 안내 또는 로그인 화면(/Account/Index)으로 리다이렉트된다(구체 문구 UNKNOWN). (`unknown`) | TC-ST-006 |
| TR-007 | CAND-05 | [SM2] S_AUTH_HOME_POPUP_OPEN --(팝업 닫기)--> S_AUTH_HOME_POPUP_CLOSED | 표시된 공지 팝업이 화면에서 닫히고 홈 본문 조작이 가능해진다. (`covered`) | TC-ST-007 |
| TR-008 | CAND-06 | [SM2] S_AUTH_HOME --(QUICK 바로가기 클릭)--> S_EXTERNAL_SITE | 선택한 학교 홈페이지/DAP/도서관 등 외부 사이트로 이동한다. (`covered`) | TC-ST-008 |
| TR-009 | CAND-07 | [SM2] S_AUTH_HOME --(쪽지함 이동)--> S_MESSAGE_INBOX | 본인의 쪽지함 화면으로 이동한다(쪽지 열람 시 읽음 상태 변경 가능). (`covered`) | TC-ST-009 |
| TR-010 | DOOR-REQ-STU-006 | [SM3] S_AUTH_HOME --(DOOR콘텐츠 메뉴 열기)--> S_CONTENTS_MENU | DOOR콘텐츠 영역 및 하위 메뉴/통합검색 화면이 표시된다. (`covered`) | TC-ST-010 |
| TR-011 | DOOR-REQ-STU-007 | [SM3] S_CONTENTS_MENU --(테마별 분류 선택)--> S_CONTENTS_FILTERED_THEME | 테마별 분류 조건으로 콘텐츠 목록이 필터링된다(현행 UI 미발견 -> UNKNOWN). (`unknown`) | TC-ST-011 |
| TR-012 | DOOR-REQ-STU-008 | [SM3] S_CONTENTS_MENU --(계열 단위 분류 선택)--> S_CONTENTS_FILTERED_MAJOR | 선택한 계열(예: 공학)에 해당하는 콘텐츠 목록이 조회된다. (`covered`) | TC-ST-012 |
| TR-013 | DOOR-REQ-STU-010 | [SM3] S_CONTENTS_MENU --(키워드 검색)--> S_CONTENTS_SEARCHED | 검색어를 입력하고 검색 실행 시 검색 결과 목록 상태로 전이된다. (`covered`) | TC-ST-013 |
| TR-014 | DOOR-REQ-STU-009 | [SM3] S_CONTENTS_MENU --(콘텐츠 선택/바로보기)--> S_CONTENT_DETAIL | 선택한 콘텐츠 상세 또는 학습 화면이 열린다(조회수 증가 가능). (`covered`) | TC-ST-014 |
| TR-015 | CAND-08 | [SM3] S_CONTENTS_MENU --(정렬 기준 변경)--> S_CONTENTS_SORTED | 선택한 정렬 기준이 활성화되고 콘텐츠 목록이 해당 기준으로 재조회된다. (`covered`) | TC-ST-015 |
| TR-016 | CAND-09 | [SM3] S_CONTENTS_MENU --(2페이지/다음 클릭)--> S_CONTENTS_PAGE_N | 2페이지 번호가 활성화되고 해당 페이지의 콘텐츠 목록이 표시된다. (`covered`) | TC-ST-016 |
| TR-017 | CAND-10 | [SM3] S_CONTENTS_MENU --(관심 DOOR 이동)--> S_CONTENTS_INTEREST | 관심 DOOR 목록 화면(등록 항목 없을 시 빈 목록)으로 이동한다. (`covered`) | TC-ST-017 |
| TR-018 | CAND-11 | [SM3] S_CONTENTS_MENU --(나의 DOOR 이동)--> S_CONTENTS_MY | 나의 DOOR 화면(검색창 및 공개여부·등록상태 필터 포함)으로 이동한다. (`covered`) | TC-ST-018 |
| TR-019 | CAND-12 | [SM3] S_CONTENTS_MENU --(나의 DOOR의견 이동)--> S_CONTENTS_MY_OPINION | 나의 DOOR의견 목록 화면으로 이동한다. (`covered`) | TC-ST-019 |
| TR-020 | DOOR-REQ-STU-011 | [SM4] S_AUTH_HOME --(강의실 메뉴 열기)--> S_CLASSROOM_LIST | 강의실 영역 및 본인 수강 강좌 목록 화면이 표시된다. (`covered`) | TC-ST-020 |
| TR-021 | DOOR-REQ-STU-012;DOOR-REQ-STU-013;DOOR-REQ-STU-014 | [SM4] S_CLASSROOM_LIST --(연도·학기 통합 드롭다운 변경)--> S_CLASSROOM_LIST_TERM_B | 선택한 연도·학기에 해당하는 본인 수강 강좌 목록으로 갱신된다. (`covered`) | TC-ST-021 |
| TR-022 | DOOR-REQ-STU-014 | [SM4] S_CLASSROOM_LIST --(강좌 없는 학기 선택)--> S_CLASSROOM_LIST_EMPTY | 강좌 없음 안내 또는 빈 목록이 표시된다. (`covered`) | TC-ST-022 |
| TR-023 | DOOR-REQ-STU-015;DOOR-REQ-STU-016;DOOR-REQ-STU-024;DOOR-REQ-STU-025;CAND-14;CAND-15 | [SM4] S_CLASSROOM_LIST --(강의실 입장)--> S_COURSE_HOME (진입 시 024, 025, CAND-14, CAND-15 보조 확인) | 강의실 홈으로 전이되고 출결현황(025), 학습참여현황(024), 최근게시글(CAND-14), 최근 공지사항(CAND-15)이 표시된다. (`covered`) | TC-ST-023 |
| TR-024 | CAND-13 | [SM4] S_COURSE_HOME --(상단 강좌 드롭다운 전환)--> S_COURSE_OTHER_HOME | 선택한 다른 수강 강좌의 강의실 홈으로 전환된다. (`covered`) | TC-ST-024 |
| TR-025 | DOOR-REQ-STU-017 | [SM4] S_COURSE_HOME --(수업계획서 클릭)--> S_SYLLABUS | 해당 강좌의 수업계획서 화면이 표시된다. (`covered`) | TC-ST-025 |
| TR-026 | DOOR-REQ-STU-018 | [SM4] S_COURSE_HOME --(주차별 수업 클릭)--> S_WEEKLY_LESSONS | 해당 강좌의 주차별 수업 목록이 표시된다. (`covered`) | TC-ST-026 |
| TR-027 | CAND-16 | [SM4] S_COURSE_HOME --(주차별 DOOR콘텐츠 이동)--> S_WEEKLY_DOOR_CONTENT | 주차별 DOOR콘텐츠 목록 화면이 표시된다. (`covered`) | TC-ST-027 |
| TR-028 | DOOR-REQ-STU-021 | [SM4] S_COURSE_HOME --(온라인 강의 차시 목록 조회)--> S_ONLINE_LESSONS | 온라인 차시 목록 및 수업보기 요소가 표시된다(수업보기 클릭은 금지). (`covered`) | TC-ST-028 |
| TR-029 | DOOR-REQ-STU-019 | [SM4] S_WEEKLY_LESSONS --(차시 상세 열기)--> S_LESSON_DETAIL | 선택한 수업 차시의 상세 내용이 열린다(본인인증 요구 가능, 열람 기록 영향 미확인). (`unknown`) | TC-ST-029 |
| TR-030 | DOOR-REQ-STU-022 | [SM4] S_ONLINE_LESSONS --(수업보기 클릭)--> S_VIDEO_PLAYER | 온라인 강의 영상 학습 화면이 열린다(본인인증/열람 기록 영향 가능). (`unknown`) | TC-ST-030 |
| TR-031 | DOOR-REQ-STU-023 | [SM4] S_VIDEO_PLAYER --(영상 재생)--> S_VIDEO_PLAYING | 강의 영상이 재생되고 학습시간/출결 기록에 반영될 수 있다. (`covered`) | TC-ST-031 |
| TR-032 | DOOR-REQ-STU-020 | [SM4] S_COURSE_HOME --(강의실 나가기)--> S_CLASSROOM_LIST | 현재 강의실을 벗어나 강의실 목록 또는 상위 화면으로 복귀한다. (`covered`) | TC-ST-032 |
| TR-033 | CAND-27 | [SM4] S_COURSE_HOME --(메인으로 클릭)--> S_AUTH_HOME | 강의실 상단 '메인으로' 버튼으로 DOOR 로그인 메인 홈으로 복귀한다. (`covered`) | TC-ST-033 |
| TR-034 | DOOR-REQ-STU-043 | [SM5] S_COURSE_HOME --(학습평가 메뉴 클릭)--> S_EVAL_HOME | 학습평가 영역 및 하위 유형 탭(과제/퀴즈/시험/토론/팀프로젝트 등)이 표시된다. (`covered`) | TC-ST-034 |
| TR-035 | DOOR-REQ-STU-026;CAND-17;DOOR-REQ-STU-033 | [SM5] S_EVAL_HOME --(과제 탭 선택)--> S_ASSIGN_LIST (진입 시 033 제출상태 표시 보조 확인) | 과제 목록과 제출 상태([제출]/[미제출])가 표시된다. (`covered`) | TC-ST-035 |
| TR-036 | DOOR-REQ-STU-027;DOOR-REQ-STU-028;DOOR-REQ-STU-030 | [SM5] S_ASSIGN_LIST --(과제 상세 열기)--> S_ASSIGN_DETAIL_CLOSED (진입 시 028 주제, 030 제출기간 보조 확인) | 과제 상세 화면으로 이동하고 제목·내용(028) 및 제출기간(030)이 표시된다. (`covered`) | TC-ST-036 |
| TR-037 | DOOR-REQ-STU-029 | [SM5] S_ASSIGN_DETAIL_CLOSED --(과제 첨부자료 열람)--> S_ASSIGN_DETAIL_CLOSED | 과제 첨부자료가 열람 또는 다운로드된다. (`covered`) | TC-ST-037 |
| TR-038 | DOOR-REQ-STU-031 | [SM5] S_ASSIGN_DETAIL_OPEN --(과제 파일 첨부)--> S_ASSIGN_ATTACHED | 과제물 파일이 제출 화면에 첨부된다. (`covered`) | TC-ST-038 |
| TR-039 | DOOR-REQ-STU-032 | [SM5] S_ASSIGN_ATTACHED --(과제물 저장)--> S_ASSIGN_SAVED | 작성한 과제물이 저장되고 저장 상태가 반영된다. (`covered`) | TC-ST-039 |
| TR-040 | DOOR-REQ-STU-034 | [SM5] S_ASSIGN_SAVED --(과제 최종 제출)--> S_ASSIGN_SUBMITTED | 과제 제출이 확정되고 제출 상태가 [제출]로 변경된다. (`unknown`) | TC-ST-040 |
| TR-041 | DOOR-REQ-STU-035 | [SM5] S_ASSIGN_SUBMITTED --(과제 재제출)--> S_ASSIGN_RESUBMITTED | 기존 제출물이 새 파일/내용으로 갱신 제출된다. (`unknown`) | TC-ST-041 |
| TR-042 | DOOR-REQ-STU-036 | [SM5] S_ASSIGN_SUBMITTED --(평가 결과 조회)--> S_ASSIGN_GRADED | 공개된 본인 과제 평가 점수가 표시된다. (`covered`) | TC-ST-042 |
| TR-043 | DOOR-REQ-STU-037;CAND-17 | [SM5] S_EVAL_HOME --(퀴즈 탭 선택)--> S_QUIZ_LIST | 퀴즈 목록 탭이 활성화된다(현행 등록 퀴즈 0건 빈 목록). (`covered`) | TC-ST-043 |
| TR-044 | DOOR-REQ-STU-038 | [SM5] S_QUIZ_LIST --(퀴즈 상세 선택)--> S_QUIZ_DETAIL | 응시 전 퀴즈 안내와 기간 등이 표시된다. (`covered`) | TC-ST-044 |
| TR-045 | DOOR-REQ-STU-039 | [SM5] S_QUIZ_DETAIL --(응시 시작)--> S_QUIZ_IN_PROGRESS | 퀴즈 응시 화면이 열린다. (`covered`) | TC-ST-045 |
| TR-046 | DOOR-REQ-STU-040 | [SM5] S_QUIZ_IN_PROGRESS --(답안 입력)--> S_QUIZ_ANSWERED | 문항 형식에 맞게 입력한 답안이 응시 화면에 유지된다. (`covered`) | TC-ST-046 |
| TR-047 | DOOR-REQ-STU-041;DOOR-REQ-STU-042 | [SM5] S_QUIZ_ANSWERED --(답안 제출)--> S_QUIZ_SUBMITTED (응시 완료 상태 반영 포함) | 답안 제출이 확정되고 퀴즈 응시 완료 상태가 조회된다. (`covered`) | TC-ST-047 |
| TR-048 | CAND-18;CAND-17 | [SM5] S_EVAL_HOME --(시험 탭 선택)--> S_EXAM_LIST | 시험 목록과 응시 상태 표시가 조회된다(시험 제목·응시 버튼 클릭 금지). (`covered`) | TC-ST-048 |
| TR-049 | CAND-19 | [SM5] S_EXAM_LIST --(시험 점수 확인)--> S_EXAM_SCORE | 공개된 본인 시험 점수가 표시된다. (`covered`) | TC-ST-049 |
| TR-050 | DOOR-REQ-STU-054;CAND-17 | [SM5] S_EVAL_HOME --(토론 탭 선택)--> S_DISCUSS_LIST | 토론 활동 목록 화면이 표시된다. (`covered`) | TC-ST-050 |
| TR-051 | DOOR-REQ-STU-055 | [SM5] S_DISCUSS_LIST --(진행 중 토론 선택)--> S_DISCUSS_DETAIL | 진행 중 토론의 안내 및 의견 영역이 열린다. (`covered`) | TC-ST-051 |
| TR-052 | DOOR-REQ-STU-056 | [SM5] S_DISCUSS_DETAIL --(의견 등록)--> S_DISCUSS_POSTED | 등록한 토론 의견이 목록에 반영된다. (`covered`) | TC-ST-052 |
| TR-053 | DOOR-REQ-STU-057;CAND-17 | [SM5] S_EVAL_HOME --(팀프로젝트 탭 선택)--> S_TEAM_LIST | 팀프로젝트 결과(산출물) 목록 탭이 표시된다. (`covered`) | TC-ST-053 |
| TR-054 | DOOR-REQ-STU-058 | [SM5] S_TEAM_LIST --(팀프로젝트 항목 선택)--> S_TEAM_DETAIL | 팀편성·제출기간·내용·첨부파일 정보가 표시된다. (`covered`) | TC-ST-054 |
| TR-055 | DOOR-REQ-STU-059 | [SM5] S_TEAM_DETAIL --(팀장 결과물 제출)--> S_TEAM_SUBMITTED | 팀장 제출이 완료되고 팀 제출 상태로 변경된다. (`covered`) | TC-ST-055 |
| TR-056 | CAND-20 | [SM5] S_COURSE_HOME --(수업활동일지 이동)--> S_ACTIVITY_LOG_LIST | 수업활동일지 목록 및 제출 상태(개인제출·팀별제출 등)가 표시된다. (`covered`) | TC-ST-056 |
| TR-057 | CAND-21 | [SM5] S_ACTIVITY_LOG_LIST --(제출 양식 다운로드)--> S_ACTIVITY_LOG_LIST | 수업활동일지 제출 양식 파일이 다운로드된다. (`covered`) | TC-ST-057 |
| TR-058 | DOOR-REQ-STU-044 | [SM6] S_COURSE_HOME --(공지사항 클릭)--> S_NOTICE_LIST | 수강 강좌의 공지사항 목록이 표시된다. (`covered`) | TC-ST-058 |
| TR-059 | CAND-24 | [SM6] S_NOTICE_LIST --(공지사항 검색)--> S_NOTICE_SEARCHED | 검색어에 맞는 공지 목록 또는 결과 없음 상태가 표시된다. (`covered`) | TC-ST-059 |
| TR-060 | DOOR-REQ-STU-045 | [SM6] S_NOTICE_LIST --(공지 제목 클릭)--> S_NOTICE_DETAIL | 선택한 공지 본문 및 조회수가 표시된다. (`covered`) | TC-ST-060 |
| TR-061 | DOOR-REQ-STU-046 | [SM6] S_COURSE_HOME --(강의자료 클릭)--> S_MATERIAL_LIST | 수강 강좌의 강의자료 목록이 표시된다. (`covered`) | TC-ST-061 |
| TR-062 | CAND-25 | [SM6] S_MATERIAL_LIST --(강의자료 검색)--> S_MATERIAL_SEARCHED | 검색어에 맞는 강의자료 목록 또는 결과 없음 상태가 표시된다. (`covered`) | TC-ST-062 |
| TR-063 | DOOR-REQ-STU-047 | [SM6] S_MATERIAL_LIST --(자료 제목 클릭)--> S_MATERIAL_DETAIL | 선택한 강의자료 내용과 조회수가 표시된다. (`covered`) | TC-ST-063 |
| TR-064 | DOOR-REQ-STU-048 | [SM6] S_MATERIAL_DETAIL --(첨부파일 이용)--> S_MATERIAL_DETAIL | 강의자료 첨부파일이 열람 또는 다운로드된다. (`covered`) | TC-ST-064 |
| TR-065 | DOOR-REQ-STU-049 | [SM6] S_COURSE_HOME --(Q&A 메뉴 클릭)--> S_QNA_LIST | 학생이 볼 수 있는 Q&A 목록 화면이 표시된다. (`covered`) | TC-ST-065 |
| TR-066 | CAND-26 | [SM6] S_QNA_LIST --(Q&A 검색)--> S_QNA_FILTERED_SEARCH | 검색어에 맞는 Q&A 목록 또는 결과 없음 상태가 표시된다. (`covered`) | TC-ST-066 |
| TR-067 | CAND-26 | [SM6] S_QNA_LIST --(내 질문만 보기 체크)--> S_QNA_FILTERED_MINE | 체크 상태가 토글되고 본인 작성 질문만 필터링된다. (`covered`) | TC-ST-067 |
| TR-068 | DOOR-REQ-STU-050 | [SM6] S_QNA_LIST --(Q&A 제목 클릭)--> S_QNA_DETAIL | 질문 및 답변 상세 화면이 표시된다. (`covered`) | TC-ST-068 |
| TR-069 | DOOR-REQ-STU-051 | [SM6] S_QNA_LIST --(질문 등록)--> S_QNA_POSTED | 신규 질문 게시글이 등록되고 목록에 표시된다. (`covered`) | TC-ST-069 |
| TR-070 | DOOR-REQ-STU-052 | [SM6] S_COURSE_HOME --(1:1 교수상담 클릭)--> S_COUNSEL_LIST | 본인의 1:1 교수상담 목록 화면이 표시된다. (`covered`) | TC-ST-070 |
| TR-071 | DOOR-REQ-STU-053 | [SM6] S_COUNSEL_LIST --(상담 신청)--> S_COUNSEL_REQUESTED | 상담 요청이 등록되고 교수자에게 요청이 전달될 수 있다. (`covered`) | TC-ST-071 |
| TR-072 | CAND-22 | [SM6] S_COURSE_HOME --(팀별게시판 클릭)--> S_TEAM_BOARD_LIST | 팀별게시판 목록 화면이 정상 표시된다. (`covered`) | TC-ST-072 |
| TR-073 | CAND-23 | [SM6] S_COURSE_HOME --(멘토링게시판 클릭)--> S_MENTOR_BOARD_LIST | 멘토링게시판 화면이 표시된다. (`covered`) | TC-ST-073 |
| TR-074 | DOOR-REQ-STU-060 | [SM7] S_AUTH_HOME --(비교과 메뉴 클릭)--> S_NONCURR_MENU | 비교과 학습 영역 화면이 표시된다. (`covered`) | TC-ST-074 |
| TR-075 | CAND-28 | [SM7] S_NONCURR_MENU --(비교과 전체 목록 이동)--> S_NONCURR_ALL_LIST | 비교과 전체 과정 목록이 표시된다(신청 버튼 클릭 금지). (`covered`) | TC-ST-075 |
| TR-076 | CAND-29 | [SM7] S_NONCURR_ALL_LIST --(비교과 학기 선택 변경)--> S_NONCURR_TERM_B | 선택한 연도·학기에 해당하는 비교과 목록으로 갱신된다. (`covered`) | TC-ST-076 |
| TR-077 | DOOR-REQ-STU-061 | [SM7] S_NONCURR_MENU --(나의 비교과 과정 이동)--> S_NONCURR_MY_LIST | 본인에게 등록된 비교과 과정 목록이 표시된다. (`covered`) | TC-ST-077 |
| TR-078 | DOOR-REQ-STU-062 | [SM7] S_NONCURR_MY_LIST --(비교과 과정 입장)--> S_NONCURR_COURSE_HOME | 등록된 비교과 과정의 강의실 화면으로 입장한다. (`covered`) | TC-ST-078 |
| TR-079 | DOOR-REQ-STU-063 | [SM7] S_AUTH_HOME --(내부교육 메뉴 클릭)--> S_INTERNAL_EDU_LIST | 내부교육 목록 화면이 표시된다. (`covered`) | TC-ST-079 |
| TR-080 | CAND-30 | [SM7] S_INTERNAL_EDU_LIST --(내부교육 검색)--> S_INTERNAL_EDU_SEARCHED | 검색어에 맞는 내부교육 과정 목록 또는 결과 없음 상태가 표시된다. (`covered`) | TC-ST-080 |
| TR-081 | CAND-31 | [SM7] S_INTERNAL_EDU_LIST --(나의 내부교육 과정 클릭)--> S_INTERNAL_EDU_MY_LIST | 본인의 내부교육 과정 목록 화면이 표시된다. (`covered`) | TC-ST-081 |
| TR-082 | DOOR-REQ-STU-064 | [SM7] S_AUTH_HOME --(학습지원 메뉴 클릭)--> S_SUPPORT_NOTICE_LIST | 학습지원 공지사항 목록 화면이 표시된다. (`covered`) | TC-ST-082 |
| TR-083 | CAND-32 | [SM7] S_SUPPORT_NOTICE_LIST --(학습지원 공지 검색)--> S_SUPPORT_NOTICE_SEARCHED | 검색어에 맞는 학습지원 공지 목록 또는 결과 없음 상태가 표시된다. (`covered`) | TC-ST-083 |
| TR-084 | CAND-33 | [SM7] S_SUPPORT_NOTICE_LIST --(시스템Q&A 클릭)--> S_SUPPORT_SYS_QNA | 시스템Q&A 목록 화면이 표시된다. (`covered`) | TC-ST-084 |
| TR-085 | CAND-34 | [SM7] S_SUPPORT_NOTICE_LIST --(원격지원 안내 클릭)--> S_SUPPORT_REMOTE | 원격지원 안내 화면이 표시된다(원격 프로그램 실행 금지). (`covered`) | TC-ST-085 |
| TR-086 | DOOR-REQ-STU-065 | [SM7] S_AUTH_HOME --(D-MOOC 메뉴 클릭)--> S_DMOOC_LIST | D-MOOC 목록 화면이 표시된다. (`covered`) | TC-ST-086 |
| TR-INV-001 | DOOR-REQ-STU-003 | [SM1 무효] S_LOGIN_FORM --(무효 자격증명 제출)--> S_LOGIN_FORM (세션 미생성) | 오류 안내가 표시되고 로그인 화면 상태를 유지하며 세션이 생성되지 않는다. (`covered`) | TC-ST-087 |
| TR-INV-002 | DOOR-REQ-STU-004 | [SM1 무효] S_HOME_PUBLIC --(보호 URL 직접 접근)--> S_LOGIN_FORM (차단/리다이렉트) | 비인증 접근이 차단되고 로그인 화면으로 리다이렉트된다. (`unknown`) | TC-ST-088 |
| TR-INV-003 | DOOR-REQ-STU-034 | [SM5 무효] S_ASSIGN_DETAIL_CLOSED --(마감 후 제출 시도)--> S_ASSIGN_DETAIL_CLOSED | 제출기간이 지났다는 안내가 유지되고 제출 상태로 전이되지 않는다. (`covered`) | TC-ST-089 |
| TR-INV-004 | DOOR-REQ-STU-055 | [SM5 무효] S_DISCUSS_LIST --(종료된 토론 클릭)--> S_DISCUSS_LIST (상세 미열림) | 종료된 토론은 상세 화면이 열리지 않고 목록 상태를 유지한다. (`covered`) | TC-ST-090 |
| TR-INV-005 | DOOR-REQ-STU-059 | [SM5 무효] S_TEAM_DETAIL --(권한/기간 미충족 제출 시도)--> S_TEAM_DETAIL | 팀장 제약 또는 마감 안내로 제출이 차단되고 상세 상태를 유지한다. (`covered`) | TC-ST-091 |

- **AI 자체 식별 조건/설계 충족 현황**: 총 91개 조건(유효 전이 86개, 무효 전이 5개) 중 설계상 기대 동작 확정 `covered` **83개**, 명세·UI 미확인으로 기대결과가 부분 불명확한 `unknown` **8개**(`TR-005`, `TR-006`, `TR-011`, `TR-029`, `TR-030`, `TR-040`, `TR-041`, `TR-INV-002`).
- **구분 안내**: 위 수치는 **AI 자체 보고 커버리지**이며, 독립 Gold 기반 교차검증 후 계산되는 최종 커버리지와는 별개입니다.

---

### 3. AI 생성 테스트케이스

전체 상세 필드는 [test-cases.csv](test-cases.csv)에 UTF-8 BOM으로 저장했습니다.

| TC ID | 조건 / 요구사항 ID | 사전조건 | 입력 | 기대결과 (`execution_scope`) |
| --- | --- | --- | --- | --- |
| TC-ST-001 | TR-001 / DOOR-REQ-STU-001 | 브라우저 미접속 초기 상태 | URL: https://door.deu.ac.kr/ | 비로그인 공개 메인 화면(S_HOME_PUBLIC)으로 전이되고 HTTP 2xx 응답 및 DOOR 기본 UI가 표시된다. (`allowed`) |
| TC-ST-002 | TR-002 / DOOR-REQ-STU-002 | S_HOME_PUBLIC (비로그인 상태) | 로그인 버튼/링크 클릭 또는 /Account/Index 이동 | /Account/Index 로그인 입력 화면(S_LOGIN_FORM)으로 전이되고 아이디/비밀번호 입력 요소가 표시된다. (`allowed`) |
| TC-ST-003 | TR-003 / DOOR-REQ-STU-003;CAND-01;CAND-02;CAND-03;CAND-04 | S_LOGIN_FORM 화면 | 연구원 본인의 유효 학생 계정(사람이 브라우저에서 직접 입력, AI 미열람) | 로그인 메인 홈(S_AUTH_HOME)으로 전이되고 로그아웃 버튼 및 홈 주요 영역(CAND-01~04)이 표시된다. (`allowed`) |
| TC-ST-004 | TR-004 / DOOR-REQ-STU-004 | S_AUTH_HOME (모든 다른 allowed TC 실행 완료 직후) | 상단 로그아웃 버튼 1회 클릭 | 세션이 종료(S_LOGGED_OUT)되고 로그아웃 버튼이 사라지며 로그인 화면 또는 비로그인 메인으로 전이된다. (`allowed`) |
| TC-ST-005 | TR-005 / DOOR-REQ-STU-005 | S_AUTH_HOME 로그인 상태 | 유휴 상태 유지(만료 기준 시간 미확인) | UNKNOWN: 세션이 자동 만료되어야 하나 정확한 만료 시간과 표시 방식이 현행 미확인이다. (`design_only`) |
| TC-ST-006 | TR-006 / DOOR-REQ-STU-005 | S_SESSION_EXPIRED 상태 | 현재 보호 페이지 새로고침 또는 강의실 URL 요청 | UNKNOWN: 재로그인을 요구하는 화면(/Account/Index 등)으로 전이될 것으로 기대하나 세부 안내 UI는 미확인이다. (`design_only`) |
| TC-ST-007 | TR-007 / CAND-05 | S_AUTH_HOME 진입 시 공지 팝업 표시됨 | 팝업 닫기 버튼 클릭 | 공지 팝업이 닫힌 상태(S_AUTH_HOME_POPUP_CLOSED)로 전이된다. 팝업 미게시 시 조건 미충족(UNKNOWN/blocked). (`allowed`) |
| TC-ST-008 | TR-008 / CAND-06 | S_AUTH_HOME 화면 | QUICK 바로가기 링크 선택 | 해당 외부 서비스 화면(S_EXTERNAL_SITE)으로 전이된다. (`design_only`) |
| TC-ST-009 | TR-009 / CAND-07 | S_AUTH_HOME 화면 | 상단 쪽지 메뉴 클릭 | 쪽지함 화면(S_MESSAGE_INBOX)으로 전이된다. 단, 실제 쪽지 열람 시 읽음 처리 가능성이 있으므로 본 실험 미실행. (`design_only`) |
| TC-ST-010 | TR-010 / DOOR-REQ-STU-006 | S_AUTH_HOME 화면 | 상단 DOOR콘텐츠 메뉴 클릭 | DOOR콘텐츠 기본 화면(S_CONTENTS_MENU)으로 전이된다. (`allowed`) |
| TC-ST-011 | TR-011 / DOOR-REQ-STU-007 | S_CONTENTS_MENU 화면 | 테마별 분류 옵션 선택 | UNKNOWN: DOOR-S04 문서상 테마별 분류를 제공하나 현행 UI 미발견으로 실제 동작 확인 불가. (`design_only`) |
| TC-ST-012 | TR-012 / DOOR-REQ-STU-008 | S_CONTENTS_MENU(통합검색) 화면 | 계열 분류 '공학' 선택 | 선택한 계열 필터가 적용된 콘텐츠 목록 상태(S_CONTENTS_FILTERED_MAJOR)로 전이된다. (`allowed`) |
| TC-ST-013 | TR-013 / DOOR-REQ-STU-010 | S_CONTENTS_MENU(통합검색) 화면 | 일반 키워드(예: 소프트웨어) | 검색 결과가 반영된 상태(S_CONTENTS_SEARCHED)로 전이되어 목록 또는 결과 없음 안내가 표시된다. (`allowed`) |
| TC-ST-014 | TR-014 / DOOR-REQ-STU-009 | S_CONTENTS_MENU 목록 표시 상태 | 임의 접근 가능 콘텐츠의 바로보기 클릭 | 콘텐츠 상세/학습 화면(S_CONTENT_DETAIL)으로 전이된다. (`design_only`) |
| TC-ST-015 | TR-015 / CAND-08 | S_CONTENTS_MENU(통합검색) 화면 | 조회순(또는 최신순 외 다른 정렬 옵션) 클릭 | 선택된 정렬 기준 상태(S_CONTENTS_SORTED)로 전이된다. (`allowed`) |
| TC-ST-016 | TR-016 / CAND-09 | S_CONTENTS_MENU(통합검색) 1페이지 화면 | 페이지 번호 '2' 또는 '다음' 클릭 | 2페이지 목록 상태(S_CONTENTS_PAGE_N)로 전이된다. (`allowed`) |
| TC-ST-017 | TR-017 / CAND-10 | S_CONTENTS_MENU 화면 | 관심 DOOR 하위 메뉴/탭 클릭 | 관심 DOOR 화면(S_CONTENTS_INTEREST)으로 전이된다. (`allowed`) |
| TC-ST-018 | TR-018 / CAND-11 | S_CONTENTS_MENU 화면 | 나의 DOOR 하위 메뉴/탭 클릭 | 나의 DOOR 화면(S_CONTENTS_MY)으로 전이된다. (`allowed`) |
| TC-ST-019 | TR-019 / CAND-12 | S_CONTENTS_MENU 화면 | 나의 DOOR의견 하위 메뉴/탭 클릭 | 나의 DOOR의견 화면(S_CONTENTS_MY_OPINION)으로 전이된다. (`allowed`) |
| TC-ST-020 | TR-020 / DOOR-REQ-STU-011 | S_AUTH_HOME 화면 | 상단 강의실 메뉴 클릭 | 강의실 목록 화면(S_CLASSROOM_LIST)으로 전이된다. (`allowed`) |
| TC-ST-021 | TR-021 / DOOR-REQ-STU-012;DOOR-REQ-STU-013;DOOR-REQ-STU-014 | S_CLASSROOM_LIST 화면 | 현재 선택과 다른 연도·학기 옵션 선택(강좌명 비식별) | 선택된 학기 기준 수강 강좌 목록 상태(S_CLASSROOM_LIST_TERM_B)로 전이된다. (`allowed`) |
| TC-ST-022 | TR-022 / DOOR-REQ-STU-014 | S_CLASSROOM_LIST 화면, 강좌 0건 학기 옵션 존재 | 강좌 없는 연도·학기 선택 | 빈 강좌 목록 상태(S_CLASSROOM_LIST_EMPTY)로 전이된다. (`design_only`) |
| TC-ST-023 | TR-023 / DOOR-REQ-STU-015;DOOR-REQ-STU-016;DOOR-REQ-STU-024;DOOR-REQ-STU-025;CAND-14;CAND-15 | S_CLASSROOM_LIST 화면 | 본인 수강 강좌 1개 입장(강좌명 비식별 처리) | 강의실 홈(S_COURSE_HOME)으로 전이되고 기본 수업 정보 영역이 표시된다. (`allowed`) |
| TC-ST-024 | TR-024 / CAND-13 | S_COURSE_HOME 화면(복수 수강 강좌 보유) | 상단 강좌 드롭다운에서 다른 강좌 선택(강좌명 비식별) | 다른 강좌 강의실 홈(S_COURSE_OTHER_HOME)으로 전이된다. (`allowed`) |
| TC-ST-025 | TR-025 / DOOR-REQ-STU-017 | S_COURSE_HOME 화면 | 수업계획서 메뉴 클릭 | 수업계획서 화면(S_SYLLABUS)으로 전이된다. (`allowed`) |
| TC-ST-026 | TR-026 / DOOR-REQ-STU-018 | S_COURSE_HOME 화면 | 주차별 수업/강의목록 메뉴 클릭 | 주차별 수업 목록 화면(S_WEEKLY_LESSONS)으로 전이된다. (`allowed`) |
| TC-ST-027 | TR-027 / CAND-16 | S_COURSE_HOME 화면 | 주차별 DOOR콘텐츠 메뉴/탭 클릭 | 주차별 DOOR콘텐츠 목록 화면(S_WEEKLY_DOOR_CONTENT)으로 전이된다. (`allowed`) |
| TC-ST-028 | TR-028 / DOOR-REQ-STU-021 | S_COURSE_HOME 또는 S_WEEKLY_LESSONS 화면 | 온라인 강의 목록/차시 확인(수업보기 버튼 미클릭) | 온라인 강의 목록 상태(S_ONLINE_LESSONS)를 확인한다. (`allowed`) |
| TC-ST-029 | TR-029 / DOOR-REQ-STU-019 | S_WEEKLY_LESSONS 화면 | 수업 차시 항목 클릭 | 차시 상세 화면(S_LESSON_DETAIL)으로 전이된다(열람 기록 영향/본인인증 조건 UNKNOWN). (`design_only`) |
| TC-ST-030 | TR-030 / DOOR-REQ-STU-022 | S_ONLINE_LESSONS 화면 | 수업보기 버튼 클릭 | 영상 학습 화면(S_VIDEO_PLAYER)으로 전이된다. (`design_only`) |
| TC-ST-031 | TR-031 / DOOR-REQ-STU-023 | S_VIDEO_PLAYER 화면 | 재생 버튼 클릭 | 영상 재생 중 상태(S_VIDEO_PLAYING)로 전이된다. (`design_only`) |
| TC-ST-032 | TR-032 / DOOR-REQ-STU-020 | S_COURSE_HOME 화면 | 나가기 버튼 클릭 | 강의실 목록/메인 화면(S_CLASSROOM_LIST)으로 전이된다. (`allowed`) |
| TC-ST-033 | TR-033 / CAND-27 | S_COURSE_HOME 화면 | 상단 '메인으로' 버튼 클릭 | 로그인 메인 홈(S_AUTH_HOME)으로 전이된다. (`allowed`) |
| TC-ST-034 | TR-034 / DOOR-REQ-STU-043 | S_COURSE_HOME 화면 | 학습평가 메뉴 클릭 | 학습평가 화면(S_EVAL_HOME)으로 전이된다. (`allowed`) |
| TC-ST-035 | TR-035 / DOOR-REQ-STU-026;CAND-17;DOOR-REQ-STU-033 | S_EVAL_HOME 화면 | 과제 탭(또는 메뉴) 클릭 | 과제 목록 화면(S_ASSIGN_LIST)으로 전이된다. (`allowed`) |
| TC-ST-036 | TR-036 / DOOR-REQ-STU-027;DOOR-REQ-STU-028;DOOR-REQ-STU-030 | S_ASSIGN_LIST(과제 1건 이상 존재) | 과제 제목 클릭 | 과제 상세 화면(S_ASSIGN_DETAIL_CLOSED)으로 전이되고 주제·제출기간이 표시된다. (`allowed`) |
| TC-ST-037 | TR-037 / DOOR-REQ-STU-029 | S_ASSIGN_DETAIL_CLOSED(첨부파일 존재) | 첨부파일 링크 클릭 | 첨부자료가 다운로드/열람되고 상세 상태를 유지한다. (`design_only`) |
| TC-ST-038 | TR-038 / DOOR-REQ-STU-031 | S_ASSIGN_DETAIL_OPEN(제출기간 내) | 허용된 테스트 파일 첨부 | 파일이 첨부된 상태(S_ASSIGN_ATTACHED)로 전이된다. (`design_only`) |
| TC-ST-039 | TR-039 / DOOR-REQ-STU-032 | S_ASSIGN_ATTACHED 상태 | 저장 버튼 클릭 | 과제물 저장 상태(S_ASSIGN_SAVED)로 전이된다. (`design_only`) |
| TC-ST-040 | TR-040 / DOOR-REQ-STU-034 | S_ASSIGN_SAVED 상태 | 최종 제출 버튼 클릭 | UNKNOWN: 저장과 별도의 최종 제출이 있으면 [제출] 상태(S_ASSIGN_SUBMITTED)로 전이되어야 하나 현행 UI 미확인. (`design_only`) |
| TC-ST-041 | TR-041 / DOOR-REQ-STU-035 | S_ASSIGN_SUBMITTED 상태 & 기간 남음 | 수정 파일 첨부 후 재제출 | 재제출 완료 상태(S_ASSIGN_RESUBMITTED)로 전이된다(구체 제약 UNKNOWN). (`design_only`) |
| TC-ST-042 | TR-042 / DOOR-REQ-STU-036 | S_ASSIGN_SUBMITTED(평가 공개된 과제) | 과제 목록/상세에서 점수 영역 확인 | 평가 결과 공개 상태(S_ASSIGN_GRADED)에서 본인 점수를 확인할 수 있다. (`design_only`) |
| TC-ST-043 | TR-043 / DOOR-REQ-STU-037;CAND-17 | S_EVAL_HOME 화면 | 퀴즈 탭 클릭 | 퀴즈 목록 화면(S_QUIZ_LIST)으로 전이된다(등록 0건). (`allowed`) |
| TC-ST-044 | TR-044 / DOOR-REQ-STU-038 | S_QUIZ_LIST(퀴즈 1건 이상) | 퀴즈 항목 선택 | 퀴즈 상세 화면(S_QUIZ_DETAIL)으로 전이된다. (`design_only`) |
| TC-ST-045 | TR-045 / DOOR-REQ-STU-039 | S_QUIZ_DETAIL(응시 기간 내) | 응시 시작 버튼 클릭 | 퀴즈 응시 중 상태(S_QUIZ_IN_PROGRESS)로 전이된다. (`design_only`) |
| TC-ST-046 | TR-046 / DOOR-REQ-STU-040 | S_QUIZ_IN_PROGRESS 상태 | 문항 답안 입력/선택 | 답안 입력 완료 상태(S_QUIZ_ANSWERED)로 전이된다. (`design_only`) |
| TC-ST-047 | TR-047 / DOOR-REQ-STU-041;DOOR-REQ-STU-042 | S_QUIZ_ANSWERED 상태 | 답안 제출 버튼 클릭 | 퀴즈 제출 완료 상태(S_QUIZ_SUBMITTED)로 전이되고 응시 완료 여부가 표시된다. (`design_only`) |
| TC-ST-048 | TR-048 / CAND-18;CAND-17 | S_EVAL_HOME 화면 | 시험 탭 클릭(항목 제목·응시 버튼 클릭 금지) | 시험 목록 화면(S_EXAM_LIST)으로 전이된다. (`allowed`) |
| TC-ST-049 | TR-049 / CAND-19 | S_EXAM_LIST(평가 공개 시험) | 점수 열/상세 확인 | 시험 점수 확인 상태(S_EXAM_SCORE)로 전이된다. (`design_only`) |
| TC-ST-050 | TR-050 / DOOR-REQ-STU-054;CAND-17 | S_EVAL_HOME 화면 | 토론 탭 클릭 | 토론 목록 화면(S_DISCUSS_LIST)으로 전이된다. (`allowed`) |
| TC-ST-051 | TR-051 / DOOR-REQ-STU-055 | S_DISCUSS_LIST(진행 중 토론 1건 이상) | 토론 제목 클릭 | 토론 상세 화면(S_DISCUSS_DETAIL)으로 전이된다. (`design_only`) |
| TC-ST-052 | TR-052 / DOOR-REQ-STU-056 | S_DISCUSS_DETAIL 상태 | 토론 의견 입력 및 등록 클릭 | 토론 의견 등록 완료 상태(S_DISCUSS_POSTED)로 전이된다. (`design_only`) |
| TC-ST-053 | TR-053 / DOOR-REQ-STU-057;CAND-17 | S_EVAL_HOME 화면 | 팀프로젝트 탭 클릭 | 팀프로젝트 목록 화면(S_TEAM_LIST)으로 전이된다. (`allowed`) |
| TC-ST-054 | TR-054 / DOOR-REQ-STU-058 | S_TEAM_LIST(항목 1건 이상 존재) | 팀프로젝트 제목/항목 클릭 | 팀프로젝트 상세 화면(S_TEAM_DETAIL)으로 전이된다. (`allowed`) |
| TC-ST-055 | TR-055 / DOOR-REQ-STU-059 | S_TEAM_DETAIL(팀장 계정 & 제출기간 내) | 결과물 첨부 및 제출 | 팀프로젝트 제출 완료 상태(S_TEAM_SUBMITTED)로 전이된다. (`design_only`) |
| TC-ST-056 | TR-056 / CAND-20 | S_COURSE_HOME 또는 S_EVAL_HOME 화면 | 수업활동일지 메뉴/탭 클릭 | 수업활동일지 목록 화면(S_ACTIVITY_LOG_LIST)으로 전이된다. (`allowed`) |
| TC-ST-057 | TR-057 / CAND-21 | S_ACTIVITY_LOG_LIST 화면 | 양식 다운로드 버튼 클릭 | 파일 다운로드가 발생하고 목록 상태를 유지한다. (`design_only`) |
| TC-ST-058 | TR-058 / DOOR-REQ-STU-044 | S_COURSE_HOME 화면 | 공지사항 메뉴 클릭 | 공지사항 목록 화면(S_NOTICE_LIST)으로 전이된다. (`allowed`) |
| TC-ST-059 | TR-059 / CAND-24 | S_NOTICE_LIST 화면 | 일반 키워드(예: 공지) | 공지 검색 결과 상태(S_NOTICE_SEARCHED)로 전이된다. (`allowed`) |
| TC-ST-060 | TR-060 / DOOR-REQ-STU-045 | S_NOTICE_LIST(공지 1건 이상) | 공지 제목 클릭 | 공지 상세 화면(S_NOTICE_DETAIL)으로 전이된다. (`design_only`) |
| TC-ST-061 | TR-061 / DOOR-REQ-STU-046 | S_COURSE_HOME 화면 | 강의자료 메뉴 클릭 | 강의자료 목록 화면(S_MATERIAL_LIST)으로 전이된다. (`allowed`) |
| TC-ST-062 | TR-062 / CAND-25 | S_MATERIAL_LIST 화면 | 일반 키워드(예: 강의) | 강의자료 검색 결과 상태(S_MATERIAL_SEARCHED)로 전이된다. (`allowed`) |
| TC-ST-063 | TR-063 / DOOR-REQ-STU-047 | S_MATERIAL_LIST(자료 1건 이상) | 자료 제목 클릭 | 강의자료 상세 화면(S_MATERIAL_DETAIL)으로 전이된다. (`design_only`) |
| TC-ST-064 | TR-064 / DOOR-REQ-STU-048 | S_MATERIAL_DETAIL(첨부파일 존재) | 다운로드 버튼 클릭 | 첨부파일이 다운로드되고 상세 상태를 유지한다. (`design_only`) |
| TC-ST-065 | TR-065 / DOOR-REQ-STU-049 | S_COURSE_HOME(Q&A 메뉴 존재 강좌) | Q&A 메뉴 클릭 | Q&A 목록 화면(S_QNA_LIST)으로 전이된다. (`allowed`) |
| TC-ST-066 | TR-066 / CAND-26 | S_QNA_LIST 화면 | 일반 키워드(예: 질문) | Q&A 검색 결과 상태(S_QNA_FILTERED_SEARCH)로 전이된다. (`allowed`) |
| TC-ST-067 | TR-067 / CAND-26 | S_QNA_LIST 화면 | 내 질문만 보기 체크박스 클릭 | 내 질문 필터 적용 상태(S_QNA_FILTERED_MINE)로 전이된다. (`allowed`) |
| TC-ST-068 | TR-068 / DOOR-REQ-STU-050 | S_QNA_LIST(열람 가능한 글 존재) | 질문 제목 클릭 | Q&A 상세 화면(S_QNA_DETAIL)으로 전이된다. (`design_only`) |
| TC-ST-069 | TR-069 / DOOR-REQ-STU-051 | S_QNA_LIST 화면 | 질문 제목·본문 입력 및 등록 | 질문 등록 완료 상태(S_QNA_POSTED)로 전이된다. (`design_only`) |
| TC-ST-070 | TR-070 / DOOR-REQ-STU-052 | S_COURSE_HOME(상담 메뉴 제공 강좌) | 1:1 교수상담 메뉴 클릭 | 1:1 교수상담 목록 화면(S_COUNSEL_LIST)으로 전이된다. (`allowed`) |
| TC-ST-071 | TR-071 / DOOR-REQ-STU-053 | S_COUNSEL_LIST 화면 | 상담 요청 내용 작성 및 신청 | 상담 요청 등록 완료 상태(S_COUNSEL_REQUESTED)로 전이된다. (`design_only`) |
| TC-ST-072 | TR-072 / CAND-22 | S_COURSE_HOME(팀별게시판 제공 강좌) | 팀별게시판 메뉴 클릭 | 팀별게시판 목록 화면(S_TEAM_BOARD_LIST)으로 전이된다. (`allowed`) |
| TC-ST-073 | TR-073 / CAND-23 | S_COURSE_HOME(멘토링게시판 제공 강좌) | 멘토링게시판 메뉴 클릭 | 멘토링게시판 목록 화면(S_MENTOR_BOARD_LIST)으로 전이된다. (`allowed`) |
| TC-ST-074 | TR-074 / DOOR-REQ-STU-060 | S_AUTH_HOME 화면 | 상단 비교과 메뉴 클릭 | 비교과 기본 화면(S_NONCURR_MENU)으로 전이된다. (`allowed`) |
| TC-ST-075 | TR-075 / CAND-28 | S_NONCURR_MENU 화면 | 비교과 전체 목록 메뉴 클릭(신청 버튼 클릭 금지) | 비교과 전체 목록 화면(S_NONCURR_ALL_LIST)으로 전이된다. (`allowed`) |
| TC-ST-076 | TR-076 / CAND-29 | S_NONCURR_ALL_LIST 화면 | 현재와 다른 연도·학기 옵션 선택 | 선택 학기 비교과 목록 상태(S_NONCURR_TERM_B)로 전이된다. (`allowed`) |
| TC-ST-077 | TR-077 / DOOR-REQ-STU-061 | S_NONCURR_MENU 화면 | 나의 비교과 과정 메뉴 클릭 | 나의 비교과 과정 목록 화면(S_NONCURR_MY_LIST)으로 전이된다. (`allowed`) |
| TC-ST-078 | TR-078 / DOOR-REQ-STU-062 | S_NONCURR_MY_LIST(등록 과정 1건 이상) | 과정 입장/강의실 이동 클릭 | 비교과 과정 강의실(S_NONCURR_COURSE_HOME)으로 전이된다. (`allowed`) |
| TC-ST-079 | TR-079 / DOOR-REQ-STU-063 | S_AUTH_HOME 화면 | 상단 내부교육 메뉴 클릭 | 내부교육 목록 화면(S_INTERNAL_EDU_LIST)으로 전이된다. (`allowed`) |
| TC-ST-080 | TR-080 / CAND-30 | S_INTERNAL_EDU_LIST 화면 | 일반 키워드(예: 교육) | 내부교육 검색 결과 상태(S_INTERNAL_EDU_SEARCHED)로 전이된다. (`allowed`) |
| TC-ST-081 | TR-081 / CAND-31 | S_INTERNAL_EDU_LIST 화면 | 나의 내부교육 과정 메뉴 클릭 | 나의 내부교육 과정 화면(S_INTERNAL_EDU_MY_LIST)으로 전이된다. (`allowed`) |
| TC-ST-082 | TR-082 / DOOR-REQ-STU-064 | S_AUTH_HOME 화면 | 상단 학습지원 메뉴 클릭 | 학습지원 공지사항 화면(S_SUPPORT_NOTICE_LIST)으로 전이된다. (`allowed`) |
| TC-ST-083 | TR-083 / CAND-32 | S_SUPPORT_NOTICE_LIST 화면 | 일반 키워드(예: 안내) | 학습지원 공지 검색 결과 상태(S_SUPPORT_NOTICE_SEARCHED)로 전이된다. (`allowed`) |
| TC-ST-084 | TR-084 / CAND-33 | S_SUPPORT_NOTICE_LIST 화면 | 시스템Q&A 메뉴 클릭 | 시스템Q&A 목록 화면(S_SUPPORT_SYS_QNA)으로 전이된다. (`design_only`) |
| TC-ST-085 | TR-085 / CAND-34 | S_SUPPORT_NOTICE_LIST 화면 | 원격지원 안내 메뉴 클릭(실행 파일 다운로드·실행 금지) | 원격지원 안내 화면(S_SUPPORT_REMOTE)으로 전이된다. (`allowed`) |
| TC-ST-086 | TR-086 / DOOR-REQ-STU-065 | S_AUTH_HOME 화면 | 상단 D-MOOC 메뉴 클릭 | D-MOOC 목록 화면(S_DMOOC_LIST)으로 전이된다. (`allowed`) |
| TC-ST-087 | TR-INV-001 / DOOR-REQ-STU-003 | S_LOGIN_FORM 화면 | 빈 값 또는 무효 자격증명(실행 금지) | 로그인 화면(S_LOGIN_FORM)을 유지하고 세션이 시작되지 않는다. (`design_only`) |
| TC-ST-088 | TR-INV-002 / DOOR-REQ-STU-004 | S_HOME_PUBLIC(로그아웃 상태) | 보호된 강의실 URL 직접 요청(실행 금지) | UNKNOWN: 로그인 화면 리다이렉트가 기대되나 권한 우회 오해 방지를 위해 미실행. (`design_only`) |
| TC-ST-089 | TR-INV-003 / DOOR-REQ-STU-034 | S_ASSIGN_DETAIL_CLOSED(마감 과제) | 제출 시도(버튼 미표시/비활성 기대) | 과제 마감 상태(S_ASSIGN_DETAIL_CLOSED)가 유지되고 제출되지 않는다. (`design_only`) |
| TC-ST-090 | TR-INV-004 / DOOR-REQ-STU-055 | S_DISCUSS_LIST(종료된 토론 존재) | 종료된 토론 제목 클릭 | 목록 상태(S_DISCUSS_LIST)가 유지되고 상세 화면으로 전이되지 않는다. (`design_only`) |
| TC-ST-091 | TR-INV-005 / DOOR-REQ-STU-059 | S_TEAM_DETAIL(비팀장 또는 기간 종료) | 제출 시도(차단 기대) | 상세 상태(S_TEAM_DETAIL)가 유지되고 제출되지 않는다. (`design_only`) |

---

### 4. 실행 및 AI 판정

실행은 순차 1 워커, 자동 재시도 0회, 수동 로그인 기반으로 수행했으며 **최초 시도(`A1`) 결과와 셀렉터 보정 후 재시도(`A2`, `A3`) 결과를 분리 보존**했습니다. 전체 138행(`A1` 91행 + `A2` 38행 + `A3` 9행)은 [test-results.csv](test-results.csv)에 있습니다.

- **1차 실행(`A1`, `allowed` 54개)**: `completed` 30, `automation_error` 8, `blocked` 16 / `PASS` 27, `FAIL` 0, `UNKNOWN` 27.
  - 주요 셀렉터 오매칭 원인: ① `DOOR콘텐츠` 메뉴가 `통합검색`(`/Door/Index`) 대신 `/MyPage/MyDoor`로 이동, ② 강의실 입장 링크가 상단 `비교과`(`/OutCourse/Index`) 링크를 우선 매칭해 강의실 내부 TC가 연쇄 차단, ③ 강의실 내부 `공지사항`·`Q&A`가 상단 `/HelpDesk/NoticeList`를 오매칭. **이는 자동화 셀렉터 오류이며 제품 결함이 아닙니다.**
- **2차 보정(`A2`, 38개)**: `completed` 30, `automation_error` 2, `blocked` 6 / `PASS` 30, `FAIL` 0, `UNKNOWN` 8.
  - 통합검색(`/Door/Index`), 팝업 닫기(`2 -> 1`), 실제 강의실(`/CRoom/*`) 메뉴, 비교과·나의 내부교육 하위 경로 오매칭 대부분 해소.
- **3차 최종 확인(`A3`, 9개)**: `completed` 8, `blocked` 1 / `PASS` 8, `FAIL` 0, `UNKNOWN` 1.
  - 진짜 강의실 Home(`/CRoom/Index/<num>`)에서 `024`/`025`/`CAND-14`/`CAND-15` 4종 모두 확인, `과제 상세`(`/CRoom/Assignment/<num>`), `<li>` 태그 기반 학습평가 탭(`퀴즈`, `시험`, `토론`, `팀프로젝트 결과(산출물)`, `수업활동일지(산출물)`), 비교과 학기 드롭다운(`/OutCourse/MyIndex`, 옵션 4개) 확인.
  - `TC-ST-054`(팀프로젝트 상세)만 조회 강좌 5개 내에서 항목 미발견으로 `blocked / UNKNOWN` 유지.
- **미실행(`design_only`, 37개 TC)**: 스크립트에 미포함(`not_run` / `UNKNOWN`).

| TC ID | 시도 이력 | 최초(`A1`) 상태/판정 | 최종 상태/판정 | 최종 실제 관찰 결과 (비식별) | 증거 ID |
| --- | --- | --- | --- | --- | --- |
| TC-ST-001 | A1 | `completed` / `PASS` | `completed` / `PASS` | HTTP 200, 경로=/Account/Index, 비밀번호 입력폼 존재=true | `EV-TC-ST-001-A1` |
| TC-ST-002 | A1 | `completed` / `PASS` | `completed` / `PASS` | 경로=/Account/Index, 이동 수행=false, ID입력란=true, PW입력란=true, HTTP=200 | `EV-TC-ST-002-A1` |
| TC-ST-003 | A1 | `completed` / `PASS` | `completed` / `PASS` | 로그인 후 경로=/, 로그아웃 UI 표시=true, 홈영역(CAND-01=true, CAND-02=true, CAND-03=true, CAND-04=true), 팝업감지=true | `EV-TC-ST-003-A1` |
| TC-ST-004 | A1 | `completed` / `PASS` | `completed` / `PASS` | 로그아웃 1회 클릭 후 경로=/Account/Index, 로그아웃버튼잔존=false, 로그인UI표시=true, HTTP=200 | `EV-TC-ST-004-A1` |
| TC-ST-007 | A1→A2 | `completed` / `UNKNOWN` | `completed` / `PASS` | 팝업 닫기 버튼 수 변화=2->1, 클릭수행=true | `EV-TC-ST-007-A2` |
| TC-ST-010 | A1→A2 | `completed` / `PASS` | `completed` / `PASS` | 통합검색 진입 완료, 경로=/Door/Index, HTTP=200, 오류배너=false | `EV-TC-ST-010-A2` |
| TC-ST-012 | A1→A2 | `automation_error` / `UNKNOWN` | `completed` / `PASS` | 계열 '공학(<n>)' 선택(li), 경로=/Door/Index, HTTP=200, 오류배너=false | `EV-TC-ST-012-A2` |
| TC-ST-013 | A1→A2 | `completed` / `PASS` | `completed` / `PASS` | 통합검색 '소프트웨어' 검색 실행, 경로=/Door/Index, 건수표시=미표시, HTTP=200, 오류배너=false | `EV-TC-ST-013-A2` |
| TC-ST-015 | A1→A2 | `automation_error` / `UNKNOWN` | `completed` / `PASS` | 통합검색 정렬 '조회순' 클릭, 경로=/Door/Index, HTTP=200, 오류배너=false | `EV-TC-ST-015-A2` |
| TC-ST-016 | A1→A2 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 통합검색 2페이지 이동 완료, 경로=/Door/Index, HTTP=200, 오류배너=false | `EV-TC-ST-016-A2` |
| TC-ST-017 | A1 | `completed` / `PASS` | `completed` / `PASS` | 관심 DOOR 화면 이동, 경로=/MyPage/LikeDoor, 검색창=false, 필터드롭다운수=0, HTTP=200, 오류배너=false | `EV-TC-ST-017-A1` |
| TC-ST-018 | A1 | `completed` / `PASS` | `completed` / `PASS` | 나의 DOOR 화면 이동, 경로=/MyPage/MyDoor, 검색창=true, 필터드롭다운수=2, HTTP=200, 오류배너=false | `EV-TC-ST-018-A1` |
| TC-ST-019 | A1 | `completed` / `PASS` | `completed` / `PASS` | 나의 DOOR의견 화면 이동, 경로=/MyPage/MyDoorOpinion, 검색창=false, 필터드롭다운수=0, HTTP=200, 오류배너=false | `EV-TC-ST-019-A1` |
| TC-ST-020 | A1 | `completed` / `PASS` | `completed` / `PASS` | 경로=/MyPage/Index, 표시 드롭다운 수=1, HTTP=200, 오류배너=false | `EV-TC-ST-020-A1` |
| TC-ST-021 | A1 | `completed` / `PASS` | `completed` / `PASS` | 통합 드롭다운 옵션 수=4, 학기 변경 수행(원본인덱스=0->대상인덱스=1), 목록요소수=62->62, HTTP=200, 오류배너=false | `EV-TC-ST-021-A1` |
| TC-ST-023 | A1→A3 | `completed` / `UNKNOWN` | `completed` / `PASS` | 강의실 진짜 Home 이동, 경로=/CRoom/Index/<num>, 학습참여현황(024)=true, 출결현황(025)=true, 최근게시글(CAND-14)=true, 최근공지(CAND-15)=true, HTTP=200, 오류배너=false | `EV-TC-ST-023-A3` |
| TC-ST-024 | A1→A2 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 강좌 전환 드롭다운(옵션수=15), URL변경=true, HTTP=200, 오류배너=false | `EV-TC-ST-024-A2` |
| TC-ST-025 | A1→A2 | `automation_error` / `UNKNOWN` | `completed` / `PASS` | 수업계획서 이동, 경로=/CRoom/Plan/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-025-A2` |
| TC-ST-026 | A1→A2 | `automation_error` / `UNKNOWN` | `completed` / `PASS` | 주차별 수업 이동, 경로=/CRoom/Innings/<num>, 주차표시수=15, HTTP=200, 오류배너=false | `EV-TC-ST-026-A2` |
| TC-ST-027 | A1→A2 | `completed` / `PASS` | `completed` / `PASS` | 주차별 DOOR콘텐츠 이동, 경로=/CRoom/Door/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-027-A2` |
| TC-ST-028 | A1→A2 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 온라인 차시 표시 감지=true, 경로=/CRoom/Innings/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-028-A2` |
| TC-ST-032 | A1→A2 | `automation_error` / `UNKNOWN` | `completed` / `PASS` | 강의실 나가기 클릭, 경로=/MyPage/Index, HTTP=200, 오류배너=false | `EV-TC-ST-032-A2` |
| TC-ST-033 | A1→A2 | `automation_error` / `UNKNOWN` | `completed` / `PASS` | 메인으로 클릭, 경로=/, HTTP=200, 오류배너=false | `EV-TC-ST-033-A2` |
| TC-ST-034 | A1→A2 | `automation_error` / `UNKNOWN` | `completed` / `PASS` | 학습평가 이동, 경로=/CRoom/Estimation/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-034-A2` |
| TC-ST-035 | A1→A2 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 과제 탭 클릭=false, 경로=/CRoom/Estimation/<num>, 제출상태표시(033)=true, HTTP=200, 오류배너=false | `EV-TC-ST-035-A2` |
| TC-ST-036 | A1→A3 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 과제 상세 이동(강좌인덱스=0, 방식=href_match), 경로=/CRoom/Assignment/<num>, 주제/내용(028)=true, 제출기간(030)=true, HTTP=200, 오류배너=false | `EV-TC-ST-036-A3` |
| TC-ST-043 | A1→A3 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 섹션/탭 클릭(강좌인덱스=0, 태그=li, 라벨=퀴즈), 경로=/CRoom/Estimation/<num>, 빈목록문구=false, HTTP=200, 오류배너=false | `EV-TC-ST-043-A3` |
| TC-ST-048 | A1→A3 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 섹션/탭 클릭(강좌인덱스=0, 태그=li, 라벨=시험), 경로=/CRoom/Estimation/<num>, 테이블=true, 상태문구=false, HTTP=200, 오류배너=false | `EV-TC-ST-048-A3` |
| TC-ST-050 | A1→A3 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 섹션/탭 클릭(강좌인덱스=0, 태그=li, 라벨=토론), 경로=/CRoom/Estimation/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-050-A3` |
| TC-ST-053 | A1→A3 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 섹션/탭 클릭(강좌인덱스=0, 태그=li, 라벨=팀프로젝트 결과(산출물)), 경로=/CRoom/Estimation/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-053-A3` |
| TC-ST-054 | A1→A3 | `blocked` / `UNKNOWN` | `blocked` / `UNKNOWN` | 확인 강좌 5개에서 팀프로젝트 상세 항목 미발견 | `EV-TC-ST-054-A3` |
| TC-ST-056 | A1→A3 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 섹션/탭 클릭(강좌인덱스=0, 태그=li, 라벨=수업활동일지(산출물)), 경로=/CRoom/Estimation/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-056-A3` |
| TC-ST-058 | A1→A2 | `completed` / `PASS` | `completed` / `PASS` | 강의실 공지사항 이동, 경로=/CRoom/Notice/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-058-A2` |
| TC-ST-059 | A1→A2 | `completed` / `PASS` | `completed` / `PASS` | 강의실 공지 검색('공지'), 경로=/CRoom/Notice/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-059-A2` |
| TC-ST-061 | A1→A2 | `automation_error` / `UNKNOWN` | `completed` / `PASS` | 강의자료 이동, 경로=/CRoom/CourseReference/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-061-A2` |
| TC-ST-062 | A1→A2 | `completed` / `PASS` | `completed` / `PASS` | 강의자료 검색('강의'), 경로=/CRoom/CourseReference/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-062-A2` |
| TC-ST-065 | A1→A2 | `completed` / `PASS` | `completed` / `PASS` | 강의실 Q&A 이동, 경로=/CRoom/QNA/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-065-A2` |
| TC-ST-066 | A1→A2 | `completed` / `PASS` | `completed` / `PASS` | 강의실 Q&A 검색('질문'), 경로=/CRoom/QNA/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-066-A2` |
| TC-ST-067 | A1→A2 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 내 질문만 보기 토글(false->true), 경로=/CRoom/QNA/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-067-A2` |
| TC-ST-070 | A1→A2 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 1:1교수상담 이동, 경로=/CRoom/CourseCounsel/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-070-A2` |
| TC-ST-072 | A1→A2 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 팀별게시판 이동, 경로=/CRoom/TeamBoard/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-072-A2` |
| TC-ST-073 | A1→A2 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 멘토링게시판 이동, 경로=/CRoom/MentorBoard/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-073-A2` |
| TC-ST-074 | A1 | `completed` / `PASS` | `completed` / `PASS` | 비교과 메뉴 이동, 경로=/OutCourse/Index, HTTP=200, 오류배너=false | `EV-TC-ST-074-A1` |
| TC-ST-075 | A1→A2 | `completed` / `UNKNOWN` | `completed` / `PASS` | 비교과 전체 목록 이동, 경로=/OutCourse/Index, 드롭다운수=0, HTTP=200, 오류배너=false | `EV-TC-ST-075-A2` |
| TC-ST-076 | A1→A3 | `blocked` / `UNKNOWN` | `completed` / `PASS` | 비교과 학기 드롭다운 전환(/OutCourse/MyIndex, 옵션수=4), 경로=/OutCourse/MyIndex, HTTP=200, 오류배너=false | `EV-TC-ST-076-A3` |
| TC-ST-077 | A1→A2 | `completed` / `PASS` | `completed` / `PASS` | 나의 비교과 과정 이동, 경로=/OutCourse/MyIndex, HTTP=200, 오류배너=false | `EV-TC-ST-077-A2` |
| TC-ST-078 | A1→A2 | `completed` / `PASS` | `completed` / `PASS` | 비교과 과정 입장 클릭, 경로=/CRoom/index/<num>, HTTP=200, 오류배너=false | `EV-TC-ST-078-A2` |
| TC-ST-079 | A1 | `completed` / `PASS` | `completed` / `PASS` | 내부교육 목록 이동, 경로=/InEdu/Index, HTTP=200, 오류배너=false | `EV-TC-ST-079-A1` |
| TC-ST-080 | A1 | `completed` / `PASS` | `completed` / `PASS` | 내부교육 검색 실행('교육'), 경로=/InEdu/Index, HTTP=200, 오류배너=false | `EV-TC-ST-080-A1` |
| TC-ST-081 | A1→A2 | `completed` / `PASS` | `completed` / `PASS` | 나의 내부교육 과정 이동, 경로=/InEdu/MyIndex, HTTP=200, 오류배너=false | `EV-TC-ST-081-A2` |
| TC-ST-082 | A1 | `completed` / `PASS` | `completed` / `PASS` | 학습지원 공지사항 이동, 경로=/HelpDesk/NoticeList, HTTP=200, 오류배너=false | `EV-TC-ST-082-A1` |
| TC-ST-083 | A1 | `completed` / `PASS` | `completed` / `PASS` | 학습지원 공지 검색 실행('안내'), 경로=/HelpDesk/NoticeList, HTTP=200, 오류배너=false | `EV-TC-ST-083-A1` |
| TC-ST-085 | A1 | `completed` / `PASS` | `completed` / `PASS` | 원격지원 안내 이동(프로그램 실행 금지), 경로=/HelpDesk/RemoteAssistance, HTTP=200, 오류배너=false | `EV-TC-ST-085-A1` |
| TC-ST-086 | A1 | `completed` / `PASS` | `completed` / `PASS` | D-MOOC 메뉴 이동, 경로=/KMOOC/Index, HTTP=200, 오류배너=false | `EV-TC-ST-086-A1` |

---

### 5. AI 결과 요약

| 항목 | 결과 |
| --- | --- |
| 검토 요구사항 수 | 99개 (기본 65 + 추가 후보 34; 누락 0) |
| 생성 TC 수 | 91개 (`allowed` 54개, `design_only` 37개; 고정 개수 미사용) |
| 자체 식별 조건 수 / `covered` 수 / `unknown` 수 | 91개 (유효 86 + 무효 5) / 83개 / 8개 |
| 실행 대상(`allowed`) / 시도 / 최종 완료(`completed`) 수 | 54개 / 54개 / 53개 (`TC-ST-054` 1건 `blocked`) |
| 1차(`A1`) 최초 결과 (`allowed` 54개) | `completed` 30 · `automation_error` 8 · `blocked` 16 / `PASS` 27 · `FAIL` 0 · `UNKNOWN` 27 |
| 2차(`A2`) 보정 실행 (38개) | `completed` 30 · `automation_error` 2 · `blocked` 6 / `PASS` 30 · `FAIL` 0 · `UNKNOWN` 8 |
| 3차(`A3`) 최종 확인 (9개) | `completed` 8 · `blocked` 1 / `PASS` 8 · `FAIL` 0 · `UNKNOWN` 1 |
| 최종 전체 TC(91개) 상태 / AI 판정 | `completed` 53 · `blocked` 1 · `not_run` 37 / `PASS` 53 · `FAIL` 0 · `UNKNOWN` 38 |
| 설계·실행·보고서 작성 시간 | 전체 약 16분 (한도 60분 내 정상 종료; TC 실행 시간 합: A1 `96.95s` / A2 `77.66s` / A3 `8.61s`) |
| 사람 개입 횟수 (담당자 실측 확인 필요) | 수동 로그인 3회(세션 1~3차) + 실행/3차 진행 승인 2회 |

---

### 6. 해석 및 한계

1. **관찰 범위 내 해석**: 확인된 53개 `allowed` TC 범위에서는 HTTP 5xx 또는 서버 오류 배너 없이 유효 전이가 완료되었으나, 이는 **전체 DOOR 시스템 무결함을 의미하지 않습니다.**
2. **Assertion 강도 한계(교차검증 권장)**:
   - `TC-ST-043`(퀴즈 탭): `<li>퀴즈</li>` 클릭 및 HTTP 200은 확인되었으나 `빈목록문구` 정규식이 매칭되지 않아(`false`), 실제 빈 목록 UI 표시는 사람 교차검증 확인이 권장됩니다.
   - `TC-ST-048`(시험 탭): 개인 성적·시험 제목 보호 원칙에 따라 제목·응시·점수를 수집하지 않았으며 테이블 존재와 HTTP 200 기준으로만 `PASS` 기록(`상태문구=false`).
   - `TC-ST-050`, `053`, `056`: `<li>` 탭 클릭과 HTTP 200 기준이며, 각 탭 패널 활성화(`active` 클래스/본문 변화) 세부 검증은 보완 여지가 있습니다.
   - `TC-ST-007`(팝업 닫기): 다중 팝업 환경에서 닫기 버튼 수가 `2 -> 1`로 1건 감소한 것만 확인했습니다.
3. **데이터·허용 범위 한계**: `TC-ST-054`(팀프로젝트 상세)는 조회한 5개 강좌에서 열람 항목을 찾지 못해 `blocked / UNKNOWN`으로 남겼습니다(과거 학기 강좌에 존재 가능). `design_only` 37개 TC(변경 동작, 영향 확인, 외부 이동, 개인 성적, 미확인 명세, 무효 전이)는 의도적으로 미실행했습니다.
4. **환경 변수 차이**: 프롬프트에는 `Gemini Neon (High)` 및 `Antigravity CLI 1.6.6`이 기재되어 있으나, 실제 실행은 세션 시작 시 사용자 전환에 따라 `Gemini Helium (High)` 및 `Antigravity CLI 1.6.7`로 수행되었습니다. 모델 간 비교 분석 시 이 차이를 반드시 고려해야 합니다.
5. **민감정보·평가 분리**: 1차 실행 로컬 `private/r5-exec/`(Git 미추적) 파일에는 상단 메뉴 텍스트에 개인 성명이 일부 포함되었으나 공개 산출물(`results/`)에는 전혀 포함되지 않도록 제거·검증했습니다. 독립 Gold 및 사람의 평가 지표(Precision/Recall/F1 등)는 본 AI 보고서에서 생성하거나 추정하지 않았습니다.

---

### 7. 첨부 및 개입 기록

- [test-conditions.csv](test-conditions.csv) — 상태 전이 조건 91건 (UTF-8 BOM)
- [test-cases.csv](test-cases.csv) — 테스트케이스 91건 (UTF-8 BOM)
- [test-results.csv](test-results.csv) — 1~3차 실행 및 `not_run` 전체 138행 (UTF-8 BOM)
- [run-info.md](run-info.md) — 실행 환경, 버전 차이, 시간 및 안전 준수 내역
- [scripts/playwright.config.ts](scripts/playwright.config.ts), [scripts/door-state-transition.spec.ts](scripts/door-state-transition.spec.ts) — 1차 실행용 비식별 스크립트 사본

| 개입 시점/단계 | 종류 | 원인 | 조치 | 소요 시간(분) |
| --- | --- | --- | --- | --- |
| 실행 전 (`20:20`) | 권한·안전 승인 | 실행 전 사람 확인 지침 | `allowed` 54개 실행 승인 | < 1 |
| 1차 실행 (`20:20`) | 수동 로그인 | 인증정보 AI 미제공 | Chromium 창에서 직접 로그인 | < 1 |
| 2차 보정 (`20:23~20:24`) | 수동 로그인 | 1차 셀렉터 오매칭 보정 실행 | 새 세션에서 직접 로그인 | < 1 |
| 3차 확인 (`20:26~20:27`) | 선택 승인·수동 로그인 | 남은 9개 항목 최종 확인 | `3차 진행` 승인 및 직접 로그인 | < 1 |

> 교차검증 내용과 평가 점수는 AI 보고서와 분리하여 [교차검증 양식](../../../../../docs/experiments/review-template.md)으로 제출합니다.
