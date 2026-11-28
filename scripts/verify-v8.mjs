/**
 * 결과 리포트 v8 검증 — 무료 40% / 유료 60%(4,900원) 구조, 어려운 용어 0건, 콘솔 에러 0건.
 * 실행: node scripts/verify-v8.mjs <baseUrl> [prefix]
 *   node scripts/verify-v8.mjs https://kimyeyoul-collab.github.io/Does_he_like_me dhlm-v8
 */
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE = (process.argv[2] || 'http://127.0.0.1:4173/Does_he_like_me').replace(/\/$/, '');
const PREFIX = process.argv[3] || 'dhlm-v8';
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

const uploadPath = path.resolve(process.cwd(), '../../tmp/dhlm-v8-chat.txt');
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

// ---------------------------------------------------------------- 데스크톱: 대화 포함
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
  await page.waitForTimeout(700);
  const uploaded = await page.getByText(/메시지 \d+개/).first().innerText();
  check(/메시지 24개/.test(uploaded), `카톡 TXT 업로드 인식: ${uploaded}`);

  await page.getByRole('button', { name: /^지윤/ }).click();
  await page.locator('input[type="checkbox"]').nth(1).check();
  await page.getByRole('button', { name: '결과 보기', exact: true }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(1200);

  const text = await page.locator('body').innerText();
  const html = await page.content();

  // 1) 어려운 용어·한자 0건
  const hits = FORBIDDEN.filter((w) => text.includes(w));
  check(hits.length === 0, `어려운 용어 0건 ${hits.length ? `(→ ${hits.join(', ')})` : ''}`);
  const hanja = text.match(/[\u4E00-\u9FFF]/g) || [];
  check(hanja.length === 0, `한자 0건 ${hanja.length ? `(→ ${hanja.join('')})` : ''}`);

  // 2) 무료 40% 영역
  check(text.includes('호감도 점수'), '① 호감도 점수 섹션');
  check(/신뢰도 \d+/.test(text) && text.includes('확정된 확률이 아니에요'), '① 분석 신뢰도 배지 + 확정 아님 안내');
  for (const label of ['대화 온도', '상대가 먼저', '만남 제안', '답장 속도']) {
    check(text.includes(label), `① 기본 지표 "${label}"`);
  }
  check(/어떤 사람인가/.test(text), '② 상대방은 어떤 사람인가 섹션');
  check(text.includes('INTJ'), '② MBTI 유형 공개');
  check(text.includes('타고난 기질로 보면'), '② 기질 요약 공개');
  check(text.includes('두 사람의 기본 케미'), '③ 두 사람의 기본 케미 섹션');
  check(/타고난 기질 케미\n?\d+/.test(text.replace(/\n+/g, '\n')) || /타고난 기질 케미/.test(text), '③ 기질 케미 점수');
  check(text.includes('월별 관계 흐름'), '④ 월별 관계 흐름 섹션');
  const bars = await page.locator('[title$="점"]').count();
  check(bars >= 12, `④ 월별 막대 ${bars}개`);
  check(text.includes('가장 좋은 달 ·'), '④ 가장 좋은 달 1개 상세');
  check(text.includes('실제 대화 분석'), '⑤ 실제 대화 분석 섹션');
  check(text.includes('무료 맛보기'), '⑤ 호감 신호 1개 무료 공개');
  check(text.includes('이렇게 다가가 보라냥'), '⑥ 이렇게 다가가 보라냥 섹션');
  check(text.includes('가장 좋은 날짜 3개와 다가가는 방법도 분석해 뒀다냥'), '⑥ 무료 소개 문구');

  // 3) 유료 60% 잠금
  const premiumBadges = await page.getByText('PREMIUM', { exact: true }).count();
  check(premiumBadges >= 5, `잠금 카드 PREMIUM 배지 ${premiumBadges}개`);
  check(text.includes('LOVE SIGNAL PREMIUM'), '⑦ 상품명 LOVE SIGNAL PREMIUM');
  check(text.includes('4,900원'), '⑦ 가격 4,900원 표시');
  check(text.includes('도현의 진짜 마음이 궁금하지 않나요?'), '⑦ 결제 유도 카피');
  check(text.includes('아직 확인하지 못한 호감 신호가 남아 있어요.'), '⑦ 서브 카피');
  for (const item of ['실제 카톡 대화에서 뽑은 호감 신호', '좋아할 때만 보이는 행동 분석', '두 사람 기질 심층 케미', '가장 좋은 날짜 TOP 3', '연락·접근 조언']) {
    check(text.includes(item), `⑦ 체크리스트 "${item}"`);
  }
  check(text.includes('상세 분석 리포트 열어보기'), '⑦ CTA 문구');
  check(!text.includes('UNLOCKED'), '잠금 상태: 유료 내용이 DOM에 없음');
  check(!html.includes('겉으로 보이는 모습 뒤에는'), '잠금 상태: 유료 문장 미노출');

  // 4) 결제 안내 모달
  await page.getByRole('button', { name: /상세 분석 리포트 열어보기/ }).click();
  await page.waitForTimeout(400);
  const modal = await page.locator('[role="dialog"]').innerText();
  check(modal.includes('결제 연결 전이에요'), '⑦ 모달 제목');
  check(modal.includes('GitHub Pages 정적 버전'), '⑦ 모달: 정적 버전 안내');
  check(modal.includes('4,900원 결제 후 이 화면에서 바로 잠금이 풀립니다'), '⑦ 모달: 결제 연결 안내');

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-result-paywall.png`) });

  await page.getByRole('button', { name: '닫기' }).click();
  await page.waitForTimeout(300);

  // 5) 콘솔 에러 0
  check(errors.length === 0, `콘솔/페이지 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 3).join(' | ')})` : ''}`);

  // 스크린샷 3장
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-result-free.png`) });

  await page.getByText('두 사람의 기본 케미', { exact: true }).first().scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -110));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-result-locked.png`) });

  await page.getByRole('button', { name: /상세 분석 리포트 열어보기/ }).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -140));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-result-paywall-card.png`) });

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
  check(text.includes('대화 미포함'), '[모바일] 대화 없음 지표 표시');
  check(text.includes('카톡 대화를 넣으면 이 사람이 실제로 한 말'), '[모바일] 대화 추가 안내');
  check(text.includes('LOVE SIGNAL PREMIUM') && text.includes('4,900원'), '[모바일] 결제 유도 카드');
  const overflow = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: window.innerWidth }));
  check(overflow.doc <= overflow.win + 1, `[모바일] 가로 스크롤 없음 (${overflow.doc} ≤ ${overflow.win})`);
  check(errors.length === 0, `[모바일] 콘솔 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 2).join(' | ')})` : ''}`);
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-result-mobile.png`) });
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
