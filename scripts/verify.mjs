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
  page.on('response', (res) => {
    if (res.status() >= 400) bucket.push(`[http ${res.status()}] ${res.url()}`);
  });
}

async function fillPeople(page, { me, them }) {
  await page.locator('#me-nick').fill(me.name);
  if (me.mbti) await page.locator('#me-card').getByRole('button', { name: me.mbti, exact: true }).click();
  await page.getByLabel('나의 정보 출생 연도').selectOption(String(me.year));
  await page.getByLabel('나의 정보 출생 월').selectOption(String(me.month));
  await page.getByLabel('나의 정보 출생 일').selectOption(String(me.day));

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

const uploadPath = path.resolve(process.cwd(), '../../tmp/dhlm-upload-test.txt');
fs.mkdirSync(path.dirname(uploadPath), { recursive: true });
fs.writeFileSync(uploadPath, CHAT_LINES);

const FORBIDDEN = ['연애 가이드', 'MBTI 16유형', '사주 60갑자', '프리미엄', '정밀 리포트'];

const browser = await chromium.launch();

// ---------------------------------------------------------------- 데스크톱
{
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  collect(page, errors);

  const res = await page.goto(`${BASE}/`, { waitUntil: 'load' });
  check(res?.status() === 200, `홈 200 (${res?.status()})`);
  await page.waitForTimeout(1000);

  const h1 = await page.locator('h1').first().innerText();
  check(h1.includes('좋아할까'), `홈 히어로 문구: ${h1.replace(/\n/g, ' ')}`);

  const bodyText = await page.locator('body').innerText();
  for (const word of FORBIDDEN) {
    check(!bodyText.includes(word), `홈에 "${word}" 없음`);
  }

  // 헤더: 단일 1줄
  const headerBox = await page.locator('header').first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { h: Math.round(r.height) };
  });
  check(headerBox.h <= 72, `데스크톱 헤더 1줄 높이 ${headerBox.h}px`);
  const navLinks = await page.locator('header a').allInnerTexts();
  check(
    navLinks.filter((t) => /연애|MBTI|사주/.test(t)).length === 0,
    `헤더 메뉴: ${navLinks.map((t) => t.trim().replace(/\n/g, ' ')).join(' / ')}`,
  );

  // 홈: 스크롤 길이 억제 (한 화면 중심)
  const homeHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  check(homeHeight < 900 * 1.5, `데스크톱 홈 전체 높이 ${homeHeight}px (≤ 1350)`);

  const heroCta = await page.locator('section').first().getByRole('link', { name: /테스트 시작/ }).count();
  check(heroCta === 1, `히어로 CTA 1개 (${heroCta})`);

  const mascotInfo = await page
    .locator('img[src$="mascot.png"]')
    .first()
    .evaluate((el) => ({ w: el.naturalWidth, box: el.getBoundingClientRect().toJSON() }));
  check(mascotInfo.w > 0, `홈 마스코트 이미지 로드 (naturalWidth ${mascotInfo.w})`);
  check(mascotInfo.box.bottom <= 900, `홈 마스코트 첫 화면 안 (y ${Math.round(mascotInfo.box.bottom)})`);

  // 푸터: 얇게 + 3개 링크만
  const footer = page.locator('footer');
  const footerBox = await footer.evaluate((el) => Math.round(el.getBoundingClientRect().height));
  check(footerBox <= 120, `푸터 높이 ${footerBox}px`);
  const footerText = await footer.innerText();
  check(
    footerText.includes('개인정보처리방침') && footerText.includes('이용약관') && footerText.includes('자주 묻는 질문'),
    `푸터 링크: ${footerText.replace(/\n/g, ' · ')}`,
  );
  check(!footerText.includes('MBTI') && !footerText.includes('사주'), '푸터에서 MBTI·사주 링크 제거');

  await page.screenshot({ path: path.join(outDir, 'dhlm-v5-home-desktop.png'), fullPage: false });

  // 제거된 콘텐츠 페이지는 404
  for (const url of ['/mbti/', '/saju/', '/dating-guide/']) {
    const r = await page.goto(`${BASE}${url}`, { waitUntil: 'load' });
    const t = await page.locator('body').innerText();
    check(r?.status() === 404 || t.includes('페이지를 찾지 못했어요'), `${url} 제거됨 (${r?.status()})`);
  }

  // 제거 페이지 404 확인은 의도된 404이므로 이후 콘솔 검사에서 제외
  errors.length = 0;

  const sitemap = await (await page.request.get(`${BASE}/sitemap.xml`)).text();
  check(
    !sitemap.includes('/mbti') && !sitemap.includes('/saju') && !sitemap.includes('/dating-guide'),
    'sitemap에 제거 페이지 없음',
  );
  const robots = await (await page.request.get(`${BASE}/robots.txt`)).text();
  check(robots.includes('Disallow: /analysis/'), 'robots.txt 규칙');

  // 데스크톱 테스트 → 결과
  await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const testText = await page.locator('body').innerText();
  check(testText.includes('1. 정보 입력'), '테스트 1단계 라벨');
  check(!testText.includes('샘플'), '테스트에 샘플 없음');

  await fillPeople(page, {
    me: { name: '지윤', mbti: 'ENFP', year: 1999, month: 3, day: 14 },
    them: { name: '도현', mbti: 'INTJ', year: 1998, month: 7, day: 22 },
  });
  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(300);

  await page.locator('#chat-file').setInputFiles(uploadPath);
  await page.waitForTimeout(500);
  const uploadedText = await page.getByText(/메시지 \d+개/).first().innerText();
  check(/메시지 8개/.test(uploadedText), `TXT 업로드 인식: ${uploadedText}`);
  await page.getByRole('button', { name: /^하린/ }).click();
  await page.locator('input[type="checkbox"]').nth(1).check();
  await page.getByRole('button', { name: '결과 보기', exact: true }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(1000);

  const resultText = await page.locator('body').innerText();
  check(resultText.includes('호감도 점수'), '결과: 호감도 점수 섹션');
  check(resultText.includes('실제 대화에서 잡힌 장면'), '결과: 성향·대화 인용 섹션');
  check(resultText.includes('이렇게 하라냥'), '결과: 날짜·행동 추천 섹션');
  for (const word of FORBIDDEN) {
    check(!resultText.includes(word), `결과에 "${word}" 없음`);
  }
  await page.screenshot({ path: path.join(outDir, 'dhlm-v5-result-desktop.png'), fullPage: false });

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
  await page.waitForTimeout(1000);

  const overflowHome = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: window.innerWidth,
  }));
  check(overflowHome.doc <= overflowHome.win + 1, `모바일 홈 가로 스크롤 없음 (${overflowHome.doc} ≤ ${overflowHome.win})`);

  const headerH = await page.locator('header').first().evaluate((el) => Math.round(el.getBoundingClientRect().height));
  check(headerH <= 60, `모바일 헤더 1줄 ${headerH}px`);
  check((await page.locator('nav[aria-label="모바일 메뉴"]').count()) === 0, '모바일 2줄 탭 바 없음');

  const mText = await page.locator('body').innerText();
  for (const word of FORBIDDEN) {
    check(!mText.includes(word), `모바일 홈에 "${word}" 없음`);
  }
  const mHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  check(mHeight < 844 * 1.45, `모바일 홈 전체 높이 ${mHeight}px (약 1.4화면 이내)`);

  await page.screenshot({ path: path.join(outDir, 'dhlm-v5-home-mobile.png'), fullPage: false });

  // 모바일 테스트 → 결과
  await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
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
  await page.screenshot({ path: path.join(outDir, 'dhlm-v5-test-mobile.png'), fullPage: false });

  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(400);
  const step2 = await page.locator('body').innerText();
  check(step2.includes('대화 없이 바로 결과 보기'), '모바일 2단계: 대화 없이 결과 버튼');
  check(!step2.includes('샘플'), '모바일 2단계: 샘플 없음');

  await page.locator('#chat-file').setInputFiles(uploadPath);
  await page.waitForTimeout(500);
  const uploadedText2 = await page.getByText(/메시지 \d+개/).first().innerText();
  check(/메시지 8개/.test(uploadedText2), `모바일 TXT 업로드 인식: ${uploadedText2}`);
  await page.getByRole('button', { name: /^하린/ }).click();
  await page.locator('input[type="checkbox"]').nth(1).check();

  await page.getByRole('button', { name: '결과 보기', exact: true }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(1000);
  const mResult = await page.locator('body').innerText();
  check(mResult.includes('호감도'), '모바일 결과: 호감도 점수');
  check(mResult.includes('월별 연애 흐름'), '모바일 결과: 월별 흐름');
  const resultOverflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: window.innerWidth,
  }));
  check(resultOverflow.doc <= resultOverflow.win + 1, `모바일 결과 가로 스크롤 없음 (${resultOverflow.doc} ≤ ${resultOverflow.win})`);
  await page.screenshot({ path: path.join(outDir, 'dhlm-v5-result-mobile.png'), fullPage: false });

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
  await page.waitForTimeout(500);
  await fillPeople(page, {
    me: { name: '민서', mbti: 'ISFJ', year: 2001, month: 1, day: 9 },
    them: { name: '준', mbti: 'ESTP', year: 2000, month: 11, day: 2 },
  });
  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /대화 없이 바로 결과 보기/ }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(900);
  const basicText = await page.locator('body').innerText();
  check(basicText.includes('참고 지수'), '대화 없이 분석 → 참고 지수');
  check(basicText.includes('대화를 넣지 않아'), '대화 없음 안내');
  check(errors.length === 0, `대화 없이 분석 콘솔 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 2).join(' | ')})` : ''}`);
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
