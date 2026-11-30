/**
 * 대화를 넣지 않은 기본 분석(mode==='basic')의 호감도 점수가
 * 실제로 30점대~80점대까지 갈리는지 확인하는 변별력 테스트.
 *
 *   npm run test:spread
 */
import { analyze } from '../src/lib/analyze.ts';
import type { TestPayload, RelationType, MeetingCount, Initiator } from '../src/lib/analyze.ts';

type Birth = { y: number; m: number; d: number; h: number; mi: number; hk: boolean };

// 사주 궁합 상위·하위로 뽑아 둔 생일 (scripts/pick 후보에서 확인)
const BEST_A: Birth = { y: 2003, m: 8, d: 8, h: 11, mi: 30, hk: true }; // 육합 + 상생
const BEST_B: Birth = { y: 1993, m: 5, d: 19, h: 16, mi: 0, hk: true };
const MID_A: Birth = { y: 1999, m: 3, d: 14, h: 8, mi: 30, hk: true }; // 무난
const MID_B: Birth = { y: 1997, m: 1, d: 5, h: 5, mi: 10, hk: true };
const WORST_A: Birth = { y: 2001, m: 9, d: 9, h: 23, mi: 40, hk: true }; // 충 + 상극
const WORST_B: Birth = { y: 1998, m: 7, d: 22, h: 12, mi: 0, hk: false };

const person = (b: Birth, mbti: string, nickname: string) => ({
  nickname,
  gender: '선택 안 함' as const,
  mbti,
  calendar: 'solar' as const,
  year: b.y,
  month: b.m,
  day: b.d,
  intercalation: false,
  hourKnown: b.hk,
  hour: b.h,
  minute: b.mi,
  region: '서울',
});

function payload(
  meBirth: Birth,
  themBirth: Birth,
  meMbti: string,
  themMbti: string,
  relation: RelationType,
  initiator: Initiator,
  meetings: MeetingCount,
  behaviors: string[],
): TestPayload {
  return {
    version: 1,
    createdAt: 0,
    me: person(meBirth, meMbti, '나'),
    them: person(themBirth, themMbti, '상대'),
    situation: { relation, initiator, meetings, behaviors, question: '' },
    chat: null,
    consent: true,
  };
}

const scenarios: { name: string; p: TestPayload }[] = [
  {
    name: 'A. 최고 궁합 + 썸 + 상대가 먼저 + 4회 이상 + 긍정 행동 4개',
    p: payload(BEST_A, BEST_B, 'INFJ', 'INTJ', '썸 타는 중', '상대가 먼저', '4회 이상', ['meetup', 'initiates', 'remembers', 'attention']),
  },
  {
    name: 'B. 좋은 궁합 + 썸 + 반반 + 2~3회 + 긍정 행동 2개',
    p: payload(BEST_A, BEST_B, 'INFJ', 'INTJ', '썸 타는 중', '반반', '2~3회', ['meetup', 'remembers']),
  },
  {
    name: 'C. 무난 궁합 + 연락만 하는 사이 + 모름 + 0회 + 행동 없음',
    p: payload(MID_A, MID_B, 'ENFP', 'ISTJ', '연락만 하는 사이', '모름', '0회', []),
  },
  {
    name: 'D. 낮은 궁합 + 직장 동료 + 내가 먼저 + 0회 + 답장 늦음',
    p: payload(WORST_A, WORST_B, 'ENTP', 'ISTJ', '직장 동료', '내가 먼저', '0회', ['delay']),
  },
  {
    name: 'E. 최저 궁합 + 전 연인 + 내가 먼저 + 0회 + 밀어내는 행동 3개',
    p: payload(WORST_A, WORST_B, 'ENTP', 'ISTJ', '전 연인', '내가 먼저', '0회', ['cancel', 'dry', 'other']),
  },
  {
    name: 'F. MBTI 모름 + 좋은 사주 + 썸 + 모름 + 0회',
    p: payload(BEST_A, BEST_B, '모름', '모름', '썸 타는 중', '모름', '0회', []),
  },
  {
    name: 'G. MBTI 모름 + 나쁜 사주 + 직장 동료 + 내가 먼저 + 0회 + 답장 늦음',
    p: payload(WORST_A, WORST_B, '모름', '모름', '직장 동료', '내가 먼저', '0회', ['delay']),
  },
];

const scored = scenarios.map((s) => {
  const r = analyze(s.p);
  return { name: s.name, score: r.free.score, mode: r.mode, bond: r.free.bond.score, headline: r.free.scoreHeadline };
});

console.log('대화 없는 기본 분석 점수 (mode는 모두 basic이어야 함)\n');
for (const s of scored) {
  console.log(`  ${s.name}\n    → ${s.score}점 (${s.mode}) · 기질 케미 ${s.bond} · “${s.headline}”`);
}

const by = (prefix: string) => scored.find((s) => s.name.startsWith(prefix))!.score;
let failed = 0;
function check(label: string, ok: boolean, detail = '') {
  console.log(`${ok ? '✓' : '✗'} ${label}${detail ? ` (${detail})` : ''}`);
  if (!ok) failed += 1;
}

console.log('');
check('모두 기본 분석 모드', scored.every((s) => s.mode === 'basic'));
check('최고 궁합+썸 조합은 80점대', by('A.') >= 80 && by('A.') <= 92, `${by('A.')}점`);
check('낮은 궁합+직장 동료/밀림 조합은 40점 이하', by('D.') <= 40, `${by('D.')}점`);
check('최저 조합은 30점대', by('E.') >= 30 && by('E.') < 40, `${by('E.')}점`);
check(
  '궁합·상황이 좋아질수록 점수가 단조 증가 (E < D < C < B < A)',
  by('E.') < by('D.') && by('D.') < by('C.') && by('C.') < by('B.') && by('B.') < by('A.'),
  `${by('E.')} < ${by('D.')} < ${by('C.')} < ${by('B.')} < ${by('A.')}`,
);
check(
  '전체 폭이 40점 이상으로 벌어짐',
  Math.max(...scored.map((s) => s.score)) - Math.min(...scored.map((s) => s.score)) >= 40,
  `${Math.min(...scored.map((s) => s.score))}~${Math.max(...scored.map((s) => s.score))}`,
);
check('MBTI 모름끼리도 좋은 사주가 더 높음 (F > G)', by('F.') > by('G.'), `${by('F.')} > ${by('G.')}`);
check('50점대에 몰리지 않음 (50~60 구간 2개 이하)', scored.filter((s) => s.score >= 50 && s.score < 60).length <= 2);

// 기본 분석 점수가 45~75 사이에만 몰리던 예전 동작(51점 근처)에 대한 회귀 방지
const defaultLike = analyze(payload(MID_A, MID_B, 'ENFP', 'INTJ', '썸 타는 중', '모름', '0회', []));
check(
  '행동 정보가 거의 없는 기본 입력값도 50점대 초반에 고정되지 않음',
  defaultLike.free.score !== 51 && defaultLike.free.score >= 40,
  `${defaultLike.free.score}점`,
);

console.log(failed === 0 ? '\n결과: 변별력 테스트 통과' : `\n결과: ${failed}건 실패`);
if (failed > 0) process.exitCode = 1;
