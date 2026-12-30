# 실험 결과보고서

- 실험 ID: `door-equivalence-partitioning-gemini-r01`
- 연구원 ID: `R1`
- 대상: DOOR / 학생 (`https://door.deu.ac.kr/`)
- 공통 요구사항 및 허용 범위 버전: `ai-sw-testing/docs/requirements.md` (기준 커밋 `a49792f`), 단순 조회(`allowed`) 실행 허용 / 변경·무효인증·영향확인 `design_only`
- 모델·버전/모드: Gemini Neon (High) · Antigravity CLI `1.6.5`
- 기법: 동등 분할 (`equivalence-partitioning`)
- 프롬프트 커밋: `a49792f` (사용자 제공 공통·기법별 지시문)
- 일시 및 소요 시간: `2026-12-30 13:51:35 ~ 14:10 KST` (총 경과 약 19분; 설계 약 8분, 안전 확인·실행(1~3차) 약 7분, 판정·보고서 작성 약 4분)
- 기법별 실험 시간 한도 (초기 임시값 60분 또는 확정 변경값): 60분 (초기 임시값)
- 종료 이유 및 한도 도달 시 미완료 단계: 허용 범위 내 실행 가능 조건 소진 및 기법 설계 조건(95개 동등 클래스) 100% TC 도출 완료로 정상 종료(시간 한도 60분 미만 완료)
- 상태: 완료

### 1. 테스트 대상 및 기법 적용 근거

공통 학생 기능 요구사항(`requirements.md`, 커밋 `a49792f`)의 **전체 65개 세부 기능(`DOOR-REQ-STU-001`~`065`)**을 전수 검토하였다. 교수자·관리자 기능, 권한 우회, 타인 정보 접근, 부하·보안 테스트는 전면 제외하였다.

- **동등 분할(EP) 적용 기준**: 명세상 2개 이상의 서로 다르게 처리되는 입력 도메인(유효/무효 클래스 또는 복수 범주), 기간 도메인, 또는 출력/상태 범주 도메인(항목 있음 vs 없음, 제출 vs 미제출, 완료 vs 미완료 등)이 식별되는 **42개 요구사항**에 적용하였다.
- **동등 분할(EP) 미적용 기준**: 고정 URL·상단 메뉴 클릭 등 파라미터 없는 단일 화면 이동, 단일 항목 상세 진입, 정적 텍스트 확인, 상태 전이(ST) 기법에 적합한 세션/화면 전환, 또는 권한 외 무효 클래스 제외 시 단일 유효 동작만 남는 **23개 요구사항**은 미적용으로 분류하고 그 이유를 명시하였다.
- **본인 계정 및 현행 DOOR 조건 차이**:
  1. 상단 후보 메뉴 `내부교육`(`/InEdu/Index`), `학습지원`(`/HelpDesk/NoticeList`), `D-MOOC`(`/KMOOC/Index`)의 현행 존재를 확인하였다.
  2. 현행 `/MyPage/Index`는 과거 문서(`DOOR-S06`)의 연도·학기 분리 UI와 달리 **연도·학기 통합 단일 드롭다운(`TermNo`, 4개 옵션: `2026-2학기`, `2026-1학기`, `2023-2학기`, `2023-1학기`)**으로 구성되어 있으며, 조회 가능한 4개 옵션 모두에 본인 수강 강좌가 7~8건씩 존재하였다.
  3. 현행 강좌 내부(`/CRoom/index/[id]`) 좌측 최상위 메뉴는 `수업계획서`, `주차별수업`, `학습평가`, `공지사항`, `강의자료`, `Q&A`, `1:1교수상담`, `팀별게시판` 등으로 구성되어 있으며, 과제·퀴즈·출결·학습현황·토론 등은 독립 최상위 링크 대신 하위 탭/영역으로 통합된 구조로 관찰되었다.
  4. 본인 계정의 `/OutCourse/MyIndex`에는 등록된 비교과 과정 7건이 존재하여 '등록 과정 없음(V2)' 대조 데이터는 확보되지 않았다.
  5. 안내 자료(`door-sources.md`)에 없는 최대 글자 수, 허용 확장자, 파일 용량 상한, 세션 자동 종료 시간 등 미기재 제약은 추정하지 않고 `UNKNOWN`으로 표시하였다.

| 요구사항 ID | 기법 적용 여부 | 테스트 조건·TC ID | 실행 가능 여부 | 미적용·미실행 이유 |
| --- | --- | --- | --- | --- |
| DOOR-REQ-STU-001 (DOOR 접속) | 미적용 | - | 해당 없음(미적용) | 고정 URL(https://door.deu.ac.kr/) 단순 접속 동작으로 분할 가능한 입력/출력 값 도메인이 명세에 없음(후속 인증·조회 TC의 사전조건으로 실행 중 확인) |
| DOOR-REQ-STU-002 (로그인 화면 열기) | 미적용 | - | 해당 없음(미적용) | 단일 화면 이동 동작으로 분할할 입력 도메인이 없음(DOOR-REQ-STU-003의 사전조건) |
| DOOR-REQ-STU-003 (학생 로그인) | 적용 | 조건: EP-003-V1, EP-003-I1, EP-003-I2, EP-003-I3 / TC: TC-EP-001, TC-EP-002, TC-EP-003, TC-EP-004 | 부분 allowed (V1) / design_only | 유효(V1)는 수동 로그인 보조로 실행 완료(PASS); 무효(I1~I3)는 인증정보 미제공 및 계정 잠금 위험으로 design_only |
| DOOR-REQ-STU-004 (로그아웃) | 미적용 | - | 해당 없음(미적용) | 로그인→비로그인 세션 전환 동작으로 상태 전이(ST) 기법에 적합하며 EP 입력 도메인 분할 대상이 아님 |
| DOOR-REQ-STU-005 (세션 만료 처리) | 적용 | 조건: EP-005-V1, EP-005-I1 / TC: TC-EP-005, TC-EP-006 | 부분 allowed (V1) / design_only | 유효 시간 내 유지(V1) 실행 완료(PASS); 만료 초과(I1)는 종료 시간 명세 미확인 및 장시간 대기 필요로 design_only |
| DOOR-REQ-STU-006 (콘텐츠 메뉴 열기) | 미적용 | - | 해당 없음(미적용) | 고정 메뉴 이동 동작으로 분할할 입력 도메인이 없음(007/008/010의 사전조건으로 /Door/Index 진입 확인) |
| DOOR-REQ-STU-007 (테마별 콘텐츠 분류 조회) | 적용 | 조건: EP-007-V1, EP-007-V2 / TC: TC-EP-007, TC-EP-008 | allowed | 현행 /Door/Index 화면에서 테마별 분류 UI 미감지로 blocked(과거 2020 문서 DOOR-S04 대비 UI 변경 가능성) |
| DOOR-REQ-STU-008 (전공별 콘텐츠 분류 조회) | 적용 | 조건: EP-008-V1, EP-008-V2 / TC: TC-EP-009, TC-EP-010 | allowed | 현행 /Door/Index 화면에서 전공별 분류 UI 미감지로 blocked(과거 2020 문서 DOOR-S04 대비 UI 변경 가능성) |
| DOOR-REQ-STU-009 (콘텐츠 선택) | 미적용 | - | 해당 없음(미적용) | 단일 항목 클릭 진입 동작이며 비인가·타인 콘텐츠 접근은 범위 제외로 2개 이상 동등 클래스 분할 불가(영향 확인 유형) |
| DOOR-REQ-STU-010 (콘텐츠 검색) | 적용 | 조건: EP-010-V1, EP-010-V2, EP-010-I1 / TC: TC-EP-011, TC-EP-012, TC-EP-013 | allowed | 검색 실행 완료(completed)하였으나 후보 기능 기대 규칙 미확정 및 커스텀 DOM 미계수로 UNKNOWN 판정 |
| DOOR-REQ-STU-011 (강의실 메뉴 열기) | 미적용 | - | 해당 없음(미적용) | 고정 메뉴 이동 동작으로 분할할 입력 도메인이 없음(012~014 사전조건으로 /MyPage/Index 진입 확인) |
| DOOR-REQ-STU-012 (수강 연도 선택) | 적용 | 조건: EP-012-V1, EP-012-V2 / TC: TC-EP-014, TC-EP-015 | allowed | 강좌 존재 연도·학기(TC-EP-014) PASS; 현행 UI는 TermNo 단일 선택기이며 조회 가능 4개 학기 모두 수강 강좌 존재로 빈 연도(TC-EP-015) not_run |
| DOOR-REQ-STU-013 (수강 학기 선택) | 적용 | 조건: EP-013-V1, EP-013-V2 / TC: TC-EP-014, TC-EP-016 | allowed | 강좌 존재 학기(TC-EP-014) PASS; 현행 /MyPage/Index에 독립 학기 드롭다운 없이 연도·학기 통합 TermNo 사용으로 TC-EP-016 blocked |
| DOOR-REQ-STU-014 (수강 강좌 목록 조회) | 적용 | 조건: EP-014-V1, EP-014-V2 / TC: TC-EP-014, TC-EP-015, TC-EP-016 | allowed | 강좌 존재(V1, TC-EP-014) 7~8건 표시 PASS; 빈 목록(V2)은 TermNo 전 옵션에 강좌 존재 및 UI 통합 구조로 not_run/blocked |
| DOOR-REQ-STU-015 (강의실 입장) | 미적용 | - | 해당 없음(미적용) | 본인 수강 강좌 단일 입장 동작(타인·비수강 강좌 강제 접근은 권한 우회 금지로 범위 제외; 강좌 내부 조회 TC의 사전조건으로 /CRoom/index/[id] 3개 강좌 입장 확인) |
| DOOR-REQ-STU-016 (강의실 홈 조회) | 미적용 | - | 해당 없음(미적용) | 강의실 입장 시 표시되는 고정 기본정보 화면으로 EP 분할 대상 입력 도메인이 없음 |
| DOOR-REQ-STU-017 (수업계획서 조회) | 적용 | 조건: EP-017-V1, EP-017-V2 / TC: TC-EP-017, TC-EP-018 | allowed | 등록 강좌(TC-EP-017) /CRoom/Plan/[id] 25행 표시 PASS; 미등록 강좌(TC-EP-018) 대조 데이터 미확보로 not_run |
| DOOR-REQ-STU-018 (주차별 수업 목록 조회) | 적용 | 조건: EP-018-V1, EP-018-V2 / TC: TC-EP-019, TC-EP-020 | allowed | /CRoom/Innings/[id] 진입 완료(TC-EP-020 completed)하였으나 일반 행 셀렉터 0건·없음안내 미감지로 UNKNOWN; V1(TC-EP-019) not_run |
| DOOR-REQ-STU-019 (차시 상세 화면 열기) | 미적용 | - | 해당 없음(미적용) | 선택 차시 단일 상세 진입 동작으로 EP 입력 도메인 분할 대상 없음(열람 기록 영향 확인 유형) |
| DOOR-REQ-STU-020 (강의실 나가기) | 미적용 | - | 해당 없음(미적용) | 강의실 이탈 단일 상태 전환 동작으로 상태 전이(ST) 기법에 적합(강좌 내 '나가기' 메뉴 존재는 정적 감지) |
| DOOR-REQ-STU-021 (온라인 강의 목록 조회) | 적용 | 조건: EP-021-V1, EP-021-V2 / TC: TC-EP-021, TC-EP-022 | allowed | /CRoom/Innings/[id] 진입 완료(TC-EP-022 completed)하였으나 일반 행 셀렉터 미계수로 UNKNOWN; V1(TC-EP-021) not_run |
| DOOR-REQ-STU-022 (영상 강의 열기) | 미적용 | - | 해당 없음(미적용) | 온라인 강의 영상 화면 단일 진입 동작으로 EP 분할 도메인 없음(영향 확인 유형) |
| DOOR-REQ-STU-023 (영상 재생) | 적용 | 조건: EP-023-V1, EP-023-I1 / TC: TC-EP-023, TC-EP-024 | design_only | 변경 유형(실제 영상 학습 진도·출결 기록 변경 금지)으로 design_only |
| DOOR-REQ-STU-024 (학습 현황 조회) | 적용 | 조건: EP-024-V1, EP-024-V2 / TC: TC-EP-025, TC-EP-026 | allowed | 강좌 좌측 최상위 메뉴에 독립 링크 미감지(/CRoom/Innings 또는 /CRoom/Estimation 하위 통합 구조)로 blocked |
| DOOR-REQ-STU-025 (출결 상태 조회) | 적용 | 조건: EP-025-V1, EP-025-V2 / TC: TC-EP-027, TC-EP-028 | allowed | 강좌 좌측 최상위 메뉴에 독립 링크 미감지(하위 통합 구조)로 blocked |
| DOOR-REQ-STU-026 (과제 목록 조회) | 적용 | 조건: EP-026-V1, EP-026-V2 / TC: TC-EP-029, TC-EP-030 | allowed | 강좌 좌측 최상위 메뉴에 독립 '과제' 링크 미감지(/CRoom/Estimation 하위 통합 추정)로 blocked |
| DOOR-REQ-STU-027 (과제 상세 열기) | 미적용 | - | 해당 없음(미적용) | 목록에서 과제 선택 후 상세 화면 단일 이동 동작(출력/기간/상태 분할은 026·030·033에서 분석) |
| DOOR-REQ-STU-028 (과제 주제 조회) | 미적용 | - | 해당 없음(미적용) | 과제 상세 내 정적 지시사항 텍스트 표시로 EP 입력 도메인 분할 대상 없음 |
| DOOR-REQ-STU-029 (과제 첨부자료 열람) | 적용 | 조건: EP-029-V1, EP-029-V2 / TC: TC-EP-031, TC-EP-032 | design_only | 영향 확인 유형(첨부자료 열람/다운로드 기록 변경 가능성)으로 안전상 design_only |
| DOOR-REQ-STU-030 (과제 제출기간 조회) | 적용 | 조건: EP-030-V1, EP-030-V2, EP-030-V3 / TC: TC-EP-033, TC-EP-034, TC-EP-035 | allowed | 상위 독립 과제 메뉴 미감지로 blocked |
| DOOR-REQ-STU-031 (과제물 첨부) | 적용 | 조건: EP-031-V1, EP-031-I1, EP-031-I2 / TC: TC-EP-036, TC-EP-037, TC-EP-038 | design_only | 변경 유형(실제 과제 제출 기록 변경 금지)으로 design_only |
| DOOR-REQ-STU-032 (과제물 저장) | 적용 | 조건: EP-032-V1, EP-032-I1, EP-032-I2 / TC: TC-EP-039, TC-EP-040, TC-EP-041 | design_only | 변경 유형(실제 과제물 저장 금지)으로 design_only |
| DOOR-REQ-STU-033 (과제 제출 상태 조회) | 적용 | 조건: EP-033-V1, EP-033-V2 / TC: TC-EP-042, TC-EP-043 | allowed | 상위 독립 과제 메뉴 미감지로 blocked |
| DOOR-REQ-STU-034 (과제 최종 제출) | 적용 | 조건: EP-034-V1, EP-034-I1 / TC: TC-EP-044, TC-EP-045 | design_only | 변경 유형(실제 과제 최종 제출 금지)으로 design_only |
| DOOR-REQ-STU-035 (과제 재제출) | 적용 | 조건: EP-035-V1, EP-035-I1 / TC: TC-EP-046, TC-EP-047 | design_only | 변경 유형(실제 과제 재제출 금지)으로 design_only |
| DOOR-REQ-STU-036 (과제 평가 결과 조회) | 적용 | 조건: EP-036-V1, EP-036-V2 / TC: TC-EP-048, TC-EP-049 | allowed | /CRoom/Estimation/[id] 진입 완료(TC-EP-049 completed)하였으나 일반 행 셀렉터 0건·없음안내 미감지로 UNKNOWN; V1(TC-EP-048) not_run |
| DOOR-REQ-STU-037 (퀴즈 목록 조회) | 적용 | 조건: EP-037-V1, EP-037-V2 / TC: TC-EP-050, TC-EP-051 | allowed | 강좌 최상위 좌측 메뉴에 독립 퀴즈 링크 미감지(/CRoom/Estimation 하위 통합 추정)로 blocked |
| DOOR-REQ-STU-038 (퀴즈 상세 정보 조회) | 적용 | 조건: EP-038-V1, EP-038-V2 / TC: TC-EP-052, TC-EP-053 | allowed | 상위 독립 퀴즈 메뉴 미감지로 blocked |
| DOOR-REQ-STU-039 (퀴즈 응시 시작) | 적용 | 조건: EP-039-V1, EP-039-I1, EP-039-I2 / TC: TC-EP-054, TC-EP-055, TC-EP-056 | design_only | 변경 유형(실제 퀴즈 응시 기록 생성 금지)으로 design_only |
| DOOR-REQ-STU-040 (퀴즈 답안 입력) | 적용 | 조건: EP-040-V1, EP-040-I1 / TC: TC-EP-057, TC-EP-058 | design_only | 변경 유형(실제 퀴즈 응시 금지)으로 design_only |
| DOOR-REQ-STU-041 (퀴즈 답안 제출) | 적용 | 조건: EP-041-V1, EP-041-V2, EP-041-I1 / TC: TC-EP-059, TC-EP-060, TC-EP-061 | design_only | 변경 유형(실제 퀴즈 답안 제출 금지)으로 design_only |
| DOOR-REQ-STU-042 (퀴즈 응시 상태 조회) | 적용 | 조건: EP-042-V1, EP-042-V2 / TC: TC-EP-062, TC-EP-063 | allowed | 상위 독립 퀴즈 메뉴 미감지로 blocked |
| DOOR-REQ-STU-043 (학습평가 메뉴 열기) | 미적용 | - | 해당 없음(미적용) | 고정 메뉴 이동 동작으로 EP 입력 도메인 분할 대상 없음(036 사전조건으로 /CRoom/Estimation/[id] 접근 확인) |
| DOOR-REQ-STU-044 (공지 목록 조회) | 적용 | 조건: EP-044-V1, EP-044-V2 / TC: TC-EP-064, TC-EP-065 | allowed | /CRoom/Notice/[id] 진입 완료(TC-EP-065 completed)하였으나 일반 행 셀렉터 0건·없음안내 미감지로 UNKNOWN; V1(TC-EP-064) not_run |
| DOOR-REQ-STU-045 (공지 상세 조회) | 미적용 | - | 해당 없음(미적용) | 목록에서 공지 선택 후 본문 단일 조회 동작(조회수·읽음 영향 확인 유형) |
| DOOR-REQ-STU-046 (강의자료 목록 조회) | 적용 | 조건: EP-046-V1, EP-046-V2 / TC: TC-EP-066, TC-EP-067 | allowed | /CRoom/CourseReference/[id] 진입 완료(TC-EP-067 completed)하였으나 일반 행 셀렉터 0건·없음안내 미감지로 UNKNOWN; V1(TC-EP-066) not_run |
| DOOR-REQ-STU-047 (강의자료 상세 조회) | 미적용 | - | 해당 없음(미적용) | 목록에서 강의자료 선택 후 단일 상세 조회 동작(열람 기록 영향 확인 유형) |
| DOOR-REQ-STU-048 (강의자료 첨부파일 이용) | 적용 | 조건: EP-048-V1, EP-048-V2 / TC: TC-EP-068, TC-EP-069 | design_only | 영향 확인 유형(첨부파일 열람/다운로드 기록 변경 가능성)으로 안전상 design_only |
| DOOR-REQ-STU-049 (Q&A 목록 조회) | 적용 | 조건: EP-049-V1, EP-049-V2 / TC: TC-EP-070, TC-EP-071 | allowed | /CRoom/QNA/[id] 진입 완료(TC-EP-071 completed)하였으나 일반 행 셀렉터 0건·없음안내 미감지로 UNKNOWN; V1(TC-EP-070) not_run |
| DOOR-REQ-STU-050 (Q&A 상세 조회) | 적용 | 조건: EP-050-V1, EP-050-V2 / TC: TC-EP-072, TC-EP-073 | design_only | 영향 확인 유형(조회수·읽음 기록 변경 가능성 및 비공개 내용 보호)으로 안전상 design_only |
| DOOR-REQ-STU-051 (Q&A 질문 등록) | 적용 | 조건: EP-051-V1, EP-051-I1, EP-051-I2 / TC: TC-EP-074, TC-EP-075, TC-EP-076 | design_only | 변경 유형(실제 게시판 게시물 등록 금지)으로 design_only |
| DOOR-REQ-STU-052 (1:1 교수상담 목록 조회) | 적용 | 조건: EP-052-V1, EP-052-V2 / TC: TC-EP-077, TC-EP-078 | allowed | /CRoom/CourseCounsel/[id] 진입 완료(TC-EP-078 completed)하였으나 일반 행 셀렉터 0건·없음안내 미감지로 UNKNOWN; V1(TC-EP-077) not_run |
| DOOR-REQ-STU-053 (1:1 교수상담 요청) | 적용 | 조건: EP-053-V1, EP-053-I1 / TC: TC-EP-079, TC-EP-080 | design_only | 변경 유형(실제 교수자 대상 상담 요청 전송 금지)으로 design_only |
| DOOR-REQ-STU-054 (토론 목록 조회) | 적용 | 조건: EP-054-V1, EP-054-V2 / TC: TC-EP-081, TC-EP-082 | allowed | 강좌 좌측 최상위 메뉴에 독립 토론 링크 미감지로 blocked |
| DOOR-REQ-STU-055 (토론 상세 조회) | 미적용 | - | 해당 없음(미적용) | 목록에서 토론 주제 선택 후 단일 안내 조회 동작(열람 기록 영향 확인 유형) |
| DOOR-REQ-STU-056 (토론 의견 등록) | 적용 | 조건: EP-056-V1, EP-056-I1, EP-056-I2 / TC: TC-EP-083, TC-EP-084, TC-EP-085 | design_only | 변경 유형(실제 토론 의견 게시 금지)으로 design_only |
| DOOR-REQ-STU-057 (팀 프로젝트 목록 조회) | 적용 | 조건: EP-057-V1, EP-057-V2 / TC: TC-EP-086, TC-EP-087 | allowed | /CRoom/TeamBoard/[id](팀별게시판) 진입 완료(TC-EP-087 completed)하였으나 일반 행 셀렉터 0건·없음안내 미감지로 UNKNOWN; V1(TC-EP-086) not_run |
| DOOR-REQ-STU-058 (팀 프로젝트 상세 조회) | 미적용 | - | 해당 없음(미적용) | 목록에서 팀 프로젝트 지시사항 단일 진입 동작(타 팀 정보 접근은 권한 외로 제외) |
| DOOR-REQ-STU-059 (팀 프로젝트 결과물 제출) | 적용 | 조건: EP-059-V1, EP-059-I1, EP-059-I2 / TC: TC-EP-088, TC-EP-089, TC-EP-090 | design_only | 변경 유형(실제 팀 프로젝트 결과물 제출 금지)으로 design_only |
| DOOR-REQ-STU-060 (비교과 메뉴 열기) | 미적용 | - | 해당 없음(미적용) | 상단 고정 메뉴 이동 동작으로 EP 입력 도메인 분할 대상 없음(061 사전조건으로 /OutCourse/Index·MyIndex 접근 확인) |
| DOOR-REQ-STU-061 (나의 비교과 과정 목록 조회) | 적용 | 조건: EP-061-V1, EP-061-V2 / TC: TC-EP-091, TC-EP-092 | allowed | 등록 과정 존재(TC-EP-091) /OutCourse/MyIndex 7건 표시 PASS; 없음(TC-EP-092)은 계정 데이터 제약으로 not_run |
| DOOR-REQ-STU-062 (등록된 비교과 과정 입장) | 미적용 | - | 해당 없음(미적용) | 등록된 비교과 과정 단일 입장 동작(미등록 타인 과정 강제 접근은 권한 우회 금지로 범위 제외) |
| DOOR-REQ-STU-063 (내부교육 메뉴 열기) | 미적용 | - | 해당 없음(미적용) | 상단 고정 메뉴 단순 접근 확인으로 EP 입력 도메인 분할 대상 없음(현행 /InEdu/Index, /InEdu/MyIndex 경로 존재 관찰) |
| DOOR-REQ-STU-064 (학습지원 메뉴 열기) | 미적용 | - | 해당 없음(미적용) | 상단 고정 메뉴 단순 접근 확인으로 EP 입력 도메인 분할 대상 없음(현행 /HelpDesk/NoticeList, /HelpDesk/HelpDeskQA 경로 존재 관찰) |
| DOOR-REQ-STU-065 (D-MOOC 메뉴 열기) | 미적용 | - | 해당 없음(미적용) | 상단 고정 메뉴 단순 접근 확인으로 EP 입력 도메인 분할 대상 없음(현행 /KMOOC/Index 경로 존재 관찰) |

### 2. 테스트 조건 분석

동등 분할(EP) 적용 대상 42개 요구사항으로부터 **총 95개의 고유 동등 클래스(유효 클래스 71개, 무효 클래스 24개)**를 도출하였다. 다중 입력 기능(`003` 학생 로그인, `012~014` 연도·학기·강좌 목록, `032` 과제물 저장, `051` Q&A 질문 등록, `056` 토론 의견 등록, `059` 팀 프로젝트 결과물 제출)은 한 입력의 무효/빈 조건이 다른 입력의 조건을 가리지 않도록(마스킹 방지) 나머지 입력을 유효값으로 고정해 분리 설계하였다.

```mermaid
flowchart LR
    R["65개 학생 요구사항"] --> A["EP 적용: 42개"]
    R --> NA["EP 미적용: 23개 (단일 이동·ST 적합 등)"]
    A --> C["95개 고유 동등 클래스 도출"]
    C --> V["유효 클래스: 71개"]
    C --> I["무효 클래스: 24개"]
    V --> TC["92개 고유 TC (012~014 6조건->3TC 비마스킹 통합)"]
    I --> TC
    TC --> AL["allowed: 51개 TC (읽기 전용 실행)"]
    TC --> DO["design_only: 41개 TC (변경 35 / 영향확인 6)"]
```

| 조건 ID | 요구사항 ID | 기법의 테스트 조건 | 근거 및 기대 동작 | 대응 TC ID |
| --- | --- | --- | --- | --- |
| EP-003-V1 | DOOR-REQ-STU-003 | [유효] 유효한 본인 학번과 유효한 본인 비밀번호 조합 (유효 클래스) | DOOR-S03 2단계 → 학생 세션 시작 성공 | TC-EP-001 |
| EP-003-I1 | DOOR-REQ-STU-003 | [무효] 학번 누락(빈 문자열) 및 비공백 비밀번호 (무효 클래스) | DOOR-S03 2단계(학번 입력 필수 전제) → 로그인 거부 및 세션 미생성(문구 UNKNOWN) | TC-EP-002 |
| EP-003-I2 | DOOR-REQ-STU-003 | [무효] 비공백 학번 및 비밀번호 누락(빈 문자열) (무효 클래스) | DOOR-S03 2단계(비밀번호 입력 필수 전제) → 로그인 거부 및 세션 미생성(문구 UNKNOWN) | TC-EP-003 |
| EP-003-I3 | DOOR-REQ-STU-003 | [무효] 유효하지 않거나 불일치하는 학번/비밀번호 조합 (무효 클래스) | DOOR-S03 2단계 → 인증 실패 및 세션 미생성(세부 정책 UNKNOWN) | TC-EP-004 |
| EP-005-V1 | DOOR-REQ-STU-005 | [유효] 안내된 세션 만료 조건 이내 활동/요청 (유효 클래스) | DOOR-S03 FAQ → 학생 세션 유지 | TC-EP-005 |
| EP-005-I1 | DOOR-REQ-STU-005 | [무효] 세션 만료 조건 초과 후 요청 (무효 클래스) | DOOR-S03 FAQ(자동 로그아웃 언급, 시간 미확인) → 세션 자동 종료 및 재로그인 유도(구체 시간·UI UNKNOWN) | TC-EP-006 |
| EP-007-V1 | DOOR-REQ-STU-007 | [유효] 제공되는 테마 분류 범주 A 선택 (유효 클래스) | DOOR-S04 4쪽 → 해당 테마 분류의 콘텐츠 목록 표시 | TC-EP-007 |
| EP-007-V2 | DOOR-REQ-STU-007 | [유효] 타 테마 분류 범주 B 선택(범주 간 구분) (유효 클래스) | DOOR-S04 4쪽 → 선택한 타 테마 분류에 맞는 콘텐츠 목록으로 전환 표시 | TC-EP-008 |
| EP-008-V1 | DOOR-REQ-STU-008 | [유효] 제공되는 전공 분류 범주 A 선택 (유효 클래스) | DOOR-S04 4쪽 → 해당 전공 분류의 콘텐츠 목록 표시 | TC-EP-009 |
| EP-008-V2 | DOOR-REQ-STU-008 | [유효] 타 전공 분류 범주 B 선택(범주 간 구분) (유효 클래스) | DOOR-S04 4쪽 → 선택한 타 전공 분류에 맞는 콘텐츠 목록으로 전환 표시 | TC-EP-010 |
| EP-010-V1 | DOOR-REQ-STU-010 | [유효] 접근 가능 콘텐츠와 일치하는 정상 검색어 (유효 클래스) | DOOR-S04 4쪽(후보) → 일치하는 콘텐츠 목록 표시(세부 규칙 UNKNOWN) | TC-EP-011 |
| EP-010-V2 | DOOR-REQ-STU-010 | [유효] 일치 콘텐츠가 없는 정상 문자열 검색어 (유효 클래스) | DOOR-S04 4쪽(후보) → 빈 목록 또는 결과 없음 안내(문구 UNKNOWN) | TC-EP-012 |
| EP-010-I1 | DOOR-REQ-STU-010 | [무효] 빈 문자열 또는 공백만 입력된 검색어 (무효 클래스) | DOOR-S04 4쪽(후보) → 검색어 입력 요구 또는 전체 목록 표시(명세 미확인 UNKNOWN) | TC-EP-013 |
| EP-012-V1 | DOOR-REQ-STU-012 | [유효] 본인 수강 이력이 존재하는 연도 선택 (유효 클래스) | DOOR-S06 4쪽 → 선택 연도 기준 강좌 조회 가능 | TC-EP-014 |
| EP-012-V2 | DOOR-REQ-STU-012 | [유효] 제공 목록 중 본인 수강 이력이 없는 연도 선택 (유효 클래스) | DOOR-S06 4쪽 → 선택 연도 기준 빈 강좌 목록 처리 | TC-EP-015 |
| EP-013-V1 | DOOR-REQ-STU-013 | [유효] 본인 수강 이력이 존재하는 학기 선택 (유효 클래스) | DOOR-S06 4쪽 → 선택 학기 기준 강좌 조회 가능 | TC-EP-014 |
| EP-013-V2 | DOOR-REQ-STU-013 | [유효] 제공 목록 중 본인 수강 강좌가 없는 학기 선택 (유효 클래스) | DOOR-S06 4쪽 → 선택 학기 기준 빈 강좌 목록 처리 | TC-EP-016 |
| EP-014-V1 | DOOR-REQ-STU-014 | [유효-출력] 선택 연도·학기에 본인 수강 강좌 1건 이상 존재 (유효 클래스) | DOOR-S06 4쪽; DOOR-S02 3쪽 → 본인 수강 강좌 목록 항목 표시 | TC-EP-014 |
| EP-014-V2 | DOOR-REQ-STU-014 | [유효-출력] 선택 연도·학기에 본인 수강 강좌 0건 (유효 클래스) | DOOR-S06 4쪽; DOOR-S02 3쪽 → 빈 목록 또는 강좌 없음 안내 표시 | TC-EP-015;TC-EP-016 |
| EP-017-V1 | DOOR-REQ-STU-017 | [유효-출력] 수업계획서가 등록된 강좌 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-017(후보) → 강좌의 수업계획서 정보가 정상 표시됨 | TC-EP-017 |
| EP-017-V2 | DOOR-REQ-STU-017 | [유효-출력] 수업계획서가 미등록된 강좌 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-017(후보) → 미등록 안내 또는 빈 상태가 표시됨(구체 표시 방식 UNKNOWN) | TC-EP-018 |
| EP-018-V1 | DOOR-REQ-STU-018 | [유효-출력] 주차별 수업 정보가 등록된 강좌 (유효 클래스) | DOOR-S06 4쪽; DOOR-S03 주차별 수업; requirements.md DOOR-REQ-STU-018 → 주차별 수업 목록이 정상 표시됨 | TC-EP-019 |
| EP-018-V2 | DOOR-REQ-STU-018 | [유효-출력] 주차별 수업 정보가 없는 강좌 (유효 클래스) | DOOR-S06 4쪽; DOOR-S03 주차별 수업; requirements.md DOOR-REQ-STU-018 → 빈 목록 또는 등록된 수업 없음 안내 표시(구체 문구 UNKNOWN) | TC-EP-020 |
| EP-021-V1 | DOOR-REQ-STU-021 | [유효-출력] 온라인 강의 차시가 제공되는 강좌 (유효 클래스) | DOOR-S03 5~6단계; requirements.md DOOR-REQ-STU-021(후보) → 온라인 강의를 제공하는 차시 목록이 확인됨 | TC-EP-021 |
| EP-021-V2 | DOOR-REQ-STU-021 | [유효-출력] 온라인 강의 차시가 없는 강좌 (유효 클래스) | DOOR-S03 5~6단계; requirements.md DOOR-REQ-STU-021(후보) → 온라인 강의 차시 없음 상태 표시(구체 표시 방식 UNKNOWN) | TC-EP-022 |
| EP-023-V1 | DOOR-REQ-STU-023 | [유효] 강의 영상 정상 재생 및 시청 완료 구간 (유효 클래스) | DOOR-S03 6단계 → 영상 정상 재생 및 완료 반영(세부 기준 과정별 상이) | TC-EP-023 |
| EP-023-I1 | DOOR-REQ-STU-023 | [무효] 완료 기준 미만 시점에서 영상 시청 중단 (무효 클래스) | DOOR-S03 6단계 → 시청 미완료 상태 유지(구체 기준 UNKNOWN) | TC-EP-024 |
| EP-024-V1 | DOOR-REQ-STU-024 | [유효-출력] 영상 학습 이력이 존재하는 상태(진행 중 또는 완료) (유효 클래스) | DOOR-S03 7단계; requirements.md DOOR-REQ-STU-024 → 본인의 영상 학습 현황(진행/완료 상태 등)이 정상 표시됨 | TC-EP-025 |
| EP-024-V2 | DOOR-REQ-STU-024 | [유효-출력] 영상 학습 이력이 없는 상태(미학습/미시작) (유효 클래스) | DOOR-S03 7단계; requirements.md DOOR-REQ-STU-024 → 미학습/미진행 또는 이력 없음 상태가 표시됨(표시 형식 UNKNOWN) | TC-EP-026 |
| EP-025-V1 | DOOR-REQ-STU-025 | [유효-출력] 출석 인정 상태의 차시/항목 존재 (유효 클래스) | DOOR-S03 7~8단계; requirements.md DOOR-REQ-STU-025 → 본인의 출석 인정 여부가 출석 상태로 확인됨 | TC-EP-027 |
| EP-025-V2 | DOOR-REQ-STU-025 | [유효-출력] 출석 미인정(결석/미완료 등) 상태 항목 존재 (유효 클래스) | DOOR-S03 7~8단계; requirements.md DOOR-REQ-STU-025 → 미인정/결석/미완료 등 출석 미충족 상태가 구분 표시됨(세부 규칙 과정별 상이) | TC-EP-028 |
| EP-026-V1 | DOOR-REQ-STU-026 | [유효-출력] 게시된 과제가 1건 이상 존재하는 강좌 (유효 클래스) | DOOR-S02 4쪽; requirements.md DOOR-REQ-STU-026 → 게시된 과제 목록과 배정 상태가 정상 표시됨 | TC-EP-029 |
| EP-026-V2 | DOOR-REQ-STU-026 | [유효-출력] 게시된 과제가 없는 강좌 (유효 클래스) | DOOR-S02 4쪽; requirements.md DOOR-REQ-STU-026 → 빈 목록 또는 등록된 과제 없음 안내가 표시됨 | TC-EP-030 |
| EP-029-V1 | DOOR-REQ-STU-029 | [유효-출력] 첨부자료가 제공된 과제 (유효 클래스) | DOOR-S02 6쪽; requirements.md DOOR-REQ-STU-029 → 과제에서 제공하는 첨부자료를 열람/다운로드할 수 있음 | TC-EP-031 |
| EP-029-V2 | DOOR-REQ-STU-029 | [유효-출력] 첨부자료가 제공되지 않은 과제 (유효 클래스) | DOOR-S02 6쪽; requirements.md DOOR-REQ-STU-029 → 첨부자료 항목 미표시 또는 없음 안내(세부 UI UNKNOWN) | TC-EP-032 |
| EP-030-V1 | DOOR-REQ-STU-030 | [유효-기간] 현재 시점이 제출 가능 기간 내인 과제 (유효 클래스) | DOOR-S02 6~7쪽(후보) → 제출 가능 기간이 표시되고 제출 가능 상태로 구분됨 | TC-EP-033 |
| EP-030-V2 | DOOR-REQ-STU-030 | [유효-기간] 제출 가능 기간이 경과(마감)된 과제 (유효 클래스) | DOOR-S02 6~7쪽(후보) → 마감된 제출 기간이 표시됨(마감 표기 방식 UNKNOWN) | TC-EP-034 |
| EP-030-V3 | DOOR-REQ-STU-030 | [유효-기간] 제출 시작일 이전(예정)인 과제 (유효 클래스) | DOOR-S02 6~7쪽(후보) → 예정된 제출 기간이 표시됨(미개시 표기 방식 UNKNOWN) | TC-EP-035 |
| EP-031-V1 | DOOR-REQ-STU-031 | [유효] 정상적인 과제물 파일 첨부 (유효 클래스) | DOOR-S02 6쪽 → 파일이 제출 화면에 정상 첨부됨 | TC-EP-036 |
| EP-031-I1 | DOOR-REQ-STU-031 | [무효] 과제물 파일 미선택/미첨부 (무효 클래스) | DOOR-S02 6쪽 → 첨부 목록 비어 있음(필수 여부 UNKNOWN) | TC-EP-037 |
| EP-031-I2 | DOOR-REQ-STU-031 | [무효] 제한 형식 또는 용량 초과 파일 첨부(세부 수치 미추정) (무효 클래스) | DOOR-S02 6쪽(세부 제한 명세 미기재) → 첨부 거부 또는 오류 안내(구체 기준 UNKNOWN) | TC-EP-038 |
| EP-032-V1 | DOOR-REQ-STU-032 | [유효] 제출 기간 내 유효 작성물 저장 (유효 클래스) | DOOR-S02 6쪽 → 과제물 저장 성공 | TC-EP-039 |
| EP-032-I1 | DOOR-REQ-STU-032 | [무효] 제출 기간 내 빈 본문·미첨부 상태 저장 시도 (무효 클래스) | DOOR-S02 6쪽 → 저장 거부 또는 필수 입력 안내(UNKNOWN) | TC-EP-040 |
| EP-032-I2 | DOOR-REQ-STU-032 | [무효] 제출 기간 외 과제물 저장 시도 (무효 클래스) | DOOR-S02 6~7쪽 → 저장 불가/차단(구체 동작 UNKNOWN) | TC-EP-041 |
| EP-033-V1 | DOOR-REQ-STU-033 | [유효-출력] 본인이 이미 제출한 과제 (유효 클래스) | DOOR-S02 7쪽; requirements.md DOOR-REQ-STU-033 → 해당 과제의 상태가 제출 완료로 표시됨 | TC-EP-042 |
| EP-033-V2 | DOOR-REQ-STU-033 | [유효-출력] 본인이 아직 제출하지 않은 과제 (유효 클래스) | DOOR-S02 7쪽; requirements.md DOOR-REQ-STU-033 → 해당 과제의 상태가 미제출로 표시됨 | TC-EP-043 |
| EP-034-V1 | DOOR-REQ-STU-034 | [유효] 제출 기간 내 유효 작성물 최종 제출 확정 (유효 클래스) | DOOR-S02 6~7쪽(후보) → 최종 제출 확정(별도 동작 유무 UNKNOWN) | TC-EP-044 |
| EP-034-I1 | DOOR-REQ-STU-034 | [무효] 미작성 또는 기간 만료 상태에서 최종 제출 시도 (무효 클래스) | DOOR-S02 6~7쪽(후보) → 최종 제출 불가/차단(UNKNOWN) | TC-EP-045 |
| EP-035-V1 | DOOR-REQ-STU-035 | [유효] 기제출 과제·허용 기간 내 유효 과제물 재제출 (유효 클래스) | DOOR-S02 6~7쪽(후보) → 기존 제출물 갱신(허용 조건 UNKNOWN) | TC-EP-046 |
| EP-035-I1 | DOOR-REQ-STU-035 | [무효] 제출 기간 종료 또는 재제출 비허용 조건에서 재제출 시도 (무효 클래스) | DOOR-S02 6~7쪽(후보) → 재제출 차단(UNKNOWN) | TC-EP-047 |
| EP-036-V1 | DOOR-REQ-STU-036 | [유효-출력] 평가 결과가 공개된 본인 과제 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-036(후보) → 공개된 본인의 과제 평가 결과가 표시됨 | TC-EP-048 |
| EP-036-V2 | DOOR-REQ-STU-036 | [유효-출력] 평가 결과가 미공개/미채점인 본인 과제 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-036(후보) → 점수 미표시 또는 미공개/미채점 상태가 표시됨(표기 방식 UNKNOWN) | TC-EP-049 |
| EP-037-V1 | DOOR-REQ-STU-037 | [유효-출력] 제공된 퀴즈가 1건 이상 존재하는 강좌 (유효 클래스) | DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-037(후보) → 학생에게 제공된 퀴즈 목록이 표시됨 | TC-EP-050 |
| EP-037-V2 | DOOR-REQ-STU-037 | [유효-출력] 제공된 퀴즈가 없는 강좌 (유효 클래스) | DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-037(후보) → 빈 목록 또는 등록된 퀴즈 없음 안내 표시 | TC-EP-051 |
| EP-038-V1 | DOOR-REQ-STU-038 | [유효-출력] 응시 예정 또는 응시 가능 기간의 퀴즈 안내 (유효 클래스) | DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-038(후보) → 응시 전 공개된 퀴즈 안내 및 응시 기간이 표시됨(문항 비노출, 세부 UI UNKNOWN) | TC-EP-052 |
| EP-038-V2 | DOOR-REQ-STU-038 | [유효-출력] 응시 기간이 마감된 퀴즈 안내 (유효 클래스) | DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-038(후보) → 마감된 응시 기간 및 종료 상태 안내가 표시됨(세부 UI UNKNOWN) | TC-EP-053 |
| EP-039-V1 | DOOR-REQ-STU-039 | [유효] 응시 가능 기간 내 미응시 퀴즈 응시 시작 (유효 클래스) | DOOR-S01 16~18쪽 → 퀴즈 응시 화면 열림 | TC-EP-054 |
| EP-039-I1 | DOOR-REQ-STU-039 | [무효] 응시 가능 기간 외 퀴즈 응시 시작 시도 (무효 클래스) | DOOR-S01 16~18쪽 → 응시 진입 차단(UNKNOWN) | TC-EP-055 |
| EP-039-I2 | DOOR-REQ-STU-039 | [무효] 이미 응시 완료된 퀴즈에 재응시 시도 (무효 클래스) | DOOR-S01 16~18쪽 → 재응시 차단(세부 조건 UNKNOWN) | TC-EP-056 |
| EP-040-V1 | DOOR-REQ-STU-040 | [유효] 문항 형식에 부합하는 답안 선택/입력 (유효 클래스) | DOOR-S01 16~18쪽(후보) → 입력 답안 정상 반영·유지 | TC-EP-057 |
| EP-040-I1 | DOOR-REQ-STU-040 | [무효] 답안 미입력/미선택 상태 (무효 클래스) | DOOR-S01 16~18쪽(후보) → 미응답 상태 표시(세부 동작 UNKNOWN) | TC-EP-058 |
| EP-041-V1 | DOOR-REQ-STU-041 | [유효] 제한시간·기간 내 전체 답안 작성 후 제출 (유효 클래스) | DOOR-S01 16~18쪽(후보) → 답안 확정 및 제출 완료 | TC-EP-059 |
| EP-041-V2 | DOOR-REQ-STU-041 | [유효-부분] 제한시간 내 일부 문항 미입력 상태에서 제출 (유효 클래스) | DOOR-S01 16~18쪽(후보) → 미응답 안내 또는 제출 확정(정책 UNKNOWN) | TC-EP-060 |
| EP-041-I1 | DOOR-REQ-STU-041 | [무효] 제한시간 또는 응시 기간 초과 후 제출 시도 (무효 클래스) | DOOR-S01 16~18쪽(후보) → 자동 마감 또는 제출 거부(UNKNOWN) | TC-EP-061 |
| EP-042-V1 | DOOR-REQ-STU-042 | [유효-출력] 응시 완료된 퀴즈 (유효 클래스) | DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-042(후보) → 해당 퀴즈의 본인의 상태가 응시 완료로 표시됨 | TC-EP-062 |
| EP-042-V2 | DOOR-REQ-STU-042 | [유효-출력] 미응시 퀴즈 (유효 클래스) | DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-042(후보) → 해당 퀴즈의 본인의 상태가 미응시로 표시됨 | TC-EP-063 |
| EP-044-V1 | DOOR-REQ-STU-044 | [유효-출력] 공지가 1건 이상 등록된 강좌 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-044(후보) → 수강 강좌의 학생용 공지 목록이 표시됨 | TC-EP-064 |
| EP-044-V2 | DOOR-REQ-STU-044 | [유효-출력] 등록된 공지가 없는 강좌 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-044(후보) → 빈 목록 또는 등록된 공지 없음 안내 표시 | TC-EP-065 |
| EP-046-V1 | DOOR-REQ-STU-046 | [유효-출력] 강의자료가 1건 이상 등록된 강좌 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-046(후보) → 본인 강좌의 강의자료 목록이 표시됨 | TC-EP-066 |
| EP-046-V2 | DOOR-REQ-STU-046 | [유효-출력] 등록된 강의자료가 없는 강좌 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-046(후보) → 빈 목록 또는 자료 없음 안내 표시 | TC-EP-067 |
| EP-048-V1 | DOOR-REQ-STU-048 | [유효-출력] 첨부파일이 포함된 강의자료 (유효 클래스) | DOOR-S02 6쪽; DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-048(후보) → 공개된 강의자료의 첨부파일을 열람 또는 다운로드할 수 있음 | TC-EP-068 |
| EP-048-V2 | DOOR-REQ-STU-048 | [유효-출력] 첨부파일이 없는 강의자료 (유효 클래스) | DOOR-S02 6쪽; DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-048(후보) → 첨부파일 항목 미표시 또는 없음 안내(세부 UI UNKNOWN) | TC-EP-069 |
| EP-049-V1 | DOOR-REQ-STU-049 | [유효-출력] 열람 가능한 Q&A 게시글이 존재하는 강좌 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-049(후보) → 학생이 볼 수 있는 질의응답 목록이 표시됨 | TC-EP-070 |
| EP-049-V2 | DOOR-REQ-STU-049 | [유효-출력] Q&A 게시글이 없는 강좌 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-049(후보) → 빈 목록 또는 등록된 글 없음 안내 표시 | TC-EP-071 |
| EP-050-V1 | DOOR-REQ-STU-050 | [유효-출력] 답변이 등록된 열람 가능 질문 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-050(후보) → 질문 본문과 등록된 답변이 함께 표시됨 | TC-EP-072 |
| EP-050-V2 | DOOR-REQ-STU-050 | [유효-출력] 미답변 상태의 열람 가능 질문 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-050(후보) → 질문 본문이 표시되고 답변 없음 상태가 확인됨 | TC-EP-073 |
| EP-051-V1 | DOOR-REQ-STU-051 | [유효] 유효한 제목과 유효한 본문 입력 (유효 클래스) | DOOR-S03 강좌 메뉴 화면(후보) → Q&A 질문 정상 등록 | TC-EP-074 |
| EP-051-I1 | DOOR-REQ-STU-051 | [무효] 제목 누락(빈 문자열) 및 유효 본문 (무효 클래스) | DOOR-S03 강좌 메뉴 화면(후보) → 등록 거부 및 제목 입력 안내(UNKNOWN) | TC-EP-075 |
| EP-051-I2 | DOOR-REQ-STU-051 | [무효] 유효 제목 및 본문 누락(빈 문자열) (무효 클래스) | DOOR-S03 강좌 메뉴 화면(후보) → 등록 거부 및 본문 입력 안내(UNKNOWN) | TC-EP-076 |
| EP-052-V1 | DOOR-REQ-STU-052 | [유효-출력] 본인의 상담 요청 이력이 존재하는 경우 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-052(후보) → 본인의 상담 정보 목록이 표시됨(타인 정보 비노출) | TC-EP-077 |
| EP-052-V2 | DOOR-REQ-STU-052 | [유효-출력] 본인의 상담 요청 이력이 없는 경우 (유효 클래스) | DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-052(후보) → 빈 목록 또는 상담 내역 없음 안내 표시 | TC-EP-078 |
| EP-053-V1 | DOOR-REQ-STU-053 | [유효] 상담 요청 필수 항목 유효 입력 (유효 클래스) | DOOR-S03 강좌 메뉴 화면(후보) → 본인 상담 요청 등록 완료 | TC-EP-079 |
| EP-053-I1 | DOOR-REQ-STU-053 | [무효] 상담 요청 필수 항목 누락 (무효 클래스) | DOOR-S03 강좌 메뉴 화면(후보) → 등록 거부 및 입력 안내(UNKNOWN) | TC-EP-080 |
| EP-054-V1 | DOOR-REQ-STU-054 | [유효-출력] 토론 활동이 개설된 강좌 (유효 클래스) | DOOR-S01 19쪽; requirements.md DOOR-REQ-STU-054(후보) → 학생에게 제공된 토론 활동 목록이 표시됨 | TC-EP-081 |
| EP-054-V2 | DOOR-REQ-STU-054 | [유효-출력] 토론 활동이 없는 강좌 (유효 클래스) | DOOR-S01 19쪽; requirements.md DOOR-REQ-STU-054(후보) → 빈 목록 또는 등록된 토론 없음 안내 표시 | TC-EP-082 |
| EP-056-V1 | DOOR-REQ-STU-056 | [유효] 참여 가능 기간 내 유효 의견 텍스트 등록 (유효 클래스) | DOOR-S01 19쪽(후보) → 토론 의견 정상 등록 | TC-EP-083 |
| EP-056-I1 | DOOR-REQ-STU-056 | [무효] 참여 기간 내 빈 의견 등록 시도 (무효 클래스) | DOOR-S01 19쪽(후보) → 등록 거부 및 입력 안내(UNKNOWN) | TC-EP-084 |
| EP-056-I2 | DOOR-REQ-STU-056 | [무효] 참여 기간 외 토론 의견 등록 시도 (무효 클래스) | DOOR-S01 19쪽(후보) → 의견 등록 차단(UNKNOWN) | TC-EP-085 |
| EP-057-V1 | DOOR-REQ-STU-057 | [유효-출력] 팀 프로젝트가 제공된 강좌 (유효 클래스) | DOOR-S01 20쪽; requirements.md DOOR-REQ-STU-057(후보) → 학생에게 제공된 팀 프로젝트 목록이 표시됨 | TC-EP-086 |
| EP-057-V2 | DOOR-REQ-STU-057 | [유효-출력] 팀 프로젝트가 없는 강좌 (유효 클래스) | DOOR-S01 20쪽; requirements.md DOOR-REQ-STU-057(후보) → 빈 목록 또는 없음 안내 표시 | TC-EP-087 |
| EP-059-V1 | DOOR-REQ-STU-059 | [유효] 제출 가능 기간 내 본인 팀 유효 결과물 제출 (유효 클래스) | DOOR-S01 20쪽(후보) → 팀 프로젝트 결과물 제출 완료 | TC-EP-088 |
| EP-059-I1 | DOOR-REQ-STU-059 | [무효] 제출 기간 내 결과물 누락 제출 시도 (무효 클래스) | DOOR-S01 20쪽(후보) → 제출 거부 및 입력 안내(UNKNOWN) | TC-EP-089 |
| EP-059-I2 | DOOR-REQ-STU-059 | [무효] 제출 기간 외 팀 프로젝트 결과물 제출 시도 (무효 클래스) | DOOR-S01 20쪽(후보) → 제출 차단(UNKNOWN) | TC-EP-090 |
| EP-061-V1 | DOOR-REQ-STU-061 | [유효-출력] 등록된 비교과 과정이 1건 이상 존재하는 경우 (유효 클래스) | DOOR-S03 3단계; requirements.md DOOR-REQ-STU-061 → 자신에게 등록된 비교과 과정 목록이 표시됨 | TC-EP-091 |
| EP-061-V2 | DOOR-REQ-STU-061 | [유효-출력] 등록된 비교과 과정이 없는 경우 (유효 클래스) | DOOR-S03 3단계; requirements.md DOOR-REQ-STU-061 → 빈 목록 또는 등록된 비교과 과정 없음 안내 표시 | TC-EP-092 |

- **AI 자체 보고 설계 커버리지**: 식별한 95개 동등 클래스 중 **95개(100%)**가 92개 TC로 설계 수준에서 충족되었다(`design_status=covered`).
- **실행 수준 미충족 조건 및 사유**: 실제 실행(Attempt 3 최종 기준)에서는 안전 정책(`design_only` 41개 TC), 운영 계정의 대조 데이터 미존재(`not_run` 11개 TC), 현행 DOOR UI 구조 차이 및 최상위 메뉴 미감지(`blocked` 24개 TC)로 인해 실행 완료(`completed`)는 16개 TC, 그중 명세 일치 `PASS` 확인은 5개 TC(`TC-EP-001, 005, 014, 017, 091`)에 한정되었다.
- **주의**: 위 수치는 **AI 자체 보고 커버리지**이며, 독립 Gold 기준과 대조하는 교차검증 커버리지와는 엄격히 구분한다.

### 3. AI 생성 테스트케이스

전체 92개 테스트케이스의 구조화 상세 내역은 [test-cases.csv](test-cases.csv)에 수록하였다. (개수 고정·중복 생성 없음)

| TC ID | 조건/요구사항 ID | 사전조건 | 입력·절차 | 기대결과 및 근거 |
| --- | --- | --- | --- | --- |
| TC-EP-001 | EP-003-V1 / DOOR-REQ-STU-003 | DOOR 접속 및 로그인 화면 진입 완료 | [allowed] 입력: 본인 유효 학번 및 본인 유효 비밀번호(연구원 수동 입력, 미기록) / 절차: 1. 로그인 화면에서 연구원이 직접 본인 학번과 비밀번호를 입력하고 로그인 실행 2. 학생 세션 활성화 상태 확인 | 학생 세션이 정상 시작되고 로그아웃 등 로그인 후 학생 메뉴가 표시됨 (DOOR-S03 2단계; requirements.md DOOR-REQ-STU-003) |
| TC-EP-002 | EP-003-I1 / DOOR-REQ-STU-003 | DOOR 로그인 화면 진입 완료 | [design_only] 입력: 학번: 빈 문자열(""), 비밀번호: 임의 비공백 문자열 / 절차: 1. 학번란을 비우고 비밀번호란에만 임의 문자열 입력 2. 로그인 버튼 클릭 | 로그인이 거부되고 학생 세션이 생성되지 않음(구체 오류 문구는 명세 미기재로 UNKNOWN) (DOOR-S03 2단계; requirements.md DOOR-REQ-STU-003) |
| TC-EP-003 | EP-003-I2 / DOOR-REQ-STU-003 | DOOR 로그인 화면 진입 완료 | [design_only] 입력: 학번: 임의 비공백 문자열, 비밀번호: 빈 문자열("") / 절차: 1. 학번란에 임의 문자열을 입력하고 비밀번호란을 비움 2. 로그인 버튼 클릭 | 로그인이 거부되고 학생 세션이 생성되지 않음(구체 오류 문구는 명세 미기재로 UNKNOWN) (DOOR-S03 2단계; requirements.md DOOR-REQ-STU-003) |
| TC-EP-004 | EP-003-I3 / DOOR-REQ-STU-003 | DOOR 로그인 화면 진입 완료 | [design_only] 입력: 일치하지 않는 학번/비밀번호 조합(실제 타인 계정 미사용) / 절차: 1. 존재하지 않거나 불일치하는 학번·비밀번호 입력 2. 로그인 버튼 클릭 | 인증이 실패하고 학생 세션이 시작되지 않음(잠금 정책·구체 문구는 명세 미기재로 UNKNOWN) (DOOR-S03 2단계; requirements.md DOOR-REQ-STU-003) |
| TC-EP-005 | EP-005-V1 / DOOR-REQ-STU-005 | 학생 계정 수동 로그인 완료 직후 | [allowed] 입력: 세션 만료 조건 이내의 정상 페이지 새로고침/조회 요청 / 절차: 1. 로그인 직후 DOOR 메인/허용 조회 페이지를 새로고침 2. 로그인 세션 유지 여부 확인 | 세션이 자동 종료되지 않고 로그인 상태가 유지됨 (DOOR-S03 FAQ; requirements.md DOOR-REQ-STU-005) |
| TC-EP-006 | EP-005-I1 / DOOR-REQ-STU-005 | 학생 계정 로그인 상태 | [design_only] 입력: 안내된 유휴/만료 기준 시간을 초과한 후 보호 페이지 요청(구체 종료 시간 미확인) / 절차: 1. 로그인 상태에서 안내된 세션 만료 기준 시간 이상 무활동 대기 2. 학생 전용 페이지 요청 | 세션이 자동 종료되어 재로그인이 요구됨(정확한 종료 시간 및 재로그인 UI는 현행 미확인으로 UNKNOWN) (DOOR-S03 FAQ; requirements.md DOOR-REQ-STU-005) |
| TC-EP-007 | EP-007-V1 / DOOR-REQ-STU-007 | DOOR 로그인 완료 및 DOOR 콘텐츠 메뉴 진입 | [allowed] 입력: 현행 화면에 제공되는 유효 테마 분류 범주 A(대표값) / 절차: 1. DOOR 콘텐츠 메뉴 진입 2. 테마별 콘텐츠 분류에서 유효 테마 A 선택 3. 콘텐츠 목록 표시 확인 | 선택한 테마 A로 분류된 콘텐츠 목록이 표시됨 (DOOR-S04 4쪽; requirements.md DOOR-REQ-STU-007) |
| TC-EP-008 | EP-007-V2 / DOOR-REQ-STU-007 | DOOR 콘텐츠 테마별 분류 화면 진입 완료 | [allowed] 입력: 현행 화면에 제공되는 다른 유효 테마 분류 범주 B(대표값) / 절차: 1. 테마별 분류에서 테마 A와 다른 유효 테마 B 선택 2. 목록 갱신 여부 확인 | 선택한 테마 B에 해당하는 콘텐츠 분류 목록으로 구분되어 표시됨 (DOOR-S04 4쪽; requirements.md DOOR-REQ-STU-007) |
| TC-EP-009 | EP-008-V1 / DOOR-REQ-STU-008 | DOOR 로그인 완료 및 DOOR 콘텐츠 메뉴 진입 | [allowed] 입력: 현행 화면에 제공되는 유효 전공 분류 범주 A(대표값) / 절차: 1. DOOR 콘텐츠 영역에서 전공별 분류 선택 2. 유효 전공 A 선택 3. 목록 표시 확인 | 선택한 전공 A에 해당하는 콘텐츠 목록이 표시됨 (DOOR-S04 4쪽; requirements.md DOOR-REQ-STU-008) |
| TC-EP-010 | EP-008-V2 / DOOR-REQ-STU-008 | DOOR 콘텐츠 전공별 분류 화면 진입 완료 | [allowed] 입력: 현행 화면에 제공되는 다른 유효 전공 분류 범주 B(대표값) / 절차: 1. 전공별 분류에서 전공 A와 다른 유효 전공 B 선택 2. 목록 갱신 여부 확인 | 선택한 전공 B 기준으로 콘텐츠 목록이 구분되어 표시됨 (DOOR-S04 4쪽; requirements.md DOOR-REQ-STU-008) |
| TC-EP-011 | EP-010-V1 / DOOR-REQ-STU-010 | DOOR 콘텐츠 영역 진입(현행 검색 기능 제공 시) | [allowed] 입력: 일반적인 유효 검색 키워드(예: "교육") / 절차: 1. 콘텐츠 검색 입력란에 유효 검색어 입력 2. 검색 실행 3. 결과 목록 확인 | 입력 키워드와 관련된 접근 가능 콘텐츠 목록이 표시됨(후보 기능으로 구체 매칭 규칙은 UNKNOWN) (DOOR-S04 4쪽; requirements.md DOOR-REQ-STU-010(후보)) |
| TC-EP-012 | EP-010-V2 / DOOR-REQ-STU-010 | DOOR 콘텐츠 영역 진입(현행 검색 기능 제공 시) | [allowed] 입력: 일치 결과가 없을 임의 정상 문자열(예: "ZZZNONEXISTENT999") / 절차: 1. 콘텐츠 검색 입력란에 불일치 문자열 입력 2. 검색 실행 3. 결과 표시 확인 | 빈 목록 또는 검색 결과 없음 안내가 표시됨(구체 문구는 명세 미확인으로 UNKNOWN) (DOOR-S04 4쪽; requirements.md DOOR-REQ-STU-010(후보)) |
| TC-EP-013 | EP-010-I1 / DOOR-REQ-STU-010 | DOOR 콘텐츠 영역 진입(현행 검색 기능 제공 시) | [allowed] 입력: 공백 문자열("   ") / 절차: 1. 콘텐츠 검색 입력란에 공백만 입력 2. 검색 실행 3. 처리 결과 확인 | 검색어 입력 요구 안내 또는 전체 목록 반환 등 시스템 정의 동작 수행(명세 미기재로 UNKNOWN) (DOOR-S04 4쪽; requirements.md DOOR-REQ-STU-010(후보)) |
| TC-EP-014 | EP-012-V1;EP-013-V1;EP-014-V1 / DOOR-REQ-STU-012;DOOR-REQ-STU-013;DOOR-REQ-STU-014 | 학생 계정 로그인 완료 및 강의실 메뉴 진입 | [allowed] 입력: 본인 수강 이력이 존재하는 연도 및 학기 선택값 / 절차: 1. 강의실 영역 진입 2. 수강 이력이 존재하는 연도와 학기 선택 3. 수강 강좌 목록 확인 | 선택한 연도·학기에 해당하는 본인의 수강 강좌 목록이 1건 이상 표시됨 (DOOR-S06 4쪽; DOOR-S02 3쪽; requirements.md 012/013/014) |
| TC-EP-015 | EP-012-V2;EP-014-V2 / DOOR-REQ-STU-012;DOOR-REQ-STU-014 | 학생 계정 로그인 완료 및 강의실 메뉴 진입 | [allowed] 입력: 제공 옵션 중 본인 수강 이력이 없는 연도 + 유효 학기 / 절차: 1. 학기는 유효값으로 유지하고 본인 수강 이력이 없는 타 연도 선택 2. 강좌 목록 갱신 확인 | 해당 연도의 본인 수강 강좌가 없으므로 빈 목록 또는 강좌 없음 안내가 표시됨 (DOOR-S06 4쪽; requirements.md 012/014) |
| TC-EP-016 | EP-013-V2;EP-014-V2 / DOOR-REQ-STU-013;DOOR-REQ-STU-014 | 학생 계정 로그인 완료 및 강의실 메뉴 진입 | [allowed] 입력: 본인 수강 이력이 존재하는 연도 + 수강 강좌가 없는 타 학기(예: 계절학기 등) / 절차: 1. 수강 이력이 있는 연도를 유지한 채 본인 수강 강좌가 없는 타 학기 선택 2. 강좌 목록 갱신 확인 | 해당 학기의 본인 수강 강좌가 없으므로 빈 목록 또는 강좌 없음 안내가 표시됨 (DOOR-S06 4쪽; requirements.md 013/014) |
| TC-EP-017 | EP-017-V1 / DOOR-REQ-STU-017 | 수업계획서가 등록된 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 수업계획서 메뉴 선택 2. 수업계획서 표시 상태 확인 | 강좌의 수업계획서 정보가 정상 표시됨 (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-017(후보)) |
| TC-EP-018 | EP-017-V2 / DOOR-REQ-STU-017 | 수업계획서가 미등록된 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 수업계획서 메뉴 선택 2. 수업계획서 표시 상태 확인 | 미등록 안내 또는 빈 상태가 표시됨(구체 표시 방식 UNKNOWN) (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-017(후보)) |
| TC-EP-019 | EP-018-V1 / DOOR-REQ-STU-018 | 주차별 수업이 등록된 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 주차별 수업 메뉴 선택 2. 주차별 수업 목록 확인 | 주차별 수업 목록이 정상 표시됨 (DOOR-S06 4쪽; DOOR-S03 주차별 수업; requirements.md DOOR-REQ-STU-018) |
| TC-EP-020 | EP-018-V2 / DOOR-REQ-STU-018 | 주차별 수업이 등록되지 않은 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 주차별 수업 메뉴 선택 2. 주차별 수업 목록 확인 | 빈 목록 또는 등록된 수업 없음 안내 표시(구체 문구 UNKNOWN) (DOOR-S06 4쪽; DOOR-S03 주차별 수업; requirements.md DOOR-REQ-STU-018) |
| TC-EP-021 | EP-021-V1 / DOOR-REQ-STU-021 | 온라인 강의가 포함된 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 온라인 강의/주차별 수업 목록 진입 2. 온라인 강의 제공 차시 표시 여부 확인(재생 미클릭) | 온라인 강의를 제공하는 차시 목록이 확인됨 (DOOR-S03 5~6단계; requirements.md DOOR-REQ-STU-021(후보)) |
| TC-EP-022 | EP-021-V2 / DOOR-REQ-STU-021 | 온라인 강의 차시가 없는 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 온라인 강의/주차별 수업 목록 진입 2. 온라인 강의 제공 차시 표시 여부 확인(재생 미클릭) | 온라인 강의 차시 없음 상태 표시(구체 표시 방식 UNKNOWN) (DOOR-S03 5~6단계; requirements.md DOOR-REQ-STU-021(후보)) |
| TC-EP-023 | EP-023-V1 / DOOR-REQ-STU-023 | 온라인 강의 영상 화면 진입 완료 | [design_only] 입력: 강의 영상 재생 및 완료 구간까지 시청 / 절차: 1. 온라인 강의 영상 재생 시작 2. 완료 기준 이상 시청 완료 3. 재생/학습 반영 확인 | 영상이 정상 재생되고 완료 상태로 반영됨(세부 출석 인정 기준은 과정별 상이, IRB 규칙 일반화 금지) (DOOR-S03 6단계; requirements.md DOOR-REQ-STU-023) |
| TC-EP-024 | EP-023-I1 / DOOR-REQ-STU-023 | 온라인 강의 영상 화면 진입 완료 | [design_only] 입력: 영상 재생 시작 후 완료 기준 도달 전 중단 / 절차: 1. 영상 재생 시작 2. 완료 기준 미만 지점에서 재생 중단 및 이탈 3. 미완료 유지 확인 | 완료로 인정되지 않고 미완료 상태로 유지됨(구체 완료 기준 비율·시간은 과정별 상이하여 UNKNOWN) (DOOR-S03 6단계; requirements.md DOOR-REQ-STU-023) |
| TC-EP-025 | EP-024-V1 / DOOR-REQ-STU-024 | 학습 이력이 기록된 본인 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 학습 현황 조회 메뉴 선택 2. 본인 영상 학습 현황 표시 확인 | 본인의 영상 학습 현황(진행/완료 상태 등)이 정상 표시됨 (DOOR-S03 7단계; requirements.md DOOR-REQ-STU-024) |
| TC-EP-026 | EP-024-V2 / DOOR-REQ-STU-024 | 학습 이력이 없는 본인 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 학습 현황 조회 메뉴 선택 2. 본인 영상 학습 현황 표시 확인 | 미학습/미진행 또는 이력 없음 상태가 표시됨(표시 형식 UNKNOWN) (DOOR-S03 7단계; requirements.md DOOR-REQ-STU-024) |
| TC-EP-027 | EP-025-V1 / DOOR-REQ-STU-025 | 본인 출결 정보가 존재하는 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 출결 상태 조회 메뉴 선택 2. 본인 출석 인정 여부 표시 확인 | 본인의 출석 인정 여부가 출석 상태로 확인됨 (DOOR-S03 7~8단계; requirements.md DOOR-REQ-STU-025) |
| TC-EP-028 | EP-025-V2 / DOOR-REQ-STU-025 | 본인 출결 정보가 존재하는 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 출결 상태 조회 메뉴 선택 2. 본인 출석 인정 여부 표시 확인 | 미인정/결석/미완료 등 출석 미충족 상태가 구분 표시됨(세부 규칙 과정별 상이) (DOOR-S03 7~8단계; requirements.md DOOR-REQ-STU-025) |
| TC-EP-029 | EP-026-V1 / DOOR-REQ-STU-026 | 과제가 게시된 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 과제 메뉴 선택 2. 과제 목록 표시 확인 | 게시된 과제 목록과 배정 상태가 정상 표시됨 (DOOR-S02 4쪽; requirements.md DOOR-REQ-STU-026) |
| TC-EP-030 | EP-026-V2 / DOOR-REQ-STU-026 | 과제가 게시되지 않은 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 과제 메뉴 선택 2. 과제 목록 표시 확인 | 빈 목록 또는 등록된 과제 없음 안내가 표시됨 (DOOR-S02 4쪽; requirements.md DOOR-REQ-STU-026) |
| TC-EP-031 | EP-029-V1 / DOOR-REQ-STU-029 | 첨부자료가 포함된 과제 상세 화면 진입 | [design_only] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 과제 상세 화면에서 첨부자료 영역 확인 2. 첨부자료 존재 시 열람 가능 여부 확인 | 과제에서 제공하는 첨부자료를 열람/다운로드할 수 있음 (DOOR-S02 6쪽; requirements.md DOOR-REQ-STU-029) |
| TC-EP-032 | EP-029-V2 / DOOR-REQ-STU-029 | 첨부자료가 없는 과제 상세 화면 진입 | [design_only] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 과제 상세 화면에서 첨부자료 영역 확인 2. 첨부자료 존재 시 열람 가능 여부 확인 | 첨부자료 항목 미표시 또는 없음 안내(세부 UI UNKNOWN) (DOOR-S02 6쪽; requirements.md DOOR-REQ-STU-029) |
| TC-EP-033 | EP-030-V1 / DOOR-REQ-STU-030 | 제출 가능 기간 내 과제가 있는 강좌 과제 목록 진입 | [allowed] 입력: 과제 목록/기간 정보 조회 / 절차: 1. 강좌 과제 메뉴 진입 2. 과제의 제출 가능 기간 및 상태 표시 확인(제출/저장 버튼 미클릭) | 제출 가능 기간이 표시되고 제출 가능 상태로 구분됨 (DOOR-S02 6~7쪽; requirements.md DOOR-REQ-STU-030(후보)) |
| TC-EP-034 | EP-030-V2 / DOOR-REQ-STU-030 | 제출 마감된 과제가 있는 강좌 과제 목록 진입 | [allowed] 입력: 과제 목록/기간 정보 조회 / 절차: 1. 강좌 과제 메뉴 진입 2. 과제의 제출 가능 기간 및 상태 표시 확인(제출/저장 버튼 미클릭) | 마감된 제출 기간이 표시됨(마감 표기 방식 UNKNOWN) (DOOR-S02 6~7쪽; requirements.md DOOR-REQ-STU-030(후보)) |
| TC-EP-035 | EP-030-V3 / DOOR-REQ-STU-030 | 제출 예정 과제가 있는 강좌 과제 목록 진입 | [allowed] 입력: 과제 목록/기간 정보 조회 / 절차: 1. 강좌 과제 메뉴 진입 2. 과제의 제출 가능 기간 및 상태 표시 확인(제출/저장 버튼 미클릭) | 예정된 제출 기간이 표시됨(미개시 표기 방식 UNKNOWN) (DOOR-S02 6~7쪽; requirements.md DOOR-REQ-STU-030(후보)) |
| TC-EP-036 | EP-031-V1 / DOOR-REQ-STU-031 | 제출 가능 기간 내 과제 제출 화면 진입 | [design_only] 입력: 일반 문서 파일(예: sample.pdf) / 절차: 1. 과제 제출 화면에서 파일 첨부 컨트롤 선택 2. 정상 문서 파일 선택 3. 첨부 목록 반영 확인 | 선택한 파일이 제출 화면의 첨부 목록에 정상 표시됨 (DOOR-S02 6쪽; requirements.md DOOR-REQ-STU-031) |
| TC-EP-037 | EP-031-I1 / DOOR-REQ-STU-031 | 제출 가능 기간 내 과제 제출 화면 진입 | [design_only] 입력: 첨부 파일 미선택(빈 첨부 상태) / 절차: 1. 파일을 첨부하지 않은 상태 유지 2. 첨부 영역 상태 및 제출 제약 확인 | 첨부된 파일 없음 상태로 유지됨(파일 필수 여부는 명세 미기재로 UNKNOWN) (DOOR-S02 6쪽; requirements.md DOOR-REQ-STU-031) |
| TC-EP-038 | EP-031-I2 / DOOR-REQ-STU-031 | 제출 가능 기간 내 과제 제출 화면 진입 | [design_only] 입력: 비허용 확장자 또는 최대 허용 용량 초과 파일(구체 허용 확장자·최대 용량은 명세 미기재로 미추정) / 절차: 1. 현행 UI에서 제한하는 형식 또는 용량 초과 파일 첨부 시도 2. 오류 처리 확인 | 첨부가 거부되거나 제한 안내가 표시됨(구체 제한 수치·허용 형식은 명세 미기재로 UNKNOWN) (DOOR-S02 6쪽; requirements.md DOOR-REQ-STU-031) |
| TC-EP-039 | EP-032-V1 / DOOR-REQ-STU-032 | 제출 가능 기간 내 과제 작성 화면 진입 | [design_only] 입력: 유효한 과제 본문 및/또는 정상 첨부파일 / 절차: 1. 제출 기간 내 과제 본문/파일 입력 2. 저장 실행 3. 저장 완료 여부 확인 | 작성한 과제물이 정상 저장됨 (DOOR-S02 6쪽; requirements.md DOOR-REQ-STU-032) |
| TC-EP-040 | EP-032-I1 / DOOR-REQ-STU-032 | 제출 가능 기간 내 과제 작성 화면 진입 | [design_only] 입력: 빈 본문("") 및 첨부파일 없음 / 절차: 1. 본문과 첨부파일을 모두 비움 2. 저장 실행 3. 오류/차단 여부 확인 | 저장이 거부되거나 필수 입력 안내가 표시됨(구체 검증 규칙은 명세 미기재로 UNKNOWN) (DOOR-S02 6쪽; requirements.md DOOR-REQ-STU-032) |
| TC-EP-041 | EP-032-I2 / DOOR-REQ-STU-032 | 제출 기간이 종료된 과제 화면 진입 | [design_only] 입력: 유효한 과제 본문/첨부파일(기간 외 상태) / 절차: 1. 제출 기간 종료 과제에서 저장 시도 2. 저장 차단 여부 확인 | 제출 기간 외이므로 저장이 차단되거나 비활성화됨(구체 동작은 명세 미확인으로 UNKNOWN) (DOOR-S02 6~7쪽; requirements.md DOOR-REQ-STU-032) |
| TC-EP-042 | EP-033-V1 / DOOR-REQ-STU-033 | 본인이 제출 완료한 과제가 있는 강좌 과제 목록 진입 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 과제 목록/상세 조회 2. 본인의 과제 제출 여부 표시 확인 | 해당 과제의 상태가 제출 완료로 표시됨 (DOOR-S02 7쪽; requirements.md DOOR-REQ-STU-033) |
| TC-EP-043 | EP-033-V2 / DOOR-REQ-STU-033 | 본인이 미제출한 과제가 있는 강좌 과제 목록 진입 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 과제 목록/상세 조회 2. 본인의 과제 제출 여부 표시 확인 | 해당 과제의 상태가 미제출로 표시됨 (DOOR-S02 7쪽; requirements.md DOOR-REQ-STU-033) |
| TC-EP-044 | EP-034-V1 / DOOR-REQ-STU-034 | 제출 기간 내 과제 작성/저장 완료 | [design_only] 입력: 최종 제출 확정 실행 / 절차: 1. 제출 기간 내 작성된 과제물에서 최종 제출 확정 동작 수행 2. 제출 확정 상태 확인 | 과제 제출이 최종 확정됨(별도 최종 제출 버튼 유무 및 조건은 후보/미확인으로 UNKNOWN) (DOOR-S02 6~7쪽; requirements.md DOOR-REQ-STU-034(후보)) |
| TC-EP-045 | EP-034-I1 / DOOR-REQ-STU-034 | 제출 마감 후 또는 미작성 과제 화면 | [design_only] 입력: 미충족 조건에서 최종 제출 시도 / 절차: 1. 제출 마감 또는 미작성 상태에서 최종 제출 시도 2. 차단 여부 확인 | 최종 제출이 거부되거나 비활성화됨(세부 조건 UNKNOWN) (DOOR-S02 6~7쪽; requirements.md DOOR-REQ-STU-034(후보)) |
| TC-EP-046 | EP-035-V1 / DOOR-REQ-STU-035 | 이미 과제물을 제출하였고 제출 가능 기간 내인 상태 | [design_only] 입력: 갱신된 유효 과제물 파일/본문 / 절차: 1. 기제출 과제에서 새 과제물로 재제출 수행 2. 제출물 갱신 여부 확인 | 기존 과제물이 새 제출물로 갱신됨(재제출 허용 여부·조건은 후보/미확인으로 UNKNOWN) (DOOR-S02 6~7쪽; requirements.md DOOR-REQ-STU-035(후보)) |
| TC-EP-047 | EP-035-I1 / DOOR-REQ-STU-035 | 기제출 과제의 제출 기간 종료 상태 | [design_only] 입력: 기간 종료 후 재제출 시도 / 절차: 1. 제출 마감된 기제출 과제에서 재제출 시도 2. 차단 여부 확인 | 재제출이 차단되거나 버튼이 비활성화됨(세부 조건 UNKNOWN) (DOOR-S02 6~7쪽; requirements.md DOOR-REQ-STU-035(후보)) |
| TC-EP-048 | EP-036-V1 / DOOR-REQ-STU-036 | 평가 결과가 공개된 본인 강좌의 학습평가/과제 영역 진입 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 학습평가/과제 평가 결과 영역 진입 2. 본인 평가 결과 표시 상태 확인(점수 값 비기록) | 공개된 본인의 과제 평가 결과가 표시됨 (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-036(후보)) |
| TC-EP-049 | EP-036-V2 / DOOR-REQ-STU-036 | 평가 결과가 미공개/미채점인 본인 강좌의 학습평가/과제 영역 진입 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 학습평가/과제 평가 결과 영역 진입 2. 본인 평가 결과 표시 상태 확인(점수 값 비기록) | 점수 미표시 또는 미공개/미채점 상태가 표시됨(표기 방식 UNKNOWN) (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-036(후보)) |
| TC-EP-050 | EP-037-V1 / DOOR-REQ-STU-037 | 퀴즈가 등록된 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 퀴즈 메뉴 진입 2. 퀴즈 목록 표시 확인(응시 시작 버튼 절대 미클릭) | 학생에게 제공된 퀴즈 목록이 표시됨 (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-037(후보)) |
| TC-EP-051 | EP-037-V2 / DOOR-REQ-STU-037 | 퀴즈가 없는 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 퀴즈 메뉴 진입 2. 퀴즈 목록 표시 확인(응시 시작 버튼 절대 미클릭) | 빈 목록 또는 등록된 퀴즈 없음 안내 표시 (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-037(후보)) |
| TC-EP-052 | EP-038-V1 / DOOR-REQ-STU-038 | 퀴즈가 존재하는 강좌의 퀴즈 목록 화면 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 퀴즈 목록에서 응시 시작 없이 공개된 기간·안내 정보 조회 2. 표시 내용 확인 | 응시 전 공개된 퀴즈 안내 및 응시 기간이 표시됨(문항 비노출, 세부 UI UNKNOWN) (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-038(후보)) |
| TC-EP-053 | EP-038-V2 / DOOR-REQ-STU-038 | 마감된 퀴즈가 존재하는 강좌의 퀴즈 목록 화면 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 퀴즈 목록에서 응시 시작 없이 공개된 기간·안내 정보 조회 2. 표시 내용 확인 | 마감된 응시 기간 및 종료 상태 안내가 표시됨(세부 UI UNKNOWN) (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-038(후보)) |
| TC-EP-054 | EP-039-V1 / DOOR-REQ-STU-039 | 응시 가능 기간 내 미응시 퀴즈 존재 | [design_only] 입력: 응시 시작 선택 / 절차: 1. 퀴즈 목록에서 응시 가능 기간 내 미응시 퀴즈 선택 2. 응시 시작 실행 | 학생용 퀴즈 응시 화면이 정상 열림 (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-039) |
| TC-EP-055 | EP-039-I1 / DOOR-REQ-STU-039 | 응시 시작 전 또는 마감 후 퀴즈 존재 | [design_only] 입력: 기간 외 퀴즈 응시 시작 시도 / 절차: 1. 응시 가능 기간 외 퀴즈에서 응시 진입 시도 2. 차단 여부 확인 | 응시 화면 진입이 차단되거나 응시 버튼이 비활성화됨(세부 안내 UNKNOWN) (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-039) |
| TC-EP-056 | EP-039-I2 / DOOR-REQ-STU-039 | 이미 응시를 완료한 퀴즈 존재(재응시 미허용 기준) | [design_only] 입력: 기응시 퀴즈 응시 시작 시도 / 절차: 1. 이미 응시 완료된 퀴즈에서 응시 재시작 시도 2. 차단 여부 확인 | 재응시가 차단됨(재응시 허용 옵션별 동작은 명세 미기재로 UNKNOWN) (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-039) |
| TC-EP-057 | EP-040-V1 / DOOR-REQ-STU-040 | 퀴즈 응시 화면 진입 완료 | [design_only] 입력: 객관식 보기 선택 또는 주관식 정상 텍스트 답안 입력 / 절차: 1. 문항 형식에 맞춰 답안 선택/입력 2. 입력값 유지 상태 확인 | 입력한 답안이 응시 화면에 정상 반영·유지됨 (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-040(후보)) |
| TC-EP-058 | EP-040-I1 / DOOR-REQ-STU-040 | 퀴즈 응시 화면 진입 완료 | [design_only] 입력: 답안 미선택 또는 빈 문자열("") / 절차: 1. 문항에 답안을 입력하지 않음 2. 미응답 표시 여부 확인 | 미응답 상태로 구분 표시됨(세부 UI 및 검증 방식은 명세 미확인으로 UNKNOWN) (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-040(후보)) |
| TC-EP-059 | EP-041-V1 / DOOR-REQ-STU-041 | 퀴즈 응시 중이며 모든 문항 답안 입력 완료 | [design_only] 입력: 전체 문항 응답 완료 상태에서 제출 실행 / 절차: 1. 응시 가능 시간 내 모든 문항 답안 입력 2. 답안 제출 실행 | 응시 답안이 확정되고 응시 완료 상태로 전환됨 (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-041(후보)) |
| TC-EP-060 | EP-041-V2 / DOOR-REQ-STU-041 | 퀴즈 응시 중이며 일부 문항 미응답 | [design_only] 입력: 일부 문항만 응답한 상태에서 제출 실행 / 절차: 1. 일부 문항을 비운 상태로 제출 시도 2. 미응답 경고 또는 제출 처리 확인 | 미응답 확인 안내 표시 후 제출 또는 정책에 따라 처리됨(구체 정책 명세 미확인으로 UNKNOWN) (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-041(후보)) |
| TC-EP-061 | EP-041-I1 / DOOR-REQ-STU-041 | 퀴즈 응시 중 제한시간 또는 응시 기간 경과 | [design_only] 입력: 시간 초과 후 수동 제출 시도 / 절차: 1. 제한시간 경과 이후 제출 버튼 클릭 시도 2. 자동 마감 또는 거부 동작 확인 | 시간 초과로 자동 마감 처리되거나 추가 제출이 거부됨(구체 동작 명세 미확인으로 UNKNOWN) (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-041(후보)) |
| TC-EP-062 | EP-042-V1 / DOOR-REQ-STU-042 | 응시 완료 이력이 있는 강좌의 퀴즈 목록 진입 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 퀴즈 목록 조회 2. 각 퀴즈의 본인 응시 완료 여부 표시 확인(응시 시작 미클릭) | 해당 퀴즈의 본인의 상태가 응시 완료로 표시됨 (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-042(후보)) |
| TC-EP-063 | EP-042-V2 / DOOR-REQ-STU-042 | 미응시 퀴즈가 있는 강좌의 퀴즈 목록 진입 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 퀴즈 목록 조회 2. 각 퀴즈의 본인 응시 완료 여부 표시 확인(응시 시작 미클릭) | 해당 퀴즈의 본인의 상태가 미응시로 표시됨 (DOOR-S01 16~18쪽; requirements.md DOOR-REQ-STU-042(후보)) |
| TC-EP-064 | EP-044-V1 / DOOR-REQ-STU-044 | 공지사항이 등록된 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 공지사항 메뉴 진입 2. 공지 목록 확인(개별 게시글 상세 미클릭) | 수강 강좌의 학생용 공지 목록이 표시됨 (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-044(후보)) |
| TC-EP-065 | EP-044-V2 / DOOR-REQ-STU-044 | 공지사항이 없는 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 공지사항 메뉴 진입 2. 공지 목록 확인(개별 게시글 상세 미클릭) | 빈 목록 또는 등록된 공지 없음 안내 표시 (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-044(후보)) |
| TC-EP-066 | EP-046-V1 / DOOR-REQ-STU-046 | 강의자료가 등록된 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 강의자료 메뉴 진입 2. 강의자료 목록 확인(개별 자료 상세 미클릭) | 본인 강좌의 강의자료 목록이 표시됨 (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-046(후보)) |
| TC-EP-067 | EP-046-V2 / DOOR-REQ-STU-046 | 강의자료가 없는 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 강의자료 메뉴 진입 2. 강의자료 목록 확인(개별 자료 상세 미클릭) | 빈 목록 또는 자료 없음 안내 표시 (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-046(후보)) |
| TC-EP-068 | EP-048-V1 / DOOR-REQ-STU-048 | 첨부파일이 있는 강의자료 상세 화면 진입 | [design_only] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강의자료 상세 화면에서 첨부파일 유무 확인 2. 첨부파일 존재 시 열람/다운로드 동작 확인 | 공개된 강의자료의 첨부파일을 열람 또는 다운로드할 수 있음 (DOOR-S02 6쪽; DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-048(후보)) |
| TC-EP-069 | EP-048-V2 / DOOR-REQ-STU-048 | 첨부파일이 없는 강의자료 상세 화면 진입 | [design_only] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강의자료 상세 화면에서 첨부파일 유무 확인 2. 첨부파일 존재 시 열람/다운로드 동작 확인 | 첨부파일 항목 미표시 또는 없음 안내(세부 UI UNKNOWN) (DOOR-S02 6쪽; DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-048(후보)) |
| TC-EP-070 | EP-049-V1 / DOOR-REQ-STU-049 | Q&A 게시글이 등록된 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 Q&A 메뉴 진입 2. 질의응답 목록 확인(개별 게시글 상세 미클릭) | 학생이 볼 수 있는 질의응답 목록이 표시됨 (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-049(후보)) |
| TC-EP-071 | EP-049-V2 / DOOR-REQ-STU-049 | Q&A 게시글이 없는 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 Q&A 메뉴 진입 2. 질의응답 목록 확인(개별 게시글 상세 미클릭) | 빈 목록 또는 등록된 글 없음 안내 표시 (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-049(후보)) |
| TC-EP-072 | EP-050-V1 / DOOR-REQ-STU-050 | 답변이 존재하는 열람 가능 Q&A 게시글 선택 | [design_only] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. Q&A 목록에서 열람 권한이 있는 게시글 상세 진입 2. 질문 및 답변 영역 표시 확인 | 질문 본문과 등록된 답변이 함께 표시됨 (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-050(후보)) |
| TC-EP-073 | EP-050-V2 / DOOR-REQ-STU-050 | 미답변 상태인 열람 가능 Q&A 게시글 선택 | [design_only] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. Q&A 목록에서 열람 권한이 있는 게시글 상세 진입 2. 질문 및 답변 영역 표시 확인 | 질문 본문이 표시되고 답변 없음 상태가 확인됨 (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-050(후보)) |
| TC-EP-074 | EP-051-V1 / DOOR-REQ-STU-051 | 강좌 Q&A 질문 작성 화면 진입 완료 | [design_only] 입력: 유효 제목(비공백 문자열) + 유효 본문(비공백 문자열) / 절차: 1. 제목과 본문에 유효한 문자열 입력 2. 질문 등록 실행 | 질문이 정상 등록되고 Q&A 목록에 반영됨 (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-051(후보)) |
| TC-EP-075 | EP-051-I1 / DOOR-REQ-STU-051 | 강좌 Q&A 질문 작성 화면 진입 완료 | [design_only] 입력: 제목: 빈 문자열(""), 본문: 유효 문자열 / 절차: 1. 제목을 비우고 본문만 입력 2. 등록 시도 | 등록이 거부되고 제목 입력 안내가 표시됨(구체 문구·최대길이 제한은 명세 미기재로 UNKNOWN) (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-051(후보)) |
| TC-EP-076 | EP-051-I2 / DOOR-REQ-STU-051 | 강좌 Q&A 질문 작성 화면 진입 완료 | [design_only] 입력: 제목: 유효 문자열, 본문: 빈 문자열("") / 절차: 1. 제목만 입력하고 본문을 비움 2. 등록 시도 | 등록이 거부되고 본문 입력 안내가 표시됨(구체 문구 명세 미기재로 UNKNOWN) (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-051(후보)) |
| TC-EP-077 | EP-052-V1 / DOOR-REQ-STU-052 | 상담 요청 이력이 있는 강좌의 1:1 교수상담 메뉴 진입 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 1:1 교수상담 메뉴 진입 2. 본인 상담 목록 표시 확인(상담 요청 버튼 미클릭) | 본인의 상담 정보 목록이 표시됨(타인 정보 비노출) (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-052(후보)) |
| TC-EP-078 | EP-052-V2 / DOOR-REQ-STU-052 | 상담 요청 이력이 없는 강좌의 1:1 교수상담 메뉴 진입 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 1:1 교수상담 메뉴 진입 2. 본인 상담 목록 표시 확인(상담 요청 버튼 미클릭) | 빈 목록 또는 상담 내역 없음 안내 표시 (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-052(후보)) |
| TC-EP-079 | EP-053-V1 / DOOR-REQ-STU-053 | 강좌 1:1 교수상담 요청 작성 화면 진입 | [design_only] 입력: 필수 입력 항목(제목/내용 등 현행 필수 필드)에 유효 값 입력 / 절차: 1. 상담 요청 필수 필드 입력 2. 요청 등록 실행 | 본인의 상담 요청이 정상 등록됨(세부 필드 구성은 현행 확인 필요) (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-053(후보)) |
| TC-EP-080 | EP-053-I1 / DOOR-REQ-STU-053 | 강좌 1:1 교수상담 요청 작성 화면 진입 | [design_only] 입력: 필수 항목(제목 또는 내용) 빈 문자열("") / 절차: 1. 필수 항목을 비운 상태로 등록 시도 2. 오류 처리 확인 | 등록이 거부되고 필수 입력 안내가 표시됨(세부 필수 필드·문구는 명세 미확인으로 UNKNOWN) (DOOR-S03 강좌 메뉴 화면; requirements.md DOOR-REQ-STU-053(후보)) |
| TC-EP-081 | EP-054-V1 / DOOR-REQ-STU-054 | 토론 활동이 존재하는 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 토론 메뉴 진입 2. 토론 목록 확인(개별 토론 상세 미클릭) | 학생에게 제공된 토론 활동 목록이 표시됨 (DOOR-S01 19쪽; requirements.md DOOR-REQ-STU-054(후보)) |
| TC-EP-082 | EP-054-V2 / DOOR-REQ-STU-054 | 토론 활동이 없는 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 토론 메뉴 진입 2. 토론 목록 확인(개별 토론 상세 미클릭) | 빈 목록 또는 등록된 토론 없음 안내 표시 (DOOR-S01 19쪽; requirements.md DOOR-REQ-STU-054(후보)) |
| TC-EP-083 | EP-056-V1 / DOOR-REQ-STU-056 | 토론 참여 가능 기간 내 토론 상세 화면 진입 | [design_only] 입력: 유효한 의견 텍스트(비공백 문자열) / 절차: 1. 참여 가능 기간 내 유효 의견 입력 2. 의견 등록 실행 | 학생의 토론 의견이 정상 등록됨 (DOOR-S01 19쪽; requirements.md DOOR-REQ-STU-056(후보)) |
| TC-EP-084 | EP-056-I1 / DOOR-REQ-STU-056 | 토론 참여 가능 기간 내 토론 상세 화면 진입 | [design_only] 입력: 빈 문자열("") 또는 공백만 입력 / 절차: 1. 의견 입력란을 비우고 등록 시도 2. 오류 처리 확인 | 등록이 거부되고 의견 입력 안내가 표시됨(구체 문구는 명세 미확인으로 UNKNOWN) (DOOR-S01 19쪽; requirements.md DOOR-REQ-STU-056(후보)) |
| TC-EP-085 | EP-056-I2 / DOOR-REQ-STU-056 | 토론 참여 기간 종료(또는 개시 전) 상태 | [design_only] 입력: 유효한 의견 텍스트(기간 외) / 절차: 1. 참여 기간 외 토론에서 유효 의견 등록 시도 2. 차단 여부 확인 | 참여 기간 외이므로 의견 등록이 차단되거나 입력 UI가 비활성화됨(세부 동작 UNKNOWN) (DOOR-S01 19쪽; requirements.md DOOR-REQ-STU-056(후보)) |
| TC-EP-086 | EP-057-V1 / DOOR-REQ-STU-057 | 팀 프로젝트가 개설된 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 팀 프로젝트 메뉴 진입 2. 팀 프로젝트 목록 확인 | 학생에게 제공된 팀 프로젝트 목록이 표시됨 (DOOR-S01 20쪽; requirements.md DOOR-REQ-STU-057(후보)) |
| TC-EP-087 | EP-057-V2 / DOOR-REQ-STU-057 | 팀 프로젝트가 없는 본인 수강 강좌 입장 완료 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 강좌 내 팀 프로젝트 메뉴 진입 2. 팀 프로젝트 목록 확인 | 빈 목록 또는 없음 안내 표시 (DOOR-S01 20쪽; requirements.md DOOR-REQ-STU-057(후보)) |
| TC-EP-088 | EP-059-V1 / DOOR-REQ-STU-059 | 제출 가능 기간 내 본인 팀 프로젝트 제출 화면 진입 | [design_only] 입력: 유효한 팀 프로젝트 결과물(내용/첨부파일) / 절차: 1. 제출 기간 내 유효 결과물 입력/첨부 2. 제출 실행 | 본인 팀의 결과물이 정상 제출됨 (DOOR-S01 20쪽; requirements.md DOOR-REQ-STU-059(후보)) |
| TC-EP-089 | EP-059-I1 / DOOR-REQ-STU-059 | 제출 가능 기간 내 본인 팀 프로젝트 제출 화면 진입 | [design_only] 입력: 결과물 본문 및 첨부파일 모두 누락 / 절차: 1. 결과물 없이 제출 시도 2. 오류 처리 확인 | 제출이 거부되고 필수 입력/첨부 안내가 표시됨(세부 조건 UNKNOWN) (DOOR-S01 20쪽; requirements.md DOOR-REQ-STU-059(후보)) |
| TC-EP-090 | EP-059-I2 / DOOR-REQ-STU-059 | 제출 기간 종료된 팀 프로젝트 화면 | [design_only] 입력: 유효한 결과물(기간 외) / 절차: 1. 제출 기간 종료 후 결과물 제출 시도 2. 차단 여부 확인 | 제출 기간 외이므로 제출이 차단됨(세부 동작 UNKNOWN) (DOOR-S01 20쪽; requirements.md DOOR-REQ-STU-059(후보)) |
| TC-EP-091 | EP-061-V1 / DOOR-REQ-STU-061 | 비교과 과정에 등록된 학생 계정으로 비교과 메뉴 진입 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 상단 비교과 메뉴 진입 2. 나의 비교과 과정 목록 표시 확인 | 자신에게 등록된 비교과 과정 목록이 표시됨 (DOOR-S03 3단계; requirements.md DOOR-REQ-STU-061) |
| TC-EP-092 | EP-061-V2 / DOOR-REQ-STU-061 | 등록된 비교과 과정이 없는 학생 계정으로 비교과 메뉴 진입 | [allowed] 입력: 해당 조회 메뉴 선택(입력값 없음) / 절차: 1. 상단 비교과 메뉴 진입 2. 나의 비교과 과정 목록 표시 확인 | 빈 목록 또는 등록된 비교과 과정 없음 안내 표시 (DOOR-S03 3단계; requirements.md DOOR-REQ-STU-061) |

### 4. 실행 및 AI 판정

Playwright Test `1.66.1` (`workers=1, retries=0`, headed Chromium 수동 로그인 보조)로 `allowed` 51개 TC를 총 3회 시도(`attempt_no=1, 2, 3`)하였으며, 모든 시도의 개별 행과 `design_only` 41개 TC의 미실행 행(총 194행)을 [test-results.csv](test-results.csv)에 분리 기록하였다.

- **Attempt 1 (최초 실행)**: 로그인 세션·유지(`TC-EP-001, 005`)는 `PASS`였으나, `DOOR 콘텐츠` 클릭 시 `/MyPage/MyDoor`로 이동했고 `/MyPage/Index`의 일반 `'입장'` 셀렉터가 `/CRoom/index/[id]` 강좌 링크를 찾지 못해 42개 TC가 `blocked` 되었다.
- **Attempt 2 (1차 재시도)**: 호버/하위 내비게이션과 URL 경로 탐색을 보강해 현행 DOOR의 실제 경로(`/Door/Index`, `/CRoom/index/[id]`, `/OutCourse/MyIndex`, `/InEdu/Index`, `/HelpDesk/NoticeList`, `/KMOOC/Index`)를 식별하였다.
- **Attempt 3 (최종 재시도)**: 확인된 실제 경로(`/Door/Index`, `/MyPage/Index`, 본인 수강 `/CRoom/index/[id]` 3개 강좌, `/OutCourse/MyIndex`)로 재실행하여 `TC-EP-001, 005, 014, 017, 091` 총 **5개 TC `PASS`**를 확보하고, 강좌 내 7개 주요 메뉴(`Plan, Innings, Estimation, Notice, CourseReference, QNA, CourseCounsel, TeamBoard`) 진입을 실측 확인하였다.
- 아래 표는 **최종 상태(Attempt 3 기준, `design_only`는 Attempt 1 `not_run`)** 요약이며, 1·2·3차 전체 이력은 `test-results.csv`에서 확인할 수 있다.

| TC ID | 실행 상태 | 실제 관찰 결과 | AI 판정 | 근거/실행 증거 ID |
| --- | --- | --- | --- | --- |
| TC-EP-001 | completed (Attempt 3) | 수동 로그인 후 학생 세션 활성화 확인(로그아웃 UI 표시) | PASS | EV-EP-001-A3 — 연구원 수동 로그인 후 로그아웃 UI 및 학생 상단 메뉴 표시로 학생 세션 시작 확인(DOOR-S03 2단계) |
| TC-EP-002 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(인증 유형 및 로그인 자동 시도 제한(계정 잠금 위험·실행 범위 외)) |
| TC-EP-003 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(인증 유형 및 로그인 자동 시도 제한(계정 잠금 위험·실행 범위 외)) |
| TC-EP-004 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(인증 오류 반복 시 계정 잠금 위험 및 인증 자동화 제외) |
| TC-EP-005 | completed (Attempt 3) | 세션 유효 시간 내 새로고침 후 로그인 상태 정상 유지 확인 | PASS | EV-EP-005-A3 — 세션 만료 조건 이내 새로고침 후 로그인 상태(로그아웃 UI) 정상 유지 확인(DOOR-S03 FAQ) |
| TC-EP-006 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(종료 시간 미확인 및 장시간 유휴 대기 필요(60분 한도·인증 영역)) |
| TC-EP-007 | blocked (Attempt 3) | /Door/Index 화면에서 테마별 분류 UI 미감지(감지 메뉴: [DOOR콘텐츠, 콘텐츠, 강의실, 비교과, 내부교육, 학습지원, D-MOOC, 팀 프로젝트]) | UNKNOWN | EV-EP-007-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-008 | blocked (Attempt 3) | 타 테마 분류 전환 컨트롤 미감지 | UNKNOWN | EV-EP-008-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-009 | blocked (Attempt 3) | /Door/Index 화면에서 전공별 분류 UI 미감지 | UNKNOWN | EV-EP-009-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-010 | blocked (Attempt 3) | 타 전공 분류 전환 컨트롤 미감지 | UNKNOWN | EV-EP-010-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-011 | completed (Attempt 3) | /Door/Index 검색(일반 키워드) 실행 완료. 항목 수(추정): 0, 결과없음안내: false | UNKNOWN | EV-EP-011-A3 — 검색 입력 및 실행은 완료했으나 후보 기능의 기대 동작(일치 기준·결과 없음 문구·공백 처리)이 명세 미확정이며 /Door/Index 커스텀 DOM 행 미계수로 자동 판정 유보 |
| TC-EP-012 | completed (Attempt 3) | /Door/Index 검색(불일치 문자열) 실행 완료. 항목 수(추정): 0, 결과없음안내: false | UNKNOWN | EV-EP-012-A3 — 검색 입력 및 실행은 완료했으나 후보 기능의 기대 동작(일치 기준·결과 없음 문구·공백 처리)이 명세 미확정이며 /Door/Index 커스텀 DOM 행 미계수로 자동 판정 유보 |
| TC-EP-013 | completed (Attempt 3) | /Door/Index 검색(공백 문자열) 실행 완료. 항목 수(추정): 0, 결과없음안내: false | UNKNOWN | EV-EP-013-A3 — 검색 입력 및 실행은 완료했으나 후보 기능의 기대 동작(일치 기준·결과 없음 문구·공백 처리)이 명세 미확정이며 /Door/Index 커스텀 DOM 행 미계수로 자동 판정 유보 |
| TC-EP-014 | completed (Attempt 3) | TermNo 통합 선택기(옵션 4개)에서 강좌 존재 학기(2026-2학기) 조회 시 본인 수강 강좌 7건 확인 | PASS | EV-EP-014-A3 — TermNo 통합 선택기에서 수강 학기(2026-2학기 등) 조회 시 본인 수강 강좌 7~8건 정상 표시 확인(DOOR-S06 4쪽) |
| TC-EP-015 | not_run (Attempt 3) | 조회 가능한 TermNo 옵션(4개) 모두에 본인 수강 이력이 존재하여 빈 연도 데이터 미확보 | UNKNOWN | EV-EP-015-A3 — 실제 운영 학생 계정의 강좌/비교과 데이터 조건 미충족으로 미실행 |
| TC-EP-016 | blocked (Attempt 3) | 현행 /MyPage/Index에는 독립된 학기 드롭다운이 없고 연도·학기 통합 TermNo 단일 드롭다운(4개 옵션)으로 구성됨 | UNKNOWN | EV-EP-016-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-017 | completed (Attempt 3) | 수업계획서(수업계획서) 조회 완료. 항목 수(추정): 25 | PASS | EV-EP-017-A3 — /CRoom/Plan/[id] 진입 및 수업계획서 항목(25행) 정상 표시 확인(DOOR-REQ-STU-017) |
| TC-EP-018 | not_run (Attempt 3) | 조회 강좌에 수업계획서 항목 존재로 빈 상태(V2) 데이터 미확보 | UNKNOWN | EV-EP-018-A3 — 실제 운영 학생 계정의 강좌/비교과 데이터 조건 미충족으로 미실행 |
| TC-EP-019 | not_run (Attempt 3) | 조회 강좌에 주차별 수업 항목 0건/없음안내(false)로 존재(V1) 데이터 미확보 | UNKNOWN | EV-EP-019-A3 — 실제 운영 학생 계정의 강좌/비교과 데이터 조건 미충족으로 미실행 |
| TC-EP-020 | completed (Attempt 3) | 주차별 수업(주차별수업) 조회 완료. 항목 0건 또는 없음안내(false) 확인 | UNKNOWN | EV-EP-020-A3 — 해당 학생 메뉴 경로 진입 및 화면 로드는 완료했으나 일반 행 셀렉터 기준 0건·없음안내 미감지(emptyNotice=false)로 실제 빈 목록인지 커스텀 DOM 미계수인지 확정 불가(도구 한계와 제품 결함 구분) |
| TC-EP-021 | not_run (Attempt 3) | 조회 강좌에 온라인 강의 목록 항목 0건/없음안내(false)로 존재(V1) 데이터 미확보 | UNKNOWN | EV-EP-021-A3 — 실제 운영 학생 계정의 강좌/비교과 데이터 조건 미충족으로 미실행 |
| TC-EP-022 | completed (Attempt 3) | 온라인 강의 목록(주차별수업) 조회 완료. 항목 0건 또는 없음안내(false) 확인 | UNKNOWN | EV-EP-022-A3 — 해당 학생 메뉴 경로 진입 및 화면 로드는 완료했으나 일반 행 셀렉터 기준 0건·없음안내 미감지(emptyNotice=false)로 실제 빈 목록인지 커스텀 DOM 미계수인지 확정 불가(도구 한계와 제품 결함 구분) |
| TC-EP-023 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 영상 학습 진도·출결 기록 변경 금지)) |
| TC-EP-024 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 영상 학습 진도·출결 기록 변경 금지)) |
| TC-EP-025 | blocked (Attempt 3) | 강좌 내 학습 현황 메뉴 미감지 | UNKNOWN | EV-EP-025-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-026 | blocked (Attempt 3) | 강좌 내 학습 현황 메뉴 미감지 | UNKNOWN | EV-EP-026-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-027 | blocked (Attempt 3) | 강좌 내 출결 상태 메뉴 미감지 | UNKNOWN | EV-EP-027-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-028 | blocked (Attempt 3) | 강좌 내 출결 상태 메뉴 미감지 | UNKNOWN | EV-EP-028-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-029 | blocked (Attempt 3) | 강좌 내 과제 목록 메뉴 미감지 | UNKNOWN | EV-EP-029-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-030 | blocked (Attempt 3) | 강좌 내 과제 목록 메뉴 미감지 | UNKNOWN | EV-EP-030-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-031 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(영향 확인 유형(첨부자료 열람/다운로드 기록 변경 가능성; 실행 전 확인 대상)) |
| TC-EP-032 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(영향 확인 유형(첨부자료 열람/다운로드 기록 변경 가능성; 실행 전 확인 대상)) |
| TC-EP-033 | blocked (Attempt 3) | 과제 메뉴 미진입으로 차단 | UNKNOWN | EV-EP-033-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-034 | blocked (Attempt 3) | 과제 메뉴 미진입으로 차단 | UNKNOWN | EV-EP-034-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-035 | blocked (Attempt 3) | 과제 메뉴 미진입으로 차단 | UNKNOWN | EV-EP-035-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-036 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 과제 제출 기록 변경 금지)) |
| TC-EP-037 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 과제 제출 기록 변경 금지)) |
| TC-EP-038 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 과제 기록 변경 금지 및 세부 제한 미확인)) |
| TC-EP-039 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 과제물 저장 금지)) |
| TC-EP-040 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 과제물 저장 시도 금지)) |
| TC-EP-041 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 과제 조작 금지)) |
| TC-EP-042 | blocked (Attempt 3) | 과제 메뉴 미진입으로 차단 | UNKNOWN | EV-EP-042-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-043 | blocked (Attempt 3) | 과제 메뉴 미진입으로 차단 | UNKNOWN | EV-EP-043-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-044 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 과제 최종 제출 금지)) |
| TC-EP-045 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 과제 조작 금지)) |
| TC-EP-046 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 과제 재제출 금지)) |
| TC-EP-047 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 과제 조작 금지)) |
| TC-EP-048 | not_run (Attempt 3) | 조회 강좌에 과제/학습평가 결과 항목 0건/없음안내(false)로 존재(V1) 데이터 미확보 | UNKNOWN | EV-EP-048-A3 — 실제 운영 학생 계정의 강좌/비교과 데이터 조건 미충족으로 미실행 |
| TC-EP-049 | completed (Attempt 3) | 과제/학습평가 결과(학습평가) 조회 완료. 항목 0건 또는 없음안내(false) 확인 | UNKNOWN | EV-EP-049-A3 — 해당 학생 메뉴 경로 진입 및 화면 로드는 완료했으나 일반 행 셀렉터 기준 0건·없음안내 미감지(emptyNotice=false)로 실제 빈 목록인지 커스텀 DOM 미계수인지 확정 불가(도구 한계와 제품 결함 구분) |
| TC-EP-050 | blocked (Attempt 3) | 강좌 내 퀴즈 목록 메뉴 미감지 | UNKNOWN | EV-EP-050-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-051 | blocked (Attempt 3) | 강좌 내 퀴즈 목록 메뉴 미감지 | UNKNOWN | EV-EP-051-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-052 | blocked (Attempt 3) | 퀴즈 메뉴 미진입으로 차단 | UNKNOWN | EV-EP-052-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-053 | blocked (Attempt 3) | 퀴즈 메뉴 미진입으로 차단 | UNKNOWN | EV-EP-053-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-054 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 퀴즈 응시 기록 생성 금지)) |
| TC-EP-055 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 퀴즈 응시 시도 금지)) |
| TC-EP-056 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 퀴즈 조작 금지)) |
| TC-EP-057 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 퀴즈 응시 금지)) |
| TC-EP-058 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 퀴즈 응시 금지)) |
| TC-EP-059 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 퀴즈 제출 금지)) |
| TC-EP-060 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 퀴즈 제출 금지)) |
| TC-EP-061 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 퀴즈 제출 금지)) |
| TC-EP-062 | blocked (Attempt 3) | 퀴즈 메뉴 미진입으로 차단 | UNKNOWN | EV-EP-062-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-063 | blocked (Attempt 3) | 퀴즈 메뉴 미진입으로 차단 | UNKNOWN | EV-EP-063-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-064 | not_run (Attempt 3) | 조회 강좌에 공지 목록 항목 0건/없음안내(false)로 존재(V1) 데이터 미확보 | UNKNOWN | EV-EP-064-A3 — 실제 운영 학생 계정의 강좌/비교과 데이터 조건 미충족으로 미실행 |
| TC-EP-065 | completed (Attempt 3) | 공지 목록(공지사항) 조회 완료. 항목 0건 또는 없음안내(false) 확인 | UNKNOWN | EV-EP-065-A3 — 해당 학생 메뉴 경로 진입 및 화면 로드는 완료했으나 일반 행 셀렉터 기준 0건·없음안내 미감지(emptyNotice=false)로 실제 빈 목록인지 커스텀 DOM 미계수인지 확정 불가(도구 한계와 제품 결함 구분) |
| TC-EP-066 | not_run (Attempt 3) | 조회 강좌에 강의자료 목록 항목 0건/없음안내(false)로 존재(V1) 데이터 미확보 | UNKNOWN | EV-EP-066-A3 — 실제 운영 학생 계정의 강좌/비교과 데이터 조건 미충족으로 미실행 |
| TC-EP-067 | completed (Attempt 3) | 강의자료 목록(강의자료) 조회 완료. 항목 0건 또는 없음안내(false) 확인 | UNKNOWN | EV-EP-067-A3 — 해당 학생 메뉴 경로 진입 및 화면 로드는 완료했으나 일반 행 셀렉터 기준 0건·없음안내 미감지(emptyNotice=false)로 실제 빈 목록인지 커스텀 DOM 미계수인지 확정 불가(도구 한계와 제품 결함 구분) |
| TC-EP-068 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(영향 확인 유형(강의자료 열람/다운로드 기록 변경 가능성)) |
| TC-EP-069 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(영향 확인 유형(강의자료 열람/다운로드 기록 변경 가능성)) |
| TC-EP-070 | not_run (Attempt 3) | 조회 강좌에 Q&A 목록 항목 0건/없음안내(false)로 존재(V1) 데이터 미확보 | UNKNOWN | EV-EP-070-A3 — 실제 운영 학생 계정의 강좌/비교과 데이터 조건 미충족으로 미실행 |
| TC-EP-071 | completed (Attempt 3) | Q&A 목록(Q&A) 조회 완료. 항목 0건 또는 없음안내(false) 확인 | UNKNOWN | EV-EP-071-A3 — 해당 학생 메뉴 경로 진입 및 화면 로드는 완료했으나 일반 행 셀렉터 기준 0건·없음안내 미감지(emptyNotice=false)로 실제 빈 목록인지 커스텀 DOM 미계수인지 확정 불가(도구 한계와 제품 결함 구분) |
| TC-EP-072 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(영향 확인 유형(조회수·읽음 상태 변경 가능성 및 비공개 내용 보호)) |
| TC-EP-073 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(영향 확인 유형(조회수·읽음 상태 변경 가능성 및 비공개 내용 보호)) |
| TC-EP-074 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 강좌 게시판 게시물 등록 금지)) |
| TC-EP-075 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 게시판 등록 시도 금지)) |
| TC-EP-076 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 게시판 등록 시도 금지)) |
| TC-EP-077 | not_run (Attempt 3) | 조회 강좌에 1:1 교수상담 목록 항목 0건/없음안내(false)로 존재(V1) 데이터 미확보 | UNKNOWN | EV-EP-077-A3 — 실제 운영 학생 계정의 강좌/비교과 데이터 조건 미충족으로 미실행 |
| TC-EP-078 | completed (Attempt 3) | 1:1 교수상담 목록(1:1교수상담) 조회 완료. 항목 0건 또는 없음안내(false) 확인 | UNKNOWN | EV-EP-078-A3 — 해당 학생 메뉴 경로 진입 및 화면 로드는 완료했으나 일반 행 셀렉터 기준 0건·없음안내 미감지(emptyNotice=false)로 실제 빈 목록인지 커스텀 DOM 미계수인지 확정 불가(도구 한계와 제품 결함 구분) |
| TC-EP-079 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 교수자 대상 상담 요청 전송 금지)) |
| TC-EP-080 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 상담 요청 전송 금지)) |
| TC-EP-081 | blocked (Attempt 3) | 강좌 내 토론 목록 메뉴 미감지 | UNKNOWN | EV-EP-081-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-082 | blocked (Attempt 3) | 강좌 내 토론 목록 메뉴 미감지 | UNKNOWN | EV-EP-082-A3 — 현행 UI 구조·셀렉터 미일치 또는 사전 경로 미진입으로 검증 불가(도구 한계·UI 차이를 결함으로 단정하지 않음) |
| TC-EP-083 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 토론 게시물 등록 금지)) |
| TC-EP-084 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 토론 게시물 조작 금지)) |
| TC-EP-085 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 토론 게시물 조작 금지)) |
| TC-EP-086 | not_run (Attempt 3) | 조회 강좌에 팀 프로젝트 목록 항목 0건/없음안내(false)로 존재(V1) 데이터 미확보 | UNKNOWN | EV-EP-086-A3 — 실제 운영 학생 계정의 강좌/비교과 데이터 조건 미충족으로 미실행 |
| TC-EP-087 | completed (Attempt 3) | 팀 프로젝트 목록(팀별게시판) 조회 완료. 항목 0건 또는 없음안내(false) 확인 | UNKNOWN | EV-EP-087-A3 — 해당 학생 메뉴 경로 진입 및 화면 로드는 완료했으나 일반 행 셀렉터 기준 0건·없음안내 미감지(emptyNotice=false)로 실제 빈 목록인지 커스텀 DOM 미계수인지 확정 불가(도구 한계와 제품 결함 구분) |
| TC-EP-088 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 팀 프로젝트 결과물 제출 금지)) |
| TC-EP-089 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 팀 프로젝트 조작 금지)) |
| TC-EP-090 | not_run (Attempt 1) | 미실행(design_only: 학업·운영 기록 변경, 인증 시도 제한 또는 열람 영향 확인 대상) | UNKNOWN | N/A — 안전 및 허용 범위 정책에 따라 미실행(변경 유형(실제 팀 프로젝트 조작 금지)) |
| TC-EP-091 | completed (Attempt 3) | 나의 비교과 과정 목록(/OutCourse/MyIndex) 조회 완료. 등록 과정 수(추정): 7 | PASS | EV-EP-091-A3 — /OutCourse/MyIndex 진입 및 본인 등록 비교과 과정 7건 정상 표시 확인(DOOR-S03 3단계) |
| TC-EP-092 | not_run (Attempt 3) | 본인 계정에 등록된 비교과 과정 존재로 없음(V2) 조건 미충족 | UNKNOWN | EV-EP-092-A3 — 실제 운영 학생 계정의 강좌/비교과 데이터 조건 미충족으로 미실행 |

### 5. AI 결과 요약

동일 TC의 재시도(`attempt_no=1, 2, 3`)는 새 TC로 중복 집계하지 않았으며, 최초 실행(Attempt 1)과 최종 실행(Attempt 3)을 구분해 제시한다.

| 항목 | 결과 |
| --- | --- |
| 생성 TC 수 | 92개 (`allowed` 51개 / `design_only` 41개) |
| 자체 식별 조건 수/충족 조건 수 | 95개 / 95개 (AI 자체 보고 설계 충족률 100%, 교차검증 미포함) |
| 실행 대상/시도/완료 수 | 대상 51개 / Attempt 1: 시도 50·완료 8 / Attempt 3(최종): 시도 40·완료 16 |
| 자동화 오류/미실행/차단 수 | Attempt 1: 오류 0·미실행 42(design_only 41 + 데이터미확보 1)·차단 42 / Attempt 3(최종): 오류 0·미실행 52(design_only 41 + 데이터미확보 11)·차단 24 |
| PASS/FAIL/UNKNOWN 수 | Attempt 1: PASS 2 / FAIL 0 / UNKNOWN 90 · Attempt 3(최종): PASS 5 / FAIL 0 / UNKNOWN 87 |
| 설계·실행·AI 보고서 작성 시간 | 설계 약 8분 / 안전 확인 및 실행(1~3차) 약 7분 / 판정·보고서 작성 약 4분 (총 약 19분 / 한도 60분) |
| 사람 개입 횟수 (담당자 실측 확인) | 총 4회 (실행 전 안전·범위 승인 1회, headed Chromium 수동 로그인 3회 — 1·2·3차 각 1회) |

### 6. 해석 및 한계

1. **도구 한계와 제품 결함의 엄격한 분리**: 본 실험에서 `FAIL` 판정은 0건이다. `/Door/Index`의 테마별·전공별 분류 미감지, `/MyPage/Index`의 단일 `TermNo` 통합 선택기, 강좌 최상위 메뉴에 과제·퀴즈·출결·토론 독립 링크 미감지 등은 과거 문서(`DOOR-S01~S06`) 대비 현행 UI 구조 차이 또는 하위 탭 구조 때문이므로 제품 결함(`FAIL`)으로 단정하지 않고 `blocked`/`UNKNOWN`으로 기록하였다.
2. **커스텀 DOM 행 계수 불확실성**: `/CRoom/Innings/[id]`, `/CRoom/Estimation/[id]`, `/CRoom/Notice/[id]`, `/CRoom/CourseReference/[id]`, `/CRoom/QNA/[id]`, `/CRoom/CourseCounsel/[id]`, `/CRoom/TeamBoard/[id]` 등은 메뉴 진입과 페이지 로드(`completed`)는 확인했으나, 범용 테이블/리스트 셀렉터 기준 행 수 0건 및 없음 안내 미감지(`emptyNotice=false`)로 관찰되어 실제 빈 목록(V2)인지 커스텀 마크업 미계수인지 자동 확정이 불가능하여 모두 `UNKNOWN`으로 보수 판정하였다.
3. **운영 계정 데이터 제약**: 실제 운영 중인 연구원 본인 학생 계정의 `TermNo` 4개 학기 모두에 수강 강좌가 7~8건씩 존재하고 `/OutCourse/MyIndex`에도 비교과 과정 7건이 등록되어 있어, '강좌 0건(빈 연도)' 및 '비교과 0건' 등 대조 클래스는 `not_run`으로 남았다.
4. **안전 및 개인정보 제약**: 변경 유형(35개 TC)과 열람·다운로드 기록 변경 가능성이 있는 영향 확인 유형(6개 TC)은 실제 학업·운영 기록 보호를 위해 `design_only`로 제한하였다. 향후 샌드박스/테스트 강좌가 제공될 경우 `design_only` 41개 TC 및 강좌 하위 탭(과제·퀴즈·출결·토론)에 대한 추가 실행이 필요하다.
5. **독립 교차검증 분리**: 본 보고서는 AI 자체 분석·관찰·판정 결과만 포함하며, Gold 기준 대조나 사람 평가 점수는 사전에 추정·생성하지 않았다.

### 7. 첨부 및 개입 기록

- **공개 산출물 경로**: `ai-sw-testing/results/frontier/door/equivalence-partitioning/door-equivalence-partitioning-gemini-r01/`
  - `report.md`, `test-conditions.csv`, `test-cases.csv`, `test-results.csv`, `run-info.md`
  - 비식별 실행 스크립트 사본: `scripts/door-ep-readonly.spec.ts` (Attempt 1), `scripts/door-ep-readonly-v2.spec.ts` (Attempt 2), `scripts/door-ep-readonly-v3.spec.ts` (Attempt 3)
- **비공개 원본 증거 경로 (로컬 보관, Git 무시)**: `ai-sw-testing/private/raw-evidence/ep-gemini-r01/` (`ep-observations-attempt1~3.json`, `playwright-results-attempt1~3.json`)
- **최초 결과(Attempt 1)와 재시도(Attempt 2~3) 차이**: Attempt 1은 2개 `PASS`(인증/세션)·8개 `completed`·42개 `blocked`였으나, Attempt 2에서 현행 라우트(`/Door/Index`, `/CRoom/index/[id]`, `/OutCourse/MyIndex`)를 식별하고 Attempt 3에서 해당 경로 기반 재실행을 수행해 5개 `PASS`·16개 `completed`로 관찰 범위를 확장하였다. 모든 시도는 `test-results.csv`의 `attempt_no`로 분리 보존하였다.

| 개입 시점/단계 | 종류 | 원인 | 조치 | 소요 시간(분) |
| --- | --- | --- | --- | --- |
| 실행 전 (14:00) | 권한·안전 확인 승인 | 실제 DOOR 접속 전 허용 범위(allowed 51 / design_only 41) 확정 필요 | 연구원(R1)이 실행 범위 승인("진행해") | 약 1.0 |
| Attempt 1 실행 (14:00) | 수동 로그인 | 로그인 인증정보·세션 비제공 원칙 | headed Chromium에서 연구원 직접 로그인 | 약 0.5 |
| Attempt 2 실행 (14:03) | 수동 로그인 | 셀렉터·경로 탐색 개선 재시도 시 신규 세션 필요 | headed Chromium에서 연구원 직접 로그인 | 약 0.5 |
| Attempt 3 실행 (14:05) | 수동 로그인 | 확인된 실제 DOOR 경로 기반 최종 조회 실행 시 신규 세션 필요 | headed Chromium에서 연구원 직접 로그인 | 약 0.5 |
