/**
 * 결과 리포트 v7 검증 — 4단 구조 · 어려운 용어 0건 · 콘솔 에러 0건.
 * 실행: node scripts/verify-v7.mjs https://kimyeyoul-collab.github.io/Does_he_like_me dhlm-v7
 */
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE = (process.argv[2] || 'http://127.0.0.1:4173/Does_he_like_me').replace(/\/$/, '');
const PREFIX = process.argv[3] || 'dhlm-v7';
const outDir = path.resolve(process.cwd(), '../../downloads');
fs.mkdirSync(outDir, { recursive: true });

const issues = [];
const check = (ok, label) => {
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) issues.push(label);
};

const FORBIDDEN = [
  '배우자궁', '천간', '지지', '일간', '일지', '월지', '시주', '년주', '월주',
  '십성', '신살', '원국', '오행', '육합', '삼합', '도화', '역마', '화개', '홍염',
  '만세력', '일주', '간지', '명리', '궁합', '사주', '甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸',
];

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

const uploadPath = path.resolve(process.cwd(), '../../tmp/dhlm-v7-chat.txt');
fs.mkdirSync(path.dirname(uploadPath), { recursive: true });
fs.writeFileSync(uploadPath, CHAT_LINES.join('\n'));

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

const browser = await chromium.launch();

// ---------------------------------------------------------------- 데스크톱: 대화 포함 전체 플로우
{
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  collect(page, errors);

  const res = await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  check(res?.status() === 200, `라이브 /test 200 (${res?.status()})`);

  await fillPeople(page, {
    me: { name: '지윤', mbti: 'ENFP', year: 1999, month: 3, day: 14 },
    them: { name: '도현', mbti: 'INTJ', year: 1998, month: 7, day: 22 },
  });
  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(300);

  await page.locator('#chat-file').setInputFiles(uploadPath);
  await page.waitForTimeout(600);
  const uploaded = await page.getByText(/메시지 \d+개/).first().innerText();
  check(/메시지 24개/.test(uploaded), `카톡 TXT 업로드 인식: ${uploaded}`);

  await page.getByRole('button', { name: /^지윤/ }).click();
  await page.locator('input[type="checkbox"]').nth(1).check();
  await page.getByRole('button', { name: '결과 보기', exact: true }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(1200);

  const text = await page.locator('body').innerText();

  // 1) 어려운 용어 0건
  const hits = FORBIDDEN.filter((w) => text.includes(w));
  check(hits.length === 0, `어려운 용어 0건 ${hits.length ? `(→ ${hits.join(', ')})` : ''}`);
  const hanja = text.match(/[\u4E00-\u9FFF]/g) || [];
  check(hanja.length === 0, `한자 0건 ${hanja.length ? `(→ ${hanja.join('')})` : ''}`);

  // 2) 4단 구조
  check(text.includes('호감도 점수'), '① 호감도 점수 섹션');
  check(/어떤 사람인가/.test(text), '② 상대방의 성향 섹션');
  check(text.includes('좋아하는 사람이 아니면 잘 안 하는 것'), '②-1 좋아하는 사람에게만 보이는 행동');
  check(text.includes('실제 대화에서 잡힌 장면'), '②-2 실제 대화 인용 블록');
  check(text.includes('심심하다 놀아줘'), '②-3 대화 인용에 실제 발화 포함');
  check(text.includes('시간이 비면 제일 먼저 떠오르는 사람'), '②-4 인용에 왜 신호인지 설명');
  check(text.includes('월별 연애 흐름'), '③ 월별 연애 흐름 섹션');
  check(text.includes('이렇게 하라냥'), '④ 이렇게 하라냥 섹션');

  // 3) 월별 막대 12개
  const bars = await page.locator('[title$="점"]').count();
  check(bars >= 12, `월별 막대 ${bars}개`);

  // 4) 구체적 날짜 2~3개
  const dateCards = await page.getByText(/후보 \d|가장 좋은 날/).count();
  check(dateCards >= 2, `날짜 카드 ${dateCards}개`);
  const dateLabels = text.match(/\d{4}년 \d{1,2}월 \d{1,2}일 \([일월화수목금토]\)|\d{1,2}월 \d{1,2}일 \([일월화수목금토]\)/g) || [];
  check(dateLabels.length >= 3, `날짜 표기 ${dateLabels.length}건: ${dateLabels.slice(0, 3).join(' / ')}`);

  // 5) 콘솔/페이지 에러 0
  check(errors.length === 0, `콘솔/페이지 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 3).join(' | ')})` : ''}`);

  // 스크린샷 3장
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-result-top.png`) });

  await page.getByText('월별 연애 흐름', { exact: true }).first().scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -90));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-result-monthly.png`) });

  await page.getByText('이렇게 하라냥', { exact: true }).first().scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -90));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-result-action.png`) });

  // 전체 페이지 캡처 (확인용)
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-result-full.png`), fullPage: true });

  await context.close();
}

// ---------------------------------------------------------------- 모바일: 대화 없이
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  collect(page, errors);

  await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  await fillPeople(page, {
    me: { name: '민서', mbti: 'ISFJ', year: 2001, month: 1, day: 9 },
    them: { name: '준', mbti: 'ESTP', year: 2000, month: 11, day: 2 },
  });
  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /대화 없이 바로 결과 보기/ }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(1000);

  const text = await page.locator('body').innerText();
  const hits = FORBIDDEN.filter((w) => text.includes(w));
  check(hits.length === 0, `[모바일] 어려운 용어 0건 ${hits.length ? `(→ ${hits.join(', ')})` : ''}`);
  check(text.includes('호감도 점수') && text.includes('월별 연애 흐름') && text.includes('이렇게 하라냥'), '[모바일] 4단 구조');
  check(text.includes('카톡 대화를 넣으면 이 사람이 실제로 한 말'), '[모바일] 대화 없을 때 안내');
  const overflow = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: window.innerWidth }));
  check(overflow.doc <= overflow.win + 1, `[모바일] 가로 스크롤 없음 (${overflow.doc} ≤ ${overflow.win})`);
  check(errors.length === 0, `[모바일] 콘솔 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 2).join(' | ')})` : ''}`);
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-result-mobile.png`), fullPage: false });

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
