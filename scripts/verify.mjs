/**
 * 정적 빌드 결과를 로컬 서버로 띄우고 Playwright로 주요 화면을 검증한다.
 * 실행: node scripts/verify.mjs http://127.0.0.1:4173/Does_he_like_me
 */
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE = (process.argv[2] || 'http://127.0.0.1:4173').replace(/\/$/, '');
const outDir = path.resolve(process.cwd(), '../../downloads');
fs.mkdirSync(outDir, { recursive: true });

const issues = [];
const check = (ok, label) => {
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) issues.push(label);
};

function collect(page, bucket) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') bucket.push(`[console] ${msg.text()}`);
  });
  page.on('pageerror', (err) => bucket.push(`[pageerror] ${err.message}`));
}

async function fillPeople(page, { me, them }) {
  // 나의 정보 카드
  await page.locator('#me-nick').fill(me.name);
  if (me.mbti) await page.locator('#me-card').getByRole('button', { name: me.mbti, exact: true }).click();
  await page.getByLabel('나의 정보 출생 연도').selectOption(String(me.year));
  await page.getByLabel('나의 정보 출생 월').selectOption(String(me.month));
  await page.getByLabel('나의 정보 출생 일').selectOption(String(me.day));

  // 상대방 정보 카드
  await page.locator('#them-nick').fill(them.name);
  if (them.mbti) await page.locator('#them-card').getByRole('button', { name: them.mbti, exact: true }).click();
  await page.getByLabel('상대방 정보 출생 연도').selectOption(String(them.year));
  await page.getByLabel('상대방 정보 출생 월').selectOption(String(them.month));
  await page.getByLabel('상대방 정보 출생 일').selectOption(String(them.day));
}

const CHAT_LINES = [
  '2026년 11월 20일 오후 9:12, 하린 : 오늘 발표 있었다며 어떻게 됐어?',
  '2026년 11월 20일 오후 9:15, 도윤 : ㅋㅋ 기억하고 있었어? 무사히 끝났어',
  '2026년 11월 20일 오후 9:16, 하린 : 당연히 기억하지 지난주에 계속 준비한다고 했잖아',
  '2026년 11월 20일 오후 9:17, 하린 : 커피라도 사줄라고',
  '2026년 11월 20일 오후 9:18, 도윤 : 좋아 내일 볼까?',
  '2026년 11월 20일 오후 9:19, 하린 : 좋아 몇 시가 좋아?',
  '2026년 11월 20일 오후 9:20, 도윤 : 2시 어때',
  '2026년 11월 20일 오후 9:21, 하린 : 좋아 그때 봐!',
].join('\n');

const browser = await chromium.launch();

// ---------------------------------------------------------------- 데스크톱
{
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  collect(page, errors);

  const res = await page.goto(`${BASE}/`, { waitUntil: 'load' });
  check(res?.status() === 200, `홈 200 (${res?.status()})`);
  await page.waitForTimeout(1200);
  const h1 = await page.locator('h1').first().innerText();
  check(h1.includes('좋아할까'), `홈 히어로 문구: ${h1.replace(/\n/g, ' ')}`);

  const bodyText = await page.locator('body').innerText();
  check(!bodyText.includes('결과 예시'), '홈에 "결과 예시" 문구 없음');
  check(!bodyText.includes('분석 예시'), '홈에 "분석 예시" 문구 없음');
  check(!bodyText.includes('샘플'), '홈에 샘플 문구 없음');
  check(!bodyText.includes('지윤'), '홈에 예시 인물(지윤) 카드 없음');

  const heroCtas = await page.locator('section').first().getByRole('link').allInnerTexts();
  check(
    heroCtas.filter((t) => /시작/.test(t)).length === 1,
    `히어로 CTA 1개: ${heroCtas.map((t) => t.replace(/\n/g, ' ')).join(' / ')}`,
  );
  check(!heroCtas.some((t) => /예시/.test(t)), '히어로에 예시 버튼 없음');

  // 홈 3단계 안내 카드
  const guide = await page.getByText('3가지 한눈에 보기').first().isVisible();
  check(guide, '홈 "3가지 한눈에 보기" 안내 카드 노출');
  check(await page.getByText('두 사람 기본 정보', { exact: true }).first().isVisible(), '안내 카드 ① 두 사람 기본 정보');
  check(await page.getByText('카톡 대화 올리기', { exact: true }).first().isVisible(), '안내 카드 ② 카톡 대화 올리기');
  check(
    await page.getByText('호감도 점수 · 근거 리포트', { exact: true }).first().isVisible(),
    '안내 카드 ③ 호감도 점수·근거 리포트',
  );

  const mascot = page.locator('img[src$="mascot.png"]').first();
  const mascotInfo = await mascot.evaluate((el) => ({
    w: el.naturalWidth,
    h: el.naturalHeight,
    box: el.getBoundingClientRect().toJSON(),
  }));
  check(mascotInfo.w > 0 && mascotInfo.h > 0, `홈 마스코트 이미지 로드 (naturalWidth ${mascotInfo.w})`);
  check(
    mascotInfo.box.width > 150 && mascotInfo.box.top > 0 && mascotInfo.box.bottom < 900,
    `홈 마스코트 히어로 배치 (${Math.round(mascotInfo.box.width)}×${Math.round(mascotInfo.box.height)}px, y ${Math.round(mascotInfo.box.top)})`,
  );

  // 상단 탭 3개
  const deskNav = await page.locator('nav[aria-label="주요 메뉴"] a').allInnerTexts();
  check(deskNav.length === 3, `데스크톱 탭 3개: ${deskNav.join(' / ')}`);
  check(!bodyText.includes('MBTI 연애\n') || deskNav.every((t) => !t.includes('MBTI')), '상단 탭에서 MBTI 메뉴 제거');

  await page.screenshot({ path: path.join(outDir, 'dhlm-v4-home-desktop.png'), fullPage: false });

  // 콘텐츠 페이지 유지 확인 (SEO 자산)
  const content = [
    ['/mbti/', '좋아할 때'],
    ['/mbti/intj/', 'INTJ'],
    ['/saju/', '태어난 날'],
    ['/saju/gapja/', '갑자'],
    ['/dating-guide/', '헷갈리는 관계'],
    ['/dating-guide/kakao-signals/', '카톡 호감 신호'],
    ['/faq/', '자주 묻는 질문'],
    ['/privacy/', '개인정보처리방침'],
    ['/terms/', '이용약관'],
    ['/contact/', '문의'],
  ];
  for (const [url, expect] of content) {
    const r = await page.goto(`${BASE}${url}`, { waitUntil: 'load' });
    await page.waitForTimeout(250);
    const text = await page.locator('h1').first().innerText().catch(() => '');
    check(r?.status() === 200 && text.includes(expect), `${url} → ${text.replace(/\n/g, ' ').slice(0, 40)}`);
  }

  // 연애 가이드에서 MBTI·사주 진입 링크
  await page.goto(`${BASE}/dating-guide/`, { waitUntil: 'load' });
  check(await page.locator('a[href$="/mbti/"]').first().isVisible(), '연애 가이드 → MBTI 16유형 링크');
  check(await page.locator('a[href$="/saju/"]').first().isVisible(), '연애 가이드 → 사주 60갑자 링크');

  const sitemap = await page.request.get(`${BASE}/sitemap.xml`);
  const sitemapText = await sitemap.text();
  check(sitemap.status() === 200 && sitemapText.includes('/mbti/intj/') && sitemapText.includes('/saju/gapja/'), 'sitemap.xml 생성');
  check(!sitemapText.includes('/analysis/'), 'sitemap에서 분석 결과 제외');
  const robots = await (await page.request.get(`${BASE}/robots.txt`)).text();
  check(robots.includes('Disallow: /analysis/') && robots.includes('Sitemap:'), 'robots.txt 규칙');
  const resultHtml = await (await page.request.get(`${BASE}/analysis/result/`)).text();
  check(/noindex/i.test(resultHtml), '결과 페이지 noindex 메타');

  // 결과 페이지: 저장된 결과가 없을 때 /test 안내
  await page.goto(`${BASE}/analysis/result/`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  check(await page.getByText('아직 만든 리포트가 없어요').isVisible(), '빈 결과 페이지: 안내 문구 노출');
  check(
    await page.locator('a[href$="/test/"]').first().isVisible(),
    '빈 결과 페이지: 테스트 시작 링크',
  );
  const emptyText = await page.locator('body').innerText();
  check(!emptyText.includes('샘플'), '빈 결과 페이지에 샘플 미리보기 없음');

  // 데스크톱 테스트 플로우
  await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  await fillPeople(page, {
    me: { name: '지윤', mbti: 'ENFP', year: 1999, month: 3, day: 14 },
    them: { name: '도현', mbti: 'INTJ', year: 1998, month: 7, day: 22 },
  });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, 'dhlm-v4-test-step1-desktop.png'), fullPage: false });
  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(400);

  const testBody = await page.locator('body').innerText();
  check(!testBody.includes('샘플'), '테스트에 샘플 대화 버튼 없음');
  check(testBody.includes('카톡 대화 내보내기 10초 방법'), '카톡 내보내기 안내 박스');
  check(testBody.includes('대화 없이 바로 결과 보기'), '"대화 없이 바로 결과 보기" 버튼');

  const uploadPath = path.resolve(process.cwd(), '../../tmp/dhlm-upload-test.txt');
  fs.mkdirSync(path.dirname(uploadPath), { recursive: true });
  fs.writeFileSync(uploadPath, CHAT_LINES);
  await page.locator('#chat-file').setInputFiles(uploadPath);
  await page.waitForTimeout(600);
  const uploadedText = await page.getByText(/메시지 \d+개/).first().innerText();
  check(/메시지 8개/.test(uploadedText), `TXT 파일 업로드 인식: ${uploadedText}`);
  check(await page.getByText('대화에서 나는 누구인가요?').isVisible(), '화자 선택 UI 노출');

  // 상대가 누구인지 선택 (하린 = 나)
  await page.getByRole('button', { name: /^하린/ }).click();
  await page.locator('input[type="checkbox"]').nth(1).check();
  await page.getByRole('button', { name: '결과 보기', exact: true }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(1200);
  check(await page.getByText('실제 대화 분석').isVisible(), '결과 페이지 대화 분석 섹션');
  check(await page.getByText('사주 원국과 궁합').isVisible(), '결과 페이지 사주 섹션');
  await page.screenshot({ path: path.join(outDir, 'dhlm-v4-result-desktop.png'), fullPage: false });

  check(errors.length === 0, `데스크톱 콘솔/페이지 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 3).join(' | ')})` : ''}`);
  await context.close();
}

// ---------------------------------------------------------------- 모바일
{
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const errors = [];
  collect(page, errors);

  await page.goto(`${BASE}/`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);

  // 가로 잘림 없음
  const overflowHome = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: window.innerWidth,
  }));
  check(overflowHome.doc <= overflowHome.win + 1, `모바일 홈 가로 스크롤 없음 (${overflowHome.doc} ≤ ${overflowHome.win})`);

  // 모바일 탭 3개가 한 화면에
  const tabs = page.locator('nav[aria-label="모바일 메뉴"] a');
  const tabCount = await tabs.count();
  const boxes = await tabs.evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { text: e.textContent.trim(), left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width) };
    }),
  );
  check(tabCount === 3, `모바일 탭 3개: ${boxes.map((b) => b.text).join(' / ')}`);
  check(
    boxes.every((b) => b.left >= 0 && b.right <= 390 && b.w > 40),
    `모바일 탭 잘림 없음 (${boxes.map((b) => `${b.text}[${b.left}~${b.right}]`).join(' ')})`,
  );
  const navScroll = await page.locator('nav[aria-label="모바일 메뉴"]').evaluate((el) => ({
    sw: el.scrollWidth,
    cw: el.clientWidth,
  }));
  check(navScroll.sw <= navScroll.cw + 1, `모바일 탭 가로 스크롤 없음 (${navScroll.sw} ≤ ${navScroll.cw})`);

  const mBody = await page.locator('body').innerText();
  check(!mBody.includes('결과 예시') && !mBody.includes('샘플'), '모바일 홈에 예시/샘플 없음');

  await page.screenshot({ path: path.join(outDir, 'dhlm-v4-home-mobile.png'), fullPage: false });

  // 탭 클릭 이동
  await tabs.nth(1).click();
  await page.waitForURL(/\/dating-guide\//, { timeout: 15000 });
  check(await page.locator('h1').first().isVisible(), '모바일 탭 → 연애 가이드 이동');
  await page.goto(`${BASE}/`, { waitUntil: 'load' });
  await page.waitForTimeout(400);

  // 모바일 테스트 플로우
  await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  const overflowTest = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: window.innerWidth,
  }));
  check(overflowTest.doc <= overflowTest.win + 1, `모바일 테스트 가로 스크롤 없음 (${overflowTest.doc} ≤ ${overflowTest.win})`);

  await fillPeople(page, {
    me: { name: '지윤', mbti: 'ENFP', year: 1999, month: 3, day: 14 },
    them: { name: '도현', mbti: 'INTJ', year: 1998, month: 7, day: 22 },
  });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, 'dhlm-v4-test-mobile.png'), fullPage: false });

  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, 'dhlm-v4-test-step2-mobile.png'), fullPage: false });

  const uploadPath2 = path.resolve(process.cwd(), '../../tmp/dhlm-upload-test.txt');
  await page.locator('#chat-file').setInputFiles(uploadPath2);
  await page.waitForTimeout(600);
  const uploadedText2 = await page.getByText(/메시지 \d+개/).first().innerText();
  check(/메시지 8개/.test(uploadedText2), `모바일 TXT 업로드 인식: ${uploadedText2}`);
  await page.getByRole('button', { name: /^하린/ }).click();
  await page.locator('input[type="checkbox"]').nth(1).check();
  await page.screenshot({ path: path.join(outDir, 'dhlm-v4-test-chat-mobile.png'), fullPage: false });

  await page.getByRole('button', { name: '결과 보기', exact: true }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(1200);
  check(await page.getByText('호감도', { exact: true }).first().isVisible(), '모바일 결과: 호감도 게이지');
  check(await page.getByText('실제 대화 분석').isVisible(), '모바일 결과: 대화 분석 섹션');
  const resultOverflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: window.innerWidth,
  }));
  check(
    resultOverflow.doc <= resultOverflow.win + 1,
    `모바일 결과 가로 스크롤 없음 (${resultOverflow.doc} ≤ ${resultOverflow.win})`,
  );
  await page.screenshot({ path: path.join(outDir, 'dhlm-v4-result-mobile.png'), fullPage: false });

  check(errors.length === 0, `모바일 콘솔/페이지 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 3).join(' | ')})` : ''}`);
  await context.close();
}

// ---------------------------------------------------------------- 대화 없이 분석
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  collect(page, errors);

  await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  await fillPeople(page, {
    me: { name: '민서', mbti: 'ISFJ', year: 2001, month: 1, day: 9 },
    them: { name: '준', mbti: 'ESTP', year: 2000, month: 11, day: 2 },
  });
  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /대화 없이 바로 결과 보기/ }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(1000);
  const basicText = await page.locator('body').innerText();
  check(basicText.includes('참고 지수'), '대화 없이 분석 → 참고 지수 표시');
  check(basicText.includes('대화 데이터가 없어'), '대화 없음 안내 카드');
  check(errors.length === 0, `대화 없이 분석 콘솔 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 2).join(' | ')})` : ''}`);
  await context.close();
}

// ---------------------------------------------------------------- 입력 검증
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  collect(page, errors);

  await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(300);
  const alert = page.locator('p[role="alert"]');
  check(await alert.isVisible(), '필수값 비었을 때 안내 문구');
  const alertText = await alert.innerText();
  check(alertText.includes('생년월일'), `안내 문구 내용: ${alertText}`);
  check(errors.length === 0, `검증 화면 콘솔 에러 0건 ${errors.length ? `(→ ${errors[0]})` : ''}`);
  await context.close();
}

await browser.close();

console.log('\n============================');
if (issues.length) {
  console.log(`❌ 실패 ${issues.length}건`);
  issues.forEach((i) => console.log(' -', i));
  process.exit(1);
}
console.log('✅ 전체 통과');
