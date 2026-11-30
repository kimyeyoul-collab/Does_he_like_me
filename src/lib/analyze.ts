import {
  BirthInput,
  SajuChart,
  bondOf,
  buildSaju,
  sajuCompatibility,
  CompatResult,
} from './saju';
import { analyzeChat, ChatAnalysis, parseChat, ParsedChat, extractSignalQuotes, QuoteSignal } from './chat-analyzer';
import { mbtiCompatibility, MbtiCompat, mbtiByCode } from './mbti';
import { PAYMENT } from './payment';
import {
  DateView,
  HeroView,
  MonthlyPointView,
  MonthlyView,
  PlanView,
  StatItem,
  ThemProfileView,
  bondLineText,
  buildHero,
  buildMonthly,
  buildPlan,
  buildThemProfile,
  elementGift,
  elementLack,
  elementNature,
  josa,
  toHaeyo as plain,
} from './insight';

export type CalendarType = 'solar' | 'lunar';
export type Gender = '선택 안 함' | '여성' | '남성' | '기타';

export interface PersonInput {
  nickname: string;
  gender: Gender;
  mbti: string;
  calendar: CalendarType;
  year: number;
  month: number;
  day: number;
  intercalation: boolean;
  hourKnown: boolean;
  hour: number;
  minute: number;
  region: string;
}

export type RelationType = '썸 타는 중' | '연락만 하는 사이' | '친구' | '직장 동료' | '소개팅 이후' | '전 연인' | '기타';
export type Initiator = '상대가 먼저' | '반반' | '내가 먼저' | '모름';
export type MeetingCount = '0회' | '1회' | '2~3회' | '4회 이상';

export interface SituationInput {
  relation: RelationType;
  initiator: Initiator;
  meetings: MeetingCount;
  behaviors: string[];
  question: string;
}

export interface ChatInput {
  raw: string;
  myName: string;
  maskNames: boolean;
}

export interface TestPayload {
  version: 1;
  createdAt: number;
  me: PersonInput;
  them: PersonInput;
  situation: SituationInput;
  chat: ChatInput | null;
  consent: boolean;
}

export const BEHAVIORS: { id: string; label: string; weight: number; negative?: boolean }[] = [
  { id: 'remembers', label: '내가 한 말을 기억하고 나중에 꺼낸다', weight: 7 },
  { id: 'initiates', label: '먼저 연락을 해 온다', weight: 8 },
  { id: 'meetup', label: '만나자고 먼저 제안한다', weight: 9 },
  { id: 'attention', label: '내 하루나 기분을 자주 묻는다', weight: 6 },
  { id: 'reactions', label: '리액션이 크고 이모티콘을 자주 쓴다', weight: 4 },
  { id: 'touch', label: '가까이 앉거나 눈을 자주 마주친다', weight: 6 },
  { id: 'sns', label: '내 SNS나 근황을 챙겨 본다', weight: 4 },
  { id: 'story', label: '자기 고민이나 약한 모습을 보여 준다', weight: 5 },
  { id: 'name', label: '내 이름을 자주 부르거나 별명을 만든다', weight: 3 },
  { id: 'tease', label: '나에게만 놀리거나 장난친다', weight: 3 },
  { id: 'delay', label: '내 연락에 답이 늦거나 짧다', weight: -6, negative: true },
  { id: 'cancel', label: '약속을 자주 미루거나 취소한다', weight: -8, negative: true },
  { id: 'other', label: '다른 이성 이야기를 자주 한다', weight: -6, negative: true },
  { id: 'dry', label: '대화를 마무리하려는 편이다', weight: -5, negative: true },
];

export const RELATIONS: RelationType[] = ['썸 타는 중', '연락만 하는 사이', '친구', '직장 동료', '소개팅 이후', '전 연인', '기타'];
export const INITIATORS: Initiator[] = ['상대가 먼저', '반반', '내가 먼저', '모름'];
export const MEETINGS: MeetingCount[] = ['0회', '1회', '2~3회', '4회 이상'];

export interface AreaScore {
  key: string;
  label: string;
  score: number;
  weight: number;
  note: string;
}

export interface SignalCard {
  title: string;
  detail: string;
  quote?: string;
  metric?: string;
}

export interface MonthlyBar {
  key: string;
  year: number;
  month: number;
  label: string;
  score: number;
  level: MonthlyPointView['level'];
  isPeak: boolean;
}

/**
 * 무료 50% 영역.
 * 결제 없이 항상 그대로 보여 주는 데이터만 담는다. 잠긴 내용은 여기에 넣지 않는다.
 */
export interface FreeReport {
  score: number;
  scoreLabel: string;
  scoreHeadline: string;
  scoreMessage: string;
  confidence: number;
  confidenceLabel: string;
  /** 신뢰도가 확정 확률로 읽히지 않도록 붙이는 안내 */
  confidenceNote: string;
  /** 대화 온도 · 상대가 먼저 · 만남 제안 · 답장 속도 */
  stats: StatItem[];
  them: {
    nickname: string;
    mbti: { code: string; name: string; line: string } | null;
    natureTitle: string;
    natureLine: string;
    tagline: string;
  };
  bond: {
    score: number;
    label: string;
    line: string;
    detail: string;
  };
  monthly: {
    points: MonthlyBar[];
    peak: { label: string; headline: string; reason: string };
    note: string;
  };
  chat: {
    included: boolean;
    temperature: number | null;
    volume: string;
    signal: QuoteSignal | null;
    hint: string;
  };
}

/**
 * 상세 분석 블록.
 * them·bond는 무료로 전부 공개(섹션 2·3), monthly·chat·plan만 유료 잠금(섹션 4·5·6)이다.
 * 잠긴 부분은 잠금 상태에서 DOM에 렌더링되지 않는다.
 * 서버/API로 옮길 때는 monthly·chat·plan만 API 응답으로 교체하면 된다.
 */
export interface PremiumReport {
  them: {
    style: { title: string; lines: string[] };
    onlyIfLike: { title: string; items: string[] };
    hiddenMind: { title: string; lines: string[] };
  };
  bond: {
    fit: { title: string; lines: string[] };
    clash: { title: string; lines: string[] };
    lasting: { title: string; lines: string[] };
  };
  monthly: {
    points: { key: string; label: string; score: number; headline: string; reason: string }[];
    story: string;
    contactWindow: string;
    distanceWindow: string;
  };
  chat: {
    included: boolean;
    questionLine: string;
    initiationLine: string;
    changeLine: string;
    interestLine: string;
    quotes: QuoteSignal[];
    hint: string;
  };
  plan: {
    dates: DateView[];
    contactTip: string;
    topics: string[];
    approach: string[];
    avoid: string[];
    actions: string[];
    closing: string;
  };
}

/** 잠금 카드에 쓰는 메타 정보(제목·설명·포함 항목 이름만 담고 내용은 담지 않는다) */
export interface LockedPreview {
  /** 1·2·3번은 전부 무료 공개라 4·5·6번만 잠근다. */
  key: 'monthly' | 'chat' | 'plan';
  badge: 'PREMIUM';
  title: string;
  description: string;
  items: string[];
}

export interface PaywallView {
  productName: string;
  headline: string;
  subline: string;
  items: string[];
  ctaLabel: string;
  priceLabel: string;
  totalLabel: string;
  note: string;
}

export interface AnalysisResult {
  version: 3;
  createdAt: number;
  mode: 'full' | 'basic';
  me: { nickname: string; mbti: string };
  them: { nickname: string; mbti: string };
  situation: SituationInput;
  free: FreeReport;
  premium: PremiumReport;
  locked: LockedPreview[];
  paywall: PaywallView;
  disclaimer: string;
}

const DISCLAIMER =
  '이 리포트는 재미와 자기 이해를 위한 참고 자료입니다. 타고난 기질 해석과 MBTI는 전통적인 해석·성격 유형 이론이고, 호감을 확률로 단정할 수는 없습니다. 중요한 결정은 상대와의 직접 대화로 확인해 주세요.';

/**
 * 관계 단계 보정값.
 * 같은 행동 신호라도 '썸 타는 중'과 '직장 동료'는 출발선이 다르므로 점수에 반영한다.
 */
const RELATION_BONUS: Record<RelationType, number> = {
  '썸 타는 중': 10,
  '소개팅 이후': 6,
  '연락만 하는 사이': 2,
  친구: 0,
  '직장 동료': -2,
  '전 연인': -4,
  기타: 0,
};

function behaviorScore(situation: SituationInput): { score: number; positives: string[]; negatives: string[] } {
  let score = 50;
  const positives: string[] = [];
  const negatives: string[] = [];

  score += RELATION_BONUS[situation.relation] ?? 0;

  if (situation.initiator === '상대가 먼저') {
    score += 14;
    positives.push('먼저 연락하는 쪽이 상대라는 점');
  } else if (situation.initiator === '반반') {
    score += 4;
  } else if (situation.initiator === '내가 먼저') {
    score -= 10;
    negatives.push('연락을 시작하는 쪽이 주로 나라는 점');
  }

  if (situation.meetings === '4회 이상') score += 12;
  else if (situation.meetings === '2~3회') score += 6;
  else if (situation.meetings === '1회') score -= 2;
  // '0회'는 감점하지 않는다. 아직 만나지 못한 것은 호감의 근거가 없을 뿐, 마이너스 신호가 아니다.

  for (const id of situation.behaviors) {
    const b = BEHAVIORS.find((x) => x.id === id);
    if (!b) continue;
    score += b.weight;
    if (b.weight > 0) positives.push(b.label);
    else negatives.push(b.label);
  }

  return { score: Math.max(12, Math.min(95, Math.round(score))), positives, negatives };
}

/**
 * 사주·MBTI 궁합 원점수를 결과 점수에 쓸 수 있게 폭을 넓힌다.
 *
 * 원래 sajuCompatibility()는 40~82, mbtiCompatibility()는 58~81 사이에만 값이 생겨서
 * 가중 평균을 내면 대부분 50점대 중반에 뭉친다. 원본 함수와 test:saju는 그대로 두고
 * 여기서 각 함수의 중심값(사주 60·MBTI 66)을 기준으로 대비를 키워(스트레칭)
 * 결과가 20~80점대까지 고르게 갈리게 한다.
 */
function stretchScore(value: number, center: number, gain: number, min = 20, max = 92): number {
  return Math.round(Math.max(min, Math.min(max, center + (value - center) * gain)));
}

/** 사주 궁합 원점수(40~82) → 30~85대 */
function stretchSaju(score: number): number {
  return stretchScore(score, 60, 1.5, 24, 85);
}

/** MBTI 궁합 원점수(58~81) → 48~85대 */
function stretchMbti(score: number): number {
  return stretchScore(score, 66, 2.2, 30, 85);
}

function personBirth(p: PersonInput): BirthInput {
  return {
    nickname: p.nickname || '나',
    calendar: p.calendar,
    year: p.year,
    month: p.month,
    day: p.day,
    intercalation: p.intercalation,
    hour: p.hourKnown ? p.hour : null,
    minute: p.hourKnown ? p.minute : 0,
    region: p.region,
  };
}

export interface AnalyzeOptions {
  previousScore?: number | null;
}

function firstNumber(text: string): number | null {
  const m = text.match(/(\d+)/);
  return m ? Number(m[1]) : null;
}

/** 결과 1번 섹션의 기본 지표 4개. 대화가 없으면 '모름'으로 정직하게 둔다. */
function buildFreeStats(chat: ChatAnalysis | null, situation: SituationInput): StatItem[] {
  const metric = (key: string) => chat?.metrics.find((m) => m.key === key) ?? null;
  const initiation = metric('initiation');
  const meetup = metric('meetup');
  const speed = metric('speed');

  const stats: StatItem[] = [
    {
      label: '대화 온도',
      value: chat ? `${chat.score}점` : '대화 미포함',
      note: chat ? `메시지 ${chat.messageCount}개 · ${chat.days}일` : '대화를 넣으면 계산돼요',
    },
  ];

  if (chat && initiation?.available) {
    const m = initiation.value.match(/(\d+)번의 대화 중 (\d+)번/);
    stats.push({
      label: '상대가 먼저',
      value: m ? `${m[2]}/${m[1]}번` : '계산 중',
      note: '대화를 연 횟수',
    });
  } else {
    stats.push({ label: '상대가 먼저', value: situation.initiator, note: '직접 고른 패턴' });
  }

  if (chat) {
    const count = meetup?.available ? firstNumber(meetup.value) ?? 0 : 0;
    stats.push({
      label: '만남 제안',
      value: count > 0 ? `${count}회` : '아직 없음',
      note: '상대가 먼저 꺼낸 약속',
    });
  } else {
    stats.push({ label: '만남 제안', value: '모름', note: `최근 만남 ${situation.meetings}` });
  }

  if (chat && speed?.available) {
    stats.push({
      label: '답장 속도',
      value: speed.value.replace('상대 평균 ', '').split(' · ')[0],
      note: '시간 정보가 있는 대화 기준',
    });
  } else {
    stats.push({ label: '답장 속도', value: '모름', note: '시간 정보가 있는 대화가 필요해요' });
  }

  return stats;
}

/** 기운이 맞물리는 결을 쉬운 말로 옮긴 문장 (기술 용어 없음) */
const FIT_TEXT: Record<string, string> = {
  천간합: '두 사람의 중심 기운이 처음부터 자연스럽게 끌리는 결이에요. 이유 없이 편했던 순간이 여기에 해당해요.',
  상생: '한쪽이 다른 쪽을 북돋는 흐름이에요. 먼저 챙기는 쪽이 생기면 관계가 부드럽게 풀려요.',
  '상생(역방향)': '상대의 기운이 나를 채워 주는 흐름이에요. 상대가 먼저 다가올 때 관계가 자연스럽게 움직여요.',
  상극: '서로 다른 방향을 보는 결이에요. 다르기 때문에 끌리지만, 밀어붙이면 부딪혀요.',
  무난: '특별히 부딪히지도, 강하게 얽히지도 않는 결이에요. 관계의 온도는 실제 대화가 더 크게 좌우해요.',
};

/** 잠금을 풀었을 때 보여 줄 추천 대화 주제 */
const GROUP_TOPICS: Record<string, string[]> = {
  분석형: [
    '요즘 재미 붙은 거 하나만 콕 집어 물어보기 (취미·책·영상)',
    '지난번에 말한 일이 어떻게 됐는지 이어 묻기',
    '내 고민 하나를 꺼내고 "네 생각이 궁금해"로 끝내기',
  ],
  외교형: [
    '요즘 마음이 편했던 순간이 언제였는지 물어보기',
    '내가 좋아하는 노래나 글을 하나 보내고 왜 좋은지 말하기',
    '힘들었던 하루를 털어놓고 "너는 어떻게 풀어?" 묻기',
  ],
  관리자형: [
    '이번 주에 제일 기대되는 일이 뭔지 물어보기',
    '같이 해볼 수 있는 작은 약속 하나 제안하기',
    '요즘 챙기고 있는 일이 뭔지 관심 있게 물어보기',
  ],
  탐험가형: [
    '요즘 새로 해본 게 있냐고 물어보기',
    '가보고 싶은 곳 하나를 콕 집어 같이 가자고 하기',
    '지금 웃긴 영상 하나 보내고 반응 보기',
  ],
};

const AVOID_EXTRA = [
  '답장을 재촉하는 말 ("왜 답이 없어?" 같은 톤)',
  '"나 좋아해?"처럼 답을 요구하는 질문',
  '하루에 여러 번 몰아서 보내기',
];

export function analyze(payload: TestPayload, options: AnalyzeOptions = {}): AnalysisResult {
  const meChart = buildSaju(personBirth(payload.me));
  const themChart = buildSaju(personBirth(payload.them));

  const { score: behavior, positives: behaviorPos, negatives: behaviorNeg } = behaviorScore(payload.situation);

  let parsed: ParsedChat | null = null;
  let chat: ChatAnalysis | null = null;
  if (payload.chat && payload.chat.raw.trim().length > 0) {
    parsed = parseChat(payload.chat.raw);
    if (parsed.messages.length >= 2 && payload.chat.myName) {
      chat = analyzeChat(parsed, payload.chat.myName, { maskNames: payload.chat.maskNames });
    }
  }

  const mbtiKnown = hasMbti(payload.me.mbti) && hasMbti(payload.them.mbti);
  const mbti = mbtiCompatibility(payload.me.mbti, payload.them.mbti);
  const saju = sajuCompatibility(meChart, themChart);
  const mbtiFit = stretchMbti(mbti.score);
  const sajuFit = stretchSaju(saju.score);

  const quotes: QuoteSignal[] =
    parsed && chat && payload.chat
      ? extractSignalQuotes(parsed, payload.chat.myName, { maskNames: payload.chat.maskNames }, 3)
      : [];

  const hasChat = Boolean(chat && chat.messageCount >= 8);
  const mode: 'full' | 'basic' = hasChat ? 'full' : 'basic';

  /**
   * 대화가 없을 때(mode==='basic')는 행동 정보가 적으니 MBTI·사주 케미 비중을 높인다.
   * MBTI를 모르면 남는 근거가 사주와 행동·상황뿐이라 둘을 반씩 본다.
   * 두 경우 모두 가중치 합은 100이다.
   */
  const weights =
    mode === 'full'
      ? { behavior: 35, chat: 35, mbti: mbtiKnown ? 15 : 0, saju: 15 }
      : mbtiKnown
        ? { behavior: 30, chat: 0, mbti: 35, saju: 35 }
        : { behavior: 50, chat: 0, mbti: 0, saju: 50 };

  const areas: AreaScore[] = [
    {
      key: 'behavior',
      label: '실제 행동',
      score: behavior,
      weight: weights.behavior,
      note: '관계 단계, 먼저 연락하는 쪽, 만남 횟수, 직접 고른 행동 신호를 반영했어요.',
    },
    {
      key: 'chat',
      label: '대화 패턴',
      score: chat ? chat.score : 0,
      weight: weights.chat,
      note: chat ? '선톡·질문·지속성·만남 제안 등 10개 지표를 계산했어요.' : '대화를 넣지 않아 이 영역은 비어 있어요.',
    },
    {
      key: 'mbti',
      label: 'MBTI 해석',
      score: mbtiFit,
      weight: weights.mbti,
      note: '두 유형의 표현 방식 차이를 해석한 참고 점수예요.',
    },
    {
      key: 'saju',
      label: '타고난 기질',
      // 화면 3번의 '타고난 기질 케미'는 원점수(saju.score)를 그대로 쓴다. 이 값은 가중 평균용 보정치다.
      score: sajuFit,
      weight: weights.saju,
      note: '두 사람이 타고난 기질이 서로 어떻게 맞물리는지 봤어요.',
    },
  ];

  const totalWeight = areas.reduce((a, b) => a + b.weight, 0) || 1;
  const score = Math.round(areas.reduce((a, b) => a + b.score * b.weight, 0) / totalWeight);

  let confidence: number;
  let confidenceLabel: string;
  if (chat) {
    confidence = chat.confidence;
    confidenceLabel = chat.confidenceLabel;
    if (behaviorPos.length + behaviorNeg.length < 2) confidence = Math.min(confidence, 78);
    if (!mbtiKnown) confidence = Math.max(5, confidence - 5);
  } else {
    confidence = Math.min(38, 20 + behaviorPos.length * 2);
    confidenceLabel = '낮음';
    if (!mbtiKnown) confidence = Math.max(5, confidence - 5);
  }

  const scoreLabel =
    mode === 'basic'
      ? '성향 케미 참고 지수'
      : score >= 78
        ? '호감 신호가 뚜렷해요'
        : score >= 63
          ? '호감이 있어 보여요'
          : score >= 48
            ? '신호가 엇갈려요'
            : '지금은 신호가 약해요';

  const scoreMessage =
    mode === 'basic'
      ? '대화 데이터 없이 MBTI 케미와 타고난 기질, 지금 관계 단계와 직접 고른 행동만으로 계산한 참고 지수예요. 실제 호감을 확률로 단정하지 않습니다. 대화를 추가하면 훨씬 구체적으로 볼 수 있어요.'
      : score >= 78
        ? '대화와 행동 양쪽에서 상대의 관심을 보여주는 신호가 여러 개 발견됐어요. 다만 친절한 성격과 구분하기 위해 만남의 실행 여부를 함께 확인해 보세요.'
        : score >= 63
          ? '호감으로 읽을 수 있는 신호가 있지만, 아직 애매한 지점도 있어요. 상대가 먼저 움직이는 순간이 있는지가 관건입니다.'
          : score >= 48
            ? '편안한 사이지만 호감의 방향을 단정하기는 어려워요. 대화의 온도와 만남 제안을 조금 더 지켜보세요.'
            : '현재 데이터에서는 상대가 관계를 앞으로 밀어내는 신호가 적어요. 다만 대화량이 적다면 아직 판단하기 이릅니다.';

  // 긍정 신호 카드
  const positives: SignalCard[] = [];
  if (chat) {
    const topMetrics = [...chat.metrics]
      .filter((m) => m.available && m.score >= 62)
      // 전체 온도가 낮은데 '상호성'만 높게 나오는 것은 긍정 신호로 보지 않는다.
      .filter((m) => m.key !== 'reciprocity' || chat.score >= 55)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
    for (const m of topMetrics) {
      positives.push({
        title: m.label,
        detail: m.detail,
        quote: m.evidence[0]?.quote,
        metric: '대화 분석',
      });
    }
  }
  for (const label of behaviorPos.slice(0, 3)) {
    positives.push({ title: '직접 고른 행동 신호', detail: label, metric: '행동 관찰' });
  }
  if (positives.length < 2) {
    positives.push({
      title: 'MBTI에서 읽히는 연결',
      detail: `${mbti.summary.split('.')[0]}.`,
      metric: '성향 해석',
    });
  }

  // 주의 신호 카드
  const cautions: SignalCard[] = [];
  if (chat) {
    const weakMetrics = [...chat.metrics]
      .filter((m) => m.available && m.score <= 46)
      .sort((a, b) => a.score - b.score)
      .slice(0, 2);
    for (const m of weakMetrics) {
      cautions.push({ title: m.label, detail: m.detail, metric: '대화 분석' });
    }
    if (Math.abs(behavior - chat.score) >= 25) {
      cautions.push({
        title: '행동과 대화가 엇갈려요',
        detail: `직접 고른 행동 점수는 ${behavior}점인데 대화 패턴은 ${chat.score}점이에요. 기억이나 썸 행동처럼 보였던 것이 친절함이었을 수 있으니, 상대가 먼저 시작하는 빈도와 만남 실행 여부를 우선해서 보세요.`,
        metric: '해석 주의',
      });
    }
  }
  for (const label of behaviorNeg.slice(0, 3)) {
    cautions.push({ title: '직접 고른 행동 신호', detail: label, metric: '행동 관찰' });
  }
  if (mode === 'basic') {
    cautions.push({
      title: '대화 데이터 없음',
      detail: 'MBTI와 타고난 기질만으로는 호감을 판단할 수 없어요. 최근 카톡 대화를 넣으면 대화 패턴 35%가 반영됩니다.',
      metric: '신뢰도',
    });
  }
  if (cautions.length === 0) {
    cautions.push({
      title: '친절과 호감의 구분',
      detail: '상대가 원래 다정한 성격일 수 있어요. 나에게만 다른 행동인지, 만남이 실제로 이어지는지를 함께 보세요.',
      metric: '해석 주의',
    });
  }

  // 조언
  const advice: string[] = [];
  const relationAdvice: Record<RelationType, string> = {
    '썸 타는 중': '지금은 온도를 유지하는 게 좋아요. 대화를 길게 이어가기보다 구체적인 만남을 한 번 잡아 보세요.',
    '연락만 하는 사이': '연락의 양보다 만남으로 넘어가는지가 중요해요. 가벼운 약속을 한 번 제안해 보세요.',
    친구: '친구 구간에서는 갑작스러운 고백보다 둘만의 시간을 만드는 것이 자연스러워요.',
    '직장 동료': '관계의 경계를 존중하면서 업무 밖 대화를 조금씩 늘려 보세요. 급하게 밀면 부담이 됩니다.',
    '소개팅 이후': '애프터 이후 3일 안에 가벼운 안부를 보내는 것이 자연스러워요. 다음 만남을 구체적으로 제안해 보세요.',
    '전 연인': '과거의 감정이 남아 있을 수 있어요. 지금 필요한 것이 재회인지 확인부터 해 보세요.',
    기타: '관계의 정의가 불분명할수록 작은 확인이 필요해요. 부담 없는 만남 제안부터 시작해 보세요.',
  };
  advice.push(relationAdvice[payload.situation.relation]);

  if (payload.situation.initiator === '내가 먼저') {
    advice.push('먼저 연락하는 비율을 조금 줄이고, 상대가 시작할 여지를 남겨 보세요. 그래도 연락이 오는지가 좋은 확인이 됩니다.');
  } else if (payload.situation.initiator === '상대가 먼저') {
    advice.push('상대가 먼저 연락하는 편이니, 답장에서 관심을 조금 더 표현해 주세요. 반응이 없으면 상대가 속도를 줄일 수 있어요.');
  }

  if (chat) {
    const weak = [...chat.metrics].filter((m) => m.available).sort((a, b) => a.score - b.score)[0];
    const strong = [...chat.metrics].filter((m) => m.available).sort((a, b) => b.score - a.score)[0];
    if (strong) advice.push(`가장 강한 신호는 '${strong.label}'이에요(${strong.value}). 이 부분을 자연스럽게 이어 가 보세요.`);
    if (weak && weak.score < 50) {
      advice.push(`'${weak.label}'은 약하게 나왔어요. 억지로 채우기보다 다음 만남에서 직접 확인하는 편이 좋습니다.`);
    }
  } else {
    advice.push('최근 카톡 대화 100줄 정도를 넣으면 대화 패턴이 반영되어 결과가 훨씬 구체적으로 바뀝니다.');
  }

  advice.push(
    mbti.score >= 70
      ? `${mbti.summary.split('.')[0]}. 이 장점을 살려 상대의 표현 방식을 그대로 인정해 주세요.`
      : mbtiKnown
        ? `${mbti.summary.split('.')[0]}. 서로의 표현 차이를 '고치기'보다 '번역'해 보세요.`
        : '상대의 MBTI를 모르면 성향 해석이 빠집니다. 대화 스타일을 관찰해 유형을 추정해 보는 것도 도움이 됩니다.',
  );

  if (options.previousScore !== undefined && options.previousScore !== null) {
    const diff = score - options.previousScore;
    advice.push(
      Math.abs(diff) < 3
        ? '이전 분석과 거의 같은 온도예요. 관계가 안정적으로 유지되고 있습니다.'
        : diff > 0
          ? `이전 분석보다 ${diff}점 올랐어요. 최근 상호작용이 좋아지는 방향입니다.`
          : `이전 분석보다 ${Math.abs(diff)}점 내려갔어요. 최근 연락이나 만남이 줄지 않았는지 확인해 보세요.`,
    );
  }

  const insightContext = {
    meName: payload.me.nickname || '나',
    themName: payload.them.nickname || '상대',
    meChart,
    themChart,
    meType: mbtiByCode(payload.me.mbti),
    themType: mbtiByCode(payload.them.mbti),
    mbtiScore: mbti.score,
    mbtiLabel: mbti.label,
    bond: bondOf(meChart.pillars[2].branch, themChart.pillars[2].branch),
    chat,
    quotes,
    relation: payload.situation.relation,
    initiator: payload.situation.initiator,
    meetings: payload.situation.meetings,
    score,
    today: new Date(),
  };

  const hero = buildHero(insightContext);

  /**
   * 대화가 없는 기본 분석은 '호감 신호'가 아니라 '성향 케미'를 본 결과라서
   * 신호의 강약을 말하는 기본 문장을 그대로 쓰면 오해를 준다. 점수 구간에 맞는 문장으로 바꿔 준다.
   */
  const basicHeadline =
    score >= 78
      ? '성향과 지금 관계 단계가 잘 맞물리는 조합이에요'
      : score >= 62
        ? '성향 케미는 좋은 편이에요. 대화를 넣으면 더 확실해져요'
        : score >= 46
          ? '성향 케미는 무난한 편이에요. 방향은 실제 대화가 정해요'
          : '성향에서는 부딪히는 결이 있어요. 대화로 확인해 보세요';
  const themProfile = buildThemProfile(insightContext);
  const monthly = buildMonthly(insightContext);
  const plan = buildPlan(insightContext);

  const meName = insightContext.meName;
  const themName = insightContext.themName;
  const meType = insightContext.meType;
  const themType = insightContext.themType;
  const bondKind = insightContext.bond;
  const meNature = elementNature(meChart.dayMaster.element);
  const themNature = elementNature(themChart.dayMaster.element);

  // =============================================================== 무료 50%
  const peak = monthly.points.find((p) => p.isPeak) ?? monthly.points[0];
  const byScoreDesc = [...monthly.points].sort((a, b) => b.score - a.score);
  const byScoreAsc = [...monthly.points].sort((a, b) => a.score - b.score);
  const metric = (key: string) => chat?.metrics.find((m) => m.key === key) ?? null;
  const question = metric('question');
  const change = metric('change');
  const interest = metric('interest');
  const initiation = metric('initiation');

  const strong = chat ? [...chat.metrics].filter((m) => m.available).sort((a, b) => b.score - a.score)[0] : null;
  const freeSignal: QuoteSignal | null = chat
    ? (quotes[0] ??
      (strong
        ? {
            quote: strong.evidence[0]?.quote ?? '',
            tag: strong.label,
            why: `${strong.detail.split('. ')[0]}.`,
          }
        : null))
    : null;

  const confidenceNote =
    confidence >= 60
      ? `대화 ${chat?.messageCount ?? 0}개를 근거로 계산했어요. 신뢰도는 '얼마나 많은 근거로 봤는지'를 뜻하는 값이에요.`
      : confidence >= 40
        ? '근거가 아직 넉넉하지 않아요. 얼마나 많은 자료로 봤는지를 뜻하는 값이에요.'
        : '지금은 근거가 적어 점수가 흔들릴 수 있어요. 대화를 넣으면 크게 올라가요.';

  const free: FreeReport = {
    score,
    scoreLabel,
    scoreHeadline: mode === 'basic' ? basicHeadline : hero.headline,
    scoreMessage,
    confidence,
    confidenceLabel,
    confidenceNote,
    stats: buildFreeStats(chat, payload.situation),
    them: {
      nickname: themName,
      mbti: themProfile.mbti,
      natureTitle: themProfile.nature.title,
      natureLine: themProfile.nature.line,
      tagline: themProfile.headline,
    },
    bond: {
      score: saju.score,
      label: saju.label,
      line: `${josa(meName, '은', '는')} ${meNature.image} 같은 기질, ${josa(themName, '은', '는')} ${themNature.image} 같은 기질이에요. ${bondLineText(bondKind)}.`,
      detail: mbtiKnown
        ? `MBTI로 보면 '${mbti.label}'이에요. 말로 표현하는 속도가 달라서, 한 번씩 번역해 주면 훨씬 편해져요.`
        : '두 사람 MBTI를 넣으면 말로 표현하는 방식까지 볼 수 있어요.',
    },
    monthly: {
      points: monthly.points.map((p) => ({
        key: p.key,
        year: p.year,
        month: p.month,
        label: p.label,
        score: p.score,
        level: p.level,
        isPeak: p.isPeak,
      })),
      peak: { label: peak.label, headline: peak.headline, reason: peak.reason },
      note: monthly.note,
    },
    chat: chat
      ? {
          included: true,
          temperature: chat.score,
          volume: `최근 ${chat.days}일 동안 메시지 ${chat.messageCount}개 (내가 ${chat.myCount}개 · ${themName} ${chat.themCount}개)`,
          signal: freeSignal,
          hint: '',
        }
      : {
          included: false,
          temperature: null,
          volume: '',
          signal: null,
          hint: '카톡 대화를 넣으면 이 사람이 실제로 한 말 중에서 호감 신호를 콕 집어 보여드려요. 지금은 성향과 행동만으로 본 결과예요.',
        },
  };

  // =============================================================== 상세 분석 (them·bond 무료 / monthly·chat·plan 유료)
  const goodMbtiItem = mbti.items.find((i) => i.tone === 'good');
  const cautionMbtiItem = mbti.items.find((i) => i.tone === 'caution');

  const initiatorTip =
    payload.situation.initiator === '내가 먼저'
      ? '지금은 내가 먼저 연락하는 쪽이니, 이번엔 하루만 기다려 보세요. 그래도 연락이 오면 그게 진짜 신호예요.'
      : payload.situation.initiator === '상대가 먼저'
        ? '상대가 먼저 말을 거는 편이니, 답장에 한 글자만 더 붙여 보세요.'
        : payload.situation.initiator === '반반'
          ? '연락이 반반이니, 다음엔 만남 쪽으로 한 칸 넘겨 보세요.'
          : '누가 먼저 연락하는지 아직 모르겠다면, 이번 주에 한 번만 세어 보세요.';

  const premium: PremiumReport = {
    them: {
      style: {
        title: `${themName}의 연애 스타일`,
        lines: themType
          ? [plain(themType.contact), plain(themType.flirting), plain(themType.dating)]
          : [themNature.love, themNature.line],
      },
      onlyIfLike: {
        title: '좋아하는 사람에게만 나타나는 행동',
        items: themProfile.onlyIfLike,
      },
      hiddenMind: {
        title: '숨겨진 연애 심리',
        lines: themType
          ? [
              `겉으로 보이는 모습 뒤에는 이런 마음이 있어요 — ${themNature.hidden}`,
              `질투가 날 때는 이렇게 변해요 — ${plain(themType.jealousy)}`,
              `마음이 식을 때는 이렇게 달라져요 — ${plain(themType.cooling)}`,
            ]
          : [themNature.hidden, `좋아하는 사람에게는 ${themNature.love}`],
      },
    },
    bond: {
      fit: {
        title: '두 사람 기질이 맞물리는 방식',
        lines: [
          `${meName}의 강점은 ${elementGift(meChart.dayMaster.element)}이고, ${themName}의 강점은 ${elementGift(themChart.dayMaster.element)}이에요. ${FIT_TEXT[saju.elementFit] ?? FIT_TEXT['무난']}`,
          mbtiKnown && goodMbtiItem
            ? plain(goodMbtiItem.detail)
            : '두 사람 MBTI를 넣으면 표현 방식이 어떻게 맞물리는지까지 볼 수 있어요.',
          themType ? `${josa(themName, '은', '는')} ${plain(themType.flirting)}` : themNature.love,
        ],
      },
      clash: {
        title: '갈등이 생기는 지점',
        lines: [
          bondKind === 'clash'
            ? '끌림이 강한 만큼 생활 리듬과 말하는 방식이 정면으로 부딪히는 결이에요. 말이 빨라질수록 오해가 커져요.'
            : bondKind === 'friction'
              ? '살짝 어긋나는 결이라 사소한 말투에서 서운함이 쌓이기 쉬워요.'
              : '크게 부딪히는 결은 아니지만, 서로 다르게 표현해서 서운해지는 지점이 있어요.',
          mbtiKnown && cautionMbtiItem
            ? plain(cautionMbtiItem.detail)
            : `${mbti.label} 조합이라 표현 차이를 '고치기'보다 '번역'하는 게 중요해요.`,
          `${josa(themName, '은', '는')} ${elementLack(themChart.dayMaster.element)}이 서툰 편이라, 그 부분을 자주 확인하려 하면 부담이 될 수 있어요.`,
        ],
      },
      lasting: {
        title: '관계가 오래 이어지는 힘',
        lines: [
          `${josa(themName, '은', '는')} ${themNature.image} 기질이라 한번 정하면 오래 챙기는 쪽이에요. ${saju.label}이지만, 오래 가는 힘은 표현 속도를 맞추는 데서 나와요.`,
          themType ? `${josa(themName, '은', '는')} 표현이 앞서기보다 마음이 먼저 정해지는 쪽이라, 확신이 생기면 그 사람에게 쓰는 시간을 아끼지 않아요.` : '확신이 서면 관계를 천천히 오래 끌고 가는 편이에요.',
          meType
            ? `${josa(meName, '은', '는')} ${meType.nickname} 쪽이라, 상대의 느린 표현을 기다릴 때 관계가 안정돼요.`
            : '상대의 느린 표현을 기다려 주는 쪽이 관계를 오래 만듭니다.',
        ],
      },
    },
    monthly: {
      points: monthly.points.map((p) => ({
        key: p.key,
        label: p.label,
        score: p.score,
        headline: p.headline,
        reason: p.reason,
      })),
      story: monthly.story,
      contactWindow: `먼저 연락해도 좋은 시기는 ${byScoreDesc.slice(0, 3).map((p) => p.label).join(' · ')}이에요. 이 달엔 ${themName} 쪽에서 먼저 말을 걸어올 여지가 커요.`,
      distanceWindow: `${byScoreAsc[0].label}과 ${byScoreAsc[1].label}은 흐름이 조용한 때예요. 이때 연락을 늘리면 부담이 될 수 있으니, 편하게 지내다가 상대가 먼저 움직이는지 보세요.`,
    },
    chat: {
      included: Boolean(chat),
      questionLine: question?.available
        ? `${question.value}. ${plain(question.detail)}`
        : '질문 빈도는 상대 메시지가 8개 이상 있어야 계산돼요.',
      initiationLine: initiation?.available
        ? `${initiation.value}. ${plain(initiation.detail)}`
        : '먼저 연락하는 패턴은 시간 정보가 있는 대화에서 더 정확히 보여요.',
      changeLine: change?.available
        ? `${change.value}. ${plain(change.detail)}`
        : '대화가 더 쌓이면 후반에 관심이 커졌는지 줄었는지 비교할 수 있어요.',
      interestLine: interest?.available
        ? `${interest.value}. ${plain(interest.detail)}`
        : '관심 표현은 상대 메시지가 8개 이상일 때 계산돼요.',
      quotes: quotes.slice(0, 4),
      hint: '카톡 대화를 넣으면 이 자리에 실제 문장이 들어와요.',
    },
    plan: {
      dates: plan.dates,
      contactTip: `${plan.monthLine} ${initiatorTip}`,
      topics: themType
        ? GROUP_TOPICS[themType.group] ?? GROUP_TOPICS['분석형']
        : ['요즘 재미 붙은 거 하나 물어보기', '지난번에 말한 일 이어 묻기', '내 하루 이야기를 먼저 꺼내기'],
      approach: [plain(themProfile.approach)].filter(Boolean),
      avoid: [...(themType ? [plain(themType.caution)] : []), ...AVOID_EXTRA],
      actions: plan.actions,
      closing: plan.closing,
    },
  };

  // =============================================================== 잠금 카드 메타 (4·5·6번만)
  const locked: LockedPreview[] = [
    {
      key: 'monthly',
      badge: 'PREMIUM',
      title: '12개월 흐름의 이유와 시기',
      description: '막대 뒤에 있는 이유와, 연락을 걸어도 좋은 때와 피해야 할 때를 정리했어요.',
      items: ['달마다 흐름이 달라지는 이유', '먼저 연락하기 좋은 시기', '관계가 멀어질 수 있는 시기'],
    },
    {
      key: 'chat',
      badge: 'PREMIUM',
      title: chat ? '대화에서 나온 호감 신호 전체' : '대화를 넣으면 열리는 심층 분석',
      description: chat
        ? `메시지 ${chat.messageCount}개에서 찾은 신호를 문장 단위로 해석했어요.`
        : '지금은 대화가 없어 이 부분을 계산하지 못했어요.',
      items: ['질문 빈도 상세 분석', '선톡 패턴의 변화', '관심이 커지고 줄어든 지점', '실제 카톡에서 뽑은 호감 신호 문장과 해석'],
    },
    {
      key: 'plan',
      badge: 'PREMIUM',
      title: '가장 좋은 날짜와 다가가는 방법',
      description: '언제, 무슨 말로, 어떻게 다가갈지까지 골라 뒀다냥.',
      items: [
        '가장 좋은 연락 날짜 TOP 3',
        '먼저 연락해도 좋은 시기',
        '추천 대화 주제',
        '효과적인 접근 방식',
        '피해야 할 행동',
        '관계 발전 액션 플랜',
      ],
    },
  ];

  const paywall: PaywallView = {
    productName: PAYMENT.productName,
    headline: `${themName}의 마음이 움직이는 때가 궁금하지 않나요?`,
    subline: '언제 연락하면 좋은지, 어떻게 다가가면 되는지가 아직 잠겨 있어요.',
    items: [
      '12개월 흐름, 달마다 달라지는 이유',
      '먼저 연락하기 좋은 시기 · 멀어질 수 있는 시기',
      '실제 카톡에서 뽑은 호감 신호와 대화 근거',
      '가장 좋은 날짜 TOP 3',
      '다가가는 방법 · 피해야 할 행동 · 액션 플랜',
    ],
    ctaLabel: '상세 분석 리포트 열어보기',
    priceLabel: PAYMENT.amountLabel,
    totalLabel: PAYMENT.summaryLabel,
    note: '지금은 결제 연결 전이에요. 연결이 끝나면 이 화면에서 바로 결제할 수 있습니다.',
  };

  return {
    version: 3,
    createdAt: Date.now(),
    mode,
    me: { nickname: meName, mbti: payload.me.mbti },
    them: { nickname: themName, mbti: payload.them.mbti },
    situation: payload.situation,
    free,
    premium,
    locked,
    paywall,
    disclaimer: DISCLAIMER,
  };
}

// ---------------------------------------------------------------------------
// 저장 (브라우저 localStorage)
// ---------------------------------------------------------------------------

const PAYLOAD_KEY = 'dhlm.payload.v1';
const RESULT_KEY = 'dhlm.result.v3';
const LEGACY_RESULT_KEYS = ['dhlm.result.v2', 'dhlm.result.v1'];
const HISTORY_KEY = 'dhlm.history.v1';
/** 결제가 붙으면 서버 응답으로 이 값을 켜 준다. */
const PREMIUM_KEY = 'dhlm.premium.v1';

/**
 * 미리보기용 전체 공개 플래그.
 *
 * true  → 결제 없이 1~6번 결과를 전부 보여 준다. 비율 바(무료 50/유료 50),
 *         잠금 카드, 하단 'LOVE SIGNAL PREMIUM · 4,900원' 결제 유도 카드와 결제 모달이 숨겨진다.
 * false → 원래대로 4·5·6번을 유료 잠금으로 막는다. 이 한 줄만 바꾸면 된다.
 */
export const UNLOCK_ALL_FOR_PREVIEW = true;

export function isPremiumUnlocked(): boolean {
  if (UNLOCK_ALL_FOR_PREVIEW) return true;
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(PREMIUM_KEY) === 'true';
  } catch {
    return false;
  }
}

export interface StoredResult {
  result: AnalysisResult;
  payloadNicknames: { me: string; them: string };
}

export function saveLocal(payload: TestPayload, result: AnalysisResult) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PAYLOAD_KEY, JSON.stringify(payload));
    window.localStorage.setItem(RESULT_KEY, JSON.stringify(result));
    LEGACY_RESULT_KEYS.forEach((key) => window.localStorage.removeItem(key));
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const history: { them: string; score: number; at: number; mode: string }[] = raw ? JSON.parse(raw) : [];
    history.unshift({ them: result.them.nickname, score: result.free.score, at: result.createdAt, mode: result.mode });
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 12)));
  } catch {
    // 저장 공간이 없거나 차단된 경우 조용히 넘어간다.
  }
}

export function loadResult(): AnalysisResult | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(RESULT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AnalysisResult;
      if (parsed && parsed.version === 3 && parsed.free && parsed.premium) return parsed;
    }
    // 예전 형식으로 저장된 결과는 저장된 입력값으로 다시 계산해 준다.
    const payload = loadPayload();
    if (!payload) return null;
    const fresh = analyze(payload);
    window.localStorage.setItem(RESULT_KEY, JSON.stringify(fresh));
    LEGACY_RESULT_KEYS.forEach((key) => window.localStorage.removeItem(key));
    return fresh;
  } catch {
    return null;
  }
}

export function loadPayload(): TestPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PAYLOAD_KEY);
    return raw ? (JSON.parse(raw) as TestPayload) : null;
  } catch {
    return null;
  }
}

export function previousScoreFor(themName: string): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return null;
    const history: { them: string; score: number; at: number }[] = JSON.parse(raw);
    const found = history.find((h) => h.them === themName);
    return found ? found.score : null;
  } catch {
    return null;
  }
}

export function clearLocal() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PAYLOAD_KEY);
    window.localStorage.removeItem(RESULT_KEY);
    LEGACY_RESULT_KEYS.forEach((key) => window.localStorage.removeItem(key));
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function hasMbti(code: string): boolean {
  return Boolean(mbtiByCode(code));
}
