/**
 * 결과 리포트 v10 검증 — 'PDF로 저장' → '사진으로 저장'(PNG), 카카오페이 결제 안내 모달.
 * 실행: node scripts/verify-v10.mjs <baseUrl|local> [prefix]
 *   node scripts/verify-v10.mjs local                        # out/ 정적 빌드를 로컬에서 서빙
 *   node scripts/verify-v10.mjs https://kimyeyoul-collab.github.io/Does_he_like_me dhlm-v10
 */
import { chromium } from 'playwright';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';

const ARG = process.argv[2] || 'local';
const PREFIX = process.argv[3] || 'dhlm-v10';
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
  const PORT = 4183;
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

const uploadPath = path.resolve(process.cwd(), '../../tmp/dhlm-v10-chat.txt');
fs.mkdirSync(path.dirname(uploadPath), { recursive: true });
fs.writeFileSync(uploadPath, CHAT_LINES.join('\n'));

/** 내려받은 PNG의 크기와 픽셀 크기를 읽는다. */
function pngInfo(file) {
  const size = fs.statSync(file).size;
  const buf = fs.readFileSync(file);
  const signature = buf.slice(1, 4).toString('ascii');
  return {
    size,
    isPng: signature === 'PNG',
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

const browser = await chromium.launch();

// ---------------------------------------------------------------- 데스크톱: 대화 포함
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
  check(res?.status() === 200, `라이브 /test 200 (${res?.status()})`);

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

  // 1) 'PDF로 저장' 완전 제거 · '사진으로 저장' 버튼 표시
  const bodyText = await page.locator('body').innerText();
  check(!bodyText.includes('PDF'), "'PDF로 저장' 문구 0건");
  const saveButton = page.getByRole('button', { name: '사진으로 저장' });
  check(await saveButton.isVisible(), "'사진으로 저장' 버튼 표시");
  check(!(await page.evaluate(() => document.body.innerHTML.includes('window.print'))), 'window.print 제거');

  // 2) 사진으로 저장 → PNG 다운로드
  const shotPath = path.resolve(process.cwd(), '../../tmp/verify-v10-report.png');
  const downloadPromise = page.waitForEvent('download', { timeout: 60000 }).catch(() => null);
  await saveButton.click();
  const loadingLabel = await page
    .getByRole('button', { name: /이미지 만드는 중|사진으로 저장/ })
    .innerText()
    .catch(() => '');
  const download = await downloadPromise;
  check(Boolean(download), `PNG 다운로드 발생 (${download ? download.suggestedFilename() : '없음'})`);
  if (download) {
    await download.saveAs(shotPath);
    const info = pngInfo(shotPath);
    console.log(`  · ${download.suggestedFilename()} ${info.width}×${info.height} ${(info.size / 1024).toFixed(0)}KB`);
    check(info.isPng, 'PNG 형식으로 저장됨');
    check(info.size > 10 * 1024, `파일 크기 10KB 초과 (${(info.size / 1024).toFixed(0)}KB)`);
    check(info.width > 300 && info.height > 1000, `이미지 크기 ${info.width}×${info.height}`);
    check(download.suggestedFilename().includes('호감도_리포트_도현'), '파일 이름에 상대 이름 포함');
  }
  console.log(`  · 클릭 직후 버튼 문구: ${loadingLabel}`);

  // 저장 안내 문구
  await page.waitForTimeout(300);
  const saveNote = await page.locator('[aria-live="polite"]').first().innerText().catch(() => '');
  check(/리포트 사진을 저장했어요/.test(saveNote), `저장 안내 문구: ${saveNote.slice(0, 40)}`);

  // 3) 사진으로 저장 버튼 포함 스크린샷
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-save-photo.png`) });

  // 4) 결제 유도 카드 — 카카오페이 기준 표기
  check(bodyText.includes('LOVE SIGNAL PREMIUM'), '결제 카드 상품명');
  check(bodyText.includes('카카오페이 · 4,900원 · 1회 결제'), '결제 카드 부제 "카카오페이 · 4,900원 · 1회 결제"');
  check(bodyText.includes('잠긴 내용 열어보기 · 카카오페이 4,900원'), '잠금 카드 버튼 카카오페이 표기');

  // 5) 카카오페이 안내 모달
  await page.getByRole('button', { name: /상세 분석 리포트 열어보기/ }).click();
  await page.waitForTimeout(500);
  const modal = page.locator('[role="dialog"]');
  check(await modal.isVisible(), '결제 안내 모달 열림');
  const modalText = await modal.innerText();
  check(modalText.includes('카카오페이 결제 연결 전이에요'), '모달 제목 카카오페이');
  check(modalText.includes('카카오페이 · 4,900원 · 1회 결제'), '모달 결제 수단 표기');
  check(modalText.includes('가맹점 키'), '모달: 가맹점 키 안내');
  check(!modalText.includes('결제 완료'), '모달에 가짜 결제 완료 문구 없음');
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-kakaopay-modal.png`) });

  // 6) 카카오페이 버튼 → 결제가 진행되지 않았다는 안내만
  await page.getByRole('button', { name: /카카오페이로 결제하기/ }).click();
  await page.waitForTimeout(400);
  const afterClick = await modal.innerText();
  check(afterClick.includes('결제된 금액은 없습니다'), '버튼 클릭: 결제 미진행 안내');
  check(!afterClick.includes('결제 완료'), '버튼 클릭: 가짜 승인 없음');

  await page.getByRole('button', { name: '닫기' }).click();
  await page.waitForTimeout(300);

  // 7) 잠금 해제 상태에서도 결제 카드·모달 없이 정상
  await page.evaluate(() => window.localStorage.setItem('dhlm.premium.v1', 'true'));
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const paid = await page.locator('body').innerText();
  check(paid.includes('UNLOCKED'), '잠금 해제 상태 정상');
  check(!paid.includes('카카오페이 · 4,900원 · 1회 결제'), '잠금 해제 시 결제 안내 숨김');

  // 8) 잠금 해제 상태에서도 사진 저장 동작
  const paidDownload = page.waitForEvent('download', { timeout: 60000 }).catch(() => null);
  await page.getByRole('button', { name: '사진으로 저장' }).click();
  const paidFile = await paidDownload;
  check(Boolean(paidFile), '잠금 해제 리포트도 사진 저장');
  if (paidFile) {
    const paidPath = path.resolve(process.cwd(), '../../tmp/verify-v10-report-unlocked.png');
    await paidFile.saveAs(paidPath);
    const info = pngInfo(paidPath);
    check(info.size > 10 * 1024, `잠금 해제 PNG ${info.width}×${info.height} ${(info.size / 1024).toFixed(0)}KB`);
  }

  check(errors.length === 0, `콘솔/페이지 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 3).join(' | ')})` : ''}`);
  await context.close();
}

// ---------------------------------------------------------------- 모바일: 대화 없이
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
  check(!text.includes('PDF'), '[모바일] PDF 문구 0건');
  check(await page.getByRole('button', { name: '사진으로 저장' }).isVisible(), '[모바일] 사진으로 저장 버튼');

  const mobileDownload = page.waitForEvent('download', { timeout: 60000 }).catch(() => null);
  await page.getByRole('button', { name: '사진으로 저장' }).click();
  const file = await mobileDownload;
  check(Boolean(file), '[모바일] PNG 다운로드');
  if (file) {
    const mobilePath = path.resolve(process.cwd(), '../../tmp/verify-v10-report-mobile.png');
    await file.saveAs(mobilePath);
    const info = pngInfo(mobilePath);
    console.log(`  · ${file.suggestedFilename()} ${info.width}×${info.height} ${(info.size / 1024).toFixed(0)}KB`);
    check(info.size > 10 * 1024, `[모바일] 파일 10KB 초과 (${(info.size / 1024).toFixed(0)}KB)`);
    check(info.height > 10_000 || info.width > 600, `[모바일] 고해상도 ${info.width}×${info.height}`);
  }

  await page.getByRole('button', { name: /상세 분석 리포트 열어보기/ }).click();
  await page.waitForTimeout(400);
  const modalText = await page.locator('[role="dialog"]').innerText();
  check(modalText.includes('카카오페이 결제 연결 전이에요'), '[모바일] 카카오페이 모달');
  await page.getByRole('button', { name: '닫기' }).click();
  await page.waitForTimeout(300);

  const overflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: window.innerWidth,
  }));
  check(overflow.doc <= overflow.win + 1, `[모바일] 가로 스크롤 없음 (${overflow.doc} ≤ ${overflow.win})`);
  await page.screenshot({ path: path.join(outDir, `${PREFIX}-save-photo-mobile.png`) });
  check(errors.length === 0, `[모바일] 콘솔 에러 0건 ${errors.length ? `(→ ${errors.slice(0, 2).join(' | ')})` : ''}`);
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
