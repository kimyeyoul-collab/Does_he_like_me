/**
 * 결과 리포트 v11 검증 — 미리보기 전체 공개(UNLOCK_ALL_FOR_PREVIEW).
 *  · 1~6번 결과가 잠금 없이 전부 렌더링되는지
 *  · 무료/유료 비율 바, 잠금 카드, 결제 유도 카드, 결제 모달이 사라졌는지
 *  · 사진으로 저장이 그대로 동작하는지, 콘솔·페이지·HTTP 에러 0건인지
 * 실행: node scripts/verify-v11.mjs <baseUrl|local> [prefix]
 *   node scripts/verify-v11.mjs local
 *   node scripts/verify-v11.mjs https://kimyeyoul-collab.github.io/Does_he_like_me dhlm-v11
 */
import { chromium } from 'playwright';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';

const ARG = process.argv[2] || 'local';
const PREFIX = process.argv[3] || 'dhlm-v11';
const outDir = path.resolve(process.cwd(), '../../downloads');
fs.mkdirSync(outDir, { recursive: true });

const issues = [];
const check = (ok, label) => {
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) issues.push(label);
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

let server = null;
let BASE = ARG;

if (ARG === 'local') {
  const ROOT = path.resolve(process.cwd(), 'out');
  const BASE_PATH = '/Does_he_like_me';
  const PORT = 4184;
  server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    if (!urlPath.startsWith(BASE_PATH)) {
      res.writeHead(404).end('not found');
      return;
    }
    let file = path.join(ROOT, urlPath.slice(BASE_PATH.length) || '/');
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));
  BASE = `http://127.0.0.1:${PORT}${BASE_PATH}`;
}
BASE = BASE.replace(/\/+$/, '');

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

const uploadPath = path.resolve(process.cwd(), '../../tmp/dhlm-v11-chat.txt');
fs.mkdirSync(path.dirname(uploadPath), { recursive: true });
fs.writeFileSync(uploadPath, CHAT_LINES.join('\n'));

function pngInfo(file) {
  const size = fs.statSync(file).size;
  const buf = fs.readFileSync(file);
  return {
    size,
    isPng: buf.slice(1, 4).toString('ascii') === 'PNG',
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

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

const FORBIDDEN = [
  '무료 50%',
  '유료 50%',
  'LOVE SIGNAL PREMIUM',
  '4,900원',
  '잠긴 내용 열어보기',
  'UNLOCKED',
  '잠긴 부분',
  '카카오페이로 결제하기',
];

/** 어려운 사주 용어·한자 (쉬운 한국어 풀이 유지 확인) */
const JARGON = [
  '배우자궁', '천간', '지지', '일간', '일지', '월지', '시주', '년주', '월주',
  '십성', '신살', '원국', '오행', '육합', '삼합', '도화', '역마', '화개', '홍염',
  '만세력', '일주', '간지', '명리', '궁합', '사주',
];

const REQUIRED = [
  '호감도 점수',
  '어떤 사람인가',
  '두 사람의 기본 케미',
  '월별 관계 흐름',
  '실제 대화 분석',
  '이렇게 다가가 보라냥',
  // 4번
  '달마다 흐름이 달라지는 이유',
  '먼저 연락하기 좋은 시기',
  '관계가 멀어질 수 있는 시기',
  // 5번
  '대화 심층 분석',
  '질문 빈도',
  '선톡 패턴 변화',
  // 6번
  '가장 좋은 날짜 TOP 3',
  '먼저 연락해도 좋은 시기',
  '추천 대화 주제',
  '효과적인 접근 방식',
  '피해야 할 행동',
  '관계 발전 액션 플랜',
];

const browser = await chromium.launch();

// ------------------------------------------------------------ 데스크톱: 대화 포함
{
  const context = await browser.newContext({
    viewport: { width: 1280, height: 1000 },
    deviceScaleFactor: 1,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const errors = [];
  collect(page, errors);

  const res = await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  check(res?.status() === 200, `/test 200 (${res?.status()})`);

  await fillPeople(page, {
    me: { name: '지윤', mbti: 'ENFP', year: 1999, month: 3, day: 14 },
    them: { name: '도현', mbti: 'INTJ', year: 1998, month: 7, day: 22 },
  });
  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(300);
  await page.locator('#chat-file').setInputFiles(uploadPath);
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: /^지윤/ }).click();
  await page.locator('input[type="checkbox"]').nth(1).check();
  await page.getByRole('button', { name: '결과 보기', exact: true }).click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(1200);

  const bodyText = await page.locator('body').innerText();

  // 1) 결제 관련 UI 0건
  for (const word of FORBIDDEN) {
    check(!bodyText.includes(word), `"${word}" 문구 0건`);
  }
  check((await page.getByText('PREMIUM', { exact: true }).count()) === 0, 'PREMIUM 배지 0건');
  check((await page.getByRole('button', { name: /잠긴|결제/ }).count()) === 0, '잠금·결제 버튼 0건');

  // 1-1) 쉬운 한국어 풀이 유지 — 어려운 용어·한자 0건
  const jargonHits = JARGON.filter((w) => bodyText.includes(w));
  check(jargonHits.length === 0, `어려운 용어 0건 ${jargonHits.length ? `(→ ${jargonHits.join(', ')})` : ''}`);
  const hanja = bodyText.match(/[\u4E00-\u9FFF]/g) || [];
  check(hanja.length === 0, `한자 0건 ${hanja.length ? `(→ ${hanja.join('')})` : ''}`);

  // 2) 1~6번 전체 렌더링
  for (const word of REQUIRED) {
    check(bodyText.includes(word), `"${word}" 표시`);
  }

  // 3) 섹션 6개 + 월별 막대 12개
  const sections = page.locator('section');
  check((await sections.count()) >= 6, `결과 섹션 ${await sections.count()}개`);
  const bars = await page.evaluate(() => {
    const bar = Array.from(document.querySelectorAll('section'))
      .find((s) => s.textContent?.includes('월별 관계 흐름'));
    return bar ? bar.querySelectorAll('[title*="점"]').length : 0;
  });
  check(bars >= 12, `월별 막대 ${bars}개`);

  // 4) 상단 스크린샷
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  const topPath = path.join(outDir, `${PREFIX}-top.png`);
  await page.screenshot({ path: topPath });
  console.log(`  · 상단: ${topPath}`);

  // 5) 하단 스크린샷 (마지막 섹션 + 면책 문구)
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  const bottomPath = path.join(outDir, `${PREFIX}-bottom.png`);
  await page.screenshot({ path: bottomPath });
  console.log(`  · 하단: ${bottomPath}`);

  // 페이지 전체 길이 캡처(섹션 6까지 한눈에)
  const fullPath = path.join(outDir, `${PREFIX}-full.png`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: fullPath, fullPage: true });
  const fullInfo = pngInfo(fullPath);
  console.log(`  · 전체: ${fullPath} ${fullInfo.width}×${fullInfo.height}`);

  // 6) 사진으로 저장 유지
  const saveButton = page.getByRole('button', { name: '사진으로 저장' });
  check(await saveButton.isVisible(), "'사진으로 저장' 버튼 표시");
  const shotPath = path.resolve(process.cwd(), '../../tmp/verify-v11-report.png');
  const downloadPromise = page.waitForEvent('download', { timeout: 90000 }).catch(() => null);
  await saveButton.click();
  const download = await downloadPromise;
  check(Boolean(download), `PNG 다운로드 발생 (${download ? download.suggestedFilename() : '없음'})`);
  if (download) {
    await download.saveAs(shotPath);
    const info = pngInfo(shotPath);
    console.log(`  · ${download.suggestedFilename()} ${info.width}×${info.height} ${(info.size / 1024).toFixed(0)}KB`);
    check(info.isPng, 'PNG 형식으로 저장됨');
    check(info.size > 10 * 1024, `파일 크기 10KB 초과 (${(info.size / 1024).toFixed(0)}KB)`);
    check(info.height > 2000, `사진 높이 ${info.height}px (6번 섹션 포함)`);
  }

  // 7) 에러 0건
  check(errors.length === 0, `콘솔·페이지·HTTP 에러 0건 (${errors.length}건)`);
  errors.slice(0, 8).forEach((e) => console.log(`    ${e}`));

  await context.close();
}

// ------------------------------------------------------------ 모바일: 대화 없이
{
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const errors = [];
  collect(page, errors);

  const res = await page.goto(`${BASE}/test/`, { waitUntil: 'load' });
  check(res?.status() === 200, `[모바일] /test 200 (${res?.status()})`);

  await fillPeople(page, {
    me: { name: '예율', mbti: 'INFP', year: 2002, month: 5, day: 10 },
    them: { name: '민준', mbti: 'ISTP', year: 2001, month: 2, day: 3 },
  });
  await page.getByRole('button', { name: /다음: 카톡 대화 넣기/ }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /대화 없이|건너뛰|다음/ }).last().click();
  await page.waitForTimeout(300);
  const goResult = page.getByRole('button', { name: '결과 보기', exact: true });
  if (await goResult.isVisible().catch(() => false)) await goResult.click();
  await page.waitForURL(/\/analysis\/result\//, { timeout: 20000 });
  await page.waitForTimeout(1200);

  const bodyText = await page.locator('body').innerText();
  for (const word of ['무료 50%', 'LOVE SIGNAL PREMIUM', '4,900원', '잠긴 내용 열어보기']) {
    check(!bodyText.includes(word), `[모바일] "${word}" 0건`);
  }
  for (const word of ['월별 관계 흐름', '실제 대화 분석', '이렇게 다가가 보라냥', '가장 좋은 날짜 TOP 3', '피해야 할 행동']) {
    check(bodyText.includes(word), `[모바일] "${word}" 표시`);
  }

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  const mTop = path.join(outDir, `${PREFIX}-mobile-top.png`);
  await page.screenshot({ path: mTop });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(400);
  const mBottom = path.join(outDir, `${PREFIX}-mobile-bottom.png`);
  await page.screenshot({ path: mBottom });
  console.log(`  · 모바일 상단: ${mTop}\n  · 모바일 하단: ${mBottom}`);

  check(errors.length === 0, `[모바일] 콘솔·페이지·HTTP 에러 0건 (${errors.length}건)`);
  errors.slice(0, 8).forEach((e) => console.log(`    ${e}`));

  await context.close();
}

await browser.close();
if (server) server.close();

console.log('\n============================');
if (issues.length) {
  console.log(`❌ 실패 ${issues.length}건`);
  issues.forEach((i) => console.log(' -', i));
  process.exit(1);
}
console.log('✅ 전체 통과');
