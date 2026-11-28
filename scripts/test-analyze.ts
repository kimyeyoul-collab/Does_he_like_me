import { analyze } from '../src/lib/analyze.ts';
import type { TestPayload } from '../src/lib/analyze.ts';
import { CHAT_SAMPLES } from '../src/lib/samples.ts';

const base: TestPayload = {
  version: 1,
  createdAt: Date.now(),
  me: { nickname: '지윤', gender: '여성', mbti: 'ENFP', calendar: 'solar', year: 1999, month: 3, day: 14, intercalation: false, hourKnown: true, hour: 8, minute: 30, region: '서울' },
  them: { nickname: '도현', gender: '남성', mbti: 'INTJ', calendar: 'solar', year: 1998, month: 7, day: 22, intercalation: false, hourKnown: false, hour: 12, minute: 0, region: '부산' },
  situation: { relation: '썸 타는 중', initiator: '상대가 먼저', meetings: '2~3회', behaviors: ['remembers', 'meetup', 'attention'], question: '' },
  chat: null,
  consent: true,
};

const FORBIDDEN = ['사주', '명리', '배우자궁', '일주', '일간', '일지', '오행', '천간', '지지', '원국', '십성', '신살', '육합', '삼합', '도화', '역마', '화개', '홍염', '만세력', '궁합', '간지'];

/** 화면에 실제로 보이는 범위(무료 + 잠금 없이 공개하는 2·3번 상세 + 잠금 카드 메타 + 결제 카드)만 검사한다. */
function visibleText(r: ReturnType<typeof analyze>): string {
  return JSON.stringify({
    free: r.free,
    them: r.premium.them,
    bond: r.premium.bond,
    locked: r.locked,
    paywall: r.paywall,
  });
}

/** 섹션 2·3에서 잠금 없이 보여 주는 문장들 */
function freeDetailSentences(r: ReturnType<typeof analyze>): string[] {
  const blocks = [
    ...r.premium.them.style.lines,
    ...r.premium.them.onlyIfLike.items,
    ...r.premium.them.hiddenMind.lines,
    ...r.premium.bond.fit.lines,
    ...r.premium.bond.clash.lines,
    ...r.premium.bond.lasting.lines,
  ];
  return blocks
    .flatMap((t) => t.split(/(?<=[.!?])\s+|—\s*/))
    .map((s) => s.trim())
    .filter((s) => s.length > 12);
}

function duplicateSentences(r: ReturnType<typeof analyze>): string[] {
  const seen = new Set<string>();
  const dup: string[] = [];
  for (const s of freeDetailSentences(r)) {
    if (seen.has(s)) dup.push(s);
    seen.add(s);
  }
  return dup;
}

function check(label: string, ok: boolean) {
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) process.exitCode = 1;
}

for (const s of CHAT_SAMPLES) {
  const payload: TestPayload = { ...base, chat: { raw: s.raw, myName: s.me, maskNames: true } };
  const r = analyze(payload);
  const text = visibleText(r);
  console.log(`\n[${s.id}] mode=${r.mode} score=${r.free.score} conf=${r.free.confidence}(${r.free.confidenceLabel})`);
  console.log('  stats:', r.free.stats.map((x) => `${x.label}=${x.value}`).join(' | '));
  console.log('  bond:', r.free.bond.score, r.free.bond.label);
  console.log('  peak:', r.free.monthly.peak.label, '|', r.free.monthly.peak.headline);
  console.log('  signal:', r.free.chat.signal ? `${r.free.chat.signal.tag} “${r.free.chat.signal.quote}”` : '없음');
  console.log('  premium.quotes:', r.premium.chat.quotes.length, '| dates:', r.premium.plan.dates.map((d) => d.label).join(', '));

  const hits = FORBIDDEN.filter((w) => text.includes(w));
  check('무료 영역에 어려운 용어 0건' + (hits.length ? ` (→ ${hits.join(', ')})` : ''), hits.length === 0);
  check('무료 지표 4개', r.free.stats.length === 4);
  check('월별 막대 12개', r.free.monthly.points.length === 12);
  check('잠금 카드 3개(4·5·6번만)', r.locked.length === 3);
  check(
    '잠금 카드 키 = monthly·chat·plan',
    r.locked.map((l) => l.key).join(',') === 'monthly,chat,plan',
  );
  check('2번 상세(연애 스타일·행동·심리) 무료 공개', r.premium.them.style.lines.length > 0 && r.premium.them.onlyIfLike.items.length === 4 && r.premium.them.hiddenMind.lines.length > 0);
  check('3번 상세(맞물림·갈등·오래 가는 힘) 무료 공개', r.premium.bond.fit.lines.length > 0 && r.premium.bond.clash.lines.length > 0 && r.premium.bond.lasting.lines.length > 0);
  check('결제 체크리스트 5개(2·3번 내용 제외)', r.paywall.items.length === 5 && !r.paywall.items.some((i) => i.includes('좋아할 때만') || i.includes('기질 심층')));
  check('결제 카드 상품명·가격', r.paywall.productName === 'LOVE SIGNAL PREMIUM' && r.paywall.priceLabel === '4,900원');
  const dup = duplicateSentences(r);
  check('2·3번 상세에 중복 문장 없음' + (dup.length ? ` (→ ${dup[0]})` : ''), dup.length === 0);
  const grammar = /니다\.|습니다|합니다|입니다|않어요|많어요|찾어요|잡어요|닫어요|은\(는\)|이\(가\)|을\(를\)/;
  const badLine = freeDetailSentences(r).find((s) => grammar.test(s));
  check('2·3번 상세 문장이 해요체·조사 규칙을 지킴' + (badLine ? ` (→ ${badLine})` : ''), !badLine);
}

const basic = analyze(base);
console.log(`\n[basic] mode=${basic.mode} score=${basic.free.score} conf=${basic.free.confidence} (${basic.free.confidenceLabel})`);
console.log('  stats:', basic.free.stats.map((x) => `${x.label}=${x.value}`).join(' | '));
console.log('  chat hint:', basic.free.chat.hint.slice(0, 40));
console.log('  paywall:', basic.paywall.headline, '/', basic.paywall.ctaLabel, basic.paywall.priceLabel);
const basicHits = FORBIDDEN.filter((w) => visibleText(basic).includes(w));
check('기본 분석 무료 영역 용어 0건' + (basicHits.length ? ` (→ ${basicHits.join(', ')})` : ''), basicHits.length === 0);
check('기본 분석 잠금 카드 3개', basic.locked.length === 3);
check('기본 분석도 2·3번 상세 공개', basic.premium.them.style.lines.length > 0 && basic.premium.bond.fit.lines.length > 0);
