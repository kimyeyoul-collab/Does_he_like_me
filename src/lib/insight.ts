/**
 * 결과 리포트 문장 생성 모듈.
 * 사주 계산 결과(saju.ts)를 '누구나 바로 이해하는 연애 심리·성향 표현'으로 번역한다.
 * 이 파일의 문장에는 명리 용어를 쓰지 않는다.
 */
import type { MbtiType } from './mbti';
import type { ChatAnalysis, QuoteSignal } from './chat-analyzer';
import {
  BondKind,
  DayFlowCandidate,
  Element,
  FlowKind,
  MonthFlowPoint,
  MonthSignal,
  SajuChart,
  bestDays,
  monthlyFlow,
} from './saju';

export interface StatItem {
  label: string;
  value: string;
  note: string;
}

export interface HeroView {
  headline: string;
  message: string;
  stats: StatItem[];
}

export interface ThemProfileView {
  headline: string;
  mbti: { code: string; name: string; line: string } | null;
  nature: { title: string; line: string; detail: string };
  blend: string;
  approach: string;
  onlyIfLike: string[];
  quotes: QuoteSignal[];
  hint: string;
}

export interface MonthlyPointView {
  key: string;
  year: number;
  month: number;
  label: string;
  score: number;
  headline: string;
  reason: string;
  level: 'peak' | 'high' | 'steady' | 'low';
  isPeak: boolean;
}

export interface MonthlyView {
  points: MonthlyPointView[];
  peakLabel: string;
  story: string;
  note: string;
  bestLabel: string;
  lowLabel: string;
}

export interface DateView {
  iso: string;
  label: string;
  shortLabel: string;
  score: number;
  why: string;
  tip: string;
}

export interface PlanView {
  dates: DateView[];
  actions: string[];
  closing: string;
  /** 가장 흐름이 좋은 달 안내 */
  monthLine: string;
}

export interface InsightContext {
  meName: string;
  themName: string;
  meChart: SajuChart;
  themChart: SajuChart;
  meType?: MbtiType;
  themType?: MbtiType;
  mbtiScore: number;
  mbtiLabel: string;
  bond: BondKind;
  chat: ChatAnalysis | null;
  quotes: QuoteSignal[];
  relation: string;
  initiator: string;
  meetings: string;
  score: number;
  today: Date;
}

// ---------------------------------------------------------------------------
// 기질 문장
// ---------------------------------------------------------------------------

const ELEMENT_NATURE: Record<Element, { image: string; line: string; love: string; hidden: string }> = {
  목: {
    image: '자라나는 나무',
    line: '한번 마음이 가면 관계를 조금씩 키워가는 쪽이에요. 시작은 느리지만 방향이 정해지면 오래 가요.',
    love: '좋아하는 사람에게는 자기 이야기를 조금씩 더 꺼내고, 상대가 좋아하는 걸 미리 알아두려고 해요.',
    hidden: '겉으로는 무던해 보여도 속으로는 상대의 말 한마디를 오래 곱씹는 사람이에요.',
  },
  화: {
    image: '활활 타는 불',
    line: '감정이 생기면 티가 빨리 나는 편이에요. 뜨거운 만큼 식는 것도 빨라서 꾸준함이 관계를 오래 만들어요.',
    love: '좋아하는 사람 앞에서는 말이 많아지고 웃음과 리액션이 확 늘어나요.',
    hidden: '관심 없는 사람에게는 굳이 시간을 쓰지 않아요. 그래서 연락이 온다는 것 자체가 신호예요.',
  },
  토: {
    image: '든든한 흙',
    line: '한번 정한 사람을 오래 챙기는 편이에요. 화려한 표현보다 조용한 행동으로 마음을 보여줘요.',
    love: '좋아하는 사람에게는 챙길 게 늘어나요. 밥은 먹었는지, 어디서 뭘 하는지 궁금해해요.',
    hidden: '속마음을 잘 꺼내지 않아서 좋아해도 무관심처럼 보일 때가 있어요.',
  },
  금: {
    image: '단단한 쇠',
    line: '기준이 또렷하고 예의를 중요하게 여겨요. 쉽게 마음을 주지 않지만 준 마음은 확실하게 줘요.',
    love: '좋아하는 사람에게만 자기 시간을 비워 두고, 약속을 지키려고 일정을 조정해요.',
    hidden: '아무에게나 먼저 연락하지 않는 사람이라, 먼저 말을 걸어 온 건 꽤 큰 신호예요.',
  },
  수: {
    image: '깊은 물',
    line: '분위기를 읽고 상대에게 맞춰주는 편이에요. 겉은 조용해도 속으로는 생각이 많은 사람이에요.',
    love: '좋아하는 사람에게는 리액션이 다정해지고 상대 기분을 먼저 살펴요.',
    hidden: '마음이 없으면 깊이 들어오지 않고 적당한 선에서 멈춰요.',
  },
};

const ELEMENT_GIFT: Record<Element, string> = {
  목: '새로 시작하는 힘',
  화: '감정을 드러내는 힘',
  토: '버티는 힘',
  금: '정리하는 힘',
  수: '읽어내는 힘',
};

const ELEMENT_LACK: Record<Element, string> = {
  목: '먼저 다가가는 용기',
  화: '좋아한다고 말로 표현하는 일',
  토: '한 곳에 오래 머무는 안정',
  금: '선을 긋고 정리하는 일',
  수: '상대 마음을 읽는 여유',
};

const GROUP_STYLE: Record<string, string> = {
  분석형: '머리로 먼저 정리하고 마음이 따라오는 사람',
  외교형: '감정이 크게 움직이고 그 감정을 소중히 여기는 사람',
  관리자형: '관계도 책임 있게 관리하려는 사람',
  탐험가형: '지금 이 순간의 재미와 분위기를 믿는 사람',
};

const GROUP_CAUTION: Record<string, string> = {
  분석형: '연애에서도 계산이 먼저라 확신이 들기 전에는 마음을 잘 열지 않아요.',
  외교형: '상대에게 감정이 쏠리는 편이라 좋아하면 티가 확 나는 대신, 서운함도 크게 남아요.',
  관리자형: '관계를 함부로 시작하지 않고 오래 볼 사람인지 먼저 따져보는 편이에요.',
  탐험가형: '좋아하면 바로 표현하지만, 그 표현이 다정함인지 호감인지는 만남으로 확인해야 해요.',
};

const GROUP_COOL: Record<string, string> = {
  분석형: '답장이 짧고 규칙적으로만 오고, 만남 제안에도 대안 시간을 주지 않아요.',
  외교형: '다정한 리액션이 사라지고 답장이 형식적으로 바뀌어요.',
  관리자형: '예의는 지키지만 자기 시간을 내지는 않아요.',
  탐험가형: '함께하자는 제안이 사라지고 대화가 가벼운 잡담에서 멈춰요.',
};

/** 보고서 문장은 모두 해요체로 통일한다. */
/** 받침 앞 모음에 따라 아요/어요를 고르는 해요체 변환 (동사 어간 예외 포함) */
const HAEYO_EXCEPTION: Record<string, string> = { 돕: '도와요' };

function haeyo(stem: string): string {
  const exception = HAEYO_EXCEPTION[stem];
  if (exception) return exception;
  const code = stem.slice(-1).charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const vowel = Math.floor((code - 0xac00) / 28) % 21;
    // 중성 ㅏ·ㅗ 뒤에는 '아요', 나머지는 '어요'
    return vowel === 0 || vowel === 8 ? `${stem}아요` : `${stem}어요`;
  }
  return `${stem}어요`;
}

/** '-ㅂ니다' 꼬리(됩니다·줍니다·집니다 등)를 해요체로 바꾸는 표 */
const NIDA: Record<string, string> = {
  합: '해요',
  입: '이에요',
  립: '려요',
  납: '나요',
  집: '져요',
  갑: '가요',
  냅: '내요',
  닙: '니에요',
  깁: '겨요',
  겁: '걸어요',
  줍: '줘요',
  봅: '봐요',
  둡: '둬요',
  뜁: '뛰어요',
  됩: '돼요',
};

/** '~합니다' 문장을 결과 화면의 말투(해요체)로 바꾼다. */
export function toHaeyo(text: string): string {
  return text
    .replace(/보입니다\./g, '보여요.')
    .replace(/들입니다\./g, '들여요.')
    .replace(/([가-힣]+)습니다\./g, (_m, stem: string) => `${haeyo(stem)}.`)
    .replace(/([가-힣])니다\./g, (_m, syllable: string) =>
      NIDA[syllable] ? `${NIDA[syllable]}.` : `${syllable}니다.`,
    );
}

const soften = toHaeyo;

const hasBatchim = (word: string): boolean => {
  const base = word.trim().replace(/[^\uAC00-\uD7A3]+$/, '');
  const last = base.slice(-1);
  const code = last.charCodeAt(0);
  if (Number.isNaN(code)) return false;
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  return false; // 숫자·영문·기호는 받침이 없는 것으로 본다
};

/** 받침에 맞춰 조사를 붙인다. */
export const josa = (word: string, withBatchim: string, without: string): string =>
  `${word}${hasBatchim(word) ? withBatchim : without}`;

/** 기질 이미지·문장 (무료/유료 리포트가 함께 쓴다) */
export const elementNature = (e: Element) => ELEMENT_NATURE[e];
export const elementGift = (e: Element) => ELEMENT_GIFT[e];
export const elementLack = (e: Element) => ELEMENT_LACK[e];

function strongestElements(chart: SajuChart): { strong: Element; weak: Element } {
  const entries = Object.entries(chart.elements) as [Element, number][];
  const sorted = [...entries].sort((a, b) => b[1] - a[1] || 0);
  return { strong: sorted[0][0], weak: sorted[sorted.length - 1][0] };
}

/** '좋아하는 사람에게만 보이는 행동' 후보를 고른다. (섹션 2 상세와 '숨겨진 연애 심리'가 겹치지 않게 네 가지를 서로 다른 신호로 채운다) */
function pickOnlyIfLike(type: MbtiType | undefined, chart: SajuChart): string[] {
  if (!type) {
    return [
      '평소에는 먼저 연락하지 않는데 그 사람에게만 하루에 한 번씩 연락한다',
      '다른 사람에게는 안 하는 농담을 그 사람에게만 한다',
      '그 사람 이야기가 나오면 말투가 조금 부드러워진다',
      '단체 대화에서는 조용한데 그 사람에게만 먼저 말을 건다',
    ];
  }
  const KEY = ['그 사람에게만', '다른 사람에게는', '평소', '먼저 연락', '단체'];
  const ranked = [...type.signals].sort((a, b) => {
    const score = (s: string) => KEY.reduce((acc, k) => acc + (s.includes(k) ? 1 : 0), 0);
    return score(b) - score(a);
  });
  const picked: string[] = [];
  for (const signal of ranked) {
    if (picked.length === 4) break;
    if (!picked.includes(signal)) picked.push(signal);
  }
  return picked;
}

// ---------------------------------------------------------------------------
// ① 호감도
// ---------------------------------------------------------------------------

function metricOf(chat: ChatAnalysis | null, key: string) {
  return chat?.metrics.find((m) => m.key === key) ?? null;
}

function firstNumber(text: string): number | null {
  const m = text.match(/(\d+)/);
  return m ? Number(m[1]) : null;
}

export function buildHero(ctx: InsightContext): HeroView {
  const { score, themName, chat } = ctx;
  const initiation = metricOf(chat, 'initiation');
  const meetup = metricOf(chat, 'meetup');
  const speed = metricOf(chat, 'speed');

  const headline =
    chat && chat.score - score >= 12 && score >= 45 && score < 75
      ? `대화는 뜨거운데, 아직 확신은 이른 단계예요`
      : score >= 75
        ? `${themName} 쪽에서 먼저 움직이는 신호가 뚜렷해요`
        : score >= 62
          ? `호감은 있어요. 한 번만 더 확인하면 확실해져요`
          : score >= 48
            ? `지금은 반반이에요. 방향은 다음 한 걸음이 정해요`
            : `아직은 신호가 약해요. 물러서서 지켜볼 때예요`;

  const parts: string[] = [];
  if (chat) {
    parts.push(
      chat.score >= 55
        ? `최근 대화 ${chat.messageCount}개를 뜯어보니 대화 온도는 ${chat.score}점이에요.`
        : `최근 대화 ${chat.messageCount}개에서 나온 대화 온도는 ${chat.score}점으로 높지는 않았어요.`,
    );
    const strong = [...chat.metrics].filter((m) => m.available).sort((a, b) => b.score - a.score)[0];
    if (strong) parts.push(`그중 ${josa(`'${strong.label}'`, '은', '는')} 가장 또렷했어요(${strong.value}).`);
    const weak = [...chat.metrics].filter((m) => m.available).sort((a, b) => a.score - b.score)[0];
    if (weak && weak.score < 52) {
      parts.push(`${josa(`'${weak.label}'`, '은', '는')} 약해서, 이 부분은 실제 만남으로 확인하는 게 좋아요.`);
    }
  } else {
    parts.push('대화를 넣지 않아 MBTI와 타고난 기질만으로 봤어요. 그래서 점수보다 아래 성향과 시기 쪽을 먼저 읽어 주세요.');
  }
  parts.push(
    score >= 62
      ? '지금은 재는 것보다 한 번 더 움직여 보는 쪽이 이득이에요.'
      : '서두르면 오히려 멀어질 수 있으니, 아래에서 짚어주는 좋은 날부터 써먹어 보세요.',
  );

  const stats: StatItem[] = [];
  if (chat) {
    const startCount = initiation ? firstNumber(initiation.value.split('중')[1] ?? '') : null;
    const sessionCount = initiation ? firstNumber(initiation.value) : null;
    stats.push({
      label: '대화 온도',
      value: `${chat.score}점`,
      note: `메시지 ${chat.messageCount}개 · ${chat.days}일`,
    });
    if (startCount !== null && sessionCount !== null) {
      stats.push({ label: '상대가 먼저', value: `${startCount}/${sessionCount}번`, note: '대화를 연 횟수' });
    }
    const meetupCount = meetup ? firstNumber(meetup.value.replace(/^[^\d]*/, '')) : null;
    stats.push({
      label: '만남 제안',
      value: meetupCount !== null && meetupCount > 0 ? `${meetupCount}회` : '아직 없음',
      note: '상대가 먼저 꺼낸 약속',
    });
    if (speed?.available) {
      stats.push({ label: '답장 속도', value: speed.value.replace('상대 평균 ', '').split(' · ')[0], note: '시간 정보가 있는 대화 기준' });
    } else {
      stats.push({ label: '성향 케미', value: `${ctx.mbtiScore}점`, note: 'MBTI 조합 해석' });
    }
  } else {
    const mbtiKnown = Boolean(ctx.meType && ctx.themType);
    stats.push({
      label: '성향 케미',
      value: mbtiKnown ? `${ctx.mbtiScore}점` : '모름',
      note: mbtiKnown ? ctx.mbtiLabel : 'MBTI를 넣으면 볼 수 있어요',
    });
    stats.push({ label: '관계', value: ctx.relation, note: `최근 만남 ${ctx.meetings}` });
    stats.push({ label: '먼저 연락', value: ctx.initiator, note: '지금까지의 패턴' });
    stats.push({ label: '대화', value: '미포함', note: '넣으면 훨씬 정확해져요' });
  }

  return { headline, message: parts.join(' '), stats: stats.slice(0, 4) };
}

// ---------------------------------------------------------------------------
// ② 상대방의 성향
// ---------------------------------------------------------------------------

export function buildThemProfile(ctx: InsightContext): ThemProfileView {
  const { themChart, themType, themName } = ctx;
  const element = themChart.dayMaster.element;
  const nature = ELEMENT_NATURE[element];
  const { strong, weak } = strongestElements(themChart);

  const mbti = themType
    ? {
        code: themType.code,
        name: themType.nickname,
        line: soften(themType.summary),
      }
    : null;

  const groupStyle = themType ? GROUP_STYLE[themType.group] ?? '' : '자기 속도가 분명한 사람';
  const groupCaution = themType ? GROUP_CAUTION[themType.group] ?? '' : '';

  const blend = [
    `${josa(themName, '은', '는')} 한 문장으로 말하면 ${groupStyle}이에요.`,
    groupCaution,
    `${nature.image} 같은 기질이라 ${nature.love}`,
    themType
      ? `그래서 좋아하는 사람이 아니면 ${GROUP_COOL[themType.group] ?? '먼저 움직이지 않아요'}`
      : '그래서 좋아하는 사람이 아니면 먼저 시간을 내지 않아요.',
  ]
    .filter(Boolean)
    .join(' ');

  const approach = themType
    ? `${soften(themType.contact)} ${soften(themType.flirting)}`
    : '이 사람은 확인되지 않은 감정을 먼저 꺼내지 않는 편이에요. 말보다 행동으로 확인해 주면 마음이 열려요.';

  const headline = themType
    ? themType.tagline
    : `${nature.image} 같은 사람 — 표현은 느려도 마음은 오래 가는 쪽`;

  return {
    headline,
    mbti,
    nature: {
      title: `${nature.image} 기질`,
      line: nature.line,
      detail: `타고난 결을 보면 ${josa(ELEMENT_GIFT[strong], '이', '가')} 가장 강하고, ${josa(ELEMENT_LACK[weak], '은', '는')} 조금 서툰 편이에요. 그래서 ${josa(ELEMENT_GIFT[strong], '은', '는')} 잘하는데, 관계에서 ${josa(ELEMENT_LACK[weak], '은', '는')} 상대가 먼저 해주면 좋아해요.`,
    },
    blend,
    approach,
    onlyIfLike: pickOnlyIfLike(themType, themChart),
    quotes: ctx.quotes,
    hint: ctx.quotes.length
      ? ''
      : '카톡 대화를 넣으면 이 사람이 실제로 한 말 중에서 호감 신호를 콕 집어 보여드려요. 지금은 성향상 좋아하는 사람에게만 보이는 행동으로 대신 정리했어요.',
  };
}

// ---------------------------------------------------------------------------
// ③ 월별 점수
// ---------------------------------------------------------------------------

function monthHeadline(score: number, isPeak: boolean): string {
  if (isPeak) return '이 시기가 제일 뜨거워요';
  if (score >= 70) return '마음이 움직이는 달';
  if (score >= 60) return '자연스럽게 가까워지는 달';
  if (score >= 50) return '잔잔하게 지나가는 달';
  return '조금 조용한 달';
}

function monthReason(signal: MonthSignal, who: 'them' | 'me'): string {
  const bond =
    signal.bond === 'pull'
      ? who === 'them'
        ? '이 사람 쪽에서 먼저 말을 걸어올 여지가 커지는 달이에요'
        : '내 쪽에서 먼저 다가가고 싶어지는 달이에요'
      : signal.bond === 'clash'
        ? who === 'them'
          ? '이 사람 기운과 부딪히는 때라 말이 어긋나기 쉬워요'
          : '나도 예민해지는 때라 사소한 말에 서운해질 수 있어요'
        : signal.bond === 'friction'
          ? who === 'them'
            ? '살짝 어긋나는 흐름이라 오해가 생기기 쉬워요'
            : '내 마음이 앞서면 어긋나기 쉬운 때예요'
          : signal.bond === 'same'
            ? who === 'them'
              ? '평소처럼 편안하게 이어지는 달이에요'
              : '내 쪽도 무리 없이 편한 달이에요'
            : who === 'them'
              ? '특별한 변화 없이 무난하게 지나가요'
              : '내 쪽도 잔잔하게 흘러가요';

  const flow =
    signal.flow === 'boost'
      ? who === 'them'
        ? ' 게다가 기분이 좋아지고 말수가 늘어나는 때라 대화가 잘 풀려요.'
        : ' 기운이 채워지는 때라 웃을 일이 많아요.'
      : signal.flow === 'drain'
        ? who === 'them'
          ? ' 이 사람이 마음을 쓰는 때라 먼저 다가가면 고마워해요.'
          : ' 내가 마음을 더 쓰게 되는 때예요.'
        : signal.flow === 'friction'
          ? ' 예민해지기 쉬우니 말투를 부드럽게 가져가세요.'
          : '';

  const charm = signal.charm ? (who === 'them' ? ' 게다가 이 달엔 사람을 끄는 매력이 살아나요.' : ' 나도 존재감이 살아나는 때예요.') : '';
  return `${bond}.${flow}${charm}`;
}

export function buildMonthly(ctx: InsightContext): MonthlyView {
  const raw: MonthFlowPoint[] = monthlyFlow(ctx.meChart, ctx.themChart, ctx.today, 12);
  const max = Math.max(...raw.map((p) => p.score));
  const min = Math.min(...raw.map((p) => p.score));
  const peakIndex = raw.findIndex((p) => p.score === max);
  const peak = raw[peakIndex];

  const points: MonthlyPointView[] = raw.map((p) => {
    const isPeak = p.score === max;
    const level: MonthlyPointView['level'] = isPeak ? 'peak' : p.score >= 62 ? 'high' : p.score >= 50 ? 'steady' : 'low';
    const reason = monthReason(p.them, 'them');
    return {
      key: `${p.year}-${String(p.month).padStart(2, '0')}`,
      year: p.year,
      month: p.month,
      label: `${p.month}월`,
      score: p.score,
      headline: monthHeadline(p.score, isPeak),
      reason,
      level,
      isPeak,
    };
  });

  const peakKey = points[peakIndex]?.key ?? '';
  const sorted = [...points].sort((a, b) => b.score - a.score);
  const second = sorted.find((p) => p.key !== peakKey && p.score >= 50) ?? sorted[1];
  const lowest = [...points].sort((a, b) => a.score - b.score)[0];

  const story =
    `앞으로 1년을 쭉 펼쳐보면 ${peak.month}월에 이 사람한테 연애에 눈이 떠지는 때가 들어와요. ` +
    `원래 ${ctx.themType ? `${ctx.themType.nickname}(${ctx.themType.code})` : '신중한'} 쪽이라 스스로 마음을 꺼내기까지 시간이 걸리는 사람인데, 이 달엔 그 마음이 먼저 움직여요. ` +
    `${monthReason(peak.them, 'them')} ` +
    `그다음 기회는 ${second.month}월이고, ${lowest.month}월은 흐름이 가장 조용하니 그때는 애써 움직이지 말고 편하게 지내면 돼요.`;

  return {
    points,
    peakLabel: `${peak.year}년 ${peak.month}월`,
    bestLabel: `${second.month}월`,
    lowLabel: `${lowest.month}월`,
    story,
    note: '막대는 그 달의 흐름을 100점 만점으로 옮긴 거예요. 점수가 높은 달엔 같은 말도 훨씬 잘 통해요.',
  };
}

// ---------------------------------------------------------------------------
// ④ 이렇게 하라냥
// ---------------------------------------------------------------------------

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const RELATION_TIP: Record<string, string> = {
  '썸 타는 중': '가벼운 약속 하나만 던져보세요. "그날 시간 돼?" 정도면 충분해요.',
  '연락만 하는 사이': '대화를 길게 늘이지 말고 "이번 주에 잠깐 볼래?"로 넘겨보세요.',
  친구: '둘만 할 수 있는 걸 하나 골라보세요. 영화나 전시처럼 같이 봐야 하는 것.',
  '직장 동료': '업무 핑계를 하나 붙여서 점심이나 커피를 물어보세요.',
  '소개팅 이후': '그날 안에 "오늘 즐거웠어" 한 줄을 보내보세요.',
  '전 연인': '과거 이야기 대신 지금 궁금한 걸 물어보세요.',
  기타: '부담 없는 안부 한 줄로 시작해 보세요.',
};

function dateWhy(c: DayFlowCandidate): string {
  if (c.them.bond === 'pull' && c.them.charm) return '이 사람 기운과 정확히 맞물리고 매력까지 살아나는 날이라, 먼저 말을 걸면 반응이 좋아요.';
  if (c.them.bond === 'pull') return '이 사람 마음이 부드럽게 열리는 날이에요. 만남을 제안하기 좋아요.';
  if (c.them.charm) return '이 사람이 사람에게 끌리는 날이라, 내 존재감이 크게 남아요.';
  if (c.them.flow === 'boost') return '이 사람 기분이 좋아지는 날이라 대화가 술술 풀려요.';
  if (c.them.flow === 'drain') return '이 사람이 마음을 쓰는 날이라 먼저 다가가면 고마워해요.';
  return '두 사람 흐름이 무난하게 맞는 날이에요.';
}

export function bondLineText(bond: BondKind): string {
  if (bond === 'pull') return '타고난 결이 서로 자연스럽게 끌리는 편이에요';
  if (bond === 'clash') return '부딪히지만 그만큼 강하게 끌리는 편이에요';
  if (bond === 'friction') return '살짝 어긋나서 맞춰가는 재미가 있는 편이에요';
  return '무난하게 오래 갈 수 있는 편이에요';
}

const bondLine = bondLineText;

export function buildPlan(ctx: InsightContext): PlanView {
  const flow = [...monthlyFlow(ctx.meChart, ctx.themChart, ctx.today, 12)].sort((a, b) => b.score - a.score);
  const peakMonth = flow[0];
  const secondMonth = flow[1];
  const horizonDays = 200;
  const horizonEnd = new Date(ctx.today.getFullYear(), ctx.today.getMonth(), ctx.today.getDate() + horizonDays);
  const inHorizon = (p: MonthFlowPoint) => new Date(p.year, p.month - 1, 1) <= horizonEnd;

  const picks = bestDays(ctx.meChart, ctx.themChart, ctx.today, 3, horizonDays, [
    { year: peakMonth.year, month: peakMonth.month, bonus: inHorizon(peakMonth) ? 16 : 0 },
    { year: secondMonth.year, month: secondMonth.month, bonus: inHorizon(secondMonth) ? 6 : 0 },
  ]);
  const nowYear = ctx.today.getFullYear();

  const dates: DateView[] = picks.map((c) => {
    const d = new Date(c.year, c.month - 1, c.day);
    const weekday = WEEKDAYS[d.getDay()];
    const label = c.year === nowYear ? `${c.month}월 ${c.day}일 (${weekday})` : `${c.year}년 ${c.month}월 ${c.day}일 (${weekday})`;
    return {
      iso: `${c.year}-${String(c.month).padStart(2, '0')}-${String(c.day).padStart(2, '0')}`,
      label,
      shortLabel: `${c.month}.${String(c.day).padStart(2, '0')} (${weekday})`,
      score: c.score,
      why: dateWhy(c),
      tip: RELATION_TIP[ctx.relation] ?? RELATION_TIP['기타'],
    };
  });

  const peakLabel = `${peakMonth.year}년 ${peakMonth.month}월`;
  const firstInPeak = picks[0] && picks[0].year === peakMonth.year && picks[0].month === peakMonth.month;
  const monthLine = firstInPeak
    ? `가장 흐름이 좋은 달은 ${peakLabel}이에요. 그래서 그 달 안에서 날짜를 골랐어요.`
    : `가장 흐름이 좋은 달은 ${peakLabel}이고, 그중 가까운 날부터 골랐어요.`;

  const first = dates[0];
  const quote = ctx.quotes[0];
  const actions: string[] = [];

  actions.push(
    first
      ? `가장 좋은 날은 ${first.label}이에요. 이날은 ${first.why} ${first.tip} 다음 후보로는 ${dates
          .slice(1)
          .map((d) => d.label)
          .join(', ')}도 좋아요.`
      : '좋은 날은 아래 달력 흐름에서 점수가 올라오는 달로 잡으면 돼요.',
  );

  if (quote) {
    actions.push(
      `이 사람은 "${quote.quote}"라고 말하는 사람이에요. 이런 사람에게는 진지한 고백보다 "심심한데 뭐 해?" 같은 가벼운 톤이 잘 먹혀요. 부담을 주지 않고 웃게 만드는 쪽으로 가라냥.`,
    );
  } else if (ctx.themType) {
    actions.push(
      `${ctx.themName}는 ${ctx.themType.contact.split('.')[0]}. 답장이 늦어도 내용이 성실하면 마음이 있는 거니까, 속도보다 태도를 보라냥.`,
    );
  } else {
    actions.push('이 사람은 표현이 느린 편이에요. 말로 확인하려 하지 말고, 만나는 자리를 한 번 더 만드는 쪽으로 움직여 보라냥.');
  }

  if (ctx.initiator === '내가 먼저') {
    actions.push('먼저 연락하는 쪽이 늘 나라면, 이번엔 하루만 기다려 보라냥. 그래도 연락이 오면 그게 진짜 신호다냥.');
  } else if (ctx.initiator === '상대가 먼저') {
    actions.push('이 사람이 먼저 말을 거는 편이니, 답장에 한 글자만 더 붙여 보라냥. 반응이 없으면 이 사람도 속도를 줄인다냥.');
  } else if (ctx.initiator === '반반') {
    actions.push('연락은 반반이니, 다음엔 만남 쪽으로 한 칸 넘겨보라냥. "이번 주에 한번 볼까?" 한마디면 충분하다냥.');
  } else {
    actions.push('누가 먼저 연락하는지 아직 모르겠다면, 이번 주에 한 번만 세어 보라냥. 그게 이 관계의 방향을 알려준다냥.');
  }

  const closing = `너와 ${josa(ctx.themName, '은', '는')} ${bondLine(ctx.bond)}. 한 번에 다 하려고 하지 말고, 이번 주엔 한 걸음만 해보라냥.`;

  return { dates, actions, closing, monthLine };
}
