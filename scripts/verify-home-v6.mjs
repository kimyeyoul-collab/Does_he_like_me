/**
 * 홈 v6 검증: 헤더 우측 상단 버튼 제거 · 홈 카피/순서 · 모바일·데스크톱 스크린샷
 * 실행: node scripts/verify-home-v6.mjs http://127.0.0.1:4711/Does_he_like_me
 */
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE = (process.argv[2] || 'http://127.0.0.1:4711/Does_he_like_me').replace(/\/$/, '');
const outDir = path.resolve(process.cwd(), '../../downloads');
fs.mkdirSync(outDir, { recursive: true });

const issues = [];
const check = (ok, label) => {
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) issues.push(label);
};

const CARD_TITLE = '이것만 입력하면 된다냥';
const CARD_BODY =
  '사주와 엠비티아이 기반으로 상대의 호감도를 자세하게 분석해준다냥. 대화를 첨부하면 더 정확하다냥. 입력한 정보는 수집되지 않으니 안심하라냥.';

function collect(page, bucket) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') bucket.push(`[console] ${msg.text()}`);
  });
  page.on('pageerror', (err) => bucket.push(`[pageerror] ${err.message}`));
  page.on('response', (res) => {
    if (res.status() >= 400) bucket.push(`[http ${res.status()}] ${res.url()}`);
  });
}

const browser = await chromium.launch();

async function run(label, viewport, file, opts = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, isMobile: !!opts.mobile, hasTouch: !!opts.mobile });
  const page = await context.newPage();
  const errors = [];
  collect(page, errors);

  const res = await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  check(res?.status() === 200, `${label} 홈 200 (${res?.status()})`);
  await page.waitForTimeout(400);

  // 헤더
  const header = page.locator('header').first();
  const headerText = (await header.innerText()).replace(/\s+/g, ' ').trim();
  check(!headerText.includes('테스트 시작'), `${label} 헤더에 '테스트 시작' 없음 → "${headerText}"`);
  const headerLinks = await header.locator('a').evaluateAll((els) => els.map((a) => a.getAttribute('href')));
  console.log(`   헤더 링크: ${JSON.stringify(headerLinks)}`);

  const faqVisible = await header.getByRole('link', { name: '자주 묻는 질문' }).isVisible().catch(() => false);
  if (opts.mobile) check(!faqVisible, `${label} 헤더에 FAQ 링크 숨김`);
  else check(faqVisible, `${label} 헤더에 FAQ 텍스트 링크 노출`);

  // 홈 카피
  const body = await page.locator('body').innerText();
  const flat = body.replace(/\s+/g, ' ');
  check(flat.includes('걔가 나를 좋아할까?'), `${label} 히어로 제목`);
  check(flat.includes('사주 · MBTI · 카톡 대화로 지금 마음을 확인해요'), `${label} 한 줄 설명`);
  check(flat.includes(CARD_TITLE), `${label} 카드 소제목 "${CARD_TITLE}"`);
  check(flat.includes('상대와 나의 사주와 MBTI'), `${label} 카드 1번 항목`);
  check(flat.includes('카톡 대화 (선택)'), `${label} 카드 2번 항목`);
  check(flat.replace(/\s+/g, '').includes(CARD_BODY.replace(/\s+/g, '')), `${label} 카드 하단 냥체 본문`);
  check(!flat.includes('결과 바로 확인'), `${label} '결과 바로 확인' 제거`);
  check(flat.includes('약 2분 · 회원가입 없이 무료'), `${label} '약 2분 · 회원가입 없이 무료'`);

  // 순서·배치: 제목 → 설명 → 카드 → CTA (모바일) / 제목·설명 좌, 카드·CTA 우 (데스크톱)
  const box = async (locator) => locator.boundingBox();
  const yTitle = Math.round((await box(page.locator('h1').first())).y);
  const yDesc = Math.round((await box(page.getByText('사주 · MBTI · 카톡 대화로 지금 마음을 확인해요').first())).y);
  const yCard = Math.round((await box(page.getByText(CARD_TITLE).first())).y);
  const yBody = Math.round((await box(page.getByText(/입력한 정보는 수집되지 않으니/).first())).y);
  const cta = page.getByRole('link', { name: /호감도 테스트 시작/ }).first();
  const ctaBox = await cta.boundingBox();
  const yCta = Math.round(ctaBox.y);
  const cardEl = page.getByText(CARD_TITLE).first();
  const cardBox = await (await cardEl.locator('xpath=ancestor::div[contains(@class,"rounded-[26px]")][1]')).boundingBox();
  const titleBox = await box(page.locator('h1').first());
  console.log(`   y: 제목 ${yTitle} · 설명 ${yDesc} · 카드 ${yCard} · 본문 ${yBody} · CTA ${yCta}`);
  check(yTitle < yDesc, `${label} 제목 → 설명 순서`);
  if (opts.mobile) {
    check(yDesc < yCard, `${label} 설명 → 카드 순서`);
  } else {
    check(titleBox.x + titleBox.width < cardBox.x, `${label} 데스크톱 2열(제목·설명 좌 / 카드 우)`);
  }
  check(yCard < yBody && yBody < yCta, `${label} 카드(본문 끝) → 시작 버튼 순서`);
  check(yCta >= cardBox.y + cardBox.height, `${label} 시작 버튼이 카드 아래 (카드 하단 ${Math.round(cardBox.y + cardBox.height)} < 버튼 ${yCta})`);
  check((await cta.getAttribute('class')).includes('btn-primary'), `${label} 시작 버튼 btn-primary(매트 다크)`);

  // 화면 밖으로 넘치는 가로 스크롤 없음
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(overflow <= 1, `${label} 가로 스크롤 없음 (${overflow}px)`);

  // 콘솔/네트워크 에러
  check(errors.length === 0, `${label} 콘솔·네트워크 에러 0건 ${errors.length ? '→ ' + errors.join(' | ') : ''}`);

  const shot = path.join(outDir, file);
  await page.screenshot({ path: shot, fullPage: true });
  console.log(`   스크린샷: ${shot}`);
  await context.close();
}

await run('모바일 390×844', { width: 390, height: 844 }, 'dhlm-v6-home-mobile.png', { mobile: true });
await run('데스크톱 1280×900', { width: 1280, height: 900 }, 'dhlm-v6-home-desktop.png');

await browser.close();
console.log(issues.length ? `\n실패 ${issues.length}건:\n- ${issues.join('\n- ')}` : '\n전부 통과');
process.exit(issues.length ? 1 : 0);
