/**
 * 결과 리포트 v9 섹션별 스크린샷 — 긴 구간을 한 장으로 묶을 때 생기는 캡처 잘림·중복을 피하려고
 * 섹션을 하나씩 찍은 뒤(파일 목록을 남김) 파이썬으로 세로로 이어 붙인다.
 * 실행: node scripts/shots-v9.mjs <baseUrl> [prefix]
 *   node scripts/shots-v9.mjs https://kimyeyoul-collab.github.io/Does_he_like_me dhlm-v9
 * 이어 붙이기: python3 scripts/stitch.py <출력.png> <입력1.png> <입력2.png> ...
 */
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE = (process.argv[2] || 'http://127.0.0.1:4173/Does_he_like_me').replace(/\/$/, '');
const PREFIX = process.argv[3] || 'dhlm-v9';
const partsDir = path.resolve(process.cwd(), '../../browser/shots-v9');
fs.rmSync(partsDir, { recursive: true, force: true });
fs.mkdirSync(partsDir, { recursive: true });

const CHAT_LINES = [
  '2026년 11월 18일 오후 9:12, 도현 : 오늘 발표 있었다며 어떻게 됐어?',
  '2026년 11월 18일 오후 9:14, 지윤 : ㅋㅋ 기억하고 있었어? 무사히 끝났어',
  '2026년 11월 18일 오후 9:15, 도현 : 당연히 기억하지 지난주에 계속 준비한다고 했잖아',
  '2026년 11월 18일 오후 9:16, 지윤 : 고마워 진짜',
  '2026년 11월 18일 오후 11:20, 도현 : ㅎㅎ 심심하다 놀아줘',
  '2026년 11월 18일 오후 11:22, 지윤 : 뭐 하고 놀까',
  '2026년 11월 18일 오후 11:24, 도현 : 아무거나 재밌는 거',
  '2026년 11월 19일 오후 1:05, 도현 : 밥은 먹었어?',
  '2026년 11월 19일 오후 1:20, 지윤 : 아직 이제 먹으려고',
  '2026년 11월 19일 오후 1:21, 도현 : 이 시간에 아직? 얼른 맛있는 거 먹어',
  '2026년 11월 19일 오후 7:40, 지윤 : 오늘 회사 진짜 힘들었어',
  '2026년 11월 19일 오후 7:52, 도현 : 무슨 일 있었어? 괜찮아?',
  '2026년 11월 19일 오후 8:01, 지윤 : 그냥 일이 좀 꼬였어',
  '2026년 11월 19일 오후 8:05, 도현 : 힘들었겠다 오늘은 일찍 자',
  '2026년 11월 20일 오후 6:10, 도현 : 이번 주말에 시간 돼?',
  '2026년 11월 20일 오후 6:12, 지윤 : 응 왜?',
  '2026년 11월 20일 오후 6:13, 도현 : 저번에 말한 파스타집 같이 가보자',
  '2026년 11월 20일 오후 6:15, 지윤 : 좋아 언제?',
  '2026년 11월 20일 오후 6:16, 도현 : 토요일 저녁 6시 어때',
  '2026년 11월 20일 오후 6:18, 지윤 : 좋아 그때 보자',
  '2026년 11월 20일 오후 6:19, 도현 : ㅋㅋ 기대된다',
  '2026년 11월 21일 오후 10:40, 도현 : 자니?',
  '2026년 11월 21일 오후 10:42, 지윤 : 아직',
  '2026년 11월 21일 오후 10:43, 도현 : 오늘 하루 어땠어?',
];

const uploadPath = path.resolve(process.cwd(), '../../tmp/dhlm-v9-chat.txt');
fs.mkdirSync(path.dirname(uploadPath), { recursive: true });
fs.writeFileSync(uploadPath, CHAT_LINES.join('\n'));

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1 });
const page = await context.newPage();

await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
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
await page.locator('#chat-file').setInputFiles(uploadPath);
await page.waitForTimeout(700);
await page.getByRole('button', { name: /^지윤/ }).click();
await page.locator('input[type="checkbox"]').nth(1).check();
await page.getByRole('button', { name: '결과 보기', exact: true }).click();
await page.waitForURL(/\/analysis\/result\//, { timeout: 30000 });
await page.waitForTimeout(1500);
// 섹션을 한 장씩 찍을 때 상단 고정 헤더가 겹치지 않게 잠시 숨긴다.
await page.addStyleTag({ content: 'header { display: none !important; }' });
await page.waitForTimeout(200);

/** 제목 일부 또는 '#id' 로 섹션 요소를 찾는다. */
async function sectionBy(target) {
  if (target.startsWith('#')) return page.locator(target);
  const heading = page.locator('h2', { hasText: target }).first();
  return heading.locator('xpath=ancestor::section[1]');
}

async function shoot(name, target) {
  const el = await sectionBy(target);
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  const file = path.join(partsDir, `${name}.png`);
  await el.screenshot({ path: file });
  return file;
}

const sec2 = await shoot('sec2', '어떤 사람인가');
const sec3 = await shoot('sec3', '두 사람의 기본 케미');
const sec4 = await shoot('sec4', '월별 관계 흐름');
const sec5 = await shoot('sec5', '실제 대화 분석');
const sec6 = await shoot('sec6', '이렇게 다가가 보라냥');
const paywall = await shoot('paywall', '#premium');

fs.writeFileSync(
  path.join(partsDir, 'manifest.json'),
  JSON.stringify(
    {
      prefix: PREFIX,
      sec23: [sec2, sec3].map((p) => path.basename(p)),
      paywall: [sec4, sec5, sec6, paywall].map((p) => path.basename(p)),
    },
    null,
    2,
  ),
);

console.log('parts:', fs.readdirSync(partsDir).join(', '));
await browser.close();
