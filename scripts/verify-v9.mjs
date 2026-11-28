/**
 * 결과 리포트 v9 검증 — 1·2·3번 전면 무료 공개, 4·5·6번만 유료 잠금(3건),
 * 상단 비율 바 무료 50% · 유료 50%, 결제 체크리스트 일치, 어려운 용어 0건, 콘솔 에러 0건.
 * 실행: node scripts/verify-v9.mjs <baseUrl> [prefix]
 *   node scripts/verify-v9.mjs https://kimyeyoul-collab.github.io/Does_he_like_me dhlm-v9
 */
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE = (process.argv[2] || 'http://127.0.0.1:4173/Does_he_like_me').replace(/\/$/, '');
const PREFIX = process.argv[3] || 'dhlm-v9';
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

const uploadPath = path.resolve(process.cwd(), '../../tmp/dhlm-v9-chat.txt');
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

/** 섹션 A 시작 ~ 끝 대상(섹션 제목 또는 '#id' 선택자) 끝을 화면 한 장으로 담는다. */
async function clipSections(page, fromTitle, toTarget, file) {
  const info = await page.evaluate(
    ({ fromTitle, toTarget }) => {
      const heads = [...document.querySelectorAll('h2')];
      const s1 = heads.find((h) => h.textContent.includes(fromTitle))?.closest('section');
      const s2 = toTarget.startsWith('#')
        ? document.querySelector(toTarget)
        : heads.find((h) => h.textContent.includes(toTarget))?.closest('section');
      if (!s1 || !s2) return null;
      const r1 = s1.getBoundingClientRect();
      const r2 = s2.getBoundingClientRect();
      return {
        top: r1.top + window.scrollY,
        height: r2.bottom - r1.top,
        headerH: document.querySelector('header')?.getBoundingClientRect().height ?? 0,
        width: window.innerWidth,
      };
    },
    { fromTitle, toTarget },
  );
  if (!info) throw new Error(`섹션을 찾지 못했습니다: ${fromTitle} ~ ${toTarget}`);

  const headerH = Math.ceil(info.headerH);
  const height = Math.ceil(info.height);
  await page.setViewportSize({ width: info.width, height: headerH + height + 16 });
  await page.waitForTimeout(300);
  await page.evaluate((y) => window.scrollTo(0, y), Math.max(0, info.top - headerH - 8));
  await page.waitForTimeout(500);
  await page.screenshot({ path: file });
  await page.setViewportSize({ width: info.width, height: 1000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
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

  // 1) 어려운 용어·한자 0건 (2·3번 상세가 새로 열렸으므로 전체 본문 기준)
  const hits = FORBIDDEN.filter((w) => text.includes(w));
  check(hits.length === 0, `어려운 용어 0건 ${hits.length ? `(→ ${hits.join(', ')})` : ''}`);
  const hanja = text.match(/[\u4E00-\u9FFF]/g) || [];
  check(hanja.length === 0, `한자 0건 ${hanja.length ? `(→ ${hanja.join('')})` : ''}`);

  // 2) 1번 — 그대로 무료
  check(text.includes('호감도 점수'), '① 호감도 점수 섹션');
  for (const label of ['대화 온도', '상대가 먼저', '만남 제안', '답장 속도']) {
    check(text.includes(label), `① 기본 지표 "${label}"`);
  }
  check(/신뢰도 \d+/.test(text), '① 신뢰도 배지');

  // 3) 2번 — 잠금 없이 상세까지 전부
  check(/어떤 사람인가/.test(text), '② 섹션 존재');
  check(text.includes('타고난 기질로 보면'), '② 기질 요약');
  check(text.includes('도현의 연애 스타일'), '② 연애 스타일 상세 해석 공개');
  check(text.includes('좋아하는 사람에게만 나타나는 행동'), '② 좋아하는 사람에게만 보이는 행동 공개');
  check(text.includes('숨겨진 연애 심리'), '② 숨겨진 연애 심리 공개');
  const onlyIfCount = await page.locator('section', { hasText: '좋아하는 사람에게만 나타나는 행동' }).locator('li').count();
  check(onlyIfCount >= 4, `② 행동 항목 ${onlyIfCount}개`);

  // 4) 3번 — 잠금 없이 상세까지 전부
  check(text.includes('두 사람의 기본 케미'), '③ 섹션 존재');
  check(text.includes('두 사람 기질이 맞물리는 방식'), '③ 기질이 맞물리는 방식 공개');
  check(text.includes('갈등이 생기는 지점'), '③ 갈등이 생기는 지점 공개');
  check(text.includes('관계가 오래 이어지는 힘'), '③ 관계가 오래 이어지는 힘 공개');

  // 5) 4·5·6번만 잠금 — PREMIUM 배지 정확히 3개
  const premiumBadges = await page.getByText('PREMIUM', { exact: true }).count();
  check(premiumBadges === 3, `잠금 카드 PREMIUM 배지 3개 (실제 ${premiumBadges})`);
  check(text.includes('12개월 흐름의 이유와 시기'), '④ 월별 상세 잠금 카드');
  check(text.includes('대화에서 나온 호감 신호 전체'), '⑤ 대화 심층 잠금 카드');
  check(text.includes('가장 좋은 날짜와 다가가는 방법'), '⑥ 날짜·방법 잠금 카드');
  check(text.includes('가장 좋은 달 ·'), '④ 가장 좋은 달 1개는 무료 유지');
  const bars = await page.locator('[title$="점"]').count();
  check(bars >= 12, `④ 월별 막대 ${bars}개`);
  check(text.includes('무료 맛보기'), '⑤ 호감 신호 1개 무료 유지');
  check(text.includes('가장 좋은 날짜 3개와 다가가는 방법도 분석해 뒀다냥'), '⑥ 소개 무료 유지');

  // 6) 유료 본문이 DOM에 없음
  check(!text.includes('UNLOCKED'), '잠금 상태: UNLOCKED 블록 없음');
  const unlockedBlocks = await page.evaluate(
    () => document.querySelectorAll('[class*="bg-olive-50/60"]').length,
  );
  check(unlockedBlocks === 0, `잠금 상태: 유료 상세 블록 0개 (실제 ${unlockedBlocks})`);

  // 7) 비율 바 — 무료 50% · 유료 50%, 10칸 중 5칸
  const ratio = await page.evaluate(() => {
    const label = [...document.querySelectorAll('span')].find((s) =>
      (s.textContent || '').includes('지금 열린 부분'),
    );
    if (!label) return null;
    const row = label.parentElement;
    const bar = row?.nextElementSibling;
    const cells = bar ? [...bar.children] : [];
    return {
      text: row.textContent,
      total: cells.length,
      filled: cells.filter((c) => (c.className || '').includes('bg-olive-600')).length,
    };
  });
  check(Boolean(ratio), '③.5 비율 바 존재');
  check(Boolean(ratio && ratio.text.includes('무료 50%') && ratio.text.includes('유료 50%')), `비율 문구: ${ratio?.text}`);
  check(ratio?.total === 10 && ratio?.filled === 5, `비율 칸 ${ratio?.filled}/${ratio?.total} 채움`);

  // 8) 결제 유도 카드 — 실제 잠긴 4·5·6번 내용과 일치
  check(text.includes('LOVE SIGNAL PREMIUM'), '⑦ 상품명 LOVE SIGNAL PREMIUM');
  check(text.includes('4,900원'), '⑦ 가격 4,900원');
  check(text.includes('도현의 마음이 움직이는 때가 궁금하지 않나요?'), '⑦ 결제 유도 카피');
  check(text.includes('언제 연락하면 좋은지, 어떻게 다가가면 되는지가 아직 잠겨 있어요.'), '⑦ 서브 카피');
  for (const item of [
    '12개월 흐름, 달마다 달라지는 이유',
    '먼저 연락하기 좋은 시기 · 멀어질 수 있는 시기',
    '실제 카톡에서 뽑은 호감 신호와 대화 근거',
    '가장 좋은 날짜 TOP 3',
    '다가가는 방법 · 피해야 할 행동 · 액션 플랜',
  ]) {
    check(text.includes(item), `⑦ 체크리스트 "${item}"`);
  }
  check(!text.includes('좋아할 때만 보이는 행동 분석'), '⑦ 이미 열린 2번 항목 제거');
  check(!text.includes('두 사람 기질 심층 케미'), '⑦ 이미 열린 3번 항목 제거');
  check(text.includes('상세 분석 리포트 열어보기'), '⑦ CTA 문구');

  // 9) 결제 안내 모달
  await page.getByRole('button', { name: /상세 분석 리포트 열어보기/ }).click();
  await page.waitForTimeout(400);
  const modal = await page.locator('[role="dialog"]').innerText();
  check(modal.includes('결제 연결 전이에요'), '⑦ 모달 제목');
  check(modal.includes('12개월 흐름의 이유'), '⑦ 모달: 남은 유료 범위 안내');
  await page.getByRole('button', { name: '닫기' }).click();
  await page.waitForTimeout(300);

  // 10) 콘솔 에러 0
  check(errors.length === 0, `콘솔/페이지 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 3).join(' | ')})` : ''}`);

  // 스크린샷: 섹션 2·3 전부 열린 화면 / 섹션 4·5·6 + 결제 카드
  await clipSections(page, '어떤 사람인가', '두 사람의 기본 케미', path.join(outDir, `${PREFIX}-result-sec23.png`));
  await clipSections(page, '월별 관계 흐름', '#premium', path.join(outDir, `${PREFIX}-result-paywall.png`));

  // 11) 잠금 해제 상태도 깨지지 않는지
  await page.evaluate(() => window.localStorage.setItem('dhlm.premium.v1', 'true'));
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const paid = await page.locator('body').innerText();
  check(paid.includes('UNLOCKED'), '잠금 해제: 4·5·6번 상세 열림');
  check(!paid.includes('지금 열린 부분'), '잠금 해제: 비율 바 숨김');
  check(!paid.includes('상세 분석 리포트 열어보기'), '잠금 해제: 결제 카드 숨김');
  check(paid.includes('가장 좋은 날짜 TOP 3'), '잠금 해제: 날짜 TOP 3 노출');
  check(paid.includes('도현의 연애 스타일'), '잠금 해제: 2번 상세 유지');
  await page.getByText('월별 관계 흐름', { exact: true }).first().scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -100));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-result-unlocked.png`) });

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
  check(text.includes('연애 스타일'), '[모바일] 2번 상세 공개');
  check(text.includes('갈등이 생기는 지점'), '[모바일] 3번 상세 공개');
  const premiumBadges = await page.getByText('PREMIUM', { exact: true }).count();
  check(premiumBadges === 3, `[모바일] 잠금 카드 3개 (실제 ${premiumBadges})`);
  check(text.includes('무료 50%') && text.includes('유료 50%'), '[모바일] 비율 문구 50/50');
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
