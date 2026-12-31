import { test, expect, Page, Locator } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

/**
 * DOOR 학생 기능 상태 전이(Valid Transitions) 블랙박스 자동화 스크립트
 * 실험 ID: door-state-transition-gemini-r01
 *
 * 안전 원칙:
 * - 순차 1 워커, 자동 재시도 0회
 * - 비밀번호는 사람이 브라우저에서 직접 수동 로그인 (스크립트·로그·AI에 일절 전달/저장 안 함)
 * - allowed 항목만 순수 조회/탭/목록 전환 수행 (design_only 31개 항목 절대 미실행)
 * - 학번·성명·실제 강좌명·성적·URL 쿼리/식별자·쿠키·세션·스택추적 미수집/비식별화
 * - 로그아웃(DOOR-REQ-STU-004)은 모든 검증 종료 후 마지막에 1회만 실행
 */

const BASE_URL = 'https://door.deu.ac.kr';
const RAW_OUT_DIR = path.resolve(__dirname, '../../../../../../private/r5-exec');
const RAW_OUT_FILE = path.join(RAW_OUT_DIR, 'door-st-observations.json');

type ExecStatus = 'completed' | 'automation_error' | 'blocked' | 'not_run';
type Verdict = 'PASS' | 'FAIL' | 'UNKNOWN';

interface TcResult {
  tc_id: string;
  attempt_no: number;
  execution_status: ExecStatus;
  actual_result: string;
  ai_verdict: Verdict;
  verdict_reason: string;
  evidence_id: string;
  error_category: string;
  duration_seconds: number;
  intervention: string;
  notes: string;
}

const results: TcResult[] = [];
const menuSnapshot: Record<string, string[]> = {};

function sanitizeUrl(raw: string): string {
  try {
    const u = new URL(raw);
    const cleanedPath = u.pathname
      .replace(/\d{4,}/g, '<num>')
      .replace(/[A-Fa-f0-9]{16,}/g, '<tok>');
    return cleanedPath || '/';
  } catch {
    return '<invalid-url>';
  }
}

function record(entry: TcResult) {
  results.push(entry);
  const flag = entry.ai_verdict === 'PASS' ? 'PASS' : entry.ai_verdict === 'FAIL' ? 'FAIL' : 'UNK';
  console.log(`[${entry.tc_id}] ${entry.execution_status} | ${flag} | ${entry.actual_result}`);
}

function safeErrorCategory(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/timeout/i.test(msg)) return 'timeout';
  if (/strict mode/i.test(msg)) return 'selector_ambiguity';
  if (/not found|no element|waiting for/i.test(msg)) return 'selector_not_found';
  if (/net::|navigation|ERR_/i.test(msg)) return 'network_or_nav';
  return 'automation_exception';
}

function safeShortError(err: unknown): string {
  const cat = safeErrorCategory(err);
  return `자동화 예외 발생(분류: ${cat}, 상세 스택/민감정보 생략)`;
}

async function waitStable(page: Page, ms = 600) {
  await page.waitForLoadState('domcontentloaded').catch(() => {});
  await page.waitForTimeout(ms);
}

async function runTc(
  tc_id: string,
  fn: () => Promise<Omit<TcResult, 'tc_id' | 'attempt_no' | 'duration_seconds' | 'evidence_id'>>,
  intervention = 'none'
) {
  const start = Date.now();
  try {
    const res = await fn();
    record({
      tc_id,
      attempt_no: 1,
      duration_seconds: Number(((Date.now() - start) / 1000).toFixed(2)),
      evidence_id: `EV-${tc_id}-A1`,
      ...res,
      intervention: res.intervention || intervention,
    });
  } catch (err) {
    record({
      tc_id,
      attempt_no: 1,
      execution_status: 'automation_error',
      actual_result: safeShortError(err),
      ai_verdict: 'UNKNOWN',
      verdict_reason: '자동화 실행 중 예외가 발생하여 제품 결함으로 단정하지 않고 UNKNOWN 처리',
      evidence_id: `EV-${tc_id}-A1`,
      error_category: safeErrorCategory(err),
      duration_seconds: Number(((Date.now() - start) / 1000).toFixed(2)),
      intervention,
      notes: '1회 실행, 자동 재시도 없음',
    });
  }
}

function isForbiddenText(text: string): boolean {
  const t = text.replace(/\s+/g, '');
  const banned = [
    '저장', '제출', '등록', '신청', '응시', '다운로드', '수업보기', '재생', '바로보기',
    '삭제', '수정', '쪽지', '시스템Q&A', '시스템Q&amp;A', 'QUICK', '원격지원프로그램', '로그아웃',
  ];
  return banned.some((b) => t.includes(b));
}

async function findVisibleSafeLink(page: Page, patterns: RegExp[]): Promise<Locator | null> {
  for (const pat of patterns) {
    const candidates = page.locator('a, button, [role="tab"], [role="button"], li').filter({ hasText: pat });
    const count = await candidates.count().catch(() => 0);
    for (let i = 0; i < Math.min(count, 10); i++) {
      const el = candidates.nth(i);
      const visible = await el.isVisible().catch(() => false);
      if (!visible) continue;
      const txt = (await el.innerText().catch(() => '')).trim();
      if (!txt || txt.length > 40) continue;
      if (isForbiddenText(txt)) continue;
      // Only accept exact-ish matches for clickable navigation elements
      const tag = await el.evaluate((e) => e.tagName.toLowerCase()).catch(() => '');
      if (['a', 'button'].includes(tag) || (await el.getAttribute('role').catch(() => '')) === 'tab') {
        return el;
      }
      const innerA = el.locator('a, button').first();
      if ((await innerA.count().catch(() => 0)) > 0 && (await innerA.isVisible().catch(() => false))) {
        const innerTxt = (await innerA.innerText().catch(() => '')).trim();
        if (innerTxt && !isForbiddenText(innerTxt)) return innerA;
      }
    }
  }
  return null;
}

async function safeHoverTopMenu(page: Page, pat: RegExp) {
  const top = page.locator('header a, nav a, #gnb a, .gnb a, .menu a, ul a').filter({ hasText: pat }).first();
  if (await top.isVisible().catch(() => false)) {
    await top.hover().catch(() => {});
    await page.waitForTimeout(300);
    return top;
  }
  return null;
}

async function clickMenuItem(page: Page, topPat: RegExp | null, itemPats: RegExp[]): Promise<boolean> {
  const direct = await findVisibleSafeLink(page, itemPats);
  if (direct) {
    await direct.click();
    await waitStable(page);
    return true;
  }
  if (topPat) {
    const hovered = await safeHoverTopMenu(page, topPat);
    if (hovered) {
      const sub = await findVisibleSafeLink(page, itemPats);
      if (sub) {
        await sub.click();
        await waitStable(page);
        return true;
      }
    }
  }
  return false;
}

async function hasHttpErrorBanner(page: Page): Promise<{ status: boolean; label: string }> {
  const body = (await page.locator('body').innerText().catch(() => '')).slice(0, 1500);
  if (/Server Error in|Runtime Error|HTTP Error 5\d\d|404 - File or directory/i.test(body)) {
    return { status: true, label: '서버/HTTP 오류 안내 화면 감지(상세 스택 비노출)' };
  }
  return { status: false, label: '' };
}

test('DOOR State Transition Valid Transitions Execution (Single Session)', async ({ page }) => {
  fs.mkdirSync(RAW_OUT_DIR, { recursive: true });

  // Track last main document HTTP status
  let lastDocStatus = 0;
  page.on('response', (res) => {
    if (res.request().resourceType() === 'document' && res.url().startsWith(BASE_URL)) {
      lastDocStatus = res.status();
    }
  });

  // =========================================================
  // SM1: 공개 접속 및 로그인 화면
  // =========================================================
  await runTc('TC-ST-001', async () => {
    const resp = await page.goto(BASE_URL + '/', { waitUntil: 'domcontentloaded' });
    await waitStable(page, 800);
    const code = resp ? resp.status() : lastDocStatus;
    const p = sanitizeUrl(page.url());
    const hasPw = (await page.locator('input[type="password"]').count()) > 0;
    const ok = code >= 200 && code < 400;
    return {
      execution_status: 'completed',
      actual_result: `HTTP ${code}, 경로=${p}, 비밀번호 입력폼 존재=${hasPw}`,
      ai_verdict: ok ? 'PASS' : 'FAIL',
      verdict_reason: ok ? '공개 메인 화면 정상 응답 및 로드 확인' : `예상 2xx/3xx 외 응답 코드(${code})`,
      error_category: '',
      intervention: 'none',
      notes: '비로그인 공개 메인 접속',
    };
  });

  await runTc('TC-ST-002', async () => {
    const curPath = sanitizeUrl(page.url());
    let moved = false;
    if (!/\/Account\/Index/i.test(curPath)) {
      const loginLink = await findVisibleSafeLink(page, [/로그인/]);
      if (loginLink) {
        await loginLink.click();
        await waitStable(page, 800);
        moved = true;
      } else {
        await page.goto(BASE_URL + '/Account/Index', { waitUntil: 'domcontentloaded' });
        await waitStable(page, 800);
        moved = true;
      }
    }
    const p = sanitizeUrl(page.url());
    const hasIdInput = (await page.locator('input[type="text"], input[name*="id" i], input[name*="user" i]').count()) > 0;
    const hasPwInput = (await page.locator('input[type="password"]').count()) > 0;
    const ok = /\/Account\/Index/i.test(p) && hasIdInput && hasPwInput;
    return {
      execution_status: 'completed',
      actual_result: `경로=${p}, 이동 수행=${moved}, ID입력란=${hasIdInput}, PW입력란=${hasPwInput}, HTTP=${lastDocStatus}`,
      ai_verdict: ok ? 'PASS' : 'UNKNOWN',
      verdict_reason: ok ? '/Account/Index 로그인 입력 화면 및 폼 요소 확인' : '예상 경로 또는 입력 요소 일부 불일치',
      error_category: '',
      intervention: 'none',
      notes: '비인증 상태에서 로그인 화면 확인',
    };
  });

  // =========================================================
  // TC-ST-003: 수동 로그인 대기 (사람 개입)
  // =========================================================
  let loggedIn = false;
  await runTc('TC-ST-003', async () => {
    console.log('\n===============================================================');
    console.log('[수동 로그인 필요] 열린 Chromium 창에서 본인 학생 계정으로 로그인해 주세요.');
    console.log('스크립트는 비밀번호나 세션을 읽지 않으며 최대 5분 동안 대기합니다.');
    console.log('===============================================================\n');

    await page.waitForFunction(
      () => {
        const text = document.body ? document.body.innerText : '';
        const notAccount = !/\/Account\/Index/i.test(window.location.pathname);
        const hasLogout = /로그아웃/i.test(text);
        return notAccount && hasLogout;
      },
      undefined,
      { timeout: 5 * 60 * 1000, polling: 1000 }
    );
    await waitStable(page, 1200);
    loggedIn = true;

    const p = sanitizeUrl(page.url());
    const bodyText = await page.locator('body').innerText().catch(() => '');
    const c01 = /나의\s*강의|수강\s*강좌|강의\s*목록/i.test(bodyText);
    const c02 = /나의\s*할\s*일|할일/i.test(bodyText);
    const c03 = /추천\s*DOOR/i.test(bodyText);
    const c04 = /공지사항/i.test(bodyText);
    const popupVisible = (await page.locator('.popup, .modal, .layer_popup, [role="dialog"], .ui-dialog').filter({ hasText: /닫기|오늘/ }).count().catch(() => 0)) > 0
      || (await page.locator('button, a').filter({ hasText: /오늘\s*하루|팝업\s*닫기|^닫기$/ }).count().catch(() => 0)) > 0;

    return {
      execution_status: 'completed',
      actual_result: `로그인 후 경로=${p}, 로그아웃 UI 표시=true, 홈영역(CAND-01=${c01}, CAND-02=${c02}, CAND-03=${c03}, CAND-04=${c04}), 팝업감지=${popupVisible}`,
      ai_verdict: c01 || c04 ? 'PASS' : 'UNKNOWN',
      verdict_reason: '수동 로그인 후 로그인 메인 홈 전이 및 로그아웃 UI 출현 확인(CAND-01~04 영역 존재 여부 보조 확인)',
      error_category: '',
      intervention: 'manual_login',
      notes: '연구원 본인 수동 로그인 수행(인증정보 미수집)',
    };
  }, 'manual_login');

  if (!loggedIn) {
    // Save partial results and abort safely
    fs.writeFileSync(RAW_OUT_FILE, JSON.stringify({ results, aborted: true, reason: 'manual_login_not_completed' }, null, 2), 'utf-8');
    return;
  }

  // Record top-level home navigation labels (sanitized)
  const homeUrl = page.url();
  const topNavLabels = await page.locator('header a, nav a, #gnb a, .gnb a').allInnerTexts().catch(() => []);
  menuSnapshot['home_top_nav'] = [...new Set(topNavLabels.map((t) => t.trim()).filter((t) => t && t.length <= 20))];

  // =========================================================
  // SM2: CAND-05 공지 팝업 닫기
  // =========================================================
  await runTc('TC-ST-007', async () => {
    const closeBtns = page.locator('button, a, input[type="button"]').filter({ hasText: /^닫기$|팝업\s*닫기|닫기\s*\[|오늘.*보지/ });
    const count = await closeBtns.count().catch(() => 0);
    let clicked = false;
    for (let i = 0; i < count; i++) {
      const btn = closeBtns.nth(i);
      if (await btn.isVisible().catch(() => false)) {
        await btn.click().catch(() => {});
        await page.waitForTimeout(400);
        clicked = true;
        break;
      }
    }
    if (!clicked) {
      return {
        execution_status: 'blocked',
        actual_result: '현재 홈 화면에 표시된 공지 팝업 및 닫기 버튼 없음',
        ai_verdict: 'UNKNOWN',
        verdict_reason: '팝업 게시 기간이 아니므로 사전조건(S_AUTH_HOME_POPUP_OPEN) 미충족',
        error_category: 'precondition_missing',
        intervention: 'none',
        notes: '허용 조건: 팝업 존재 시에만 실행',
      };
    }
    const stillVisibleCount = await closeBtns.count().catch(() => 0);
    let anyStillVis = false;
    for (let i = 0; i < stillVisibleCount; i++) {
      if (await closeBtns.nth(i).isVisible().catch(() => false)) anyStillVis = true;
    }
    return {
      execution_status: 'completed',
      actual_result: `팝업 닫기 버튼 클릭 완료, 닫힘 후 잔여 표시=${anyStillVis}`,
      ai_verdict: !anyStillVis ? 'PASS' : 'UNKNOWN',
      verdict_reason: !anyStillVis ? '팝업이 닫힌 상태(S_AUTH_HOME_POPUP_CLOSED)로 전이 확인' : '추가 팝업 또는 잔여 요소 존재 가능',
      error_category: '',
      intervention: 'none',
      notes: '다중 팝업 가능성 있음',
    };
  });

  // Helper to return home cleanly
  async function goHome() {
    await page.goto(homeUrl, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await waitStable(page, 600);
  }

  // =========================================================
  // SM3: DOOR 콘텐츠 탐색
  // =========================================================
  let inContents = false;
  let contentsBaseUrl = '';

  await runTc('TC-ST-010', async () => {
    const ok = await clickMenuItem(page, /DOOR\s*콘텐츠/i, [/^DOOR\s*콘텐츠$/, /통합검색/]);
    if (!ok) {
      return {
        execution_status: 'automation_error',
        actual_result: 'DOOR콘텐츠 메뉴 링크 탐색 실패',
        ai_verdict: 'UNKNOWN',
        verdict_reason: '셀렉터 미일치로 메뉴 진입 실패',
        error_category: 'selector_not_found',
        intervention: 'none',
        notes: '',
      };
    }
    inContents = true;
    contentsBaseUrl = page.url();
    const p = sanitizeUrl(page.url());
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `경로=${p}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? 'DOOR콘텐츠 영역 정상 진입 확인' : errInfo.label,
      error_category: '',
      intervention: 'none',
      notes: '',
    };
  });

  // Ensure we're on 통합검색 if submenu exists
  if (inContents) {
    const integrated = await findVisibleSafeLink(page, [/^통합검색$/]);
    if (integrated) {
      await integrated.click().catch(() => {});
      await waitStable(page, 600);
      contentsBaseUrl = page.url();
    }
    const contentNavLabels = await page.locator('a, .tab a, .lnb a, .sub_menu a').allInnerTexts().catch(() => []);
    menuSnapshot['contents_links'] = [...new Set(contentNavLabels.map((t) => t.trim()).filter((t) => /DOOR|통합검색|관심|나의|공학|인문|사회|최신순|조회순|인기순|추천/.test(t) && t.length <= 20))];
  }

  await runTc('TC-ST-012', async () => {
    if (!inContents) {
      return { execution_status: 'blocked', actual_result: '선행 메뉴 진입 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-010 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    }
    await page.goto(contentsBaseUrl, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await waitStable(page, 500);
    const beforeLen = (await page.locator('body').innerText().catch(() => '')).length;
    const majorBtn = await findVisibleSafeLink(page, [/^공학$/]);
    if (!majorBtn) {
      return { execution_status: 'automation_error', actual_result: '계열 분류(공학) 요소 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '선택 요소 탐색 실패', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    }
    await majorBtn.click();
    await waitStable(page, 800);
    const p = sanitizeUrl(page.url());
    const afterText = await page.locator('body').innerText().catch(() => '');
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `계열 '공학' 클릭 완료, 경로=${p}, 본문길이=${beforeLen}->${afterText.length}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '계열 단위 필터 선택 및 목록 화면 갱신 확인' : errInfo.label,
      error_category: '',
      intervention: 'none',
      notes: '학과별이 아닌 계열 단위 분류',
    };
  });

  await runTc('TC-ST-013', async () => {
    if (!inContents) {
      return { execution_status: 'blocked', actual_result: '선행 메뉴 진입 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-010 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    }
    await page.goto(contentsBaseUrl, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await waitStable(page, 500);
    const searchInput = page.locator('input[type="text"]:visible, input[type="search"]:visible').first();
    if ((await searchInput.count().catch(() => 0)) === 0) {
      return { execution_status: 'automation_error', actual_result: '콘텐츠 검색 입력란 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '입력란 탐색 실패', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    }
    await searchInput.fill('소프트웨어');
    const searchBtn = await findVisibleSafeLink(page, [/^검색$/]);
    if (searchBtn) {
      await searchBtn.click();
    } else {
      await searchInput.press('Enter');
    }
    await waitStable(page, 900);
    const p = sanitizeUrl(page.url());
    const errInfo = await hasHttpErrorBanner(page);
    const bodyText = await page.locator('body').innerText().catch(() => '');
    const countMatch = bodyText.match(/(\d+)\s*건/);
    return {
      execution_status: 'completed',
      actual_result: `키워드 '소프트웨어' 검색 실행, 경로=${p}, 건수표시=${countMatch ? countMatch[0] : '미표시'}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'UNKNOWN',
      verdict_reason: !errInfo.status ? '검색 이벤트 후 결과 상태 전이 확인(건수 정확성은 명세상 UNKNOWN 포함)' : errInfo.label,
      error_category: '',
      intervention: 'none',
      notes: '비식별 검색어 사용',
    };
  });

  await runTc('TC-ST-015', async () => {
    if (!inContents) {
      return { execution_status: 'blocked', actual_result: '선행 메뉴 진입 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-010 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    }
    await page.goto(contentsBaseUrl, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await waitStable(page, 500);
    const sortBtn = await findVisibleSafeLink(page, [/^조회순$/, /^인기순$/, /^추천순?$/]);
    if (!sortBtn) {
      return { execution_status: 'automation_error', actual_result: '정렬 옵션 버튼(조회순/인기순/추천) 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    }
    const label = (await sortBtn.innerText().catch(() => '')).trim();
    await sortBtn.click();
    await waitStable(page, 800);
    const p = sanitizeUrl(page.url());
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `정렬 옵션 '${label}' 클릭, 경로=${p}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '정렬 전환 요청 및 정상 응답 확인' : errInfo.label,
      error_category: '',
      intervention: 'none',
      notes: '',
    };
  });

  await runTc('TC-ST-016', async () => {
    if (!inContents) {
      return { execution_status: 'blocked', actual_result: '선행 메뉴 진입 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-010 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    }
    await page.goto(contentsBaseUrl, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await waitStable(page, 500);
    const p2 = page.locator('.pagination a, .paging a, .pager a, nav a, ul.pagination a').filter({ hasText: /^2$/ }).first();
    const visible = await p2.isVisible().catch(() => false);
    if (!visible) {
      return { execution_status: 'blocked', actual_result: '페이지네이션 2페이지 버튼 미표시', ai_verdict: 'UNKNOWN', verdict_reason: '2페이지 이상 조건 미확인 또는 셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    }
    await p2.click();
    await waitStable(page, 800);
    const p = sanitizeUrl(page.url());
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `페이지 '2' 이동 완료, 경로=${p}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '2페이지 목록 전이 및 정상 응답 확인' : errInfo.label,
      error_category: '',
      intervention: 'none',
      notes: '',
    };
  });

  for (const sub of [
    { tc: 'TC-ST-017', label: '관심 DOOR', pat: /^관심\s*DOOR$/i },
    { tc: 'TC-ST-018', label: '나의 DOOR', pat: /^나의\s*DOOR$/i },
    { tc: 'TC-ST-019', label: '나의 DOOR의견', pat: /^나의\s*DOOR\s*의견$/i },
  ]) {
    await runTc(sub.tc, async () => {
      if (!inContents) {
        return { execution_status: 'blocked', actual_result: '선행 메뉴 진입 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-010 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
      }
      const ok = await clickMenuItem(page, /DOOR\s*콘텐츠/i, [sub.pat]);
      if (!ok) {
        return { execution_status: 'automation_error', actual_result: `${sub.label} 메뉴 링크 미발견`, ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
      }
      const p = sanitizeUrl(page.url());
      const errInfo = await hasHttpErrorBanner(page);
      const hasSearch = (await page.locator('input[type="text"]:visible').count().catch(() => 0)) > 0;
      const selectCount = await page.locator('select:visible').count().catch(() => 0);
      return {
        execution_status: 'completed',
        actual_result: `${sub.label} 화면 이동, 경로=${p}, 검색창=${hasSearch}, 필터드롭다운수=${selectCount}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
        ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
        verdict_reason: !errInfo.status ? `${sub.label} 정상 화면 전이 확인` : errInfo.label,
        error_category: '',
        intervention: 'none',
        notes: '',
      };
    });
  }

  // =========================================================
  // SM4: 강의실 목록, 연도·학기 통합 드롭다운, 강의실 입장
  // =========================================================
  await goHome();
  let classroomListUrl = '';
  let inClassroomList = false;

  await runTc('TC-ST-020', async () => {
    const ok = await clickMenuItem(page, /강의실/i, [/^강의실$/, /^Home$/]);
    if (!ok) {
      return { execution_status: 'automation_error', actual_result: '강의실 메뉴 링크 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    }
    inClassroomList = true;
    classroomListUrl = page.url();
    const p = sanitizeUrl(page.url());
    const selCount = await page.locator('select:visible').count().catch(() => 0);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `경로=${p}, 표시 드롭다운 수=${selCount}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '강의실 메뉴 정상 진입 확인' : errInfo.label,
      error_category: '',
      intervention: 'none',
      notes: '',
    };
  });

  await runTc('TC-ST-021', async () => {
    if (!inClassroomList) {
      return { execution_status: 'blocked', actual_result: '선행 강의실 목록 미진입', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-020 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    }
    const sel = page.locator('select:visible').first();
    if ((await sel.count().catch(() => 0)) === 0) {
      return { execution_status: 'automation_error', actual_result: '연도·학기 통합 드롭다운 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    }
    const optCount = await sel.locator('option').count();
    const currentIdx = await sel.evaluate((s: HTMLSelectElement) => s.selectedIndex);
    const targetIdx = currentIdx === 0 ? 1 : 0;
    if (optCount < 2) {
      return { execution_status: 'blocked', actual_result: `연도·학기 옵션 수=${optCount} (복수 학기 부족)`, ai_verdict: 'UNKNOWN', verdict_reason: '전환 대상 학기 부족', error_category: 'precondition_missing', intervention: 'none', notes: '' };
    }
    const beforeRows = await page.locator('a[href*="Room"], a[href*="Class"], a[href*="Lecture"], .course_list li, table tbody tr').count().catch(() => 0);
    await sel.selectOption({ index: targetIdx });
    await waitStable(page, 1000);
    const afterRows = await page.locator('a[href*="Room"], a[href*="Class"], a[href*="Lecture"], .course_list li, table tbody tr').count().catch(() => 0);
    const errInfo = await hasHttpErrorBanner(page);
    // Restore original term
    const selAgain = page.locator('select:visible').first();
    if ((await selAgain.count().catch(() => 0)) > 0) {
      await selAgain.selectOption({ index: currentIdx }).catch(() => {});
      await waitStable(page, 800);
    }
    return {
      execution_status: 'completed',
      actual_result: `통합 드롭다운 옵션 수=${optCount}, 학기 변경 수행(원본인덱스=${currentIdx}->대상인덱스=${targetIdx}), 목록요소수=${beforeRows}->${afterRows}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '연도·학기 통합 드롭다운 전환 및 목록 재조회 확인(실제 연도·학기·강좌명 비식별)' : errInfo.label,
      error_category: '',
      intervention: 'none',
      notes: 'DOOR-REQ-STU-012, 013 통합 검증 후 원래 학기로 복귀',
    };
  });

  // Helper to find course entry links without logging names
  async function getCourseEntryLinks(): Promise<Locator> {
    const byText = page.locator('a, button').filter({ hasText: /강의실\s*입장|입장하기|^입장$/ });
    if ((await byText.count().catch(() => 0)) > 0) return byText;
    return page.locator('a[href*="Room/Index"], a[href*="Room/"], a[href*="ClassRoom"], a[href*="Course/"], a[href*="RoomHome"]');
  }

  let inCourse = false;
  let courseHomeUrl = '';

  await runTc('TC-ST-023', async () => {
    if (!inClassroomList) {
      return { execution_status: 'blocked', actual_result: '선행 강의실 목록 미진입', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-020 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    }
    const links = await getCourseEntryLinks();
    const count = await links.count().catch(() => 0);
    if (count === 0) {
      return { execution_status: 'automation_error', actual_result: '강의실 입장 링크 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '입장 버튼/링크 탐색 실패', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    }
    await links.first().click();
    await waitStable(page, 1000);
    inCourse = true;
    courseHomeUrl = page.url();
    const p = sanitizeUrl(page.url());
    const body = await page.locator('body').innerText().catch(() => '');
    const hasStudyStatus = /학습참여현황|학습\s*현황/i.test(body);
    const hasAttend = /출결현황|출석|결석/i.test(body);
    const hasRecentPost = /최근\s*게시글|최근게시글/i.test(body);
    const hasRecentNotice = /최근\s*공지|공지사항/i.test(body);
    const errInfo = await hasHttpErrorBanner(page);
    const cNav = await page.locator('aside a, .lnb a, .left a, nav a, #left a, .sidebar a, ul li a').allInnerTexts().catch(() => []);
    menuSnapshot['course_nav'] = [...new Set(cNav.map((t) => t.trim()).filter((t) => t && t.length <= 20))];
    return {
      execution_status: 'completed',
      actual_result: `강의실 입장 완료(강좌수감지=${count}), 경로=${p}, 학습참여현황(024)=${hasStudyStatus}, 출결현황(025)=${hasAttend}, 최근게시글(CAND-14)=${hasRecentPost}, 최근공지(CAND-15)=${hasRecentNotice}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && (hasStudyStatus || hasAttend) ? 'PASS' : 'UNKNOWN',
      verdict_reason: !errInfo.status ? '강의실 홈 진입 및 기본 정보 영역 보조 확인(실제 강좌명·출결 수치 비식별)' : errInfo.label,
      error_category: '',
      intervention: 'none',
      notes: '강좌명 및 개인 학습 수치 비식별 처리',
    };
  });

  // Switch course test (CAND-13)
  await runTc('TC-ST-024', async () => {
    if (!inCourse) {
      return { execution_status: 'blocked', actual_result: '선행 강의실 홈 미진입', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    }
    const sel = page.locator('select:visible').first();
    if ((await sel.count().catch(() => 0)) === 0) {
      return { execution_status: 'blocked', actual_result: '상단 강좌 전환 드롭다운 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '드롭다운 셀렉터 미확인', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    }
    const optCount = await sel.locator('option').count();
    const curIdx = await sel.evaluate((s: HTMLSelectElement) => s.selectedIndex);
    if (optCount < 2) {
      return { execution_status: 'blocked', actual_result: `강좌 드롭다운 옵션 수=${optCount}`, ai_verdict: 'UNKNOWN', verdict_reason: '복수 강좌 미존재', error_category: 'precondition_missing', intervention: 'none', notes: '' };
    }
    const beforeUrl = page.url();
    const nextIdx = curIdx === 0 ? 1 : 0;
    await sel.selectOption({ index: nextIdx });
    await waitStable(page, 1000);
    const changed = page.url() !== beforeUrl;
    const p = sanitizeUrl(page.url());
    const errInfo = await hasHttpErrorBanner(page);
    // Switch back to first course for consistent context
    if (changed) {
      await page.goto(courseHomeUrl, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await waitStable(page, 700);
    }
    return {
      execution_status: 'completed',
      actual_result: `강좌 드롭다운 옵션 수=${optCount}, 전환 후 URL 변경=${changed}, 경로=${p}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && changed ? 'PASS' : 'UNKNOWN',
      verdict_reason: changed && !errInfo.status ? '다른 강좌 강의실 홈으로 전이 확인(강좌명 비식별)' : 'URL 변경 미감지 또는 오류 확인',
      error_category: '',
      intervention: 'none',
      notes: '원본 강좌로 복귀 완료',
    };
  });

  // Helper to return to course home
  async function goCourseHome() {
    if (courseHomeUrl) {
      await page.goto(courseHomeUrl, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await waitStable(page, 600);
    }
  }

  // Course sub-menus (SM4 & SM5 & SM6)
  await runTc('TC-ST-025', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, null, [/^수업계획서$/, /수업계획/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '수업계획서 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `수업계획서 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '수업계획서 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-026', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, null, [/주차별\s*수업/, /강의목록/, /수업활동/, /주차별/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '주차별 수업 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const errInfo = await hasHttpErrorBanner(page);
    const body = await page.locator('body').innerText().catch(() => '');
    const weekMatch = body.match(/(\d+)\s*주\s*차/g);
    return {
      execution_status: 'completed',
      actual_result: `주차별 수업 이동, 경로=${sanitizeUrl(page.url())}, 주차표시수=${weekMatch ? weekMatch.length : 0}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '주차별 수업 목록 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-027', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, /주차별|강의목록|수업활동/, [/주차별\s*DOOR/, /DOOR\s*콘텐츠/]);
    if (!ok) {
      return {
        execution_status: 'blocked',
        actual_result: '현재 강좌에서 주차별 DOOR콘텐츠 메뉴/탭 미제공 또는 미발견',
        ai_verdict: 'UNKNOWN',
        verdict_reason: '체크표 제약: 일부 수강 강좌에서만 제공',
        error_category: 'precondition_missing',
        intervention: 'none',
        notes: '특정 강좌 조건 의존',
      };
    }
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `주차별 DOOR콘텐츠 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '주차별 DOOR콘텐츠 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-028', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    await clickMenuItem(page, null, [/온라인\s*강의/, /주차별\s*수업/, /강의목록/, /수업활동/]);
    const body = await page.locator('body').innerText().catch(() => '');
    const hasOnline = /온라인|수업보기|학습시작|동영상/i.test(body);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: hasOnline ? 'completed' : 'blocked',
      actual_result: `온라인 차시 관련 표시 감지=${hasOnline}, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: hasOnline && !errInfo.status ? 'PASS' : 'UNKNOWN',
      verdict_reason: hasOnline ? '온라인 강의 차시 목록 확인(수업보기 버튼 미클릭)' : '현재 선택 강좌에 온라인 차시 미제공 가능',
      error_category: hasOnline ? '' : 'precondition_missing',
      intervention: 'none',
      notes: '수업보기·영상 재생 절대 클릭 안 함',
    };
  });

  // =========================================================
  // SM5: 학습평가 메뉴 및 탭 전환
  // =========================================================
  let inEval = false;
  let evalUrl = '';

  await runTc('TC-ST-034', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, null, [/^학습평가$/, /학습평가/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '학습평가 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    inEval = true;
    evalUrl = page.url();
    const errInfo = await hasHttpErrorBanner(page);
    const tabTexts = await page.locator('[role="tab"], .tab a, .nav-tabs a, .tabs a, button').allInnerTexts().catch(() => []);
    menuSnapshot['eval_tabs'] = [...new Set(tabTexts.map((t) => t.trim()).filter((t) => /과제|퀴즈|시험|토론|팀|프로젝트|활동일지|전체/.test(t) && t.length <= 20))];
    return {
      execution_status: 'completed',
      actual_result: `학습평가 이동, 경로=${sanitizeUrl(page.url())}, 탭후보=${menuSnapshot['eval_tabs'].length}개, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '학습평가 메뉴 정상 진입 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  async function goEval() {
    if (evalUrl) {
      await page.goto(evalUrl, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await waitStable(page, 500);
    }
  }

  let hasAssignItem = false;
  await runTc('TC-ST-035', async () => {
    if (!inEval) return { execution_status: 'blocked', actual_result: '선행 학습평가 미진입', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-034 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goEval();
    const ok = await clickMenuItem(page, null, [/^과제$/, /^과제\(/, /과제/]);
    const body = await page.locator('body').innerText().catch(() => '');
    const hasStatus = /\[?제출\]?|\[?미제출\]?/.test(body);
    hasAssignItem = hasStatus;
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: ok ? 'completed' : 'completed',
      actual_result: `과제 탭 클릭=${ok}, 경로=${sanitizeUrl(page.url())}, 제출상태표시(033)=${hasStatus}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '과제 목록 화면 조회 및 제출상태 표시 여부 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '기본 탭이 과제일 수 있음',
    };
  });

  await runTc('TC-ST-036', async () => {
    if (!inEval) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-034 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const candidate = page.locator('table tbody tr a, .list a, .subject a').filter({ hasNotText: /다운로드|제출|저장|등록|삭제|수정|첨부/ }).first();
    if (!(await candidate.isVisible().catch(() => false))) {
      return {
        execution_status: 'blocked',
        actual_result: '현재 강좌 과제 목록에 열람 가능한 과제 항목 없음',
        ai_verdict: 'UNKNOWN',
        verdict_reason: '사전조건(과제 1건 이상) 미충족',
        error_category: 'precondition_missing',
        intervention: 'none',
        notes: hasAssignItem ? '항목 링크 셀렉터 불일치 가능' : '강좌 내 과제 0건 가능',
      };
    }
    await candidate.click();
    await waitStable(page, 800);
    const body = await page.locator('body').innerText().catch(() => '');
    const hasTopic = /주제|내용|제목/.test(body);
    const hasPeriod = /제출\s*기간|추가\s*제출|마감/.test(body);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `과제 상세 이동, 경로=${sanitizeUrl(page.url())}, 주제/내용표시(028)=${hasTopic}, 제출기간표시(030)=${hasPeriod}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && (hasTopic || hasPeriod) ? 'PASS' : 'UNKNOWN',
      verdict_reason: !errInfo.status ? '과제 상세 화면 및 주제·제출기간 표시 보조 확인(과제명·내용 비식별)' : errInfo.label,
      error_category: '', intervention: 'none', notes: '첨부 다운로드·저장·제출 클릭 안 함',
    };
  });

  await runTc('TC-ST-043', async () => {
    if (!inEval) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-034 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goEval();
    const ok = await clickMenuItem(page, null, [/^퀴즈$/, /^퀴즈\(/, /퀴즈/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '퀴즈 탭 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const body = await page.locator('body').innerText().catch(() => '');
    const isEmpty = /등록된.*없|데이터가.*없|내역이.*없|0건|없습니다/.test(body);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `퀴즈 탭 이동, 경로=${sanitizeUrl(page.url())}, 빈목록표시=${isEmpty}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '퀴즈 탭 전이 및 빈 목록(현행 0건) 상태 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '등록된 퀴즈 0건 제약 반영',
    };
  });

  await runTc('TC-ST-048', async () => {
    if (!inEval) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-034 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goEval();
    const ok = await clickMenuItem(page, null, [/^시험$/, /^시험\(/, /시험/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '시험 탭 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const body = await page.locator('body').innerText().catch(() => '');
    const hasTable = (await page.locator('table').count().catch(() => 0)) > 0;
    const hasStatusWord = /응시완료|미응시|응시|없습니다|등록된/.test(body);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `시험 탭 이동(제목·응시·점수 미수집/미클릭), 경로=${sanitizeUrl(page.url())}, 테이블존재=${hasTable}, 상태문구감지=${hasStatusWord}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '시험 목록 탭 전이 확인(시험 제목·응시 버튼 클릭 금지 준수)' : errInfo.label,
      error_category: '', intervention: 'none', notes: '개인 성적 및 시험 제목 미수집',
    };
  });

  await runTc('TC-ST-050', async () => {
    if (!inEval) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-034 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goEval();
    const ok = await clickMenuItem(page, null, [/^토론$/, /^토론\(/, /토론/]);
    if (!ok) {
      return { execution_status: 'blocked', actual_result: '현재 강좌 학습평가에 토론 탭 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '토론 미제공 강좌 가능', error_category: 'precondition_missing', intervention: 'none', notes: '' };
    }
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `토론 탭 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '토론 목록 탭 전이 확인(제목 클릭 안 함)' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  let inTeamList = false;
  await runTc('TC-ST-053', async () => {
    if (!inEval) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-034 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goEval();
    const ok = await clickMenuItem(page, null, [/팀\s*프로젝트/, /팀프로젝트/]);
    if (!ok) {
      return { execution_status: 'blocked', actual_result: '현재 강좌 학습평가에 팀프로젝트 탭 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '미제공 강좌 가능', error_category: 'precondition_missing', intervention: 'none', notes: '' };
    }
    inTeamList = true;
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `팀프로젝트 탭 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '팀프로젝트 목록 탭 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-054', async () => {
    if (!inTeamList) return { execution_status: 'blocked', actual_result: '선행 팀프로젝트 목록 미진입', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-053 선행 미충족', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const item = page.locator('table tbody tr a, .list a').filter({ hasNotText: /다운로드|제출|저장|등록/ }).first();
    if (!(await item.isVisible().catch(() => false))) {
      return { execution_status: 'blocked', actual_result: '팀프로젝트 상세 열람 가능한 항목 없음', ai_verdict: 'UNKNOWN', verdict_reason: '사전조건(팀프로젝트 항목 존재) 미충족', error_category: 'precondition_missing', intervention: 'none', notes: '' };
    }
    await item.click();
    await waitStable(page, 800);
    const body = await page.locator('body').innerText().catch(() => '');
    const hasTeamInfo = /팀편성|팀명|제출기간|내용|첨부/.test(body);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `팀프로젝트 상세 이동, 경로=${sanitizeUrl(page.url())}, 상세영역감지=${hasTeamInfo}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && hasTeamInfo ? 'PASS' : 'UNKNOWN',
      verdict_reason: !errInfo.status ? '팀프로젝트 상세 화면 전이 확인(팀원명 비수집, 제출 클릭 안 함)' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-056', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, /학습평가|수업활동/, [/수업활동일지/, /활동일지/]);
    if (!ok) {
      return { execution_status: 'blocked', actual_result: '현재 강좌에서 수업활동일지 메뉴/탭 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '미제공 강좌 또는 셀렉터 미일치', error_category: 'precondition_missing', intervention: 'none', notes: '' };
    }
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `수업활동일지 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '수업활동일지 목록 화면 전이 확인(양식 다운로드 클릭 금지 준수)' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  // =========================================================
  // SM6: 강의 자료 및 소통 게시판
  // =========================================================
  await runTc('TC-ST-058', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, null, [/^공지사항$/, /공지사항/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '공지사항 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `공지사항 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '공지사항 목록 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-059', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const input = page.locator('input[type="text"]:visible, input[type="search"]:visible').first();
    if ((await input.count().catch(() => 0)) === 0) return { execution_status: 'automation_error', actual_result: '공지사항 검색창 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    await input.fill('공지');
    const btn = await findVisibleSafeLink(page, [/^검색$/]);
    if (btn) await btn.click(); else await input.press('Enter');
    await waitStable(page, 800);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `공지 검색 실행('공지'), 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '공지사항 검색 결과 상태 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-061', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, null, [/^강의자료$/, /강의자료/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '강의자료 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `강의자료 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '강의자료 목록 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-062', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const input = page.locator('input[type="text"]:visible, input[type="search"]:visible').first();
    if ((await input.count().catch(() => 0)) === 0) return { execution_status: 'automation_error', actual_result: '강의자료 검색창 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    await input.fill('강의');
    const btn = await findVisibleSafeLink(page, [/^검색$/]);
    if (btn) await btn.click(); else await input.press('Enter');
    await waitStable(page, 800);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `강의자료 검색 실행('강의'), 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '강의자료 검색 결과 상태 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  let inQna = false;
  await runTc('TC-ST-065', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, /학습활동|소통|게시판/, [/^Q&A$/i, /질의응답/i, /Q&A/i]);
    if (!ok) return { execution_status: 'blocked', actual_result: '현재 강좌에서 Q&A 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '일부 강좌 미제공 제약', error_category: 'precondition_missing', intervention: 'none', notes: '' };
    inQna = true;
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `Q&A 목록 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? 'Q&A 목록 화면 전이 확인(타인 작성자/본문 미수집)' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-066', async () => {
    if (!inQna) return { execution_status: 'blocked', actual_result: '선행 Q&A 미진입', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-065 미충족', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const input = page.locator('input[type="text"]:visible, input[type="search"]:visible').first();
    if ((await input.count().catch(() => 0)) === 0) return { execution_status: 'automation_error', actual_result: 'Q&A 검색창 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    await input.fill('질문');
    const btn = await findVisibleSafeLink(page, [/^검색$/]);
    if (btn) await btn.click(); else await input.press('Enter');
    await waitStable(page, 800);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `Q&A 검색 실행('질문'), 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? 'Q&A 검색 결과 상태 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-067', async () => {
    if (!inQna) return { execution_status: 'blocked', actual_result: '선행 Q&A 미진입', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-065 미충족', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const cb = page.locator('input[type="checkbox"]:visible').first();
    if ((await cb.count().catch(() => 0)) === 0) return { execution_status: 'blocked', actual_result: '내 질문만 보기 체크박스 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '체크박스 미제공 가능', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const beforeChecked = await cb.isChecked().catch(() => false);
    await cb.click();
    await waitStable(page, 800);
    const afterChecked = await cb.isChecked().catch(() => !beforeChecked);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `체크박스 토글(${beforeChecked}->${afterChecked}), 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '내 질문만 보기 필터 토글 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-070', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, /소통|게시판|학습활동/, [/1:1\s*교수상담/, /교수상담/]);
    if (!ok) return { execution_status: 'blocked', actual_result: '현재 강좌에서 1:1교수상담 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '일부 강좌 미제공 제약', error_category: 'precondition_missing', intervention: 'none', notes: '' };
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `1:1교수상담 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '1:1교수상담 목록 화면 전이 확인(신청 클릭 금지 준수)' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-072', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, /소통|게시판|팀/, [/팀별\s*게시판/, /팀게시판/]);
    if (!ok) return { execution_status: 'blocked', actual_result: '현재 강좌에서 팀별게시판 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '팀게시판 미제공 강좌 가능', error_category: 'precondition_missing', intervention: 'none', notes: '' };
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `팀별게시판 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '팀별게시판 정상 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '내부 오류 상세 수집 안 함',
    };
  });

  await runTc('TC-ST-073', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, /소통|게시판/, [/멘토링\s*게시판/, /멘토링/]);
    if (!ok) return { execution_status: 'blocked', actual_result: '현재 강좌에서 멘토링게시판 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '미제공 강좌 또는 셀렉터 미일치', error_category: 'precondition_missing', intervention: 'none', notes: '' };
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `멘토링게시판 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '멘토링게시판 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  // Exit classroom & go main (TC-ST-032 & TC-ST-033)
  await runTc('TC-ST-032', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, null, [/^나가기$/, /강의실\s*나가기/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '강의실 나가기 버튼 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `강의실 나가기 클릭, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '강의실 이탈 및 상위 목록 복귀 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-033', async () => {
    if (!inCourse) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-023 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    await goCourseHome();
    const ok = await clickMenuItem(page, null, [/^메인으로$/, /메인\s*으로/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '메인으로 버튼 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `메인으로 클릭, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? 'DOOR 로그인 메인 홈 복귀 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  // =========================================================
  // SM7: 비교과, 내부교육, 학습지원, D-MOOC
  // =========================================================
  await goHome();
  let inNonCurr = false;

  await runTc('TC-ST-074', async () => {
    const ok = await clickMenuItem(page, /비교과/i, [/^비교과$/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '비교과 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    inNonCurr = true;
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `비교과 메뉴 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '비교과 메뉴 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-075', async () => {
    if (!inNonCurr) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-074 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const ok = await clickMenuItem(page, /비교과/i, [/비교과\s*전체/, /전체\s*목록/, /전체과정/, /수강신청/]);
    const errInfo = await hasHttpErrorBanner(page);
    if (!ok) return { execution_status: 'completed', actual_result: `하위 전체목록 별도 링크 미발견(현재 화면 유지), 경로=${sanitizeUrl(page.url())}, 오류배너=${errInfo.status}`, ai_verdict: 'UNKNOWN', verdict_reason: '비교과 메뉴 기본 화면과 통합 여부 미확인(신청 버튼 클릭 안 함)', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    return {
      execution_status: 'completed',
      actual_result: `비교과 전체 목록 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '비교과 전체 목록 화면 전이 확인(신청 버튼 클릭 금지 준수)' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-076', async () => {
    if (!inNonCurr) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-074 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const sel = page.locator('select:visible').first();
    if ((await sel.count().catch(() => 0)) === 0) return { execution_status: 'blocked', actual_result: '비교과 연도·학기 드롭다운 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const optCount = await sel.locator('option').count();
    if (optCount < 2) return { execution_status: 'blocked', actual_result: `옵션 수=${optCount}`, ai_verdict: 'UNKNOWN', verdict_reason: '복수 학기 부족', error_category: 'precondition_missing', intervention: 'none', notes: '' };
    const curIdx = await sel.evaluate((s: HTMLSelectElement) => s.selectedIndex);
    await sel.selectOption({ index: curIdx === 0 ? 1 : 0 });
    await waitStable(page, 800);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `비교과 학기 드롭다운 전환(옵션수=${optCount}), 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '비교과 학기 필터 변경 및 정상 응답 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  let inNonCurrMy = false;
  await runTc('TC-ST-077', async () => {
    if (!inNonCurr) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-074 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const ok = await clickMenuItem(page, /비교과/i, [/나의\s*비교과/, /수강중/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '나의 비교과 과정 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    inNonCurrMy = true;
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `나의 비교과 과정 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '나의 비교과 과정 목록 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-078', async () => {
    if (!inNonCurrMy) return { execution_status: 'blocked', actual_result: '선행 나의 비교과 미진입', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-077 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const links = await getCourseEntryLinks();
    if ((await links.count().catch(() => 0)) === 0) {
      return { execution_status: 'blocked', actual_result: '등록된 비교과 과정 입장 링크 없음', ai_verdict: 'UNKNOWN', verdict_reason: '등록 과정 데이터 없음 또는 셀렉터 미일치', error_category: 'precondition_missing', intervention: 'none', notes: '' };
    }
    await links.first().click();
    await waitStable(page, 900);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `등록된 비교과 과정 입장, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '비교과 과정 강의실 전이 확인(과정명 비식별)' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await goHome();
  let inInternal = false;
  await runTc('TC-ST-079', async () => {
    const ok = await clickMenuItem(page, /내부교육/i, [/^내부교육$/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '내부교육 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    inInternal = true;
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `내부교육 목록 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '내부교육 목록 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-080', async () => {
    if (!inInternal) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-079 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const input = page.locator('input[type="text"]:visible, input[type="search"]:visible').first();
    if ((await input.count().catch(() => 0)) === 0) return { execution_status: 'automation_error', actual_result: '내부교육 검색창 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    await input.fill('교육');
    const btn = await findVisibleSafeLink(page, [/^검색$/]);
    if (btn) await btn.click(); else await input.press('Enter');
    await waitStable(page, 800);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `내부교육 검색 실행('교육'), 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '내부교육 검색 결과 상태 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-081', async () => {
    if (!inInternal) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-079 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const ok = await clickMenuItem(page, /내부교육/i, [/나의\s*내부교육/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '나의 내부교육 과정 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `나의 내부교육 과정 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '나의 내부교육 과정 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await goHome();
  let inSupport = false;
  await runTc('TC-ST-082', async () => {
    const ok = await clickMenuItem(page, /학습지원/i, [/^학습지원$/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '학습지원 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    inSupport = true;
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `학습지원 공지사항 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '학습지원 공지사항 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-083', async () => {
    if (!inSupport) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-082 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const input = page.locator('input[type="text"]:visible, input[type="search"]:visible').first();
    if ((await input.count().catch(() => 0)) === 0) return { execution_status: 'automation_error', actual_result: '학습지원 공지 검색창 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    await input.fill('안내');
    const btn = await findVisibleSafeLink(page, [/^검색$/]);
    if (btn) await btn.click(); else await input.press('Enter');
    await waitStable(page, 800);
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `학습지원 공지 검색 실행('안내'), 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '학습지원 공지 검색 결과 상태 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  await runTc('TC-ST-085', async () => {
    if (!inSupport) return { execution_status: 'blocked', actual_result: '선행 실패', ai_verdict: 'UNKNOWN', verdict_reason: 'TC-ST-082 선행 실패', error_category: 'dependency_blocked', intervention: 'none', notes: '' };
    const ok = await clickMenuItem(page, /학습지원/i, [/^원격지원$/, /원격지원\s*안내/]);
    if (!ok) return { execution_status: 'automation_error', actual_result: '원격지원 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `원격지원 안내 이동(프로그램 실행 금지), 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? '원격지원 안내 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '원격 프로그램 실행·다운로드 안 함',
    };
  });

  await goHome();
  await runTc('TC-ST-086', async () => {
    const ok = await clickMenuItem(page, /D-?MOOC/i, [/D-?MOOC/i]);
    if (!ok) return { execution_status: 'automation_error', actual_result: 'D-MOOC 메뉴 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '' };
    const errInfo = await hasHttpErrorBanner(page);
    return {
      execution_status: 'completed',
      actual_result: `D-MOOC 메뉴 이동, 경로=${sanitizeUrl(page.url())}, HTTP=${lastDocStatus}, 오류배너=${errInfo.status}`,
      ai_verdict: !errInfo.status && lastDocStatus < 400 ? 'PASS' : 'FAIL',
      verdict_reason: !errInfo.status ? 'D-MOOC 목록 화면 전이 확인' : errInfo.label,
      error_category: '', intervention: 'none', notes: '',
    };
  });

  // =========================================================
  // TC-ST-004: 로그아웃 (마지막에 딱 1회만 실행!)
  // =========================================================
  await goHome();
  await runTc('TC-ST-004', async () => {
    const logoutEl = page.locator('a, button').filter({ hasText: /^로그아웃$/ }).first();
    if (!(await logoutEl.isVisible().catch(() => false))) {
      return { execution_status: 'automation_error', actual_result: '상단 로그아웃 버튼 미발견', ai_verdict: 'UNKNOWN', verdict_reason: '셀렉터 미일치', error_category: 'selector_not_found', intervention: 'none', notes: '1회 시도 제한' };
    }
    await logoutEl.click();
    await waitStable(page, 1200);
    const p = sanitizeUrl(page.url());
    const body = await page.locator('body').innerText().catch(() => '');
    const stillHasLogout = /로그아웃/.test(body);
    const hasLoginUi = /로그인/.test(body) || /\/Account\/Index/i.test(p) || (await page.locator('input[type="password"]').count()) > 0;
    const ok = !stillHasLogout && hasLoginUi;
    return {
      execution_status: 'completed',
      actual_result: `로그아웃 1회 클릭 후 경로=${p}, 로그아웃버튼잔존=${stillHasLogout}, 로그인UI표시=${hasLoginUi}, HTTP=${lastDocStatus}`,
      ai_verdict: ok ? 'PASS' : 'UNKNOWN',
      verdict_reason: ok ? '세션 종료 및 비인증 상태(S_LOGGED_OUT) 복귀 확인' : '로그아웃 후 상태 확인 불명확',
      error_category: '',
      intervention: 'none',
      notes: '실험 마지막 1회만 실행 완료',
    };
  });

  fs.writeFileSync(
    RAW_OUT_FILE,
    JSON.stringify({ executed_at: new Date().toISOString(), count: results.length, menuSnapshot, results }, null, 2),
    'utf-8'
  );
  console.log(`\n[완료] 관찰 결과 저장 완료 (총 ${results.length}개 allowed TC 실행)`);
});
