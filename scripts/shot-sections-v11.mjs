import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE = process.argv[2] || 'https://kimyeyoul-collab.github.io/Does_he_like_me';
const CHAT = [
  '2026년 11월 18일 오후 9:12, 도현 : 오늘 발표 있었다며 어떻게 됐어?',
  '2026년 11월 18일 오후 9:14, 지윤 : ㅋㅋ 기억하고 있었어? 무사히 끝났어',
  '2026년 11월 18일 오후 9:15, 도현 : 당연히 기억하지 지난주에 계속 준비한다고 했잖아',
  '2026년 11월 18일 오후 9:16, 지윤 : 고마워 진짜',
  '2026년 11월 19일 오후 1:05, 도현 : 밥은 먹었어?',
  '2026년 11월 19일 오후 7:52, 도현 : 무슨 일 있었어? 괜찮아?',
  '2026년 11월 20일 오후 6:13, 도현 : 저번에 말한 파스타집 같이 가보자',
].join('\n');
const chatPath = path.resolve(process.cwd(), '../../tmp/dhlm-v11-sections-chat.txt');
fs.mkdirSync(path.dirname(chatPath), { recursive: true });
fs.writeFileSync(chatPath, CHAT);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const page = await ctx.newPage();
await page.goto(`${BASE}/test/`);
await page.locator('#me-nick').fill('지윤');
await page.locator('#me-card').getByRole('button', { name: 'ENFP', exact: true }).click();
await page.getByLabel('나의 정보 출생 연도').selectOption('1999');
await page.getByLabel('나의 정보 출생 월').selectOption('3');
await page.getByLabel('나의 정보 출생 일').selectOption('14');
await page.locator('#them-nick').fill('도현');
await page.locator('#them-card').getByRole('button', { name: 'INTJ', exact: true }).click();
await page.getByLabel('상대방 정보 출생 연도').selectOption('1998');
await page.getByLabel('상대방 정보 출생 월').selectOption('7');
await page.getByLabel('상대방 정보 출생 일').selectOption('22');
await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
await page.waitForTimeout(300);
await page.locator('#chat-file').setInputFiles(chatPath);
await page.waitForTimeout(700);
await page.getByRole('button', { name: /^지윤/ }).click();
await page.locator('input[type="checkbox"]').nth(1).check();
await page.getByRole('button', { name: '결과 보기', exact: true }).click();
await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
await page.waitForTimeout(1200);

const sections = page.locator('section');
const targets = [
  ['section4', '월별 관계 흐름'],
  ['section5', '실제 대화 분석'],
  ['section6', '이렇게 다가가 보라냥'],
];
for (const [name, title] of targets) {
  const sec = sections.filter({ hasText: title }).first();
  await sec.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const out = path.resolve(process.cwd(), `../../downloads/dhlm-v11-live-${name}.png`);
  await sec.screenshot({ path: out });
  console.log(name, out);
}
await browser.close();
