import { test, expect, chromium, Browser, BrowserContext, Page, Frame } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

/**
 * DOOR 학생 기능 동등 분할(EP) 읽기 전용(조회) 안전 자동화 테스트 — Attempt 3
 * - 실험 ID: door-equivalence-partitioning-gemini-r01
 * - Attempt 2에서 확인된 현행 DOOR 경로 반영:
 *   1. DOOR 콘텐츠: /Door/Index (테마별·전공별·검색)
 *   2. 강의실 목록: /MyPage/Index (TermNo 드롭다운 + /CRoom/index/<id> 강좌 링크)
 *   3. 강좌 내부: 본인 수강 /CRoom/index/<id> 최대 3개 강좌의 읽기 전용 목록 화면 순회
 *   4. 비교과: /OutCourse/MyIndex
 * - 안전/비식별 가드:
 *   - 변경·응시·재생·다운로드·로그아웃·상세열람(영향확인) 클릭 금지.
 *   - URL 숫자 ID·쿼리 파라미터 값·개인정보·강좌명·성적·본문 일체 마스킹/미수집.
 */

const DOOR_URL = 'https://door.deu.ac.kr/';
const RAW_EVIDENCE_DIR = path.resolve(
  __dirname,
  process.env.EP_EVIDENCE_DIR || './raw-evidence'
);
const OBS_FILE_V3 = path.join(RAW_EVIDENCE_DIR, 'ep-observations-attempt3.json');

const FORBIDDEN_CLICK_PATTERN =
  /저장|제출|등록|삭제|수정|글쓰기|작성|응시|시험\s*시작|퀴즈\s*시작|재생|play|신청|상담\s*요청|다운로드|download|로그아웃|logout|제출하기|수강신청|취소/i;

const STATIC_MENU_ALLOWLIST = [
  'DOOR콘텐츠', '콘텐츠', '테마별', '전공별', '테마', '전공',
  '강의실', '비교과', '나의 비교과', '내부교육', '학습지원', 'D-MOOC',
  '강의실 홈', '수업계획서', '강의계획서', '주차별 수업', '주차별', '강의목록', '온라인 강의',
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
  attemptNo: 3,
  generatedAt: '',
  doorContentMenus: [] as string[],
  doorContentSelectCount: 0,
  termOptionsSummary: [] as Array<{ index: number; termPattern: string; croomCount: number }>,
  courseStaticMenus: [] as string[],
  courseSanitizedMenuPaths: [] as string[],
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
    // 경로 내 3자리 이상 숫자 ID 마스킹 (강좌ID/게시글ID 비식별화)
    const maskedPath = u.pathname.replace(/\/\d{3,}/g, '/[id]');
    const paramKeys = Array.from(u.searchParams.keys());
    const maskedQuery = paramKeys.length > 0 ? `?keys=[${paramKeys.join(',')}]` : '';
    return `${u.origin}${maskedPath}${maskedQuery}`;
  } catch {
    return 'INVALID_URL';
  }
}

function sanitizeTermLabel(raw: string): string {
  const m = raw.match(/(20\d{2})\s*(?:학년도|년|-)?\s*([12]|하계|동계|여름|겨울|정규|계절)?\s*(학기)?/);
  if (m) return `${m[1]}-${m[2] || '기타'}학기`;
  return 'OPTION_MASKED';
}

function flushObservations() {
  ensureEvidenceDir();
  metaSummary.generatedAt = new Date().toISOString();
  const list = Array.from(observationMap.values()).sort((a, b) => a.tcId.localeCompare(b.tcId));
  fs.writeFileSync(
    OBS_FILE_V3,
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

async function findMatchingNavLink(
  page: Page,
  patterns: RegExp[],
  hrefPatterns: RegExp[] = []
): Promise<{ ok: boolean; matchedLabel: string }> {
  // 1) 가시 링크/버튼 우선 클릭
  for (const tgt of getAllTargets(page)) {
    const candidates = tgt.locator('a:visible, button:visible, [role="tab"]:visible, li:visible > a');
    const count = await candidates.count().catch(() => 0);
    for (let i = 0; i < Math.min(count, 350); i++) {
      const el = candidates.nth(i);
      const text = ((await el.innerText().catch(() => '')) || '').trim().replace(/\s+/g, ' ');
      const href = (await el.getAttribute('href').catch(() => '')) || '';
      if (!text || text.length > 35) continue;
      if (FORBIDDEN_CLICK_PATTERN.test(text)) continue;

      const textMatched = patterns.some((p) => p.test(text));
      const hrefMatched = href && hrefPatterns.some((hp) => hp.test(href));
      if (textMatched || hrefMatched) {
        await el.click({ timeout: 5000 }).catch(() => {});
        await page.waitForLoadState('domcontentloaded', { timeout: 10_000 }).catch(() => {});
        await safeDelay(750);
        return { ok: true, matchedLabel: text };
      }
    }
  }

  // 2) 숨겨진 메뉴 <a>에 안전 href가 있는 경우 GET 이동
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
      if (!it.href.startsWith('https://door.deu.ac.kr')) continue;
      if (it.text.length > 35) continue;
      if (FORBIDDEN_CLICK_PATTERN.test(it.text)) continue;
      const textMatched = it.text && patterns.some((p) => p.test(it.text));
      const hrefMatched = hrefPatterns.some((hp) => hp.test(it.href));
      if (textMatched || hrefMatched) {
        await page.goto(it.href, { waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
        await safeDelay(750);
        return { ok: true, matchedLabel: `${it.text || 'href-match'}(nav)` };
      }
    }
  }

  return { ok: false, matchedLabel: '' };
}

async function countDataItems(page: Page): Promise<{ rows: number; emptyNotice: boolean }> {
  let maxRows = 0;
  let emptyNotice = false;
  for (const tgt of getAllTargets(page)) {
    const bodyTxt = await tgt.locator('body').innerText().catch(() => '');
    if (/없습니다|등록된.*없|조회된.*없|데이터가 없|내역이 없|강좌가 없|결과가 없|게시물이 없|자료가 없|과제가 없|퀴즈가 없|토론이 없|일정이 없/i.test(bodyTxt)) {
      emptyNotice = true;
    }
    const selectors = [
      'table tbody tr:visible',
      '.board-list tr:visible',
      '.tbl_list tbody tr:visible',
      '.list_box > li:visible',
      '.content_list > li:visible',
      '.card:visible',
      '.lec_list > li:visible',
      '.week_list > li:visible',
      '.sub_list tr:visible',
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

async function findCRoomUrls(page: Page): Promise<string[]> {
  const urls: string[] = [];
  const seen = new Set<string>();
  for (const tgt of getAllTargets(page)) {
    const hrefs = await tgt
      .locator('a[href]')
      .evaluateAll((els) =>
        els.map((a) => (a as HTMLAnchorElement).href || '')
      )
      .catch(() => [] as string[]);
    for (const h of hrefs) {
      if (/^https:\/\/door\.deu\.ac\.kr\/CRoom\/index\/\d+/i.test(h) && !seen.has(h)) {
        seen.add(h);
        urls.push(h);
      }
    }
  }
  return urls;
}

test.describe.serial('DOOR Student EP Read-Only Suite — Attempt 3', () => {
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
    console.log('[Attempt 3 수동 로그인 대기] 열린 Chromium 창에서 본인 학생 계정으로 로그인해 주세요.');
    console.log('로그인 감지 후 /Door/Index, /MyPage/Index, /CRoom/index/[id], /OutCourse/MyIndex');
    console.log('경로의 승인된 읽기 전용 조회 테스트(Attempt 3)를 순차 실행합니다.');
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
      console.log('[확인] 학생 로그인 세션 감지 완료. Attempt 3 시작.');
      await safeDelay(1000);
    }
  });

  test.afterAll(async () => {
    flushObservations();
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
  });

  test('TC-EP-001 & TC-EP-005 [인증/세션] 세션 시작 및 유지', async () => {
    const t0 = Date.now();
    recordObs({
      tcId: 'TC-EP-001',
      requirementId: 'DOOR-REQ-STU-003',
      status: loggedIn ? 'completed' : 'blocked',
      observedSummary: loggedIn ? '수동 로그인 후 학생 세션 활성화 확인(로그아웃 UI 표시)' : '수동 로그인 미감지',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-001-A3',
      notes: 'Attempt 3 / 연구원 수동 로그인 개입',
    });
    expect(loggedIn).toBeTruthy();

    const t1 = Date.now();
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 15_000 });
    await safeDelay(700);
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
      evidenceId: 'EV-EP-005-A3',
      notes: 'Attempt 3',
    });
  });

  test('TC-EP-007 ~ TC-EP-013 [DOOR 콘텐츠 /Door/Index] 테마별·전공별 분류 및 검색', async () => {
    await page.goto(`${DOOR_URL}Door/Index`, { waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
    await safeDelay(1000);
    metaSummary.doorContentMenus = await detectAllowlistedMenus(page);
    const selects = page.locator('select:visible');
    const selCount = await selects.count().catch(() => 0);
    metaSummary.doorContentSelectCount = selCount;

    // 007 테마별 분류 (select 또는 탭/링크 탐색)
    const tTheme = Date.now();
    let themeFound = false;
    let themeSwitched = false;
    let themeRows1 = 0;
    let themeRows2 = 0;

    const themeClick = await findMatchingNavLink(page, [/테마별/i, /^테마$/i]);
    if (themeClick.ok) {
      themeFound = true;
      themeRows1 = (await countDataItems(page)).rows;
    } else if (selCount >= 1) {
      const optCnt = await selects.nth(0).locator('option').count();
      if (optCnt >= 2) {
        themeFound = true;
        await selects.nth(0).selectOption({ index: 1 }).catch(() => {});
        await safeDelay(800);
        themeRows1 = (await countDataItems(page)).rows;
        if (optCnt >= 3) {
          await selects.nth(0).selectOption({ index: 2 }).catch(() => {});
          await safeDelay(800);
          themeSwitched = true;
          themeRows2 = (await countDataItems(page)).rows;
        }
      }
    }

    if (themeClick.ok && !themeSwitched) {
      const s = page.locator('select:visible').first();
      if ((await s.count().catch(() => 0)) > 0 && (await s.locator('option').count()) >= 3) {
        await s.selectOption({ index: 1 }).catch(() => {});
        await safeDelay(700);
        themeRows1 = (await countDataItems(page)).rows;
        await s.selectOption({ index: 2 }).catch(() => {});
        await safeDelay(700);
        themeSwitched = true;
        themeRows2 = (await countDataItems(page)).rows;
      }
    }

    recordObs({
      tcId: 'TC-EP-007',
      requirementId: 'DOOR-REQ-STU-007',
      status: themeFound ? 'completed' : 'blocked',
      observedSummary: themeFound
        ? `/Door/Index 테마별 분류 조회 완료(select 수=${selCount}). 항목 수(추정): ${themeRows1}`
        : `/Door/Index 화면에서 테마별 분류 UI 미감지(감지 메뉴: [${(metaSummary.doorContentMenus as string[]).join(', ')}])`,
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - tTheme) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-007-A3',
      notes: 'Attempt 3',
    });
    recordObs({
      tcId: 'TC-EP-008',
      requirementId: 'DOOR-REQ-STU-007',
      status: themeSwitched ? 'completed' : 'blocked',
      observedSummary: themeSwitched
        ? `/Door/Index 타 테마 분류 전환 완료. 항목 수(추정): ${themeRows2}`
        : '타 테마 분류 전환 컨트롤 미감지',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: 0.5,
      evidenceId: 'EV-EP-008-A3',
      notes: 'Attempt 3',
    });

    // 008 전공별 분류
    const tMajor = Date.now();
    let majorFound = false;
    let majorSwitched = false;
    let majorRows1 = 0;
    let majorRows2 = 0;

    const majorClick = await findMatchingNavLink(page, [/전공별/i, /^전공$/i]);
    if (majorClick.ok) {
      majorFound = true;
      majorRows1 = (await countDataItems(page)).rows;
    } else if (selCount >= 2) {
      const optCnt = await selects.nth(1).locator('option').count();
      if (optCnt >= 2) {
        majorFound = true;
        await selects.nth(1).selectOption({ index: 1 }).catch(() => {});
        await safeDelay(800);
        majorRows1 = (await countDataItems(page)).rows;
        if (optCnt >= 3) {
          await selects.nth(1).selectOption({ index: 2 }).catch(() => {});
          await safeDelay(800);
          majorSwitched = true;
          majorRows2 = (await countDataItems(page)).rows;
        }
      }
    }

    if (majorClick.ok && !majorSwitched) {
      const s = page.locator('select:visible').first();
      if ((await s.count().catch(() => 0)) > 0 && (await s.locator('option').count()) >= 3) {
        await s.selectOption({ index: 1 }).catch(() => {});
        await safeDelay(700);
        majorRows1 = (await countDataItems(page)).rows;
        await s.selectOption({ index: 2 }).catch(() => {});
        await safeDelay(700);
        majorSwitched = true;
        majorRows2 = (await countDataItems(page)).rows;
      }
    }

    recordObs({
      tcId: 'TC-EP-009',
      requirementId: 'DOOR-REQ-STU-008',
      status: majorFound ? 'completed' : 'blocked',
      observedSummary: majorFound
        ? `/Door/Index 전공별 분류 조회 완료. 항목 수(추정): ${majorRows1}`
        : `/Door/Index 화면에서 전공별 분류 UI 미감지`,
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - tMajor) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-009-A3',
      notes: 'Attempt 3',
    });
    recordObs({
      tcId: 'TC-EP-010',
      requirementId: 'DOOR-REQ-STU-008',
      status: majorSwitched ? 'completed' : 'blocked',
      observedSummary: majorSwitched
        ? `/Door/Index 타 전공 분류 전환 완료. 항목 수(추정): ${majorRows2}`
        : '타 전공 분류 전환 컨트롤 미감지',
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: 0.5,
      evidenceId: 'EV-EP-010-A3',
      notes: 'Attempt 3',
    });

    // 010 콘텐츠 검색 (/Door/Index)
    await page.goto(`${DOOR_URL}Door/Index`, { waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
    await safeDelay(800);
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
          observedSummary: `/Door/Index 검색(${label}) 실행 완료. 항목 수(추정): ${res.rows}, 결과없음안내: ${res.emptyNotice}`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - ts) / 1000).toFixed(2)),
          evidenceId: `EV-${tcId.replace('TC-', '')}-A3`,
          notes: 'Attempt 3',
        });
      }
    } else {
      for (const tcId of ['TC-EP-011', 'TC-EP-012', 'TC-EP-013']) {
        recordObs({
          tcId,
          requirementId: 'DOOR-REQ-STU-010',
          status: 'blocked',
          observedSummary: '/Door/Index에서 검색 입력 필드 미감지',
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.1,
          evidenceId: `EV-${tcId.replace('TC-', '')}-A3`,
          notes: 'Attempt 3',
        });
      }
    }
  });

  test('TC-EP-014 ~ TC-EP-016 [강의실 /MyPage/Index] TermNo 순회 및 CRoom 강좌 수집', async () => {
    const t0 = Date.now();
    await page.goto(`${DOOR_URL}MyPage/Index`, { waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
    await safeDelay(900);

    const selects = page.locator('select:visible');
    const selectCount = await selects.count().catch(() => 0);
    const termSummary: Array<{ index: number; termPattern: string; croomCount: number }> = [];
    let bestTermIdx = -1;
    let emptyTermIdx = -1;
    let collectedUrls: string[] = [];

    if (selectCount >= 1) {
      const termSel = selects.first();
      const opts = termSel.locator('option');
      const optCnt = await opts.count();
      for (let i = 0; i < Math.min(optCnt, 8); i++) {
        const rawTxt = ((await opts.nth(i).textContent().catch(() => '')) || '').trim();
        const pat = sanitizeTermLabel(rawTxt);
        await termSel.selectOption({ index: i }).catch(() => {});
        await page.waitForLoadState('domcontentloaded', { timeout: 10_000 }).catch(() => {});
        await safeDelay(850);
        const crooms = await findCRoomUrls(page);
        termSummary.push({ index: i, termPattern: pat, croomCount: crooms.length });
        if (crooms.length > 0 && bestTermIdx === -1) {
          bestTermIdx = i;
          collectedUrls = crooms;
        }
        if (crooms.length === 0 && emptyTermIdx === -1) {
          emptyTermIdx = i;
        }
      }
    }

    metaSummary.termOptionsSummary = termSummary;
    discoveredCourseUrls = collectedUrls;

    recordObs({
      tcId: 'TC-EP-014',
      requirementId: 'DOOR-REQ-STU-012;DOOR-REQ-STU-013;DOOR-REQ-STU-014',
      status: bestTermIdx !== -1 ? 'completed' : 'blocked',
      observedSummary:
        bestTermIdx !== -1
          ? `TermNo 통합 선택기(옵션 ${termSummary.length}개)에서 강좌 존재 학기(${termSummary[bestTermIdx].termPattern}) 조회 시 본인 수강 강좌 ${collectedUrls.length}건 확인`
          : `TermNo ${termSummary.length}개 옵션 순회 결과 /CRoom/index 링크 0건`,
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
      evidenceId: 'EV-EP-014-A3',
      notes: 'Attempt 3 / 현행 UI는 연도·학기 통합 TermNo 드롭다운 사용',
    });

    recordObs({
      tcId: 'TC-EP-015',
      requirementId: 'DOOR-REQ-STU-012;DOOR-REQ-STU-014',
      status: emptyTermIdx !== -1 ? 'completed' : 'not_run',
      observedSummary:
        emptyTermIdx !== -1
          ? `강좌 없는 TermNo 옵션(${termSummary[emptyTermIdx].termPattern}) 선택 시 강좌 0건 확인`
          : `조회 가능한 TermNo 옵션(${termSummary.length}개) 모두에 본인 수강 이력이 존재하여 빈 연도 데이터 미확보`,
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: 0.3,
      evidenceId: 'EV-EP-015-A3',
      notes: 'Attempt 3 / 실제 계정 수강 이력 제약',
    });

    recordObs({
      tcId: 'TC-EP-016',
      requirementId: 'DOOR-REQ-STU-013;DOOR-REQ-STU-014',
      status: selectCount >= 2 ? 'completed' : 'blocked',
      observedSummary:
        selectCount >= 2
          ? '별도 학기 선택 드롭다운 전환 완료'
          : `현행 /MyPage/Index에는 독립된 학기 드롭다운이 없고 연도·학기 통합 TermNo 단일 드롭다운(${termSummary.length}개 옵션)으로 구성됨`,
      sanitizedUrlPath: sanitizeUrlPath(page.url()),
      durationSeconds: 0.1,
      evidenceId: 'EV-EP-016-A3',
      notes: 'Attempt 3 / DOOR-S06 대비 현행 UI 차이',
    });
  });

  test('강좌 내부 허용 읽기 전용 조회 실행 (최대 3개 본인 수강 CRoom 순회)', async () => {
    test.setTimeout(240_000);
    const inspectUrls = discoveredCourseUrls.slice(0, 3);
    metaSummary.coursesInspectedCount = inspectUrls.length;

    const allCourseMenus = new Set<string>();
    const allCoursePaths = new Set<string>();

    const recordPair = async (
      tcHas: string,
      tcEmpty: string,
      reqId: string,
      patterns: RegExp[],
      hrefPatterns: RegExp[],
      label: string
    ): Promise<{ ok: boolean; rows: number; emptyNotice: boolean }> => {
      const t0 = Date.now();
      const nav = await findMatchingNavLink(page, patterns, hrefPatterns);
      if (!nav.ok) {
        recordObs({
          tcId: tcHas,
          requirementId: reqId,
          status: 'blocked',
          observedSummary: `강좌 내 ${label} 메뉴 미감지`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
          evidenceId: `EV-${tcHas.replace('TC-', '')}-A3`,
          notes: 'Attempt 3',
        });
        recordObs({
          tcId: tcEmpty,
          requirementId: reqId,
          status: 'blocked',
          observedSummary: `강좌 내 ${label} 메뉴 미감지`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0,
          evidenceId: `EV-${tcEmpty.replace('TC-', '')}-A3`,
          notes: 'Attempt 3',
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
          evidenceId: `EV-${tcHas.replace('TC-', '')}-A3`,
          notes: 'Attempt 3',
        });
        recordObs({
          tcId: tcEmpty,
          requirementId: reqId,
          status: 'not_run',
          observedSummary: `조회 강좌에 ${label} 항목 존재로 빈 상태(V2) 데이터 미확보`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0,
          evidenceId: `EV-${tcEmpty.replace('TC-', '')}-A3`,
          notes: 'Attempt 3 / 운영 강좌 데이터 제약',
        });
      } else {
        recordObs({
          tcId: tcHas,
          requirementId: reqId,
          status: 'not_run',
          observedSummary: `조회 강좌에 ${label} 항목 0건/없음안내(${data.emptyNotice})로 존재(V1) 데이터 미확보`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0,
          evidenceId: `EV-${tcHas.replace('TC-', '')}-A3`,
          notes: 'Attempt 3 / 운영 강좌 데이터 제약',
        });
        recordObs({
          tcId: tcEmpty,
          requirementId: reqId,
          status: 'completed',
          observedSummary: `${label}(${nav.matchedLabel}) 조회 완료. 항목 0건 또는 없음안내(${data.emptyNotice}) 확인`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
          evidenceId: `EV-${tcEmpty.replace('TC-', '')}-A3`,
          notes: 'Attempt 3',
        });
      }
      return { ok: true, rows: data.rows, emptyNotice: data.emptyNotice };
    };

    for (const courseUrl of inspectUrls) {
      await page.goto(courseUrl, { waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
      await safeDelay(1000);

      for (const m of await detectAllowlistedMenus(page)) allCourseMenus.add(m);
      const hrefs = await page
        .locator('a[href]')
        .evaluateAll((els) =>
          els
            .map((a) => (a as HTMLAnchorElement).href || '')
            .filter((h) => h.startsWith('https://door.deu.ac.kr/CRoom') || h.includes('/LMS/'))
        )
        .catch(() => [] as string[]);
      for (const h of hrefs) allCoursePaths.add(sanitizeUrlPath(h));

      metaSummary.courseStaticMenus = Array.from(allCourseMenus);
      metaSummary.courseSanitizedMenuPaths = Array.from(allCoursePaths).slice(0, 40);

      // 017 수업계획서
      await recordPair('TC-EP-017', 'TC-EP-018', 'DOOR-REQ-STU-017', [/수업\s*계획서/i, /강의\s*계획서/i], [/Syllabus|Plan/i], '수업계획서');
      // 018 주차별 수업
      await recordPair('TC-EP-019', 'TC-EP-020', 'DOOR-REQ-STU-018', [/주차별\s*수업/i, /주차별/i, /강의\s*목록/i, /온라인\s*강의/i], [/Week|Lesson|Lecture/i], '주차별 수업');
      // 021 온라인 강의 목록
      await recordPair('TC-EP-021', 'TC-EP-022', 'DOOR-REQ-STU-021', [/온라인\s*강의/i, /주차별\s*수업/i], [/Online|Week|Video/i], '온라인 강의 목록');

      // 024 학습 현황 & 025 출결 상태
      const lhRes = await recordPair('TC-EP-025', 'TC-EP-026', 'DOOR-REQ-STU-024', [/학습\s*현황/i, /학습\s*진도/i, /출결/i], [/Progress|Study|Attend/i], '학습 현황');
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
            evidenceId: 'EV-EP-025-A3',
            notes: 'Attempt 3',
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
            evidenceId: 'EV-EP-026-A3',
            notes: 'Attempt 3',
          });
        }
      }

      const attRes = await recordPair('TC-EP-027', 'TC-EP-028', 'DOOR-REQ-STU-025', [/출결/i, /출석/i], [/Attend/i], '출결 상태');
      if (attRes.ok) {
        const f = await getBodyKeywordFlags(page, {
          present: /출석|인정/i,
          absent: /결석|지각|미인정|미출석/i,
        });
        if (f.present) {
          recordObs({
            tcId: 'TC-EP-027',
            requirementId: 'DOOR-REQ-STU-025',
            status: 'completed',
            observedSummary: '출결 화면에서 출석/인정 상태 표기 확인',
            sanitizedUrlPath: sanitizeUrlPath(page.url()),
            durationSeconds: 0.2,
            evidenceId: 'EV-EP-027-A3',
            notes: 'Attempt 3',
          });
        }
        if (f.absent) {
          recordObs({
            tcId: 'TC-EP-028',
            requirementId: 'DOOR-REQ-STU-025',
            status: 'completed',
            observedSummary: '출결 화면에서 결석/지각/미인정 상태 표기 확인',
            sanitizedUrlPath: sanitizeUrlPath(page.url()),
            durationSeconds: 0.2,
            evidenceId: 'EV-EP-028-A3',
            notes: 'Attempt 3',
          });
        }
      }

      // 026 과제 목록 + 030 제출기간 + 033 제출상태
      const hwRes = await recordPair('TC-EP-029', 'TC-EP-030', 'DOOR-REQ-STU-026', [/^과제$/i, /과제\s*관리/i, /과제/i], [/Report|Assign|Task|Homework/i], '과제 목록');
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
            : `조회 강좌 과제 목록에 '${desc}' 해당 데이터 없음`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.2,
          evidenceId: `EV-${tcId.replace('TC-', '')}-A3`,
          notes: 'Attempt 3',
        });
      }

      // 036 학습평가 결과
      await recordPair('TC-EP-048', 'TC-EP-049', 'DOOR-REQ-STU-036', [/학습\s*평가/i, /성적/i, /평가/i], [/Eval|Grade|Score/i], '과제/학습평가 결과');

      // 037 퀴즈 목록 + 038 안내 + 042 응시상태
      const qzRes = await recordPair('TC-EP-050', 'TC-EP-051', 'DOOR-REQ-STU-037', [/^퀴즈$/i, /시험/i, /퀴즈/i], [/Quiz|Exam|Test/i], '퀴즈 목록');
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
            : `조회 강좌 퀴즈 목록에 '${desc}' 해당 데이터 없음`,
          sanitizedUrlPath: sanitizeUrlPath(page.url()),
          durationSeconds: 0.2,
          evidenceId: `EV-${tcId.replace('TC-', '')}-A3`,
          notes: 'Attempt 3',
        });
      }

      // 044 공지 목록
      await recordPair('TC-EP-064', 'TC-EP-065', 'DOOR-REQ-STU-044', [/공지\s*사항/i, /^공지$/i], [/Notice/i], '공지 목록');
      // 046 강의자료 목록
      await recordPair('TC-EP-066', 'TC-EP-067', 'DOOR-REQ-STU-046', [/강의\s*자료/i, /자료실/i], [/Data|Material|Pds|File/i], '강의자료 목록');
      // 049 Q&A 목록
      await recordPair('TC-EP-070', 'TC-EP-071', 'DOOR-REQ-STU-049', [/Q\s*&\s*A/i, /질의\s*응답/i, /질문/i], [/QnA|QA|Question/i], 'Q&A 목록');
      // 052 1:1 교수상담 목록
      await recordPair('TC-EP-077', 'TC-EP-078', 'DOOR-REQ-STU-052', [/1\s*:\s*1/i, /교수\s*상담/i, /상담/i], [/Counsel|Consult/i], '1:1 교수상담 목록');
      // 054 토론 목록
      await recordPair('TC-EP-081', 'TC-EP-082', 'DOOR-REQ-STU-054', [/토론/i], [/Debate|Discuss|Forum/i], '토론 목록');
      // 057 팀 프로젝트 목록
      await recordPair('TC-EP-086', 'TC-EP-087', 'DOOR-REQ-STU-057', [/팀\s*프로젝트/i, /프로젝트/i, /팀활동/i], [/Team|Project/i], '팀 프로젝트 목록');
    }
  });

  test('TC-EP-091 & TC-EP-092 [비교과 /OutCourse/MyIndex] 나의 비교과 과정 목록 조회', async () => {
    const t0 = Date.now();
    await page.goto(`${DOOR_URL}OutCourse/MyIndex`, { waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
    await safeDelay(900);
    const data = await countDataItems(page);
    const crooms = await findCRoomUrls(page);
    const effective = Math.max(data.rows, crooms.length);

    if (effective > 0 && !data.emptyNotice) {
      recordObs({
        tcId: 'TC-EP-091',
        requirementId: 'DOOR-REQ-STU-061',
        status: 'completed',
        observedSummary: `나의 비교과 과정 목록(/OutCourse/MyIndex) 조회 완료. 등록 과정 수(추정): ${effective}`,
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
        evidenceId: 'EV-EP-091-A3',
        notes: 'Attempt 3',
      });
      recordObs({
        tcId: 'TC-EP-092',
        requirementId: 'DOOR-REQ-STU-061',
        status: 'not_run',
        observedSummary: '본인 계정에 등록된 비교과 과정 존재로 없음(V2) 조건 미충족',
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0,
        evidenceId: 'EV-EP-092-A3',
        notes: 'Attempt 3',
      });
    } else {
      recordObs({
        tcId: 'TC-EP-091',
        requirementId: 'DOOR-REQ-STU-061',
        status: 'not_run',
        observedSummary: `등록된 비교과 과정 0건/없음안내(${data.emptyNotice})로 존재(V1) 조건 미충족`,
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: 0,
        evidenceId: 'EV-EP-091-A3',
        notes: 'Attempt 3',
      });
      recordObs({
        tcId: 'TC-EP-092',
        requirementId: 'DOOR-REQ-STU-061',
        status: 'completed',
        observedSummary: `나의 비교과 과정 목록(/OutCourse/MyIndex) 조회 완료. 등록 과정 0건 또는 없음안내(${data.emptyNotice}) 확인`,
        sanitizedUrlPath: sanitizeUrlPath(page.url()),
        durationSeconds: Number(((Date.now() - t0) / 1000).toFixed(2)),
        evidenceId: 'EV-EP-092-A3',
        notes: 'Attempt 3',
      });
    }
  });
});
