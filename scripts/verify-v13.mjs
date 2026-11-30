/**
 * v13 검증 — `/test` 입력 화면에서 '또는 대화 붙여넣기'가 사라지고,
 * 관계(상세) 정보가 접히지 않고 처음부터 펼쳐져 있는지,
 * 데스크톱·모바일에서 끝까지 결과 페이지로 이동하는지 확인한다.
 *
 *   node scripts/verify-v13.mjs https://kimyeyoul-collab.github.io/Does_he_like_me dhlm-v13-live
 *   node scripts/verify-v13.mjs http://127.0.0.1:4173/Does_he_like_me dhlm-v13-local
 */
import { chromium, devices } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE = (process.argv[2] || 'https://kimyeyoul-collab.github.io/Does_he_like_me').replace(/\/+$/, '');
const PREFIX = process.argv[3] || 'dhlm-v13-live';
const outDir = path.resolve(process.cwd(), '../../downloads');
fs.mkdirSync(outDir, { recursive: true });

const issues = [];
const check = (label, ok, detail = '') => {
  console.log(`${ok ? '✓' : '✗'} ${label}${detail ? ` (${detail})` : ''}`);
  if (!ok) issues.push(label);
};

const chatSample = [
  '2026년 11월 20일 오후 9:12, 서연 : 오늘 뭐했어?',
  '2026년 11월 20일 오후 9:15, 민준 : 그냥 집에 있었어 ㅋㅋ 너는?',
  '2026년 11월 20일 오후 9:16, 서연 : 나도 집에 있었지 뭐',
  '2026년 11월 20일 오후 9:18, 민준 : 오늘 하루는 어땠어? 힘들었으면 말해',
  '2026년 11월 20일 오후 9:19, 서연 : 조금 힘들었어 ㅎㅎ',
  '2026년 11월 20일 오후 9:20, 민준 : 그럼 내일 시간 되면 우리 저녁 먹을래?',
  '2026년 11월 20일 오후 9:24, 서연 : 좋아! 몇 시가 좋아?',
  '2026년 11월 20일 오후 9:25, 민준 : 7시 어때? 너 좋아하는 데로 가자',
  '2026년 11월 20일 오후 9:26, 서연 : 좋아 7시에 보자',
  '2026년 11월 20일 오후 9:30, 민준 : 그때까지 연락할게!',
  '2026년 11월 20일 오후 10:02, 서연 : 응 고마워 오늘 즐거웠어',
  '2026년 11월 20일 오후 10:03, 민준 : 나도! 다음에도 한 번 더 가자',
].join('\n');
const chatFile = path.join(process.cwd(), 'tmp', 'v13-sample-chat.txt');
fs.mkdirSync(path.dirname(chatFile), { recursive: true });
fs.writeFileSync(chatFile, chatSample, 'utf-8');

const browser = await chromium.launch();

function watch(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(`[http ${res.status()}] ${res.url()}`);
  });
  return errors;
}

async function fillPeople(page, me, them) {
  await page.locator('#me-nick').fill(me.name);
  await page.locator('#me-card').getByRole('button', { name: me.mbti, exact: true }).click();
  await page.getByLabel('나의 정보 출생 연도').selectOption(String(me.year));
  await page.getByLabel('나의 정보 출생 월').selectOption(String(me.month));
  await page.getByLabel('나의 정보 출생 일').selectOption(String(me.day));
  await page.locator('#them-nick').fill(them.name);
  await page.locator('#them-card').getByRole('button', { name: them.mbti, exact: true }).click();
  await page.getByLabel('상대방 정보 출생 연도').selectOption(String(them.year));
  await page.getByLabel('상대방 정보 출생 월').selectOption(String(them.month));
  await page.getByLabel('상대방 정보 출생 일').selectOption(String(them.day));
}

// ── 데스크톱: 첫 화면에 관계 정보가 펼쳐져 있는지 + 붙여넣기 제거 ──
async function desktop() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = watch(page);
  await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  await page.waitForTimeout(400);

  const body = await page.locator('body').innerText();
  const situation = page.locator('#situation-card');
  const situationVisible = await situation.isVisible();
  const situationText = situationVisible ? await situation.innerText() : '';
  const situationBox = situationVisible ? await situation.boundingBox() : null;

  check('첫 화면(1단계)에서 관계 정보 카드가 보임', situationVisible && !!situationBox);
  check('관계 정보가 접힌 details/summary 아님', (await page.locator('summary', { hasText: '관계 정보' }).count()) === 0);
  check(
    '관계 정보 항목 4종 + 궁금한 점이 바로 보임',
    ['지금 우리 관계는', '먼저 연락하는 사람은', '최근 한 달 만남 횟수', '상대가 보이는 행동', '지금 가장 궁금한 점'].every((t) =>
      situationText.includes(t),
    ),
  );
  check('첫 화면에 "또는 대화 붙여넣기" 없음', !body.includes('붙여넣기'));
  check('첫 화면에 대화 textarea(#chat-text) 없음', (await page.locator('#chat-text').count()) === 0);

  const shotDeskTop = path.join(outDir, `${PREFIX}-desktop-test-top.png`);
  await page.screenshot({ path: shotDeskTop });
  const shotDeskSituation = path.join(outDir, `${PREFIX}-desktop-test-situation.png`);
  if (situationBox) {
    await situation.screenshot({ path: shotDeskSituation });
  }
  const shotDeskFull = path.join(outDir, `${PREFIX}-desktop-test-full.png`);
  await page.screenshot({ path: shotDeskFull, fullPage: true });

  // 관계 정보를 그 자리에서 고른 뒤 다음 단계로
  await fillPeople(page, { name: '지윤', mbti: 'INFJ', year: 1993, month: 5, day: 19 }, { name: '도현', mbti: 'INTJ', year: 1995, month: 6, day: 3 });
  await page.getByRole('button', { name: '썸 타는 중', exact: true }).click();
  await page.getByRole('button', { name: '상대가 먼저', exact: true }).click();
  await page.getByRole('button', { name: '2~3회', exact: true }).click();
  await page.getByRole('button', { name: '먼저 연락을 해 온다', exact: true }).click();
  await page.getByRole('button', { name: '내 하루나 기분을 자주 묻는다', exact: true }).click();

  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(350);
  const step2Body = await page.locator('body').innerText();
  check('2단계에 "또는 대화 붙여넣기" 없음', !step2Body.includes('붙여넣기'));
  check('2단계에 대화 textarea 없음', (await page.locator('#chat-text').count()) === 0);
  check('2단계에 TXT 파일 선택 버튼 있음', (await page.getByRole('button', { name: /TXT 파일 선택/ }).count()) === 1);
  check('2단계 첫 화면에 관계 정보 중복 노출 없음', (await page.locator('#situation-card').count()) === 0);

  const shotDeskStep2 = path.join(outDir, `${PREFIX}-desktop-test-step2.png`);
  await page.screenshot({ path: shotDeskStep2 });
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-desktop-test-step2-full.png`), fullPage: true });

  // 파일 업로드 경로로 끝까지
  await page.locator('#chat-file').setInputFiles(chatFile);
  await page.waitForTimeout(500);
  const parsedBody = await page.locator('body').innerText();
  check('TXT 파일로 대화 인식', /메시지 \d+개 · 화자 2명 인식/.test(parsedBody), parsedBody.match(/메시지 \d+개 · 화자 \d+명 인식/)?.[0] || '');
  await page.locator('input[type="checkbox"]').nth(1).check();
  await page.getByRole('button', { name: /^결과 보기$/ }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 30000 });
  await page.waitForTimeout(1600);

  const resultBody = await page.locator('body').innerText();
  const section = page.locator('section').filter({ hasText: '호감도 점수' }).first();
  const score = Number((await section.locator('span.tnum').first().innerText()).replace(/[^\d]/g, ''));
  check('결과 페이지 도착 · 점수 표시', score > 0, `${score}점`);
  check('대화 반영 모드로 분석됨', resultBody.includes('대화 반영'));
  check('1단계에서 고른 관계 정보가 결과에 반영됨', resultBody.includes('썸 타는 중') && resultBody.includes('상대가 먼저'));
  const shotDeskResult = path.join(outDir, `${PREFIX}-desktop-result-top.png`);
  await page.screenshot({ path: shotDeskResult });

  check(`데스크톱 콘솔·HTTP 에러 0건 (${errors.length}건)`, errors.length === 0);
  errors.slice(0, 5).forEach((e) => console.log(`    ${e}`));

  console.log(`  데스크톱 스크린샷: ${shotDeskTop} / ${shotDeskSituation} / ${shotDeskFull} / ${shotDeskStep2} / ${shotDeskResult}`);
  await context.close();
  return { score, shotDeskTop, shotDeskSituation, shotDeskFull, shotDeskStep2, shotDeskResult };
}

// ── 모바일: 같은 확인 + 대화 없이 바로 결과 ──
async function mobile() {
  const context = await browser.newContext({ ...devices['iPhone 13'], locale: 'ko-KR' });
  const page = await context.newPage();
  const errors = watch(page);
  await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  await page.waitForTimeout(400);

  const body = await page.locator('body').innerText();
  check('[모바일] 첫 화면에 관계 정보 보임', await page.locator('#situation-card').isVisible());
  check('[모바일] "또는 대화 붙여넣기" 없음', !body.includes('붙여넣기'));
  check('[모바일] 대화 textarea 없음', (await page.locator('#chat-text').count()) === 0);
  const hasHorizontalScroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  check('[모바일] 가로 스크롤 없음', !hasHorizontalScroll);

  const shotMobileTop = path.join(outDir, `${PREFIX}-mobile-test-top.png`);
  await page.screenshot({ path: shotMobileTop });
  const shotMobileFull = path.join(outDir, `${PREFIX}-mobile-test-full.png`);
  await page.screenshot({ path: shotMobileFull, fullPage: true });

  await fillPeople(page, { name: '예율', mbti: 'INFP', year: 2002, month: 5, day: 10 }, { name: '민준', mbti: 'ISTP', year: 2001, month: 2, day: 3 });
  await page.getByRole('button', { name: '친구', exact: true }).click();
  await page.getByRole('button', { name: '반반', exact: true }).click();
  await page.getByRole('button', { name: '1회', exact: true }).click();
  await page.getByRole('button', { name: '내가 한 말을 기억하고 나중에 꺼낸다', exact: true }).click();

  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(350);
  const step2Body = await page.locator('body').innerText();
  check('[모바일] 2단계에 "또는 대화 붙여넣기" 없음', !step2Body.includes('붙여넣기'));
  const shotMobileStep2 = path.join(outDir, `${PREFIX}-mobile-test-step2.png`);
  await page.screenshot({ path: shotMobileStep2 });
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-mobile-test-step2-full.png`), fullPage: true });

  await page.getByRole('button', { name: '대화 없이 바로 결과 보기' }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 30000 });
  await page.waitForTimeout(1600);
  const section = page.locator('section').filter({ hasText: '호감도 점수' }).first();
  const score = Number((await section.locator('span.tnum').first().innerText()).replace(/[^\d]/g, ''));
  check('[모바일] 대화 없이 결과 도착 · 점수 표시', score > 0, `${score}점`);
  const shotMobileResult = path.join(outDir, `${PREFIX}-mobile-result-top.png`);
  await page.screenshot({ path: shotMobileResult });

  check(`[모바일] 콘솔·HTTP 에러 0건 (${errors.length}건)`, errors.length === 0);
  errors.slice(0, 5).forEach((e) => console.log(`    ${e}`));

  console.log(`  모바일 스크린샷: ${shotMobileTop} / ${shotMobileFull} / ${shotMobileStep2} / ${shotMobileResult}`);
  await context.close();
  return { score, shotMobileTop, shotMobileFull, shotMobileStep2, shotMobileResult };
}

const desk = await desktop();
const mob = await mobile();
await browser.close();

console.log('\n============================');
console.log(`데스크톱 ${desk.score}점 · 모바일 ${mob.score}점`);
console.log('스크린샷');
[
  ['데스크톱 1단계 상단', desk.shotDeskTop],
  ['데스크톱 관계 정보 카드', desk.shotDeskSituation],
  ['데스크톱 1단계 전체', desk.shotDeskFull],
  ['데스크톱 2단계', desk.shotDeskStep2],
  ['데스크톱 결과', desk.shotDeskResult],
  ['모바일 1단계 상단', mob.shotMobileTop],
  ['모바일 1단계 전체', mob.shotMobileFull],
  ['모바일 2단계', mob.shotMobileStep2],
  ['모바일 결과', mob.shotMobileResult],
].forEach(([label, p]) => console.log(` - ${label}: ${p}`));

if (issues.length) {
  console.log(`❌ 실패 ${issues.length}건`);
  issues.forEach((i) => console.log(' -', i));
  process.exit(1);
}
console.log('✅ v13 검증 통과');
