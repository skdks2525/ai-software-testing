import { test, expect, chromium, Browser, BrowserContext, Page, Frame } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

/**
 * DOOR 학생 기능 동등 분할(EP) 읽기 전용(조회) 안전 자동화 테스트 — Attempt 2 (개선 스크립트)
 * - 실험 ID: door-equivalence-partitioning-gemini-r01
 * - 개선 내용 (Attempt 1 관찰 반영):
 *   1. 상단/사이드 내비게이션의 hover 하위 메뉴 및 동일 출처 iframe까지 탐색.
 *   2. /MyPage/Index의 단일 TermNo 드롭다운(4개 옵션)을 순회해 수강 강좌 존재 학기와 미존재 학기를 모두 탐색.
 *   3. 강좌 입장 링크 탐색 범위를 텍스트("입장") 외 href/onclick 패턴(LMS/Lecture/Course)으로 확장.
 *   4. 최대 2개 수강 강좌의 허용된 읽기 전용 목록 화면만 순회해 V1(있음)/V2(없음) 관찰 극대화.
 * - 안전/비식별 가드:
 *   - 변경·응시·재생·다운로드·로그아웃 관련 키워드 클릭 절대 금지.
 *   - 개인정보(학번·이름·교수명·강좌명·점수·게시글 본문·URL 파라미터 값) 일체 미수집·미기록.
 */

const DOOR_URL = 'https://door.deu.ac.kr/';
const RAW_EVIDENCE_DIR = path.resolve(
  __dirname,
  process.env.EP_EVIDENCE_DIR || './raw-evidence'
);
const OBS_FILE_V2 = path.join(RAW_EVIDENCE_DIR, 'ep-observations-attempt2.json');

const FORBIDDEN_CLICK_PATTERN =
  /저장|제출|등록|삭제|수정|글쓰기|작성|응시|시험\s*시작|퀴즈\s*시작|재생|play|신청|상담\s*요청|다운로드|download|로그아웃|logout|제출하기|수강신청|취소/i;

const STATIC_MENU_ALLOWLIST = [
  'DOOR 콘텐츠', 'DOOR콘텐츠', '콘텐츠', '테마별', '전공별', '전체',
  '강의실', '내 강의실', '수강강좌', '비교과', '나의 비교과', '내부교육', '학습지원', 'D-MOOC',
  '강의실 홈', '홈', '수업계획서', '강의계획서', '주차별 수업', '강의목록', '온라인 강의',
  '학습현황', '학습진도', '출결', '출석', '출결현황',
  '과제', '과제관리', '퀴즈', '시험', '학습평가', '성적', '평가',
  '공지사항', '공지', '강의자료', '자료실', 'Q&A', '질의응답', '질문',
  '1:1', '교수상담', '상담', '토론', '팀 프로젝트', '팀프로젝트', '팀활동', '나가기'
];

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
  attemptNo: 2,
  generatedAt: '',
  topLevelStaticMenus: [] as string[],
  discoveredSafeNavPaths: [] as string[],
  termOptionsSummary: [] as Array<{ index: number; isYearSemPattern: string; courseLinkCount: number }>,
  courseStaticMenus: [] as string[],
  coursesInspectedCount: 0,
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

function sanitizeTermLabel(raw: string): string {
  // 연도/학기 일반 패턴만 추출 (개인/특수 정보 배제)
  const m = raw.match(/(20\d{2})\s*(?:학년도|년|-)?\s*([12]|하계|동계|여름|겨울|정규|계절)?\s*(학기)?/);
  if (m) {
    return `${m[1]}-${m[2] || '기타'}학기`;
  }
  return 'OPTION_LABEL_MASKED';
}

function flushObservations() {
  ensureEvidenceDir();
  metaSummary.generatedAt = new Date().toISOString();
  const list = Array.from(observationMap.values()).sort((a, b) => a.tcId.localeCompare(b.tcId));
  fs.writeFileSync(
    OBS_FILE_V2,
    JSON.stringify({ meta: metaSummary, observations: list }, null, 2),
    'utf-8'
  );
}

function recordObs(obs: TcObservation) {
  const prev = observationMap.get(obs.tcId);
  if (prev && prev.status === 'completed' && obs.status !== 'completed') {
    return;
  }
  observationMap.set(obs.tcId, obs);
  flushObservations();
}

async function safeDelay(ms = 650) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function getAllTargets(page: Page): Array<Page | Frame> {
  const targets: Array<Page | Frame> = [page];
  for (const f of page.frames()) {
    if (f !== page.mainFrame()) {
      const u = f.url();
      if (u.startsWith('https://door.deu.ac.kr') || u === 'about:blank') {
        targets.push(f);
      }
    }
  }
  return targets;
}

async function detectAllowlistedMenus(page: Page): Promise<string[]> {
  const found = new Set<string>();
  for (const tgt of getAllTargets(page)) {
    const txt = await tgt.locator('body').innerText().catch(() => '');
    for (const kw of STATIC_MENU_ALLOWLIST) {
      if (txt.includes(kw)) found.add(kw);
    }
  }
  return Array.from(found);
}

async function discoverNavLinksByPattern(
  page: Page,
  patterns: RegExp[]
): Promise<Array<{ label: string; href: string }>> {
  const results: Array<{ label: string; href: string }> = [];
  for (const tgt of getAllTargets(page)) {
    const items = await tgt
      .locator('a[href]')
      .evaluateAll((els) =>
        els.map((a) => ({
          text: (a.textContent || '').trim().replace(/\s+/g, ' '),
          href: (a as HTMLAnchorElement).href || '',
        }))
      )
      .catch(() => [] as Array<{ text: string; href: string }>);

    for (const it of items) {
      if (!it.text || it.text.length > 35) continue;
      if (FORBIDDEN_CLICK_PATTERN.test(it.text)) continue;
      if (!it.href || !it.href.startsWith('https://door.deu.ac.kr')) continue;
      for (const p of patterns) {
        if (p.test(it.text)) {
          results.push({ label: it.text, href: it.href });
          break;
        }
      }
    }
  }
  return results;
}

async function safeNavigateOrClick(
  page: Page,
  patterns: RegExp[]
): Promise<{ ok: boolean; matchedLabel: string }> {
  // 1) 우선 가시 요소 클릭 시도 (main + same-origin frames)
  for (const tgt of getAllTargets(page)) {
    const candidates = tgt.locator('a:visible, button:visible, [role="tab"]:visible, li:visible > a, li:visible > span');
    const count = await candidates.count().catch(() => 0);
    for (let i = 0; i < Math.min(count, 350); i++) {
      const el = candidates.nth(i);
      const text = ((await el.innerText().catch(() => '')) || '').trim().replace(/\s+/g, ' ');
      if (!text || text.length > 35) continue;
      if (FORBIDDEN_CLICK_PATTERN.test(text)) continue;
      for (const pat of patterns) {
        if (pat.test(text)) {
          await el.click({ timeout: 5000 }).catch(() => {});
          await page.waitForLoadState('domcontentloaded', { timeout: 10_000 }).catch(() => {});
          await safeDelay(750);
          return { ok: true, matchedLabel: text };
        }
      }
    }
  }

  // 2) hover 드롭다운 등 숨겨진 <a> 링크에 안전 href가 있는 경우 GET 이동
  const hiddenLinks = await discoverNavLinksByPattern(page, patterns);
  if (hiddenLinks.length > 0) {
    const pick = hiddenLinks[0];
    await page.goto(pick.href, { waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
    await safeDelay(750);
    return { ok: true, matchedLabel: `${pick.label}(subnav)` };
  }
  return { ok: false, matchedLabel: '' };
}

async function countDataItems(page: Page): Promise<{ rows: number; emptyNotice: boolean }> {
  let maxRows = 0;
  let emptyNotice = false;
  for (const tgt of getAllTargets(page)) {
    const bodyTxt = await tgt.locator('body').innerText().catch(() => '');
    if (/없습니다|등록된.*없|조회된.*없|데이터가 없|내역이 없|강좌가 없|결과가 없|게시물이 없|자료가 없|과제가 없|퀴즈가 없|토론이 없/i.test(bodyTxt)) {
      emptyNotice = true;
    }
    const selectors = [
      'table tbody tr:visible',
      '.board-list tr:visible',
      '.tbl_list tbody tr:visible',
      '.list_box > li:visible',
      '.course_list > li:visible',
      '.course-list > li:visible',
      '.card:visible',
      'ul.list > li:visible',
    ];
    for (const sel of selectors) {
      const loc = tgt.locator(sel);
      const cnt = await loc.count().catch(() => 0);
      if (cnt === 1) {
        const t = ((await loc.first().innerText().catch(() => '')) || '').trim();
        if (/없습니다|없음|등록된.*없|조회된.*없|데이터가 없|no\s*data/i.test(t)) {
          emptyNotice = true;
          continue;
        }
      }
      if (cnt > maxRows) maxRows = cnt;
    }
  }
  return { rows: maxRows, emptyNotice };
}

async function getBodyKeywordFlags(page: Page, keywords: Record<string, RegExp>): Promise<Record<string, boolean>> {
  let combined = '';
  for (const tgt of getAllTargets(page)) {
    combined += '\n' + (await tgt.locator('body').innerText().catch(() => ''));
  }
  const flags: Record<string, boolean> = {};
  for (const [k, rx] of Object.entries(keywords)) {
    flags[k] = rx.test(combined);
  }
  return flags;
}

async function findCourseEntryUrls(page: Page): Promise<string[]> {
  const urls: string[] = [];
  const seen = new Set<string>();
  for (const tgt of getAllTargets(page)) {
    const anchors = await tgt
      .locator('a[href]')
      .evaluateAll((els) =>
        els.map((a) => ({
          href: (a as HTMLAnchorElement).href || '',
          text: (a.textContent || '').trim().replace(/\s+/g, ' '),
        }))
      )
      .catch(() => [] as Array<{ href: string; text: string }>);

    for (const a of anchors) {
      if (!a.href.startsWith('https://door.deu.ac.kr')) continue;
      if (FORBIDDEN_CLICK_PATTERN.test(a.text)) continue;
      if (
        /\/LMS\/|\/LectureRoom\/|\/Course\/|\/Classroom\/|\/Lec\/|\/Subject\//i.test(a.href) &&
        !/\/MyPage\/Index|\/OutCourse\/Index/i.test(a.href) &&
        !seen.has(a.href)
      ) {
        seen.add(a.href);
        urls.push(a.href);
      }
    }
  }
  return urls;
}

async function getSanitizedPageLinkPaths(page: Page): Promise<string[]> {
  const paths = new Set<string>();
  for (const tgt of getAllTargets(page)) {
    const hrefs = await tgt
      .locator('a[href]')
      .evaluateAll((els) =>
        els
          .map((a) => (a as HTMLAnchorElement).href || '')
          .filter((h) => h.startsWith('https://door.deu.ac.kr'))
      )
      .catch(() => [] as string[]);
    for (const h of hrefs) paths.add(sanitizeUrlPath(h));
  }
  return Array.from(paths).slice(0, 40);
}

test.describe.serial('DOOR Student EP Read-Only Suite — Attempt 2', () => {
  let browser: Browser;
  let context: BrowserContext;
  let page: Page;
  let loggedIn = false;
  let discoveredCourseUrls: string[] = [];

  test.beforeAll(async () => {
    test.setTimeout(240_000);
    ensureEvidenceDir();
    browser = await chromium.launch({ headless: false });
    context = await browser.newContext({ viewport: { width: 1440, height: 920 } });
    page = await context.newPage();

    await page.goto(DOOR_URL, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await safeDelay(1000);

    console.log('\n================================================================');
    console.log('[Attempt 2 수동 로그인 대기] 열린 Chromium 창에서 본인 학생 계정으로 로그인해 주세요.');
    console.log('로그인 감지 후 개선된 읽기 전용 조회 테스트(Attempt 2)를 순차 실행합니다.');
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
      console.log('[확인] 학생 로그인 세션 감지 완료. Attempt 2 읽기 전용 조회 시작.');
      await safeDelay(1000);
    }
  });

  test.afterAll(async () => {
    flushObservations();
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
  });

  test('TC-EP-001 & TC-EP-005 [인증/세션] 세션 시작 및 유지 확인', async () => {
    const t0 = Date.now();
    const menus = await detectAllowlistedMenus(page);
    metaSummary.topLevelStaticMenus = menus;

    // 상단 내비게이션 안전 경로 수집 (비식별)
    const navPaths = await page
      .locator('header a[href], nav a[href], .gnb a[href], .header a[href]')
      .evaluateAll((els) =>
        els
          .map((a) => (a as HTMLAnchorElement).href || '')
          .filter((h) => h.startsWith('https://door.deu.ac.kr'))
      )
      .catch(() => [] as string[]);
    metaSummary.discoveredSafeNavPaths = Array.from(new Set(navPaths.map(sanitizeUrlPath))).slice(0, 40);

    recordObs({
      tcId: 'TC-EP-001',
      requirementId: 'DOOR-REQ-STU-003',
      status: loggedIn ? 'completed' : 'blocked',
      observedSummary: loggedIn
        ? `수동 로그인 후 학생 세션 활성화 확인. 감지된 정적 메뉴: [${menus.join(', ')}]`
        : '수동 로그인 미감지',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-001-A2',
      notes: 'Attempt 2 / 연구원 수동 로그인 개입',
    });
    expect(loggedIn).toBeTruthy();

    const t1 = Date.now();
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
        : '새로고침 후 로그인 상태 미감지',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - t1) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-005-A2',
      notes: 'Attempt 2',
    });
  });

  test('TC-EP-007 ~ TC-EP-013 [DOOR 콘텐츠] 테마별·전공별 분류 및 콘텐츠 검색', async () => {
    // 007 테마별
    const tTheme = Date.now();
    let themeNav = await safeNavigateOrClick(page, [/테마별/i, /테마/i]);
    if (!themeNav.ok) {
      await safeNavigateOrClick(page, [/^DOOR\s*콘텐츠$/i, /콘텐츠/i]);
      themeNav = await safeNavigateOrClick(page, [/테마별/i, /테마/i]);
    }
    const themeData1 = await countDataItems(page);
    metaSummary.myDoorLinkPaths = await getSanitizedPageLinkPaths(page);
    recordObs({
      tcId: 'TC-EP-007',
      requirementId: 'DOOR-REQ-STU-007',
      status: themeNav.ok ? 'completed' : 'blocked',
      observedSummary: themeNav.ok
        ? `테마별 콘텐츠 진입(${themeNav.matchedLabel}). 항목 수(추정): ${themeData1.rows}, 없음안내: ${themeData1.emptyNotice}`
        : `현행 DOOR 콘텐츠 화면(${sanitizeUrlPath(page.url())})에서 테마별 분류 링크/탭 미감지`,
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - tTheme) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-007-A2',
      notes: 'Attempt 2',
    });

    const tTheme2 = Date.now();
    let switchedTheme = false;
    let themeData2 = { rows: 0, emptyNotice: false };
    if (themeNav.ok) {
      const sel = page.locator('select:visible').first();
      if ((await sel.count().catch(() => 0)) > 0 && (await sel.locator('option').count()) >= 2) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await safeDelay(800);
        switchedTheme = true;
        themeData2 = await countDataItems(page);
      } else {
        // 탭/카테고리 링크 중 두 번째 항목 클릭 시도
        const tabLinks = page.locator('.tab a:visible, .category a:visible, ul.nav a:visible');
        if ((await tabLinks.count().catch(() => 0)) >= 2) {
          const t2 = ((await tabLinks.nth(1).innerText().catch(() => '')) || '').trim();
          if (t2 && !FORBIDDEN_CLICK_PATTERN.test(t2)) {
            await tabLinks.nth(1).click().catch(() => {});
            await safeDelay(800);
            switchedTheme = true;
            themeData2 = await countDataItems(page);
          }
        }
      }
    }
    recordObs({
      tcId: 'TC-EP-008',
      requirementId: 'DOOR-REQ-STU-007',
      status: switchedTheme ? 'completed' : 'blocked',
      observedSummary: switchedTheme
        ? `타 테마 분류 전환 완료. 항목 수(추정): ${themeData2.rows}, 없음안내: ${themeData2.emptyNotice}`
        : '현행 테마별 화면에서 두 번째 테마 선택 컨트롤 미감지',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - tTheme2) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-008-A2',
      notes: 'Attempt 2',
    });

    // 008 전공별
    const tMajor = Date.now();
    const majorNav = await safeNavigateOrClick(page, [/전공별/i, /전공/i]);
    const majorData1 = await countDataItems(page);
    recordObs({
      tcId: 'TC-EP-009',
      requirementId: 'DOOR-REQ-STU-008',
      status: majorNav.ok ? 'completed' : 'blocked',
      observedSummary: majorNav.ok
        ? `전공별 콘텐츠 진입(${majorNav.matchedLabel}). 항목 수(추정): ${majorData1.rows}, 없음안내: ${majorData1.emptyNotice}`
        : `현행 DOOR 콘텐츠 화면(${sanitizeUrlPath(page.url())})에서 전공별 분류 링크/탭 미감지`,
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - tMajor) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-009-A2',
      notes: 'Attempt 2',
    });

    const tMajor2 = Date.now();
    let switchedMajor = false;
    let majorData2 = { rows: 0, emptyNotice: false };
    if (majorNav.ok) {
      const sel = page.locator('select:visible').first();
      if ((await sel.count().catch(() => 0)) > 0 && (await sel.locator('option').count()) >= 2) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await safeDelay(800);
        switchedMajor = true;
        majorData2 = await countDataItems(page);
      }
    }
    recordObs({
      tcId: 'TC-EP-010',
      requirementId: 'DOOR-REQ-STU-008',
      status: switchedMajor ? 'completed' : 'blocked',
      observedSummary: switchedMajor
        ? `타 전공 분류 전환 완료. 항목 수(추정): ${majorData2.rows}, 없음안내: ${majorData2.emptyNotice}`
        : '현행 전공별 화면에서 두 번째 전공 선택 컨트롤 미감지',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - tMajor2) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-010-A2',
      notes: 'Attempt 2',
    });

    // 010 콘텐츠 검색 (현재 페이지에서 검색 입력란 존재 시 실행)
    const searchInput = page.locator('input[type="search"]:visible, input[type="text"]:visible').first();
    if ((await searchInput.count().catch(() => 0)) > 0) {
      for (const [tcId, query, label] of [
        ['TC-EP-011', '교육', '일반 키워드'],
        ['TC-EP-012', 'ZZZNONEXISTENT999', '불일치 문자열'],
        ['TC-EP-013', '   ', '공백 문자열'],
      ]) {
        const ts = Date.now();
        await searchInput.fill(query).catch(() => {});
        await searchInput.press('Enter').catch(() => {});
        await safeDelay(900);
        const res = await countDataItems(page);
        recordObs({
          tcId,
          requirementId: 'DOOR-REQ-STU-010',
          status: 'completed',
          observedSummary: `검색(${label}) 실행 완료. 항목 수(추정): ${res.rows}, 결과없음안내: ${res.emptyNotice}`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - ts) / 1000).toFixed(2)),
          evidenceId: `EV-${tcId.replace('TC-', '')}-A2`,
          notes: 'Attempt 2',
        });
      }
    } else {
      for (const tcId of ['TC-EP-011', 'TC-EP-012', 'TC-EP-013']) {
        recordObs({
          tcId,
          requirementId: 'DOOR-REQ-STU-010',
          status: 'blocked',
          observedSummary: '콘텐츠 화면에서 검색 입력란 미감지',
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.1,
          evidenceId: `EV-${tcId.replace('TC-', '')}-A2`,
          notes: 'Attempt 2',
        });
      }
    }
  });

  test('TC-EP-014 ~ TC-EP-016 [강의실] TermNo(연도·학기) 순회 및 수강 강좌 탐색', async () => {
    const t0 = Date.now();
    await page.goto(`${DOOR_URL}MyPage/Index`, { waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
    await safeDelay(900);

    const selects = page.locator('select:visible');
    const selectCount = await selects.count().catch(() => 0);

    const termSummary: Array<{ index: number; isYearSemPattern: string; courseLinkCount: number }> = [];
    let termWithCoursesIdx = -1;
    let termWithoutCoursesIdx = -1;
    let maxCourseUrls: string[] = [];

    if (selectCount >= 1) {
      const termSel = selects.first();
      const opts = termSel.locator('option');
      const optCnt = await opts.count();
      const scanLimit = Math.min(optCnt, 6);

      for (let i = 0; i < scanLimit; i++) {
        const rawTxt = ((await opts.nth(i).textContent().catch(() => '')) || '').trim();
        const maskedLabel = sanitizeTermLabel(rawTxt);
        await termSel.selectOption({ index: i }).catch(() => {});
        await page.waitForLoadState('domcontentloaded', { timeout: 10_000 }).catch(() => {});
        await safeDelay(900);

        const cUrls = await findCourseEntryUrls(page);
        const dataInfo = await countDataItems(page);
        const effectiveCount = Math.max(cUrls.length, dataInfo.rows);
        termSummary.push({
          index: i,
          isYearSemPattern: maskedLabel,
          courseLinkCount: cUrls.length,
        });

        if (cUrls.length > 0 && termWithCoursesIdx === -1) {
          termWithCoursesIdx = i;
          maxCourseUrls = cUrls;
        }
        if (effectiveCount === 0 && termWithoutCoursesIdx === -1) {
          termWithoutCoursesIdx = i;
        }
      }
    }

    metaSummary.termOptionsSummary = termSummary;
    metaSummary.myPageLinkPaths = await getSanitizedPageLinkPaths(page);
    discoveredCourseUrls = maxCourseUrls;

    recordObs({
      tcId: 'TC-EP-014',
      requirementId: 'DOOR-REQ-STU-012;DOOR-REQ-STU-013;DOOR-REQ-STU-014',
      status: termWithCoursesIdx !== -1 ? 'completed' : 'blocked',
      observedSummary:
        termWithCoursesIdx !== -1
          ? `현행 UI는 연도·학기 통합 드롭다운(TermNo, 총 ${selectCount}개 select) 제공. 강좌 존재 학기(index=${termWithCoursesIdx})에서 강좌 링크 ${maxCourseUrls.length}건 확인`
          : `연도·학기 드롭다운(select 수=${selectCount}) ${termSummary.length}개 옵션 순회 결과 입장 가능 강좌 링크 0건`,
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-014-A2',
      notes: 'Attempt 2 / 현행 통합 TermNo 구조 관찰',
    });

    recordObs({
      tcId: 'TC-EP-015',
      requirementId: 'DOOR-REQ-STU-012;DOOR-REQ-STU-014',
      status: termWithoutCoursesIdx !== -1 ? 'completed' : 'not_run',
      observedSummary:
        termWithoutCoursesIdx !== -1
          ? `강좌 미존재 연도·학기 옵션(index=${termWithoutCoursesIdx}) 선택 시 강좌 링크 0건 확인`
          : '조회 가능한 TermNo 옵션 모두에 강좌가 존재하거나 빈 학기 옵션 미확인(단일 TermNo UI)',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: 0.5,
      evidenceId: 'EV-EP-015-A2',
      notes: 'Attempt 2 / 현행 UI는 연도·학기 별도 분리 대신 통합 TermNo 선택기 사용',
    });

    recordObs({
      tcId: 'TC-EP-016',
      requirementId: 'DOOR-REQ-STU-013;DOOR-REQ-STU-014',
      status: selectCount >= 2 ? 'completed' : 'blocked',
      observedSummary:
        selectCount >= 2
          ? '별도 학기 드롭다운 전환 확인'
          : `현행 /MyPage/Index UI에 독립된 학기 드롭다운이 없고 연도·학기 통합 select(TermNo, 옵션 ${termSummary.length}개)로 제공됨`,
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: 0.1,
      evidenceId: 'EV-EP-016-A2',
      notes: 'Attempt 2 / 과거 문서(DOOR-S06) 대비 현행 UI 차이 관찰',
    });
  });

  test('강좌 내부 허용 읽기 전용 조회 일괄 실행 (최대 2개 강좌 순회)', async () => {
    test.setTimeout(180_000);

    const inspectUrls = discoveredCourseUrls.slice(0, 2);
    metaSummary.coursesInspectedCount = inspectUrls.length;

    const recordPair = async (
      tcHas: string,
      tcEmpty: string,
      reqId: string,
      patterns: RegExp[],
      label: string
    ): Promise<{ ok: boolean; rows: number; emptyNotice: boolean }> => {
      const t0 = Date.now();
      const nav = await safeNavigateOrClick(page, patterns);
      if (!nav.ok) {
        recordObs({
          tcId: tcHas,
          requirementId: reqId,
          status: 'blocked',
          observedSummary: `강좌 내 ${label} 메뉴 미감지`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
          evidenceId: `EV-${tcHas.replace('TC-', '')}-A2`,
          notes: 'Attempt 2',
        });
        recordObs({
          tcId: tcEmpty,
          requirementId: reqId,
          status: 'blocked',
          observedSummary: `강좌 내 ${label} 메뉴 미감지`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0,
          evidenceId: `EV-${tcEmpty.replace('TC-', '')}-A2`,
          notes: 'Attempt 2',
        });
        return { ok: false, rows: 0, emptyNotice: false };
      }

      const data = await countDataItems(page);
      if (data.rows > 0 && !data.emptyNotice) {
        recordObs({
          tcId: tcHas,
          requirementId: reqId,
          status: 'completed',
          observedSummary: `${label}(${nav.matchedLabel}) 조회 완료. 항목 수(추정): ${data.rows}`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
          evidenceId: `EV-${tcHas.replace('TC-', '')}-A2`,
          notes: 'Attempt 2',
        });
        recordObs({
          tcId: tcEmpty,
          requirementId: reqId,
          status: 'not_run',
          observedSummary: `조회 강좌에 ${label} 항목 존재로 빈 상태(V2) 데이터 미확보`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0,
          evidenceId: `EV-${tcEmpty.replace('TC-', '')}-A2`,
          notes: 'Attempt 2 / 실제 운영 강좌 데이터 제약',
        });
      } else {
        recordObs({
          tcId: tcHas,
          requirementId: reqId,
          status: 'not_run',
          observedSummary: `조회 강좌에 ${label} 항목 0건/없음안내(${data.emptyNotice})로 존재(V1) 데이터 미확보`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0,
          evidenceId: `EV-${tcHas.replace('TC-', '')}-A2`,
          notes: 'Attempt 2 / 실제 운영 강좌 데이터 제약',
        });
        recordObs({
          tcId: tcEmpty,
          requirementId: reqId,
          status: 'completed',
          observedSummary: `${label}(${nav.matchedLabel}) 조회 완료. 항목 0건 또는 없음안내(${data.emptyNotice}) 확인`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
          evidenceId: `EV-${tcEmpty.replace('TC-', '')}-A2`,
          notes: 'Attempt 2',
        });
      }
      return { ok: true, rows: data.rows, emptyNotice: data.emptyNotice };
    };

    if (inspectUrls.length === 0) {
      for (const [tcId, reqId] of [
        ['TC-EP-017', 'DOOR-REQ-STU-017'], ['TC-EP-018', 'DOOR-REQ-STU-017'],
        ['TC-EP-019', 'DOOR-REQ-STU-018'], ['TC-EP-020', 'DOOR-REQ-STU-018'],
        ['TC-EP-021', 'DOOR-REQ-STU-021'], ['TC-EP-022', 'DOOR-REQ-STU-021'],
        ['TC-EP-025', 'DOOR-REQ-STU-024'], ['TC-EP-026', 'DOOR-REQ-STU-024'],
        ['TC-EP-027', 'DOOR-REQ-STU-025'], ['TC-EP-028', 'DOOR-REQ-STU-025'],
        ['TC-EP-029', 'DOOR-REQ-STU-026'], ['TC-EP-030', 'DOOR-REQ-STU-026'],
        ['TC-EP-033', 'DOOR-REQ-STU-030'], ['TC-EP-034', 'DOOR-REQ-STU-030'], ['TC-EP-035', 'DOOR-REQ-STU-030'],
        ['TC-EP-042', 'DOOR-REQ-STU-033'], ['TC-EP-043', 'DOOR-REQ-STU-033'],
        ['TC-EP-048', 'DOOR-REQ-STU-036'], ['TC-EP-049', 'DOOR-REQ-STU-036'],
        ['TC-EP-050', 'DOOR-REQ-STU-037'], ['TC-EP-051', 'DOOR-REQ-STU-037'],
        ['TC-EP-052', 'DOOR-REQ-STU-038'], ['TC-EP-053', 'DOOR-REQ-STU-038'],
        ['TC-EP-062', 'DOOR-REQ-STU-042'], ['TC-EP-063', 'DOOR-REQ-STU-042'],
        ['TC-EP-064', 'DOOR-REQ-STU-044'], ['TC-EP-065', 'DOOR-REQ-STU-044'],
        ['TC-EP-066', 'DOOR-REQ-STU-046'], ['TC-EP-067', 'DOOR-REQ-STU-046'],
        ['TC-EP-070', 'DOOR-REQ-STU-049'], ['TC-EP-071', 'DOOR-REQ-STU-049'],
        ['TC-EP-077', 'DOOR-REQ-STU-052'], ['TC-EP-078', 'DOOR-REQ-STU-052'],
        ['TC-EP-081', 'DOOR-REQ-STU-054'], ['TC-EP-082', 'DOOR-REQ-STU-054'],
        ['TC-EP-086', 'DOOR-REQ-STU-057'], ['TC-EP-087', 'DOOR-REQ-STU-057'],
      ]) {
        recordObs({
          tcId,
          requirementId: reqId,
          status: 'blocked',
          observedSummary: '조회 가능한 모든 학기에서 강좌 입장 URL 미감지',
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.1,
          evidenceId: `EV-${tcId.replace('TC-', '')}-A2`,
          notes: 'Attempt 2',
        });
      }
      return;
    }

    const allCourseMenus = new Set<string>();
    for (const courseUrl of inspectUrls) {
      await page.goto(courseUrl, { waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
      await safeDelay(1000);
      for (const m of await detectAllowlistedMenus(page)) allCourseMenus.add(m);
      metaSummary.courseStaticMenus = Array.from(allCourseMenus);

      await recordPair('TC-EP-017', 'TC-EP-018', 'DOOR-REQ-STU-017', [/수업\s*계획서/i, /강의\s*계획서/i], '수업계획서');
      await recordPair('TC-EP-019', 'TC-EP-020', 'DOOR-REQ-STU-018', [/주차별\s*수업/i, /주차별/i, /강의\s*목록/i], '주차별 수업');
      await recordPair('TC-EP-021', 'TC-EP-022', 'DOOR-REQ-STU-021', [/온라인\s*강의/i, /주차별\s*수업/i], '온라인 강의 목록');

      const lhRes = await recordPair('TC-EP-025', 'TC-EP-026', 'DOOR-REQ-STU-024', [/학습\s*현황/i, /학습\s*진도/i, /출결/i], '학습 현황');
      if (lhRes.ok) {
        const f = await getBodyKeywordFlags(page, {
          hasProgress: /완료|진행|100%|[1-9][0-9]*%/i,
          noProgress: /미학습|미수강|0%|미완료/i,
        });
        if (f.hasProgress) {
          recordObs({
            tcId: 'TC-EP-025',
            requirementId: 'DOOR-REQ-STU-024',
            status: 'completed',
            observedSummary: '학습 현황 화면에서 진행/완료 지표 확인',
            sanitizedUrlPath: sanitizeUrlPath(page.url()),
            durationSeconds: 0.2,
            evidenceId: 'EV-EP-025-A2',
            notes: 'Attempt 2',
          });
        }
        if (f.noProgress) {
          recordObs({
            tcId: 'TC-EP-026',
            requirementId: 'DOOR-REQ-STU-024',
            status: 'completed',
            observedSummary: '학습 현황 화면에서 미학습/미완료/0% 지표 확인',
            sanitizedUrlPath: sanitizeUrlPath(page.url()),
            durationSeconds: 0.2,
            evidenceId: 'EV-EP-026-A2',
            notes: 'Attempt 2',
          });
        }
      }

      const attRes = await recordPair('TC-EP-027', 'TC-EP-028', 'DOOR-REQ-STU-025', [/출결/i, /출석/i], '출결 상태');
      if (attRes.ok) {
        const f = await getBodyKeywordFlags(page, {
          present: /출석|인정/i,
          absent: /결석|지각|미인정|미출석/i,
        });
        recordObs({
          tcId: 'TC-EP-027',
          requirementId: 'DOOR-REQ-STU-025',
          status: f.present ? 'completed' : 'not_run',
          observedSummary: f.present ? '출결 화면에서 출석/인정 상태 표기 확인' : '출석 인정 상태 데이터 미감지',
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.2,
          evidenceId: 'EV-EP-027-A2',
          notes: 'Attempt 2',
        });
        recordObs({
          tcId: 'TC-EP-028',
          requirementId: 'DOOR-REQ-STU-025',
          status: f.absent ? 'completed' : 'not_run',
          observedSummary: f.absent ? '출결 화면에서 결석/지각/미인정 상태 표기 확인' : '결석/미인정 상태 데이터 미감지',
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.2,
          evidenceId: 'EV-EP-028-A2',
          notes: 'Attempt 2',
        });
      }

      const hwRes = await recordPair('TC-EP-029', 'TC-EP-030', 'DOOR-REQ-STU-026', [/^과제$/i, /과제\s*관리/i, /과제/i], '과제 목록');
      const hwFlags = hwRes.ok
        ? await getBodyKeywordFlags(page, {
            inPeriod: /진행\s*중|제출\s*가능|진행/i,
            closed: /마감|종료/i,
            upcoming: /예정|대기|시작\s*전/i,
            submitted: /제출\s*완료|제출함|제출됨|제출/i,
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
          status: !hwRes.ok ? 'blocked' : flag && hwRes.rows > 0 ? 'completed' : 'not_run',
          observedSummary: !hwRes.ok
            ? '과제 메뉴 미진입으로 차단'
            : flag && hwRes.rows > 0
            ? `과제 목록 화면에서 '${desc}' 표기 확인(제출/저장 미클릭)`
            : `현재 강좌 과제 목록에 '${desc}' 해당 데이터 없음`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.2,
          evidenceId: `EV-${tcId.replace('TC-', '')}-A2`,
          notes: 'Attempt 2',
        });
      }

      await recordPair('TC-EP-048', 'TC-EP-049', 'DOOR-REQ-STU-036', [/학습\s*평가/i, /성적/i, /평가/i], '과제/학습평가 결과');

      const qzRes = await recordPair('TC-EP-050', 'TC-EP-051', 'DOOR-REQ-STU-037', [/^퀴즈$/i, /시험/i, /퀴즈/i], '퀴즈 목록');
      const qzFlags = qzRes.ok
        ? await getBodyKeywordFlags(page, {
            activeOrUpcoming: /진행|예정|응시\s*가능|기간/i,
            closed: /마감|종료/i,
            done: /응시\s*완료|완료/i,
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
          status: !qzRes.ok ? 'blocked' : flag && qzRes.rows > 0 ? 'completed' : 'not_run',
          observedSummary: !qzRes.ok
            ? '퀴즈 메뉴 미진입으로 차단'
            : flag && qzRes.rows > 0
            ? `퀴즈 목록 화면에서 '${desc}' 표기 확인(응시 시작 미클릭)`
            : `현재 강좌 퀴즈 목록에 '${desc}' 해당 데이터 없음`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.2,
          evidenceId: `EV-${tcId.replace('TC-', '')}-A2`,
          notes: 'Attempt 2',
        });
      }

      await recordPair('TC-EP-064', 'TC-EP-065', 'DOOR-REQ-STU-044', [/공지\s*사항/i, /^공지$/i], '공지 목록');
      await recordPair('TC-EP-066', 'TC-EP-067', 'DOOR-REQ-STU-046', [/강의\s*자료/i, /자료실/i], '강의자료 목록');
      await recordPair('TC-EP-070', 'TC-EP-071', 'DOOR-REQ-STU-049', [/Q\s*&\s*A/i, /질의\s*응답/i, /질문/i], 'Q&A 목록');
      await recordPair('TC-EP-077', 'TC-EP-078', 'DOOR-REQ-STU-052', [/1\s*:\s*1/i, /교수\s*상담/i, /상담/i], '1:1 교수상담 목록');
      await recordPair('TC-EP-081', 'TC-EP-082', 'DOOR-REQ-STU-054', [/토론/i], '토론 목록');
      await recordPair('TC-EP-086', 'TC-EP-087', 'DOOR-REQ-STU-057', [/팀\s*프로젝트/i, /프로젝트/i, /팀활동/i], '팀 프로젝트 목록');
    }
  });

  test('TC-EP-091 & TC-EP-092 [비교과] 나의 비교과 과정 목록 조회', async () => {
    const t0 = Date.now();
    await page.goto(`${DOOR_URL}OutCourse/Index`, { waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
    await safeDelay(900);
    await safeNavigateOrClick(page, [/나의\s*비교과/i, /내\s*비교과/i, /수강\s*목록/i]).catch(() => {});
    const data = await countDataItems(page);
    const outLinks = await findCourseEntryUrls(page);
    const effective = Math.max(data.rows, outLinks.length);

    if (effective > 0 && !data.emptyNotice) {
      recordObs({
        tcId: 'TC-EP-091',
        requirementId: 'DOOR-REQ-STU-061',
        status: 'completed',
        observedSummary: `나의 비교과 과정 목록 조회 완료. 등록 과정 수(추정): ${effective}`,
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
        evidenceId: 'EV-EP-091-A2',
        notes: 'Attempt 2',
      });
      recordObs({
        tcId: 'TC-EP-092',
        requirementId: 'DOOR-REQ-STU-061',
        status: 'not_run',
        observedSummary: '본인 계정에 등록된 비교과 과정 존재로 없음(V2) 조건 미충족',
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0,
        evidenceId: 'EV-EP-092-A2',
        notes: 'Attempt 2',
      });
    } else {
      recordObs({
        tcId: 'TC-EP-091',
        requirementId: 'DOOR-REQ-STU-061',
        status: 'not_run',
        observedSummary: `등록된 비교과 과정 0건/없음안내(${data.emptyNotice})로 존재(V1) 조건 미충족`,
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0,
        evidenceId: 'EV-EP-091-A2',
        notes: 'Attempt 2',
      });
      recordObs({
        tcId: 'TC-EP-092',
        requirementId: 'DOOR-REQ-STU-061',
        status: 'completed',
        observedSummary: `나의 비교과 과정 목록 조회 완료. 등록 과정 0건 또는 없음안내(${data.emptyNotice}) 확인`,
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
        evidenceId: 'EV-EP-092-A2',
        notes: 'Attempt 2',
      });
    }
  });
});
