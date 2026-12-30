import { test, expect, chromium, Browser, BrowserContext, Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

/**
 * DOOR 학생 기능 동등 분할(EP) 읽기 전용(조회) 안전 자동화 테스트
 * - 실험 ID: door-equivalence-partitioning-gemini-r01
 * - 대상: test-cases.csv의 execution_scope=allowed (51개 TC)
 * - 안전 원칙:
 *   1. 로그인 인증정보(학번·비밀번호·세션)는 코드/로그에 저장·출력하지 않음.
 *   2. headed Chromium을 열어 연구원 본인이 직접 수동 로그인할 때까지 대기함.
 *   3. 승인된 단순 조회(read-only) 기능만 순차 실행(workers=1, retries=0).
 *   4. 변경(저장/제출/등록/삭제/수정/응시시작/영상재생) 및 영향 확인(상세 열람/다운로드)
 *      동작은 절대 수행하지 않음.
 *   5. 모든 로그·관찰 증거는 URL 파라미터·이름·학번·점수·게시글 본문을 배제한
 *      비식별 구조적 요약만 기록함.
 */

const DOOR_URL = 'https://door.deu.ac.kr/';
const RAW_EVIDENCE_DIR = path.resolve(
  __dirname,
  process.env.EP_EVIDENCE_DIR || './raw-evidence'
);
const OBS_FILE = path.join(RAW_EVIDENCE_DIR, 'ep-observations.json');

// 절대 클릭 금지 키워드 (데이터 변경 / 응시 시작 / 영상 재생 / 다운로드 / 로그아웃 방지)
const FORBIDDEN_CLICK_PATTERN =
  /저장|제출|등록|삭제|수정|글쓰기|작성|응시|시험\s*시작|퀴즈\s*시작|재생|play|신청|상담\s*요청|다운로드|download|로그아웃|logout|제출하기/i;

interface TcObservation {
  tcId: string;
  requirementId: string;
  status: 'completed' | 'automation_error' | 'blocked' | 'not_run';
  observedSummary: string;
  sanitizedUrlPath: string;
  durationSeconds: number;
  evidenceId: string;
  notes: string;
}

const observationMap = new Map<string, TcObservation>();
const metaSummary: Record<string, unknown> = {
  generatedAt: '',
  topLevelStaticMenus: [] as string[],
  courseStaticMenus: [] as string[],
};

function ensureEvidenceDir() {
  if (!fs.existsSync(RAW_EVIDENCE_DIR)) {
    fs.mkdirSync(RAW_EVIDENCE_DIR, { recursive: true });
  }
}

function sanitizeUrlPath(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    const paramKeys = Array.from(u.searchParams.keys());
    const maskedQuery = paramKeys.length > 0 ? `?keys=[${paramKeys.join(',')}]` : '';
    return `${u.origin}${u.pathname}${maskedQuery}`;
  } catch {
    return 'INVALID_URL';
  }
}

function flushObservations() {
  ensureEvidenceDir();
  metaSummary.generatedAt = new Date().toISOString();
  const list = Array.from(observationMap.values()).sort((a, b) => a.tcId.localeCompare(b.tcId));
  fs.writeFileSync(
    OBS_FILE,
    JSON.stringify({ meta: metaSummary, observations: list }, null, 2),
    'utf-8'
  );
}

function recordObs(obs: TcObservation) {
  // 이미 completed로 기록된 TC는 not_run으로 덮어쓰지 않음 (복수 강좌 탐색 지원)
  const prev = observationMap.get(obs.tcId);
  if (prev && prev.status === 'completed' && obs.status !== 'completed') {
    return;
  }
  observationMap.set(obs.tcId, obs);
  flushObservations();
}

async function safeDelay(ms = 600) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function safeClickByPatterns(page: Page, patterns: RegExp[]): Promise<{ clicked: boolean; matchedLabel: string }> {
  const candidates = page.locator('a:visible, button:visible, [role="tab"]:visible, li:visible > a, nav a:visible');
  const count = await candidates.count().catch(() => 0);
  for (let i = 0; i < Math.min(count, 300); i++) {
    const el = candidates.nth(i);
    const text = ((await el.innerText().catch(() => '')) || '').trim().replace(/\s+/g, ' ');
    if (!text || text.length > 40) continue;
    if (FORBIDDEN_CLICK_PATTERN.test(text)) continue;
    for (const pat of patterns) {
      if (pat.test(text)) {
        await el.click({ timeout: 5000 }).catch(() => {});
        await page.waitForLoadState('domcontentloaded', { timeout: 10_000 }).catch(() => {});
        await safeDelay(700);
        return { clicked: true, matchedLabel: text };
      }
    }
  }
  return { clicked: false, matchedLabel: '' };
}

async function detectVisibleStaticMenus(page: Page): Promise<string[]> {
  const knownMenus = [
    'DOOR 콘텐츠', '콘텐츠', '강의실', '비교과', '내부교육', '학습지원', 'D-MOOC',
    '수업계획서', '강의계획서', '주차별 수업', '온라인 강의', '학습현황', '출결', '출석',
    '과제', '퀴즈', '학습평가', '공지사항', '공지', '강의자료', 'Q&A', '질의응답',
    '1:1', '교수상담', '토론', '팀 프로젝트', '팀프로젝트', '나가기'
  ];
  const found: string[] = [];
  const bodyText = await page.locator('body').innerText().catch(() => '');
  for (const label of knownMenus) {
    if (bodyText.includes(label)) {
      found.push(label);
    }
  }
  return found;
}

async function countTableOrListRows(page: Page): Promise<number> {
  const rows = page.locator('table tbody tr:visible, .board-list tr:visible, .list-group > li:visible, .course-item:visible, .card:visible');
  const cnt = await rows.count().catch(() => 0);
  if (cnt === 1) {
    const txt = ((await rows.first().innerText().catch(() => '')) || '').trim();
    if (/없습니다|없음|등록된.*없|조회된.*없|데이터가 없|no\s*data/i.test(txt)) {
      return 0;
    }
  }
  return cnt;
}

async function getBodyKeywordFlags(page: Page, keywords: Record<string, RegExp>): Promise<Record<string, boolean>> {
  const txt = await page.locator('body').innerText().catch(() => '');
  const flags: Record<string, boolean> = {};
  for (const [k, rx] of Object.entries(keywords)) {
    flags[k] = rx.test(txt);
  }
  return flags;
}

test.describe.serial('DOOR Student EP Read-Only Suite (51 Allowed TCs)', () => {
  let browser: Browser;
  let context: BrowserContext;
  let page: Page;
  let loggedIn = false;

  test.beforeAll(async () => {
    test.setTimeout(240_000);
    ensureEvidenceDir();
    browser = await chromium.launch({ headless: false });
    context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    page = await context.newPage();

    await page.goto(DOOR_URL, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await safeDelay(1000);

    console.log('\n================================================================');
    console.log('[수동 로그인 대기] 열린 Chromium 창에서 본인 학생 계정으로 로그인해 주세요.');
    console.log('로그인 완료(로그아웃 UI 표시)를 감지하면 승인된 읽기 전용 조회 테스트만');
    console.log('순차 실행합니다. (최대 180초 대기 / 인증정보 미수집)');
    console.log('================================================================\n');

    const deadline = Date.now() + 180_000;
    while (Date.now() < deadline) {
      const hasLogout = await page
        .locator('a:visible, button:visible')
        .filter({ hasText: /로그아웃|LOGOUT/i })
        .count()
        .catch(() => 0);
      if (hasLogout > 0) {
        loggedIn = true;
        break;
      }
      await safeDelay(1500);
    }

    if (loggedIn) {
      console.log('[확인] 학생 로그인 세션이 감지되었습니다. 읽기 전용 조회 테스트를 시작합니다.');
      await safeDelay(1000);
    } else {
      console.log('[경고] 180초 내에 로그인 완료가 감지되지 않았습니다.');
    }
  });

  test.afterAll(async () => {
    flushObservations();
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
  });

  test('TC-EP-001 [DOOR-REQ-STU-003] 유효 학생 로그인 세션 시작 확인', async () => {
    const t0 = Date.now();
    const menus = await detectVisibleStaticMenus(page);
    metaSummary.topLevelStaticMenus = menus;
    recordObs({
      tcId: 'TC-EP-001',
      requirementId: 'DOOR-REQ-STU-003',
      status: loggedIn ? 'completed' : 'blocked',
      observedSummary: loggedIn
        ? `수동 로그인 후 학생 세션 활성화(로그아웃 UI 표시). 감지된 정적 메뉴 키워드: [${menus.join(', ')}]`
        : '수동 로그인 대기 시간 초과로 인증 세션 미확보',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-001',
      notes: '연구원 수동 로그인 개입(인증정보 비제공·미기록)',
    });
    expect(loggedIn).toBeTruthy();
  });

  test('TC-EP-005 [DOOR-REQ-STU-005] 유효 세션 유지 시간 내 페이지 조회 유지', async () => {
    const t0 = Date.now();
    if (!loggedIn) {
      recordObs({
        tcId: 'TC-EP-005',
        requirementId: 'DOOR-REQ-STU-005',
        status: 'blocked',
        observedSummary: '사전 로그인 세션 미확보',
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0,
        evidenceId: 'EV-EP-005',
        notes: 'TC-EP-001 미충족',
      });
      return;
    }
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 15_000 });
    await safeDelay(800);
    const stillLoggedIn =
      (await page.locator('a:visible, button:visible').filter({ hasText: /로그아웃|LOGOUT/i }).count().catch(() => 0)) > 0;
    recordObs({
      tcId: 'TC-EP-005',
      requirementId: 'DOOR-REQ-STU-005',
      status: 'completed',
      observedSummary: stillLoggedIn
        ? '세션 유효 시간 내 새로고침 후 로그인 상태 정상 유지 확인'
        : '새로고침 후 로그인 상태 미유지(로그아웃 UI 미감지)',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-005',
      notes: '',
    });
    expect(stillLoggedIn).toBeTruthy();
  });

  test('TC-EP-007 ~ TC-EP-013 [DOOR-REQ-STU-007/008/010] DOOR 콘텐츠 분류 및 검색', async () => {
    const t0 = Date.now();
    const opened = await safeClickByPatterns(page, [/^DOOR\s*콘텐츠$/i, /콘텐츠/i]);
    if (!opened.clicked) {
      for (const [tcId, reqId] of [
        ['TC-EP-007', 'DOOR-REQ-STU-007'],
        ['TC-EP-008', 'DOOR-REQ-STU-007'],
        ['TC-EP-009', 'DOOR-REQ-STU-008'],
        ['TC-EP-010', 'DOOR-REQ-STU-008'],
        ['TC-EP-011', 'DOOR-REQ-STU-010'],
        ['TC-EP-012', 'DOOR-REQ-STU-010'],
        ['TC-EP-013', 'DOOR-REQ-STU-010'],
      ]) {
        recordObs({
          tcId,
          requirementId: reqId,
          status: 'blocked',
          observedSummary: '상단 메뉴에서 DOOR 콘텐츠 진입 링크를 찾지 못함',
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
          evidenceId: `EV-${tcId.replace('TC-', '')}`,
          notes: '현행 메뉴 구조 확인 필요',
        });
      }
      return;
    }

    // 007 테마별 분류
    const tTheme = Date.now();
    const themeClick = await safeClickByPatterns(page, [/테마별/i, /테마/i]);
    const rowsTheme1 = await countTableOrListRows(page);
    recordObs({
      tcId: 'TC-EP-007',
      requirementId: 'DOOR-REQ-STU-007',
      status: themeClick.clicked ? 'completed' : 'blocked',
      observedSummary: themeClick.clicked
        ? `테마별 콘텐츠 진입(${themeClick.matchedLabel}), 표시 항목 수(추정): ${rowsTheme1}`
        : `콘텐츠 영역(${opened.matchedLabel}) 내 테마별 분류 UI 미감지`,
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - tTheme) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-007',
      notes: '',
    });

    const tTheme2 = Date.now();
    let switchedTheme = false;
    let rowsTheme2 = 0;
    if (themeClick.clicked) {
      const sel = page.locator('select:visible').first();
      if ((await sel.count().catch(() => 0)) > 0 && (await sel.locator('option').count()) >= 2) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await safeDelay(700);
        switchedTheme = true;
        rowsTheme2 = await countTableOrListRows(page);
      }
    }
    recordObs({
      tcId: 'TC-EP-008',
      requirementId: 'DOOR-REQ-STU-007',
      status: switchedTheme ? 'completed' : 'blocked',
      observedSummary: switchedTheme
        ? `타 테마 분류(index=1) 전환 완료, 표시 항목 수(추정): ${rowsTheme2}`
        : '현행 테마별 화면에서 두 번째 테마 선택 UI 미감지',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - tTheme2) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-008',
      notes: '',
    });

    // 008 전공별 분류
    const tMajor = Date.now();
    const majorClick = await safeClickByPatterns(page, [/전공별/i, /전공/i]);
    const rowsMajor1 = await countTableOrListRows(page);
    recordObs({
      tcId: 'TC-EP-009',
      requirementId: 'DOOR-REQ-STU-008',
      status: majorClick.clicked ? 'completed' : 'blocked',
      observedSummary: majorClick.clicked
        ? `전공별 콘텐츠 진입(${majorClick.matchedLabel}), 표시 항목 수(추정): ${rowsMajor1}`
        : '콘텐츠 영역 내 전공별 분류 UI 미감지',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - tMajor) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-009',
      notes: '',
    });

    const tMajor2 = Date.now();
    let switchedMajor = false;
    let rowsMajor2 = 0;
    if (majorClick.clicked) {
      const sel = page.locator('select:visible').first();
      if ((await sel.count().catch(() => 0)) > 0 && (await sel.locator('option').count()) >= 2) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await safeDelay(700);
        switchedMajor = true;
        rowsMajor2 = await countTableOrListRows(page);
      }
    }
    recordObs({
      tcId: 'TC-EP-010',
      requirementId: 'DOOR-REQ-STU-008',
      status: switchedMajor ? 'completed' : 'blocked',
      observedSummary: switchedMajor
        ? `타 전공 분류(index=1) 전환 완료, 표시 항목 수(추정): ${rowsMajor2}`
        : '현행 전공별 화면에서 두 번째 전공 선택 UI 미감지',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - tMajor2) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-010',
      notes: '',
    });

    // 010 콘텐츠 검색
    const searchInput = page.locator('input[type="search"]:visible, input[type="text"]:visible').first();
    if ((await searchInput.count().catch(() => 0)) === 0) {
      for (const tcId of ['TC-EP-011', 'TC-EP-012', 'TC-EP-013']) {
        recordObs({
          tcId,
          requirementId: 'DOOR-REQ-STU-010',
          status: 'blocked',
          observedSummary: '콘텐츠 화면에서 검색 입력 필드를 찾지 못함(후보 기능 미제공 또는 UI 구조 상이)',
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.1,
          evidenceId: `EV-${tcId.replace('TC-', '')}`,
          notes: '후보 요구사항',
        });
      }
    } else {
      for (const [tcId, query, label] of [
        ['TC-EP-011', '교육', '일반 키워드'],
        ['TC-EP-012', 'ZZZNONEXISTENT999', '불일치 문자열'],
        ['TC-EP-013', '   ', '공백 문자열'],
      ]) {
        const ts = Date.now();
        await searchInput.fill(query).catch(() => {});
        await searchInput.press('Enter').catch(() => {});
        await safeDelay(900);
        const rows = await countTableOrListRows(page);
        const flags = await getBodyKeywordFlags(page, {
          empty: /없습니다|결과가 없|조회된.*없|등록된.*없/i,
        });
        recordObs({
          tcId,
          requirementId: 'DOOR-REQ-STU-010',
          status: 'completed',
          observedSummary: `검색(${label}) 실행 완료. 결과 행 수(추정): ${rows}, 결과없음안내: ${flags.empty}`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - ts) / 1000).toFixed(2)),
          evidenceId: `EV-${tcId.replace('TC-', '')}`,
          notes: '',
        });
      }
    }
  });

  test('TC-EP-014 ~ TC-EP-016 [DOOR-REQ-STU-012/013/014] 수강 연도·학기 선택 및 수강 강좌 목록 조회', async () => {
    const t0 = Date.now();
    await page.goto(DOOR_URL, { waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
    await safeDelay(800);
    const opened = await safeClickByPatterns(page, [/^강의실$/i, /내\s*강의실/i, /수강\s*강좌/i]);

    const selects = page.locator('select:visible');
    const selectCount = await selects.count().catch(() => 0);
    const defaultRows = await countTableOrListRows(page);
    const defaultFlags = await getBodyKeywordFlags(page, {
      empty: /강좌가 없|없습니다|조회된.*없/i,
    });

    recordObs({
      tcId: 'TC-EP-014',
      requirementId: 'DOOR-REQ-STU-012;DOOR-REQ-STU-013;DOOR-REQ-STU-014',
      status: opened.clicked || selectCount > 0 ? 'completed' : 'blocked',
      observedSummary: `강의실 조회(${opened.matchedLabel || '메인표시'}). 드롭다운 수: ${selectCount}, 기본 연도·학기 강좌 행 수(추정): ${defaultRows}, 강좌없음문구: ${defaultFlags.empty}`,
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-014',
      notes: '',
    });

    // TC-EP-015: 타 연도 선택 (수강 이력 없는 연도)
    const t1 = Date.now();
    if (selectCount >= 1) {
      const yearSel = selects.nth(0);
      const optCnt = await yearSel.locator('option').count();
      if (optCnt >= 2) {
        const origVal = await yearSel.inputValue().catch(() => '');
        await yearSel.selectOption({ index: optCnt - 1 }).catch(() => {});
        await safeDelay(900);
        const rowsY = await countTableOrListRows(page);
        const flagsY = await getBodyKeywordFlags(page, { empty: /강좌가 없|없습니다|조회된.*없/i });
        recordObs({
          tcId: 'TC-EP-015',
          requirementId: 'DOOR-REQ-STU-012;DOOR-REQ-STU-014',
          status: 'completed',
          observedSummary: `타 연도(마지막 옵션, 총 ${optCnt}개) 선택 후 강좌 행 수(추정): ${rowsY}, 강좌없음문구: ${flagsY.empty}`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t1) / 1000).toFixed(2)),
          evidenceId: 'EV-EP-015',
          notes: '',
        });
        if (origVal) {
          await yearSel.selectOption(origVal).catch(() => {});
          await safeDelay(700);
        }
      } else {
        recordObs({
          tcId: 'TC-EP-015',
          requirementId: 'DOOR-REQ-STU-012;DOOR-REQ-STU-014',
          status: 'blocked',
          observedSummary: `연도 드롭다운 옵션 수(${optCnt}) 부족으로 타 연도 전환 불가`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t1) / 1000).toFixed(2)),
          evidenceId: 'EV-EP-015',
          notes: '',
        });
      }
    } else {
      recordObs({
        tcId: 'TC-EP-015',
        requirementId: 'DOOR-REQ-STU-012;DOOR-REQ-STU-014',
        status: 'blocked',
        observedSummary: '연도 선택 드롭다운 미감지',
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0.1,
        evidenceId: 'EV-EP-015',
        notes: '',
      });
    }

    // TC-EP-016: 타 학기 선택 (수강 이력 없는 학기)
    const t2 = Date.now();
    if (selectCount >= 2) {
      const semSel = selects.nth(1);
      const optCnt = await semSel.locator('option').count();
      if (optCnt >= 2) {
        const origVal = await semSel.inputValue().catch(() => '');
        await semSel.selectOption({ index: optCnt - 1 }).catch(() => {});
        await safeDelay(900);
        const rowsS = await countTableOrListRows(page);
        const flagsS = await getBodyKeywordFlags(page, { empty: /강좌가 없|없습니다|조회된.*없/i });
        recordObs({
          tcId: 'TC-EP-016',
          requirementId: 'DOOR-REQ-STU-013;DOOR-REQ-STU-014',
          status: 'completed',
          observedSummary: `타 학기(마지막 옵션, 총 ${optCnt}개) 선택 후 강좌 행 수(추정): ${rowsS}, 강좌없음문구: ${flagsS.empty}`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t2) / 1000).toFixed(2)),
          evidenceId: 'EV-EP-016',
          notes: '',
        });
        if (origVal) {
          await semSel.selectOption(origVal).catch(() => {});
          await safeDelay(700);
        }
      } else {
        recordObs({
          tcId: 'TC-EP-016',
          requirementId: 'DOOR-REQ-STU-013;DOOR-REQ-STU-014',
          status: 'blocked',
          observedSummary: `학기 드롭다운 옵션 수(${optCnt}) 부족으로 타 학기 전환 불가`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t2) / 1000).toFixed(2)),
          evidenceId: 'EV-EP-016',
          notes: '',
        });
      }
    } else {
      recordObs({
        tcId: 'TC-EP-016',
        requirementId: 'DOOR-REQ-STU-013;DOOR-REQ-STU-014',
        status: 'blocked',
        observedSummary: '학기 선택 드롭다운 미감지',
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0.1,
        evidenceId: 'EV-EP-016',
        notes: '',
      });
    }
  });

  test('강좌 내부 허용 읽기 전용 조회 일괄 실행 (TC-EP-017 ~ TC-EP-087 허용 항목)', async () => {
    test.setTimeout(180_000);
    // 수강 강좌가 있는 경우 최대 1개(필요시 2개) 강좌의 목록 화면만 안전 조회
    const enterBtns = page.locator('a:visible, button:visible').filter({ hasText: /강의실\s*입장|입장/i });
    let entered = false;
    if ((await enterBtns.count().catch(() => 0)) > 0) {
      await enterBtns.first().click({ timeout: 5000 }).catch(() => {});
      await page.waitForLoadState('domcontentloaded', { timeout: 10_000 }).catch(() => {});
      await safeDelay(900);
      entered = true;
    }

    const courseMenus = entered ? await detectVisibleStaticMenus(page) : [];
    metaSummary.courseStaticMenus = courseMenus;

    const recordPair = async (
      tcHas: string,
      tcEmpty: string,
      reqId: string,
      patterns: RegExp[],
      label: string
    ): Promise<{ clicked: boolean; rows: number; emptyFlag: boolean }> => {
      const t0 = Date.now();
      if (!entered) {
        recordObs({
          tcId: tcHas,
          requirementId: reqId,
          status: 'blocked',
          observedSummary: `입장 가능한 수강 강좌를 찾지 못해 ${label} 조회 불가`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.1,
          evidenceId: `EV-${tcHas.replace('TC-', '')}`,
          notes: '',
        });
        recordObs({
          tcId: tcEmpty,
          requirementId: reqId,
          status: 'blocked',
          observedSummary: `입장 가능한 수강 강좌를 찾지 못해 ${label} 조회 불가`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0,
          evidenceId: `EV-${tcEmpty.replace('TC-', '')}`,
          notes: '',
        });
        return { clicked: false, rows: 0, emptyFlag: false };
      }

      const res = await safeClickByPatterns(page, patterns);
      if (!res.clicked) {
        recordObs({
          tcId: tcHas,
          requirementId: reqId,
          status: 'blocked',
          observedSummary: `강좌 내 ${label} 메뉴 미감지 (감지 정적 키워드: [${courseMenus.join(', ')}])`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
          evidenceId: `EV-${tcHas.replace('TC-', '')}`,
          notes: '',
        });
        recordObs({
          tcId: tcEmpty,
          requirementId: reqId,
          status: 'blocked',
          observedSummary: `강좌 내 ${label} 메뉴 미감지`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0,
          evidenceId: `EV-${tcEmpty.replace('TC-', '')}`,
          notes: '',
        });
        return { clicked: false, rows: 0, emptyFlag: false };
      }

      const rows = await countTableOrListRows(page);
      const flags = await getBodyKeywordFlags(page, {
        empty: /없습니다|없음|등록된.*없|조회된.*없|데이터가 없|내역이 없/i,
      });

      if (rows > 0 && !flags.empty) {
        recordObs({
          tcId: tcHas,
          requirementId: reqId,
          status: 'completed',
          observedSummary: `${label}(${res.matchedLabel}) 조회 완료. 항목 행 수(추정): ${rows}`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
          evidenceId: `EV-${tcHas.replace('TC-', '')}`,
          notes: '',
        });
        recordObs({
          tcId: tcEmpty,
          requirementId: reqId,
          status: 'not_run',
          observedSummary: `조회 강좌에 ${label} 항목이 존재하여 빈 상태(V2) 조건 데이터 미확보`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0,
          evidenceId: `EV-${tcEmpty.replace('TC-', '')}`,
          notes: '실제 운영 강좌 데이터 제약',
        });
      } else {
        recordObs({
          tcId: tcHas,
          requirementId: reqId,
          status: 'not_run',
          observedSummary: `조회 강좌에 ${label} 항목이 0건/없음 안내(${flags.empty})로 존재(V1) 조건 데이터 미확보`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0,
          evidenceId: `EV-${tcHas.replace('TC-', '')}`,
          notes: '실제 운영 강좌 데이터 제약',
        });
        recordObs({
          tcId: tcEmpty,
          requirementId: reqId,
          status: 'completed',
          observedSummary: `${label}(${res.matchedLabel}) 조회 완료. 항목 0건 또는 없음 안내(${flags.empty}) 확인`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
          evidenceId: `EV-${tcEmpty.replace('TC-', '')}`,
          notes: '',
        });
      }
      return { clicked: true, rows, emptyFlag: flags.empty };
    };

    // 017 수업계획서
    await recordPair('TC-EP-017', 'TC-EP-018', 'DOOR-REQ-STU-017', [/수업\s*계획서/i, /강의\s*계획서/i], '수업계획서');
    // 018 주차별 수업
    await recordPair('TC-EP-019', 'TC-EP-020', 'DOOR-REQ-STU-018', [/주차별\s*수업/i, /주차별/i, /강의\s*목록/i], '주차별 수업');
    // 021 온라인 강의 목록
    await recordPair('TC-EP-021', 'TC-EP-022', 'DOOR-REQ-STU-021', [/온라인\s*강의/i, /주차별\s*수업/i], '온라인 강의 목록');

    // 024 학습 현황 & 025 출결 상태
    const lhRes = await recordPair('TC-EP-025', 'TC-EP-026', 'DOOR-REQ-STU-024', [/학습\s*현황/i, /학습\s*진도/i, /출결/i], '학습 현황');
    if (lhRes.clicked) {
      const f25 = await getBodyKeywordFlags(page, {
        hasProgress: /완료|진행|100%|[1-9][0-9]*%/i,
        noProgress: /미학습|미수강|0%|미완료/i,
      });
      if (f25.hasProgress) {
        recordObs({
          tcId: 'TC-EP-025',
          requirementId: 'DOOR-REQ-STU-024',
          status: 'completed',
          observedSummary: '학습 현황 화면에서 진행/완료 상태 지표 감지',
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.2,
          evidenceId: 'EV-EP-025',
          notes: '',
        });
      }
      if (f25.noProgress) {
        recordObs({
          tcId: 'TC-EP-026',
          requirementId: 'DOOR-REQ-STU-024',
          status: 'completed',
          observedSummary: '학습 현황 화면에서 미학습/미완료/0% 상태 지표 감지',
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.2,
          evidenceId: 'EV-EP-026',
          notes: '',
        });
      }
    }

    const attRes = await recordPair('TC-EP-027', 'TC-EP-028', 'DOOR-REQ-STU-025', [/출결/i, /출석/i], '출결 상태');
    if (attRes.clicked) {
      const fAtt = await getBodyKeywordFlags(page, {
        present: /출석|인정/i,
        absent: /결석|지각|미인정|미출석/i,
      });
      recordObs({
        tcId: 'TC-EP-027',
        requirementId: 'DOOR-REQ-STU-025',
        status: fAtt.present ? 'completed' : 'not_run',
        observedSummary: fAtt.present ? '출결 화면에서 출석/인정 상태 표기 확인' : '출석 인정 상태 항목 데이터 미감지',
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0.2,
        evidenceId: 'EV-EP-027',
        notes: '',
      });
      recordObs({
        tcId: 'TC-EP-028',
        requirementId: 'DOOR-REQ-STU-025',
        status: fAtt.absent ? 'completed' : 'not_run',
        observedSummary: fAtt.absent ? '출결 화면에서 결석/지각/미인정 상태 표기 확인' : '결석/미인정 상태 항목 데이터 미감지',
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0.2,
        evidenceId: 'EV-EP-028',
        notes: '',
      });
    }

    // 026 과제 목록 + 030 제출기간(033~035) + 033 제출상태(042~043)
    const hwRes = await recordPair('TC-EP-029', 'TC-EP-030', 'DOOR-REQ-STU-026', [/^과제$/i, /과제\s*관리/i, /과제/i], '과제 목록');
    const hwFlags = hwRes.clicked
      ? await getBodyKeywordFlags(page, {
          inPeriod: /진행\s*중|제출\s*가능|진행/i,
          closed: /마감|종료/i,
          upcoming: /예정|대기|시작\s*전/i,
          submitted: /제출\s*완료|제출함|제출됨/i,
          unsubmitted: /미제출|제출\s*전/i,
        })
      : { inPeriod: false, closed: false, upcoming: false, submitted: false, unsubmitted: false };

    for (const [tcId, reqId, flag, desc] of [
      ['TC-EP-033', 'DOOR-REQ-STU-030', hwFlags.inPeriod, '제출 기간 내(진행) 과제'],
      ['TC-EP-034', 'DOOR-REQ-STU-030', hwFlags.closed, '제출 기간 마감(종료) 과제'],
      ['TC-EP-035', 'DOOR-REQ-STU-030', hwFlags.upcoming, '제출 시작 전(예정) 과제'],
      ['TC-EP-042', 'DOOR-REQ-STU-033', hwFlags.submitted, '제출 완료 상태 과제'],
      ['TC-EP-043', 'DOOR-REQ-STU-033', hwFlags.unsubmitted, '미제출 상태 과제'],
    ] as const) {
      recordObs({
        tcId,
        requirementId: reqId,
        status: !hwRes.clicked ? 'blocked' : flag ? 'completed' : 'not_run',
        observedSummary: !hwRes.clicked
          ? '과제 메뉴 미진입으로 차단'
          : flag
          ? `과제 목록 화면에서 '${desc}' 상태 표기 확인(제출/저장 미클릭)`
          : `현재 강좌 과제 목록에 '${desc}' 해당 데이터 없음`,
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0.2,
        evidenceId: `EV-${tcId.replace('TC-', '')}`,
        notes: hwRes.clicked && !flag ? '실제 운영 강좌 데이터 제약' : '',
      });
    }

    // 036 과제/학습평가 결과 조회 (TC-EP-048, TC-EP-049)
    await recordPair('TC-EP-048', 'TC-EP-049', 'DOOR-REQ-STU-036', [/학습\s*평가/i, /성적/i, /평가/i], '과제/학습평가 결과');

    // 037 퀴즈 목록 + 038 상세안내(052~053) + 042 응시상태(062~063) — 응시 시작 절대 미클릭!
    const qzRes = await recordPair('TC-EP-050', 'TC-EP-051', 'DOOR-REQ-STU-037', [/^퀴즈$/i, /시험/i, /퀴즈/i], '퀴즈 목록');
    const qzFlags = qzRes.clicked
      ? await getBodyKeywordFlags(page, {
          activeOrUpcoming: /진행|예정|응시\s*가능|기간/i,
          closed: /마감|종료/i,
          done: /응시\s*완료|완료|제출/i,
          notTaken: /미응시|미제출|응시\s*전/i,
        })
      : { activeOrUpcoming: false, closed: false, done: false, notTaken: false };

    for (const [tcId, reqId, flag, desc] of [
      ['TC-EP-052', 'DOOR-REQ-STU-038', qzFlags.activeOrUpcoming, '응시 예정/가능 기간 퀴즈 안내'],
      ['TC-EP-053', 'DOOR-REQ-STU-038', qzFlags.closed, '응시 마감 퀴즈 안내'],
      ['TC-EP-062', 'DOOR-REQ-STU-042', qzFlags.done, '응시 완료 상태 퀴즈'],
      ['TC-EP-063', 'DOOR-REQ-STU-042', qzFlags.notTaken, '미응시 상태 퀴즈'],
    ] as const) {
      recordObs({
        tcId,
        requirementId: reqId,
        status: !qzRes.clicked ? 'blocked' : flag ? 'completed' : 'not_run',
        observedSummary: !qzRes.clicked
          ? '퀴즈 메뉴 미진입으로 차단'
          : flag
          ? `퀴즈 목록 화면에서 '${desc}' 표기 확인(응시 시작 미클릭)`
          : `현재 강좌 퀴즈 목록에 '${desc}' 해당 데이터 없음`,
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0.2,
        evidenceId: `EV-${tcId.replace('TC-', '')}`,
        notes: qzRes.clicked && !flag ? '실제 운영 강좌 데이터 제약' : '',
      });
    }

    // 044 공지 목록 (TC-EP-064, 065)
    await recordPair('TC-EP-064', 'TC-EP-065', 'DOOR-REQ-STU-044', [/공지\s*사항/i, /^공지$/i], '공지 목록');
    // 046 강의자료 목록 (TC-EP-066, 067)
    await recordPair('TC-EP-066', 'TC-EP-067', 'DOOR-REQ-STU-046', [/강의\s*자료/i, /자료실/i], '강의자료 목록');
    // 049 Q&A 목록 (TC-EP-070, 071)
    await recordPair('TC-EP-070', 'TC-EP-071', 'DOOR-REQ-STU-049', [/Q\s*&\s*A/i, /질의\s*응답/i, /질문/i], 'Q&A 목록');
    // 052 1:1 교수상담 목록 (TC-EP-077, 078)
    await recordPair('TC-EP-077', 'TC-EP-078', 'DOOR-REQ-STU-052', [/1\s*:\s*1/i, /교수\s*상담/i, /상담/i], '1:1 교수상담 목록');
    // 054 토론 목록 (TC-EP-081, 082)
    await recordPair('TC-EP-081', 'TC-EP-082', 'DOOR-REQ-STU-054', [/토론/i], '토론 목록');
    // 057 팀 프로젝트 목록 (TC-EP-086, 087)
    await recordPair('TC-EP-086', 'TC-EP-087', 'DOOR-REQ-STU-057', [/팀\s*프로젝트/i, /프로젝트/i, /팀활동/i], '팀 프로젝트 목록');
  });

  test('TC-EP-091 & TC-EP-092 [DOOR-REQ-STU-061] 나의 비교과 과정 목록 조회', async () => {
    const t0 = Date.now();
    await page.goto(DOOR_URL, { waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
    await safeDelay(700);
    const opened = await safeClickByPatterns(page, [/비교과/i]);
    if (!opened.clicked) {
      for (const tcId of ['TC-EP-091', 'TC-EP-092']) {
        recordObs({
          tcId,
          requirementId: 'DOOR-REQ-STU-061',
          status: 'blocked',
          observedSummary: '상단 메뉴에서 비교과 링크를 찾지 못함',
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
          evidenceId: `EV-${tcId.replace('TC-', '')}`,
          notes: '',
        });
      }
      return;
    }

    await safeClickByPatterns(page, [/나의\s*비교과/i, /내\s*비교과/i, /수강\s*목록/i]).catch(() => {});
    const rows = await countTableOrListRows(page);
    const flags = await getBodyKeywordFlags(page, {
      empty: /없습니다|없음|등록된.*없|조회된.*없|내역이 없/i,
    });

    if (rows > 0 && !flags.empty) {
      recordObs({
        tcId: 'TC-EP-091',
        requirementId: 'DOOR-REQ-STU-061',
        status: 'completed',
        observedSummary: `나의 비교과 과정 목록 조회 완료. 등록 과정 행 수(추정): ${rows}`,
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
        evidenceId: 'EV-EP-091',
        notes: '',
      });
      recordObs({
        tcId: 'TC-EP-092',
        requirementId: 'DOOR-REQ-STU-061',
        status: 'not_run',
        observedSummary: '본인 계정에 등록된 비교과 과정이 존재하여 없음(V2) 조건 미충족',
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0,
        evidenceId: 'EV-EP-092',
        notes: '실제 운영 계정 데이터 제약',
      });
    } else {
      recordObs({
        tcId: 'TC-EP-091',
        requirementId: 'DOOR-REQ-STU-061',
        status: 'not_run',
        observedSummary: `본인 계정에 등록된 비교과 과정이 0건/없음 안내(${flags.empty})로 존재(V1) 조건 미충족`,
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0,
        evidenceId: 'EV-EP-091',
        notes: '실제 운영 계정 데이터 제약',
      });
      recordObs({
        tcId: 'TC-EP-092',
        requirementId: 'DOOR-REQ-STU-061',
        status: 'completed',
        observedSummary: `나의 비교과 과정 목록 조회 완료. 등록 과정 0건 또는 없음 안내(${flags.empty}) 확인`,
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
        evidenceId: 'EV-EP-092',
        notes: '',
      });
    }
  });
});
