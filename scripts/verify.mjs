/**
 * 정적 빌드 결과를 로컬 서버로 띄우고 Playwright로 주요 화면을 검증한다.
 * 실행: node scripts/verify.mjs http://127.0.0.1:4173
 */
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE = process.argv[2] || 'http://127.0.0.1:4173';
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

async function fillWizard(page, { me, them, withMbti = true }) {
  await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  await page.waitForTimeout(500);

  await page.locator('input[placeholder="예: 지윤, 그 사람"]').fill(me.name);
  if (withMbti) await page.getByRole('button', { name: me.mbti, exact: true }).click();
  await page.locator('input[type="date"]').fill(me.birth);
  await page.getByRole('button', { name: '다음 단계' }).click();

  await page.locator('input[placeholder="예: 지윤, 그 사람"]').fill(them.name);
  if (withMbti) await page.getByRole('button', { name: them.mbti, exact: true }).click();
  await page.locator('input[type="date"]').fill(them.birth);
  await page.getByRole('button', { name: '다음 단계' }).click();
}

const browser = await chromium.launch();

// ---------------------------------------------------------------- 데스크톱
{
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  collect(page, errors);

  const res = await page.goto(`${BASE}/`, { waitUntil: 'load' });
  check(res?.status() === 200, `홈 200 (${res?.status()})`);
  await page.waitForTimeout(1500);
  const h1 = await page.locator('h1').first().innerText();
  check(h1.includes('좋아할까'), `홈 히어로 문구: ${h1.replace(/\n/g, ' ')}`);
  check(await page.getByRole('link', { name: /호감도 테스트 시작/ }).first().isVisible(), '홈 CTA 노출');
  const mascot = page.locator('img[src$="mascot.png"]').first();
  const mascotInfo = await mascot.evaluate((el) => ({
    w: el.naturalWidth,
    h: el.naturalHeight,
    box: el.getBoundingClientRect().toJSON(),
  }));
  check(mascotInfo.w > 0 && mascotInfo.h > 0, `홈 마스코트 이미지 로드 (naturalWidth ${mascotInfo.w})`);
  check(
    mascotInfo.box.width > 200 && mascotInfo.box.top > 0 && mascotInfo.box.bottom < 700,
    `홈 마스코트 히어로 배치 (${Math.round(mascotInfo.box.width)}×${Math.round(mascotInfo.box.height)}px, y ${Math.round(mascotInfo.box.top)})`,
  );
  await page.screenshot({ path: path.join(outDir, 'dhlm-cat-home.png'), fullPage: false });

  const content = [
    ['/mbti/intj/', 'INTJ'],
    ['/saju/gapja/', '갑자'],
    ['/dating-guide/kakao-signals/', '카톡 호감 신호'],
    ['/faq/', '자주 묻는 질문'],
    ['/privacy/', '개인정보처리방침'],
  ];
  for (const [url, expect] of content) {
    const r = await page.goto(`${BASE}${url}`, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    const text = await page.locator('h1').first().innerText().catch(() => '');
    check(r?.status() === 200 && text.includes(expect), `${url} → ${text.replace(/\n/g, ' ').slice(0, 40)}`);
  }

  const sitemap = await page.request.get(`${BASE}/sitemap.xml`);
  const sitemapText = await sitemap.text();
  check(sitemap.status() === 200 && sitemapText.includes('/mbti/intj/') && sitemapText.includes('/saju/gapja/'), 'sitemap.xml 생성');
  check(!sitemapText.includes('/analysis/'), 'sitemap에서 분석 결과 제외');
  const robots = await (await page.request.get(`${BASE}/robots.txt`)).text();
  check(robots.includes('Disallow: /analysis/') && robots.includes('Sitemap:'), 'robots.txt 규칙');
  const resultHtml = await (await page.request.get(`${BASE}/analysis/result/`)).text();
  check(/name="robots" content="noindex/i.test(resultHtml) || /noindex/i.test(resultHtml), '결과 페이지 noindex 메타');

  // 데스크톱 결과 화면
  await fillWizard(page, {
    me: { name: '지윤', mbti: 'ENFP', birth: '1999-03-14' },
    them: { name: '도현', mbti: 'INTJ', birth: '1998-07-22' },
  });
  await page.getByRole('button', { name: '상대가 먼저', exact: true }).click();
  await page.getByRole('button', { name: '2~3회', exact: true }).click();
  await page.getByRole('button', { name: /내가 한 말을 기억하고/ }).click();
  await page.getByRole('button', { name: '다음 단계' }).click();
  // TXT 파일 업로드 경로 검증
  const uploadPath = path.resolve(process.cwd(), '../../tmp/dhlm-upload-test.txt');
  fs.mkdirSync(path.dirname(uploadPath), { recursive: true });
  fs.writeFileSync(
    uploadPath,
    [
      '2026년 11월 20일 오후 9:12, 하린 : 오늘 뭐했어?',
      '2026년 11월 20일 오후 9:15, 도윤 : 그냥 집에 있었어',
      '2026년 11월 20일 오후 9:16, 하린 : 심심했겠다 우리 내일 커피 마실래?',
      '2026년 11월 20일 오후 9:18, 도윤 : 좋아 몇 시?',
      '2026년 11월 20일 오후 9:19, 하린 : 2시 어때',
      '2026년 11월 20일 오후 9:20, 도윤 : 좋아 내일 봐',
    ].join('\n'),
  );
  await page.locator('#chat-file').setInputFiles(uploadPath);
  await page.waitForTimeout(500);
  const uploadedText = await page.getByText(/인식된 메시지/).first().innerText();
  check(uploadedText.includes('6개'), `TXT 파일 업로드 인식: ${uploadedText}`);

  await page.getByRole('button', { name: /호감이 뚜렷한 썸/ }).click();
  await page.getByRole('button', { name: '결과 보기' }).click();
  await page.waitForURL(/\/analysis\/result\//);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outDir, 'dhlm-result-desktop.png'), fullPage: false });

  check(errors.length === 0, `데스크톱 콘솔/페이지 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 3).join(' | ')})` : ''}`);
  await context.close();
}

// ---------------------------------------------------------------- 모바일 플로우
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

  // 모바일 홈 (마스코트 배치)
  await page.goto(`${BASE}/`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const mHome = await page.locator('img[src$="mascot.png"]').first().evaluate((el) => ({
    w: el.naturalWidth,
    box: el.getBoundingClientRect().toJSON(),
  }));
  check(mHome.w > 0, `모바일 홈 마스코트 로드 (naturalWidth ${mHome.w})`);
  await page.locator('img[src$="mascot.png"]').first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, 'dhlm-cat-home-mobile.png'), fullPage: false });

  await fillWizard(page, {
    me: { name: '지윤', mbti: 'ENFP', birth: '1999-03-14' },
    them: { name: '도현', mbti: 'INTJ', birth: '1998-07-22' },
  });

  const testAvatar = await page.locator('img[src$="mascot-avatar.png"]').first().evaluate((el) => ({
    w: el.naturalWidth,
    h: el.getBoundingClientRect().height,
  }));
  check(testAvatar.w > 0 && testAvatar.h >= 48, `테스트 페이지 마스코트 아바타 (${testAvatar.w}px, 표시 ${Math.round(testAvatar.h)}px)`);

  await page.getByRole('button', { name: '상대가 먼저', exact: true }).click();
  await page.getByRole('button', { name: '2~3회', exact: true }).click();
  await page.getByRole('button', { name: /내가 한 말을 기억하고/ }).click();
  await page.getByRole('button', { name: /만나자고 먼저 제안한다/ }).click();
  await page.getByRole('button', { name: '다음 단계' }).click();

  // TXT 파일 업로드 경로 검증
  const uploadPath = path.resolve(process.cwd(), '../../tmp/dhlm-upload-test.txt');
  fs.mkdirSync(path.dirname(uploadPath), { recursive: true });
  fs.writeFileSync(
    uploadPath,
    [
      '2026년 11월 20일 오후 9:12, 하린 : 오늘 뭐했어?',
      '2026년 11월 20일 오후 9:15, 도윤 : 그냥 집에 있었어',
      '2026년 11월 20일 오후 9:16, 하린 : 심심했겠다 우리 내일 커피 마실래?',
      '2026년 11월 20일 오후 9:18, 도윤 : 좋아 몇 시?',
      '2026년 11월 20일 오후 9:19, 하린 : 2시 어때',
      '2026년 11월 20일 오후 9:20, 도윤 : 좋아 내일 봐',
    ].join('\n'),
  );
  await page.locator('#chat-file').setInputFiles(uploadPath);
  await page.waitForTimeout(500);
  const uploadedText = await page.getByText(/인식된 메시지/).first().innerText();
  check(uploadedText.includes('6개'), `TXT 파일 업로드 인식: ${uploadedText}`);

  await page.getByRole('button', { name: /호감이 뚜렷한 썸/ }).click();
  await page.waitForTimeout(500);
  const parsedText = await page.getByText(/인식된 메시지/).first().innerText();
  check(parsedText.includes('메시지'), `샘플 대화 인식: ${parsedText}`);
  check(await page.getByText('대화에서 나는 누구인가요?').isVisible(), '화자 선택 UI 노출');
  await page.screenshot({ path: path.join(outDir, 'dhlm-test.png'), fullPage: true });

  await page.getByRole('button', { name: '결과 보기' }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 15000 });
  await page.waitForTimeout(1200);
  check(await page.getByText('호감도', { exact: true }).first().isVisible(), '결과 페이지 호감도 게이지 표시');
  check(await page.getByText('실제 대화 분석').isVisible(), '대화 분석 섹션');
  check(await page.getByText('사주 원국과 궁합').isVisible(), '사주 원국 섹션');
  const resultAvatars = await page.locator('img[src$="mascot-avatar.png"]').evaluateAll((els) =>
    els.map((el) => ({ w: el.naturalWidth, h: Math.round(el.getBoundingClientRect().height) })),
  );
  check(
    resultAvatars.length >= 2 && resultAvatars.every((a) => a.w > 0),
    `결과 페이지 마스코트 아바타 ${resultAvatars.length}개 로드 (${resultAvatars.map((a) => a.h).join('/')}px)`,
  );
  await page.screenshot({ path: path.join(outDir, 'dhlm-cat-result.png'), fullPage: false });
  await page.getByText('관계 발전을 위한 조언').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, 'dhlm-cat-advice.png'), fullPage: false });

  await page.getByText('긍정 호감 신호').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, 'dhlm-result-signals.png'), fullPage: false });

  await page.getByRole('button', { name: /프리미엄 리포트 미리 열어보기/ }).click();
  await page.waitForTimeout(400);
  check(await page.getByText('신호 상세 비교').isVisible(), '프리미엄 미리보기 토글');

  check(errors.length === 0, `모바일 콘솔/페이지 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 3).join(' | ')})` : ''}`);
  await context.close();
}

// ---------------------------------------------------------------- 대화 없이 분석
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  collect(page, errors);

  await fillWizard(page, {
    me: { name: '민서', mbti: 'ISFJ', birth: '2001-01-09' },
    them: { name: '준', mbti: 'ESTP', birth: '2000-11-02' },
    withMbti: true,
  });
  await page.getByRole('button', { name: '다음 단계' }).click();
  await page.getByRole('button', { name: '대화 없이 분석하기' }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 15000 });
  await page.waitForTimeout(900);
  check(await page.getByText('참고 지수').first().isVisible(), '대화 없이 분석 → 참고 지수 모드');
  check(await page.getByText('대화 데이터가 없어 이 영역은 비어 있어요').isVisible(), '대화 없음 안내');
  check(errors.length === 0, `기본 분석 콘솔 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 2).join(' | ')})` : ''}`);
  await context.close();
}

await browser.close();

console.log(`\n결과: ${issues.length === 0 ? '전부 통과' : `${issues.length}건 실패`}`);
if (issues.length) {
  console.log(issues.map((i) => `- ${i}`).join('\n'));
  process.exit(1);
}
