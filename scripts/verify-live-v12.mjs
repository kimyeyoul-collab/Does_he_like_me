/**
 * v12 라이브 검증 — 대화를 넣지 않은 기본 분석의 호감도 점수가 실제 화면에서
 * 30점대~80점대까지 갈리는지 확인하고 스크린샷을 남긴다.
 *
 *   node scripts/verify-live-v12.mjs https://kimyeyoul-collab.github.io/Does_he_like_me dhlm-v12-live
 */
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE = (process.argv[2] || 'https://kimyeyoul-collab.github.io/Does_he_like_me').replace(/\/+$/, '');
const PREFIX = process.argv[3] || 'dhlm-v12-live';
const outDir = path.resolve(process.cwd(), '../../downloads');
fs.mkdirSync(outDir, { recursive: true });

const issues = [];
const check = (label, ok, detail = '') => {
  console.log(`${ok ? '✓' : '✗'} ${label}${detail ? ` (${detail})` : ''}`);
  if (!ok) issues.push(label);
};

const cases = [
  {
    key: 'high',
    title: '최고 궁합 + 썸 + 상대가 먼저 + 4회 이상 + 긍정 행동 4개',
    me: { name: '지윤', mbti: 'INFJ', year: 1993, month: 5, day: 19 },
    them: { name: '도현', mbti: 'INTJ', year: 1995, month: 6, day: 3 },
    relation: '썸 타는 중',
    initiator: '상대가 먼저',
    meetings: '4회 이상',
    behaviors: ['만나자고 먼저 제안한다', '먼저 연락을 해 온다', '내가 한 말을 기억하고 나중에 꺼낸다', '내 하루나 기분을 자주 묻는다'],
    expect: (s) => s >= 80,
  },
  {
    key: 'mid',
    title: '무난 궁합 + 연락만 하는 사이 + 모름 + 0회 + 행동 없음',
    me: { name: '지윤', mbti: 'ENFP', year: 1999, month: 3, day: 14 },
    them: { name: '도현', mbti: 'ISTJ', year: 1997, month: 1, day: 5 },
    relation: '연락만 하는 사이',
    initiator: '모름',
    meetings: '0회',
    behaviors: [],
    expect: (s) => s >= 50 && s < 70,
  },
  {
    key: 'low',
    title: '낮은 궁합 + 직장 동료 + 내가 먼저 + 0회 + 답장 늦음',
    me: { name: '지윤', mbti: 'ENTP', year: 1996, month: 4, day: 17 },
    them: { name: '도현', mbti: 'ISTJ', year: 2002, month: 5, day: 10 },
    relation: '직장 동료',
    initiator: '내가 먼저',
    meetings: '0회',
    behaviors: ['내 연락에 답이 늦거나 짧다'],
    expect: (s) => s <= 45,
  },
];

const browser = await chromium.launch();

async function runCase(c, viewport = { width: 1280, height: 1000 }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(`[http ${res.status()}] ${res.url()}`);
  });

  await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  await page.locator('#me-nick').fill(c.me.name);
  await page.locator('#me-card').getByRole('button', { name: c.me.mbti, exact: true }).click();
  await page.getByLabel('나의 정보 출생 연도').selectOption(String(c.me.year));
  await page.getByLabel('나의 정보 출생 월').selectOption(String(c.me.month));
  await page.getByLabel('나의 정보 출생 일').selectOption(String(c.me.day));
  await page.locator('#them-nick').fill(c.them.name);
  await page.locator('#them-card').getByRole('button', { name: c.them.mbti, exact: true }).click();
  await page.getByLabel('상대방 정보 출생 연도').selectOption(String(c.them.year));
  await page.getByLabel('상대방 정보 출생 월').selectOption(String(c.them.month));
  await page.getByLabel('상대방 정보 출생 일').selectOption(String(c.them.day));

  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(250);
  await page.locator('summary', { hasText: '관계 정보 더 넣기' }).click();
  await page.getByRole('button', { name: c.relation, exact: true }).click();
  await page.getByRole('button', { name: c.initiator, exact: true }).click();
  await page.getByRole('button', { name: c.meetings, exact: true }).click();
  for (const b of c.behaviors) {
    await page.getByRole('button', { name: b, exact: true }).click();
  }

  const selected = await page.locator('details button[aria-pressed="true"]').allInnerTexts();
  await page.locator('summary', { hasText: '관계 정보 더 넣기' }).click();

  await page.getByRole('button', { name: '대화 없이 바로 결과 보기' }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(1500);

  const section = page.locator('section').filter({ hasText: '호감도 점수' }).first();
  const scoreText = await section.locator('span.tnum').first().innerText();
  const score = Number(scoreText.replace(/[^\d]/g, ''));
  const headline = await section.locator('p.font-bold').first().innerText();
  const modeBadge = await section.getByText(/대화 반영|기본 분석/).first().innerText();
  const bodyText = await page.locator('body').innerText();

  const shotTop = path.join(outDir, `${PREFIX}-${c.key}-top.png`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: shotTop });
  const shotFull = path.join(outDir, `${PREFIX}-${c.key}-full.png`);
  await page.screenshot({ path: shotFull, fullPage: true });

  console.log(`  선택값: ${selected.join(' | ')}`);
  console.log(`\n[${c.key}] ${c.title}`);
  console.log(`  점수 ${score}점 · ${modeBadge} · “${headline}”`);
  const bondScore = await page.locator('section').filter({ hasText: '두 사람의 기본 케미' }).first().locator('p.tnum').first().innerText().catch(() => '?');
  console.log(`  기질 케미 ${bondScore} · stats: ${(await section.innerText()).split('\n').filter((l) => l.includes('상대가 먼저') || l.includes('만남 제안')).join(' / ')}`);
  console.log(`  상단 ${shotTop}`);
  console.log(`  전체 ${shotFull}`);
  check(`${c.key}: 기본 분석 모드`, modeBadge.includes('기본 분석'));
  check(`${c.key}: 점수 기대 구간`, c.expect(score), `${score}점`);
  check(`${c.key}: 화면 문구에 어려운 용어 없음`, !/사주|궁합|천간|지지|일간|일주/.test(bodyText));
  check(`${c.key}: 콘솔·페이지·HTTP 에러 0건 (${errors.length}건)`, errors.length === 0);
  errors.slice(0, 5).forEach((e) => console.log(`    ${e}`));

  await context.close();
  return score;
}

const scores = {};
for (const c of cases) scores[c.key] = await runCase(c);

// 기본값 그대로(관계 정보 접지 않고) 결과를 보는 가장 흔한 경로도 확인
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  await page.locator('#me-nick').fill('예율');
  await page.locator('#me-card').getByRole('button', { name: 'INFP', exact: true }).click();
  await page.getByLabel('나의 정보 출생 연도').selectOption('2002');
  await page.getByLabel('나의 정보 출생 월').selectOption('5');
  await page.getByLabel('나의 정보 출생 일').selectOption('10');
  await page.locator('#them-nick').fill('민준');
  await page.locator('#them-card').getByRole('button', { name: 'ISTP', exact: true }).click();
  await page.getByLabel('상대방 정보 출생 연도').selectOption('2001');
  await page.getByLabel('상대방 정보 출생 월').selectOption('2');
  await page.getByLabel('상대방 정보 출생 일').selectOption('3');
  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: '대화 없이 바로 결과 보기' }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(1500);
  const section = page.locator('section').filter({ hasText: '호감도 점수' }).first();
  const s = Number((await section.locator('span.tnum').first().innerText()).replace(/[^\d]/g, ''));
  const h = await section.locator('p.font-bold').first().innerText();
  const mTop = path.join(outDir, `${PREFIX}-mobile-default-top.png`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: mTop });
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-mobile-default-full.png`), fullPage: true });
  console.log(`\n[mobile-default] 관계 정보 없이 바로 결과 · ${s}점 · “${h}”`);
  console.log(`  상단 ${mTop}`);
  check('mobile-default: 50점대 초반 고정 아님', s !== 51 && s >= 40 && s <= 80, `${s}점`);
  check(`mobile-default: 에러 0건 (${errors.length}건)`, errors.length === 0);
  scores.default = s;
  await context.close();
}

await browser.close();

const values = Object.values(scores);
const spread = Math.max(...values) - Math.min(...values);
console.log('\n============================');
console.log(`점수: ${Object.entries(scores).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
check('최고-최저 폭 35점 이상', spread >= 35, `${spread}점`);
if (issues.length) {
  console.log(`❌ 실패 ${issues.length}건`);
  issues.forEach((i) => console.log(' -', i));
  process.exit(1);
}
console.log('✅ 라이브 검증 통과');
