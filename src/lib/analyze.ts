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
import {
  HeroView,
  MonthlyView,
  PlanView,
  ThemProfileView,
  buildHero,
  buildMonthly,
  buildPlan,
  buildThemProfile,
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

export interface AnalysisResult {
  version: 2;
  createdAt: number;
  mode: 'full' | 'basic';
  score: number;
  scoreLabel: string;
  scoreMessage: string;
  confidence: number;
  confidenceLabel: string;
  areas: AreaScore[];
  me: { nickname: string; mbti: string; chart: SajuChart; ilju: string };
  them: { nickname: string; mbti: string; chart: SajuChart; ilju: string };
  situation: SituationInput;
  chat: ChatAnalysis | null;
  mbti: MbtiCompat;
  saju: CompatResult;
  positives: SignalCard[];
  cautions: SignalCard[];
  advice: string[];
  disclaimer: string;
  /** 아래 네 개가 결과 화면의 4단 구조를 만든다. */
  hero: HeroView;
  themProfile: ThemProfileView;
  monthly: MonthlyView;
  plan: PlanView;
  quotes: QuoteSignal[];
}

const DISCLAIMER =
  '이 리포트는 재미와 자기 이해를 위한 참고 자료입니다. 타고난 기질 해석과 MBTI는 전통적인 해석·성격 유형 이론이고, 호감을 확률로 단정할 수는 없습니다. 중요한 결정은 상대와의 직접 대화로 확인해 주세요.';

function behaviorScore(situation: SituationInput): { score: number; positives: string[]; negatives: string[] } {
  let score = 50;
  const positives: string[] = [];
  const negatives: string[] = [];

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
  else if (situation.meetings === '0회') {
    score -= 8;
    negatives.push('최근 만남이 아직 없다는 점');
  }

  for (const id of situation.behaviors) {
    const b = BEHAVIORS.find((x) => x.id === id);
    if (!b) continue;
    score += b.weight;
    if (b.weight > 0) positives.push(b.label);
    else negatives.push(b.label);
  }

  return { score: Math.max(12, Math.min(95, Math.round(score))), positives, negatives };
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

  const quotes: QuoteSignal[] =
    parsed && chat && payload.chat
      ? extractSignalQuotes(parsed, payload.chat.myName, { maskNames: payload.chat.maskNames }, 3)
      : [];

  const hasChat = Boolean(chat && chat.messageCount >= 8);
  const mode: 'full' | 'basic' = hasChat ? 'full' : 'basic';

  const areas: AreaScore[] = [
    {
      key: 'behavior',
      label: '실제 행동',
      score: behavior,
      weight: mode === 'full' ? 35 : 55,
      note: '먼저 연락하는 쪽, 만남 횟수, 직접 고른 행동 신호를 반영했어요.',
    },
    {
      key: 'chat',
      label: '대화 패턴',
      score: chat ? chat.score : 0,
      weight: mode === 'full' ? 35 : 0,
      note: chat ? '선톡·질문·지속성·만남 제안 등 10개 지표를 계산했어요.' : '대화를 넣지 않아 이 영역은 비어 있어요.',
    },
    {
      key: 'mbti',
      label: 'MBTI 해석',
      score: mbti.score,
      weight: mbtiKnown ? (mode === 'full' ? 15 : 25) : 0,
      note: '두 유형의 표현 방식 차이를 해석한 참고 점수예요.',
    },
    {
      key: 'saju',
      label: '사주 해석',
      score: saju.score,
      weight: mode === 'full' ? 15 : 20,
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
      ? '성향 궁합 참고 지수'
      : score >= 78
        ? '호감 신호가 뚜렷해요'
        : score >= 63
          ? '호감이 있어 보여요'
          : score >= 48
            ? '신호가 엇갈려요'
            : '지금은 신호가 약해요';

  const scoreMessage =
    mode === 'basic'
      ? '대화 데이터 없이 MBTI와 사주, 직접 고른 행동만으로 계산한 참고 지수예요. 실제 호감을 확률로 단정하지 않습니다. 대화를 추가하면 훨씬 구체적으로 볼 수 있어요.'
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
      detail: 'MBTI와 사주만으로는 호감을 판단할 수 없어요. 최근 카톡 대화를 넣으면 대화 패턴 35%가 반영됩니다.',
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
  const themProfile = buildThemProfile(insightContext);
  const monthly = buildMonthly(insightContext);
  const plan = buildPlan(insightContext);

  return {
    version: 2,
    createdAt: Date.now(),
    mode,
    score,
    scoreLabel,
    scoreMessage,
    confidence,
    confidenceLabel,
    areas,
    me: {
      nickname: payload.me.nickname || '나',
      mbti: payload.me.mbti,
      chart: meChart,
      ilju: meChart.dayPillarName,
    },
    them: {
      nickname: payload.them.nickname || '상대',
      mbti: payload.them.mbti,
      chart: themChart,
      ilju: themChart.dayPillarName,
    },
    situation: payload.situation,
    chat,
    mbti,
    saju,
    positives: positives.slice(0, 5),
    cautions: cautions.slice(0, 4),
    advice,
    disclaimer: DISCLAIMER,
    hero,
    themProfile,
    monthly,
    plan,
    quotes,
  };
}

// ---------------------------------------------------------------------------
// 저장 (브라우저 localStorage)
// ---------------------------------------------------------------------------

const PAYLOAD_KEY = 'dhlm.payload.v1';
const RESULT_KEY = 'dhlm.result.v2';
const LEGACY_RESULT_KEY = 'dhlm.result.v1';
const HISTORY_KEY = 'dhlm.history.v1';

export interface StoredResult {
  result: AnalysisResult;
  payloadNicknames: { me: string; them: string };
}

export function saveLocal(payload: TestPayload, result: AnalysisResult) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PAYLOAD_KEY, JSON.stringify(payload));
    window.localStorage.setItem(RESULT_KEY, JSON.stringify(result));
    window.localStorage.removeItem(LEGACY_RESULT_KEY);
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const history: { them: string; score: number; at: number; mode: string }[] = raw ? JSON.parse(raw) : [];
    history.unshift({ them: result.them.nickname, score: result.score, at: result.createdAt, mode: result.mode });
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
      if (parsed && parsed.monthly && parsed.hero && parsed.plan) return parsed;
    }
    // 예전 형식으로 저장된 결과는 저장된 입력값으로 다시 계산해 준다.
    const payload = loadPayload();
    if (!payload) return null;
    const fresh = analyze(payload);
    window.localStorage.setItem(RESULT_KEY, JSON.stringify(fresh));
    window.localStorage.removeItem(LEGACY_RESULT_KEY);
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
    window.localStorage.removeItem(LEGACY_RESULT_KEY);
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function hasMbti(code: string): boolean {
  return Boolean(mbtiByCode(code));
}
