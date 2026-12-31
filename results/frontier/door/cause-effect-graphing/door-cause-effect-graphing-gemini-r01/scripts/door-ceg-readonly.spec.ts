import { test, BrowserContext, Page, Locator } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

/**
 * DOOR Cause-Effect Graphing Safe Read-Only Verification Script
 * Experiment ID: door-cause-effect-graphing-gemini-r01
 *
 * SAFETY GUARANTEES:
 * 1. workers: 1, retries: 0 (configured in playwright.config.ts).
 * 2. Read-only navigation & DOM existence checks ONLY.
 * 3. NEVER clicks submit/save/post/register/delete/modify/quiz-start/play/download/logout controls.
 * 4. Login is performed manually by the human researcher in the visible Chromium window.
 * 5. NEVER reads/logs/saves student ID, password, cookies, storageState, query params, course titles, or PII.
 * 6. Outputs ONLY sanitized booleans, counts, HTTP statuses, and URL pathnames (no query/hash).
 */

type ExecutionStatus = 'completed' | 'automation_error' | 'blocked' | 'not_run';

interface ObservationRecord {
  tc_id: string;
  requirement_id: string;
  execution_status: ExecutionStatus;
  http_status: number | null;
  url_pathname: string | null;
  observed_summary: string;
  duration_seconds: number;
  notes: string;
}

const ATTEMPT_NO = process.env.CEG_ATTEMPT_NO ?? '2';
const BASE_URL = 'https://door.deu.ac.kr/';
const EVIDENCE_DIR = path.join(process.cwd(), 'local-evidence');
const OBSERVATIONS_PATH = path.join(EVIDENCE_DIR, `ceg-observations-attempt${ATTEMPT_NO}.json`);
const LOGIN_FLAG_PATH = path.join(EVIDENCE_DIR, 'login-ready.flag');

const FORBIDDEN_ACTION_WORDS = [
  '제출',
  '저장',
  '등록',
  '삭제',
  '수정',
  '응시',
  '시작',
  '재생',
  '다운로드',
  '첨부',
  '로그아웃',
  '탈퇴',
  '신청',
  '취소',
  '완료',
  '작성',
  '글쓰기',
  'upload',
  'submit',
  'save',
  'delete',
  'logout',
];

const observations: ObservationRecord[] = [];
let context: BrowserContext;
let page: Page;

function safePathname(rawUrl: string): string | null {
  try {
    return new URL(rawUrl).pathname;
  } catch {
    return null;
  }
}

function isSafeLabel(text: string): boolean {
  const lower = text.trim().toLowerCase();
  if (!lower) return false;
  return !FORBIDDEN_ACTION_WORDS.some((w) => lower.includes(w.toLowerCase()));
}

function recordObs(rec: ObservationRecord): void {
  observations.push(rec);
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  fs.writeFileSync(OBSERVATIONS_PATH, JSON.stringify(observations, null, 2), 'utf-8');
  console.log(
    `[CEG] ${rec.tc_id} | status=${rec.execution_status} | path=${rec.url_pathname ?? 'N/A'} | http=${rec.http_status ?? 'N/A'} | ${rec.observed_summary}`
  );
}

async function countVisible(locator: Locator): Promise<number> {
  const n = Math.min(await locator.count().catch(() => 0), 50);
  let visible = 0;
  for (let i = 0; i < n; i++) {
    if (await locator.nth(i).isVisible().catch(() => false)) visible++;
  }
  return visible;
}

async function waitForHumanLogin(timeoutMs = 5 * 60 * 1000): Promise<'auto' | 'flag'> {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  if (fs.existsSync(LOGIN_FLAG_PATH)) {
    fs.unlinkSync(LOGIN_FLAG_PATH);
  }

  console.log('\n=====================================================================');
  console.log('[수동 로그인 대기] 열린 Chromium 창에서 본인 학생 계정으로 직접 로그인하세요.');
  console.log('학번·비밀번호·세션은 스크립트에 입력하거나 저장하지 않습니다.');
  console.log('로그인 완료(로그인 화면 이탈 및 로그아웃/학생 메뉴 표시) 시 자동으로 다음 단계로 진행됩니다.');
  console.log('(자동 감지가 지연될 경우 다른 PowerShell 창에서 아래 명령으로 즉시 진행 가능)');
  console.log(`  New-Item -ItemType File -Force "${LOGIN_FLAG_PATH}"`);
  console.log('=====================================================================\n');

  const startPath = safePathname(page.url());
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (page.isClosed()) {
      throw new Error('로그인 대기 중 브라우저 창이 닫혔습니다.');
    }

    if (fs.existsSync(LOGIN_FLAG_PATH)) {
      fs.unlinkSync(LOGIN_FLAG_PATH);
      console.log('[CEG] 수동 진행 신호 파일(login-ready.flag) 확인 — 다음 단계로 진행합니다.');
      await gentleWait(1000);
      return 'flag';
    }

    const currentUrl = page.url();
    const currentHost = (() => {
      try {
        return new URL(currentUrl).hostname;
      } catch {
        return '';
      }
    })();
    const currentPath = safePathname(currentUrl);

    if (currentHost === 'door.deu.ac.kr') {
      const pwCount = await countVisible(page.locator('input[type="password"]'));
      const hasLogoutText = await countVisible(page.locator('a, button').filter({ hasText: /로그아웃|logout/i }));

      const leftLoginPage =
        currentPath !== null &&
        currentPath !== startPath &&
        !/\/account\/index|\/login/i.test(currentPath);

      if ((pwCount === 0 && hasLogoutText > 0) || (leftLoginPage && pwCount === 0)) {
        await gentleWait(1500);
        const finalPw = await countVisible(page.locator('input[type="password"]'));
        if (finalPw === 0) {
          console.log('[CEG] 로그인 완료 자동 감지 — 다음 단계로 진행합니다.');
          return 'auto';
        }
      }
    }

    await page.waitForTimeout(1000);
  }

  throw new Error('수동 로그인 대기 시간(5분) 초과');
}

async function gentleWait(ms = 1000): Promise<void> {
  await page.waitForTimeout(ms);
}

async function findSafeLinkByKeywords(keywords: string[]): Promise<Locator | null> {
  const candidates = page.locator('a, button, [role="tab"], [role="menuitem"], li > a');
  const count = Math.min(await candidates.count(), 250);
  for (let i = 0; i < count; i++) {
    const el = candidates.nth(i);
    if (!(await el.isVisible().catch(() => false))) continue;
    const text = (await el.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    if (!text || text.length > 40) continue;
    if (!isSafeLabel(text)) continue;
    if (keywords.some((kw) => text.includes(kw))) {
      return el;
    }
  }
  return null;
}

const SAFE_POPUP_CLOSE_WORDS = [
  '닫기',
  '창닫기',
  'close',
  '×',
  '✕',
  '✖',
  '오늘 하루 보지 않기',
  '오늘하루 보지않기',
  '오늘 그만 보기',
  '다시 보지 않기',
  '하루 동안 보지 않기',
];

function isSafeCloseLabel(rawText: string, ariaLabel: string): boolean {
  const t = rawText.replace(/\s+/g, ' ').trim().toLowerCase();
  const a = ariaLabel.replace(/\s+/g, ' ').trim().toLowerCase();
  if (!isSafeLabel(t) && t.length > 0) return false;
  if (!isSafeLabel(a) && a.length > 0) return false;
  if (a === 'close' || a === '닫기') return true;
  if (t === 'x') return true;
  return SAFE_POPUP_CLOSE_WORDS.some((w) => t === w.toLowerCase() || (t.length <= 16 && t.includes(w.toLowerCase())));
}

async function dismissSafePopups(maxRounds = 8): Promise<number> {
  let closed = 0;

  const popupContainerSelector = [
    '.modal',
    '[role="dialog"]',
    '.ui-dialog',
    '.popup',
    '[class*="popup" i]',
    '[class*="layer" i]',
    '[id*="popup" i]',
    '[id*="modal" i]',
    '[id*="layer" i]',
    '.dialog',
    '.fancybox-wrap',
    '.swal2-popup',
    '.bootbox',
  ].join(', ');

  for (let round = 0; round < maxRounds; round++) {
    let clickedInRound = false;

    const containers = page.locator(popupContainerSelector);
    const cCount = Math.min(await containers.count().catch(() => 0), 20);
    for (let i = 0; i < cCount; i++) {
      const container = containers.nth(i);
      if (!(await container.isVisible().catch(() => false))) continue;

      const btns = container.locator('button, a, span[role="button"], input[type="button"], [class*="close" i], [onclick*="close" i], [onclick*="hide" i]');
      const bCount = Math.min(await btns.count().catch(() => 0), 30);
      for (let j = bCount - 1; j >= 0; j--) {
        const btn = btns.nth(j);
        if (!(await btn.isVisible().catch(() => false))) continue;
        const text = (await btn.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
        const aria = (await btn.getAttribute('aria-label').catch(() => '')) ?? '';
        const cls = (await btn.getAttribute('class').catch(() => '')) ?? '';
        const onclick = (await btn.getAttribute('onclick').catch(() => '')) ?? '';
        const looksLikeCloseClass = /close|btn[-_]?x/i.test(cls) && text.length <= 4;
        const looksLikeCloseOnclick = /close|hide/i.test(onclick) && (text.length === 0 || isSafeCloseLabel(text, aria));
        if (isSafeCloseLabel(text, aria) || looksLikeCloseClass || looksLikeCloseOnclick) {
          if (!isSafeLabel(text) || !isSafeLabel(aria)) continue;
          const ok = await btn.click({ timeout: 2500 }).then(() => true).catch(() => false);
          if (ok) {
            closed++;
            clickedInRound = true;
            await page.waitForTimeout(400);
            break;
          }
        }
      }
      if (clickedInRound) break;
    }

    if (!clickedInRound) {
      const closeBtns = page.locator('button, a').filter({ hasText: /^\s*(닫기|창닫기|close|×|✕)\s*$/i });
      const n = Math.min(await closeBtns.count().catch(() => 0), 10);
      for (let i = n - 1; i >= 0; i--) {
        const btn = closeBtns.nth(i);
        if (!(await btn.isVisible().catch(() => false))) continue;
        const ok = await btn.click({ timeout: 2000 }).then(() => true).catch(() => false);
        if (ok) {
          closed++;
          clickedInRound = true;
          await page.waitForTimeout(400);
          break;
        }
      }
    }

    if (!clickedInRound) {
      const backdropVisible = await countVisible(page.locator('.modal-backdrop, .ui-widget-overlay, [class*="dim" i], [class*="overlay" i], [role="dialog"]'));
      if (backdropVisible > 0) {
        await page.keyboard.press('Escape').catch(() => undefined);
        await page.waitForTimeout(400);
      }
      break;
    }
  }

  if (closed > 0) {
    console.log(`[CEG] 안전 팝업 닫기 완료 (closed=${closed})`);
  }
  return closed;
}

async function safeClickAndWait(el: Locator): Promise<number | null> {
  let status: number | null = null;
  const onResp = (res: { url: () => string; status: () => number; request: () => { resourceType: () => string } }) => {
    if (res.request().resourceType() === 'document' && res.url().startsWith('https://door.deu.ac.kr')) {
      status = res.status();
    }
  };
  page.on('response', onResp);
  try {
    try {
      await el.click({ timeout: 4000 });
    } catch {
      await dismissSafePopups(5);
      await el.click({ timeout: 6000 });
    }
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => undefined);
    await gentleWait(1000);
  } finally {
    page.off('response', onResp);
  }
  return status;
}

async function countStructuralElements(selector: string): Promise<number> {
  try {
    return await page.locator(selector).count();
  } catch {
    return 0;
  }
}

async function runTimedCheck(
  tc_id: string,
  requirement_id: string,
  fn: () => Promise<{ execution_status: ExecutionStatus; http_status: number | null; observed_summary: string; notes?: string }>
): Promise<void> {
  const start = Date.now();
  try {
    const res = await fn();
    recordObs({
      tc_id,
      requirement_id,
      execution_status: res.execution_status,
      http_status: res.http_status,
      url_pathname: safePathname(page.url()),
      observed_summary: res.observed_summary,
      duration_seconds: Number(((Date.now() - start) / 1000).toFixed(2)),
      notes: res.notes ?? '',
    });
  } catch (err) {
    recordObs({
      tc_id,
      requirement_id,
      execution_status: 'automation_error',
      http_status: null,
      url_pathname: safePathname(page.url()),
      observed_summary: '스크립트 예외 발생(제품 결함 단정 금지)',
      duration_seconds: Number(((Date.now() - start) / 1000).toFixed(2)),
      notes: err instanceof Error ? err.name : 'UnknownError',
    });
  }
}

test.describe.serial('DOOR CEG Read-Only Verification', () => {
  let homePathname: string | null = null;
  let classroomListEntered = false;
  let classroomEntered = false;
  let contentEntered = false;
  let extracurrEntered = false;

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
    if (fs.existsSync(OBSERVATIONS_PATH)) {
      const ts = new Date().toISOString().replace(/[:.]/g, '-');
      const archivePath = path.join(EVIDENCE_DIR, `ceg-observations-attempt${ATTEMPT_NO}-archive-${ts}.json`);
      fs.copyFileSync(OBSERVATIONS_PATH, archivePath);
      console.log(`[CEG] 기존 attempt ${ATTEMPT_NO} 결과 백업 완료 -> ${path.basename(archivePath)}`);
    }
    console.log(`[CEG] 실행 시도 번호: attempt_no=${ATTEMPT_NO} -> ${path.basename(OBSERVATIONS_PATH)}`);
    context = await browser.newContext();
    page = await context.newPage();
    page.on('dialog', async (dialog) => {
      console.log(`[CEG] 브라우저 dialog 안전 닫기(dismiss) | type=${dialog.type()}`);
      await dialog.dismiss().catch(() => undefined);
    });
  });

  test.afterAll(async () => {
    await context?.close();
  });

  test('Phase 1: 비로그인 안전 조회 (TC-002, TC-003, TC-008)', async () => {
    let landingStatus: number | null = null;

    await runTimedCheck('CEG-TC-002', 'DOOR-REQ-STU-001', async () => {
      const resp = await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      landingStatus = resp?.status() ?? null;
      await gentleWait(1000);
      const bodyLen = await page.locator('body').evaluate((el) => (el.textContent ?? '').trim().length);
      return {
        execution_status: 'completed',
        http_status: landingStatus,
        observed_summary: `초기 화면 로드 완료(hasText=${bodyLen > 0}, status=${landingStatus})`,
      };
    });

    await runTimedCheck('CEG-TC-003', 'DOOR-REQ-STU-002', async () => {
      let pwCount = await countStructuralElements('input[type="password"]');
      let httpStatus: number | null = landingStatus;
      if (pwCount === 0) {
        const loginLink = await findSafeLinkByKeywords(['로그인', 'LOGIN', 'Login']);
        if (!loginLink) {
          return {
            execution_status: 'blocked',
            http_status: null,
            observed_summary: '로그인 입력 필드 및 안전 진입 링크를 자동 식별하지 못함',
          };
        }
        httpStatus = await safeClickAndWait(loginLink);
        pwCount = await countStructuralElements('input[type="password"]');
      }
      const textInputCount = await countStructuralElements('input[type="text"], input[name*="id" i], input[name*="user" i]');
      return {
        execution_status: 'completed',
        http_status: httpStatus,
        observed_summary: `로그인 화면 UI 확인(passwordInputs=${pwCount}, idLikeInputs=${textInputCount})`,
      };
    });

    await runTimedCheck('CEG-TC-008', 'DOOR-REQ-STU-006', async () => {
      const resp = await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await gentleWait(800);
      const contentLink = await findSafeLinkByKeywords(['콘텐츠', 'DOOR 콘텐츠', '컨텐츠']);
      if (!contentLink) {
        return {
          execution_status: 'completed',
          http_status: resp?.status() ?? null,
          observed_summary: '비로그인 초기 화면에서 콘텐츠 메뉴 링크 미노출',
        };
      }
      const status = await safeClickAndWait(contentLink);
      const pwCount = await countStructuralElements('input[type="password"]');
      return {
        execution_status: 'completed',
        http_status: status,
        observed_summary: `비로그인 콘텐츠 메뉴 이동 완료(redirectedToLogin=${pwCount > 0})`,
      };
    });
  });

  test('Phase 2: 수동 로그인 대기 및 인증 후 안전 조회 (TC-009~059 allowed 후보)', async () => {
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await gentleWait(500);
    const loginTrigger = await waitForHumanLogin();
    homePathname = safePathname(page.url());
    console.log(`[CEG] 수동 로그인 확인 완료 | mode=${loginTrigger} | homePath=${homePathname ?? 'N/A'}`);
    await gentleWait(1000);
    await dismissSafePopups(8);

    await runTimedCheck('CEG-TC-009', 'DOOR-REQ-STU-006', async () => {
      const link = await findSafeLinkByKeywords(['DOOR 콘텐츠', '콘텐츠', '컨텐츠']);
      if (!link) {
        return { execution_status: 'blocked', http_status: null, observed_summary: '콘텐츠 메뉴 링크 미확인' };
      }
      const status = await safeClickAndWait(link);
      contentEntered = true;
      const listCount = await countStructuralElements('ul li, table tbody tr, .card, .list-item');
      return {
        execution_status: 'completed',
        http_status: status,
        observed_summary: `콘텐츠 영역 진입 완료(structuralItems=${listCount})`,
      };
    });

    await runTimedCheck('CEG-TC-010', 'DOOR-REQ-STU-007', async () => {
      if (!contentEntered) return { execution_status: 'blocked', http_status: null, observed_summary: '선행 콘텐츠 메뉴 미진입' };
      const el = await findSafeLinkByKeywords(['테마']);
      if (!el) return { execution_status: 'blocked', http_status: null, observed_summary: '테마별 분류 UI 미확인' };
      const status = await safeClickAndWait(el);
      const listCount = await countStructuralElements('table tbody tr, .card, .list-item, [class*="list"] li');
      return {
        execution_status: 'completed',
        http_status: status,
        observed_summary: `테마별 분류 클릭 완료(structuralItems=${listCount})`,
      };
    });

    await runTimedCheck('CEG-TC-011', 'DOOR-REQ-STU-008', async () => {
      if (!contentEntered) return { execution_status: 'blocked', http_status: null, observed_summary: '선행 콘텐츠 메뉴 미진입' };
      const el = await findSafeLinkByKeywords(['전공']);
      if (!el) return { execution_status: 'blocked', http_status: null, observed_summary: '전공별 분류 UI 미확인' };
      const status = await safeClickAndWait(el);
      const listCount = await countStructuralElements('table tbody tr, .card, .list-item, [class*="list"] li');
      return {
        execution_status: 'completed',
        http_status: status,
        observed_summary: `전공별 분류 클릭 완료(structuralItems=${listCount})`,
      };
    });

    await runTimedCheck('CEG-TC-012', 'DOOR-REQ-STU-007;DOOR-REQ-STU-008', async () => {
      if (!contentEntered) return { execution_status: 'blocked', http_status: null, observed_summary: '선행 콘텐츠 메뉴 미진입' };
      const themeEl = await findSafeLinkByKeywords(['테마']);
      const majorEl = await findSafeLinkByKeywords(['전공']);
      if (!themeEl || !majorEl) {
        return { execution_status: 'blocked', http_status: null, observed_summary: '테마/전공 UI 동시 식별 불가' };
      }
      const themeTag = await themeEl.evaluate((e) => e.tagName.toLowerCase());
      const majorTag = await majorEl.evaluate((e) => e.tagName.toLowerCase());
      const hasCheckbox = (await countStructuralElements('input[type="checkbox"]')) > 0;
      const hasMultiSelect = (await countStructuralElements('select[multiple]')) > 0;
      return {
        execution_status: 'completed',
        http_status: null,
        observed_summary: `복합 필터 구조 확인(themeTag=${themeTag}, majorTag=${majorTag}, hasCheckbox=${hasCheckbox}, hasMultiSelect=${hasMultiSelect})`,
      };
    });

    await runTimedCheck('CEG-TC-013', 'DOOR-REQ-STU-010', async () => {
      if (!contentEntered) return { execution_status: 'blocked', http_status: null, observed_summary: '선행 콘텐츠 메뉴 미진입' };
      const searchInput = await countStructuralElements('input[type="search"], input[placeholder*="검색"], input[name*="search" i], input[name*="keyword" i]');
      return {
        execution_status: 'completed',
        http_status: null,
        observed_summary: `콘텐츠 검색 UI 존재 여부 확인(searchInputCount=${searchInput}, 검색어 미제출·구조만 확인)`,
      };
    });

    if (homePathname) {
      await page.goto(`https://door.deu.ac.kr${homePathname}`, { waitUntil: 'domcontentloaded' }).catch(() => undefined);
      await gentleWait(800);
      await dismissSafePopups(6);
    }

    await runTimedCheck('CEG-TC-015', 'DOOR-REQ-STU-011', async () => {
      const link = await findSafeLinkByKeywords(['강의실', '내 강의실', '수강과목', '강좌']);
      if (!link) return { execution_status: 'blocked', http_status: null, observed_summary: '강의실 메뉴 링크 미확인' };
      const status = await safeClickAndWait(link);
      await dismissSafePopups(4);
      classroomListEntered = true;
      const selectCount = await countStructuralElements('select');
      return {
        execution_status: 'completed',
        http_status: status,
        observed_summary: `강의실 영역 진입 완료(selectCount=${selectCount})`,
      };
    });

    let hasYearAndTermSelect = false;
    await runTimedCheck('CEG-TC-016', 'DOOR-REQ-STU-012;DOOR-REQ-STU-013;DOOR-REQ-STU-014', async () => {
      if (!classroomListEntered) {
        return { execution_status: 'blocked', http_status: null, observed_summary: '선행 강의실 목록 미진입' };
      }
      const selects = page.locator('select');
      const selectCount = await selects.count();
      const optionCounts: number[] = [];
      for (let i = 0; i < Math.min(selectCount, 5); i++) {
        optionCounts.push(await selects.nth(i).locator('option').count());
      }
      hasYearAndTermSelect = selectCount >= 2;
      const hasEmptyOption = await selects.evaluateAll((els) =>
        els.some((el) => Array.from((el as HTMLSelectElement).options).some((o) => o.value === ''))
      );
      return {
        execution_status: selectCount > 0 ? 'completed' : 'blocked',
        http_status: null,
        observed_summary: `연도·학기 select 구조 확인(selectCount=${selectCount}, optionCounts=${optionCounts.join('/')}, hasEmptyOption=${hasEmptyOption})`,
      };
    });

    await runTimedCheck('CEG-TC-017', 'DOOR-REQ-STU-012;DOOR-REQ-STU-013;DOOR-REQ-STU-014', async () => {
      if (!classroomListEntered) {
        return { execution_status: 'blocked', http_status: null, observed_summary: '선행 강의실 목록 미진입' };
      }
      const tableRows = await countStructuralElements('table tbody tr');
      const enterLinks = await countStructuralElements('a:has-text("입장"), button:has-text("입장"), a:has-text("강의실")');
      return {
        execution_status: 'completed',
        http_status: null,
        observed_summary: `현재 선택 연도·학기 강좌 목록 구조 확인(tableRows=${tableRows}, enterControls=${enterLinks}, hasYearAndTermSelect=${hasYearAndTermSelect})`,
      };
    });

    await runTimedCheck('CEG-TC-018', 'DOOR-REQ-STU-012;DOOR-REQ-STU-013;DOOR-REQ-STU-014', async () => {
      return {
        execution_status: 'not_run',
        http_status: null,
        observed_summary: '수강 이력 없는 연도·학기 자동 선택은 계정 데이터 의존으로 보수적 미실행',
        notes: '필요 시 사람이 빈 연도·학기 존재 여부를 지정해 별도 확인',
      };
    });

    await runTimedCheck('CEG-TC-019', 'DOOR-REQ-STU-015;DOOR-REQ-STU-018', async () => {
      const enterBtn = await findSafeLinkByKeywords(['입장', '강의실 입장', '바로가기']);
      if (!enterBtn) {
        return { execution_status: 'blocked', http_status: null, observed_summary: '강좌 입장 컨트롤을 안전 식별하지 못함' };
      }
      const status = await safeClickAndWait(enterBtn);
      classroomEntered = true;
      const hasWeekText = await page.locator('body').evaluate((el) => (el.textContent ?? '').includes('주차'));
      return {
        execution_status: 'completed',
        http_status: status,
        observed_summary: `강의실 입장 완료(hasWeekLabel=${hasWeekText})`,
      };
    });

    const checkClassroomMenu = async (tc: string, req: string, keywords: string[], desc: string) => {
      await runTimedCheck(tc, req, async () => {
        if (!classroomEntered) {
          return { execution_status: 'blocked', http_status: null, observed_summary: '선행 강의실 미입장' };
        }
        const el = await findSafeLinkByKeywords(keywords);
        if (!el) {
          return { execution_status: 'blocked', http_status: null, observed_summary: `${desc} 메뉴 미확인(후보 미제공 또는 명칭 상이 가능)` };
        }
        const status = await safeClickAndWait(el);
        const rows = await countStructuralElements('table tbody tr, .list-item, [class*="board"] li');
        return {
          execution_status: 'completed',
          http_status: status,
          observed_summary: `${desc} 화면 진입 완료(structuralRows=${rows})`,
        };
      });
    };

    await checkClassroomMenu('CEG-TC-021', 'DOOR-REQ-STU-021', ['온라인', '영상 강의', '주차별'], '온라인 강의 목록');
    await runTimedCheck('CEG-TC-022', 'DOOR-REQ-STU-021', async () => {
      return {
        execution_status: 'not_run',
        http_status: null,
        observed_summary: '온라인 강의 미제공 강좌 조건은 계정 보유 강좌 데이터 의존으로 미실행',
      };
    });
    await checkClassroomMenu('CEG-TC-025', 'DOOR-REQ-STU-024;DOOR-REQ-STU-025', ['출결', '출석', '학습현황', '학습 현황'], '학습 현황·출결');
    await runTimedCheck('CEG-TC-026', 'DOOR-REQ-STU-024;DOOR-REQ-STU-025', async () => {
      return {
        execution_status: 'not_run',
        http_status: null,
        observed_summary: '출석 미충족 상태 데이터 존재 여부는 개인 학업 기록이므로 자동 판별 미실행',
      };
    });

    await checkClassroomMenu('CEG-TC-027', 'DOOR-REQ-STU-026', ['과제'], '과제 목록(미배정 여부 확인)');
    await runTimedCheck('CEG-TC-028', 'DOOR-REQ-STU-026;DOOR-REQ-STU-027;DOOR-REQ-STU-030;DOOR-REQ-STU-033', async () => {
      if (!classroomEntered) return { execution_status: 'blocked', http_status: null, observed_summary: '선행 강의실 미입장' };
      const rows = await countStructuralElements('table tbody tr');
      const hasPeriodText = await page.locator('body').evaluate((el) => /기간|마감|제출/.test(el.textContent ?? ''));
      return {
        execution_status: 'completed',
        http_status: null,
        observed_summary: `과제 목록 화면 읽기 전용 확인(tableRows=${rows}, hasPeriodOrStatusKeyword=${hasPeriodText}, 상세 조작 미실행)`,
      };
    });
    await checkClassroomMenu('CEG-TC-034', 'DOOR-REQ-STU-036', ['학습평가', '성적', '평가'], '과제 평가 결과(공개 여부)');
    await runTimedCheck('CEG-TC-035', 'DOOR-REQ-STU-036', async () => {
      return {
        execution_status: 'not_run',
        http_status: null,
        observed_summary: '미공개 평가 결과 구분은 실제 성적 공개 상태 의존으로 자동 판별 미실행',
      };
    });

    await checkClassroomMenu('CEG-TC-036', 'DOOR-REQ-STU-043;DOOR-REQ-STU-037', ['퀴즈', '학습평가'], '학습평가·퀴즈 목록');
    await runTimedCheck('CEG-TC-037', 'DOOR-REQ-STU-043;DOOR-REQ-STU-037;DOOR-REQ-STU-038;DOOR-REQ-STU-042', async () => {
      if (!classroomEntered) return { execution_status: 'blocked', http_status: null, observed_summary: '선행 강의실 미입장' };
      const hasQuizKeyword = await page.locator('body').evaluate((el) => /퀴즈|시험|응시/.test(el.textContent ?? ''));
      const rows = await countStructuralElements('table tbody tr');
      return {
        execution_status: 'completed',
        http_status: null,
        observed_summary: `퀴즈 목록·안내 영역 구조 확인(tableRows=${rows}, hasQuizKeyword=${hasQuizKeyword}, 응시 시작 절대 미클릭)`,
      };
    });

    await checkClassroomMenu('CEG-TC-042', 'DOOR-REQ-STU-044', ['공지', '공지사항'], '공지사항 목록');
    await checkClassroomMenu('CEG-TC-044', 'DOOR-REQ-STU-046', ['강의자료', '수업자료', '자료실'], '강의자료 목록');
    await checkClassroomMenu('CEG-TC-047', 'DOOR-REQ-STU-049', ['Q&A', '질의응답', '질문'], 'Q&A 목록');
    await checkClassroomMenu('CEG-TC-050', 'DOOR-REQ-STU-052', ['상담', '1:1'], '1:1 교수상담 목록');
    await checkClassroomMenu('CEG-TC-052', 'DOOR-REQ-STU-054', ['토론'], '토론 목록');
    await checkClassroomMenu('CEG-TC-055', 'DOOR-REQ-STU-057;DOOR-REQ-STU-058', ['팀', '프로젝트', '조별'], '팀 프로젝트 목록');

    if (homePathname) {
      await page.goto(`https://door.deu.ac.kr${homePathname}`, { waitUntil: 'domcontentloaded' }).catch(() => undefined);
      await gentleWait(800);
      await dismissSafePopups(6);
    }

    await runTimedCheck('CEG-TC-058', 'DOOR-REQ-STU-060;DOOR-REQ-STU-061', async () => {
      const link = await findSafeLinkByKeywords(['비교과']);
      if (!link) return { execution_status: 'blocked', http_status: null, observed_summary: '비교과 메뉴 링크 미확인' };
      const status = await safeClickAndWait(link);
      extracurrEntered = true;
      const rows = await countStructuralElements('table tbody tr, .list-item, .card');
      return {
        execution_status: 'completed',
        http_status: status,
        observed_summary: `비교과 메뉴 및 과정 목록 확인(structuralItems=${rows})`,
      };
    });

    await runTimedCheck('CEG-TC-057', 'DOOR-REQ-STU-060;DOOR-REQ-STU-061', async () => {
      return {
        execution_status: 'not_run',
        http_status: null,
        observed_summary: '등록 비교과 과정 0건 조건은 실제 계정 등록 상태 의존으로 별도 판정',
      };
    });

    await runTimedCheck('CEG-TC-059', 'DOOR-REQ-STU-062', async () => {
      if (!extracurrEntered) return { execution_status: 'blocked', http_status: null, observed_summary: '선행 비교과 메뉴 미진입' };
      const enterBtn = await findSafeLinkByKeywords(['입장', '강의실 입장', '과정 보기']);
      if (!enterBtn) {
        return { execution_status: 'blocked', http_status: null, observed_summary: '등록 비교과 과정 입장 버튼 미확인' };
      }
      const status = await safeClickAndWait(enterBtn);
      return {
        execution_status: 'completed',
        http_status: status,
        observed_summary: '비교과 과정 강의실 입장 화면 확인 완료(영상 열기·재생 미실행)',
      };
    });
  });
});
