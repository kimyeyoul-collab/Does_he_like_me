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

/** 무료 영역과 잠금 카드 메타만 검사한다(유료 내용은 화면에 안 나가므로 별도). */
function visibleText(r: ReturnType<typeof analyze>): string {
  return JSON.stringify({ free: r.free, locked: r.locked, paywall: r.paywall });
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
  check('잠금 카드 5개', r.locked.length === 5);
  check('유료 내용이 무료 영역에 없음', !text.includes('onlyIfLike'));
}

const basic = analyze(base);
console.log(`\n[basic] mode=${basic.mode} score=${basic.free.score} conf=${basic.free.confidence} (${basic.free.confidenceLabel})`);
console.log('  stats:', basic.free.stats.map((x) => `${x.label}=${x.value}`).join(' | '));
console.log('  chat hint:', basic.free.chat.hint.slice(0, 40));
console.log('  paywall:', basic.paywall.headline, '/', basic.paywall.ctaLabel, basic.paywall.priceLabel);
const basicHits = FORBIDDEN.filter((w) => visibleText(basic).includes(w));
check('기본 분석 무료 영역 용어 0건' + (basicHits.length ? ` (→ ${basicHits.join(', ')})` : ''), basicHits.length === 0);
check('기본 분석 잠금 카드 5개', basic.locked.length === 5);
