/**
 * 카카오톡 대화 파서 & 호감 신호 분석 엔진.
 * 모든 계산은 브라우저 안에서만 이루어지며 원문을 외부로 보내지 않는다.
 */

export interface ChatMessage {
  speaker: string;
  text: string;
  at: number | null;
}

export interface ParsedChat {
  messages: ChatMessage[];
  speakers: { name: string; count: number }[];
  hasTimestamps: boolean;
  format: 'pc' | 'android' | 'ios' | 'plain' | 'mixed';
  warnings: string[];
}

export interface Evidence {
  quote: string;
  speaker: 'them' | 'me';
  note: string;
}

export interface SignalMetric {
  key: string;
  label: string;
  score: number;
  weight: number;
  available: boolean;
  value: string;
  detail: string;
  evidence: Evidence[];
  tone: 'good' | 'caution' | 'neutral';
}

export interface ChatAnalysis {
  myName: string;
  themName: string;
  messageCount: number;
  myCount: number;
  themCount: number;
  days: number;
  score: number;
  confidence: number;
  confidenceLabel: string;
  metrics: SignalMetric[];
  positives: Evidence[];
  cautions: Evidence[];
  summary: string;
}

const DATE_HEADER = /^-{2,}\s*(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일.*-{2,}$/;
const DATE_LINE = /^(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일\s*(?:[월화수목금토일]요일)?\s*$/;
const ANDROID = /^(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일\s*(오전|오후)\s*(\d{1,2}):(\d{2})\s*,?\s*(.+?)\s*:\s*(.*)$/;
const PC = /^(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.\s*(오전|오후)\s*(\d{1,2}):(\d{2})\s*,?\s*(.+?)\s*:\s*(.*)$/;
const TIME_ONLY = /^(오전|오후)\s*(\d{1,2}):(\d{2})\s*,?\s*(.+?)\s*:\s*(.*)$/;
const IOS = /^\[(.{1,30}?)\]\s*\[(오전|오후)\s*(\d{1,2}):(\d{2})\]\s*(.*)$/;
const PLAIN = /^(.{1,20}?)\s*:\s*(.+)$/;

const SKIP_LINES = [
  '카카오톡 대화',
  '저장한 날짜',
  '대화방 이름',
  '대화 참여자',
  '대화내용',
  '님이 들어왔습니다',
  '님이 나갔습니다',
  '메시지를 보낼 수 없습니다',
];

function parseTime(ampm: string, hour: number, minute: number): { hour: number; minute: number } {
  let h = hour % 12;
  if (ampm === '오후') h += 12;
  return { hour: h, minute };
}

function toMs(year: number, month: number, day: number, hour: number, minute: number): number {
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

/** 카카오톡 내보내기 TXT, 복붙 텍스트를 모두 처리하는 파서 */
export function parseChat(raw: string): ParsedChat {
  const warnings: string[] = [];
  const text = raw.replace(/^\uFEFF/, '').replace(/\u200b/g, '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');

  const messages: ChatMessage[] = [];
  let currentDate: { y: number; m: number; d: number } | null = null;
  let currentTime: { hour: number; minute: number } | null = null;
  let format: ParsedChat['format'] = 'plain';
  let formatSet = false;
  let parsedCount = 0;

  const push = (speaker: string, body: string, at: number | null) => {
    const content = body.trim();
    if (!content) return;
    if (SKIP_LINES.some((s) => content.includes(s) && content.length < 40)) return;
    const last = messages[messages.length - 1];
    if (last && last.speaker === speaker && at === null && last.at === null) {
      last.text += `\n${content}`;
      return;
    }
    messages.push({ speaker: speaker.trim(), text: content, at });
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const dateHeader = trimmed.match(DATE_HEADER);
    if (dateHeader) {
      currentDate = { y: +dateHeader[1], m: +dateHeader[2], d: +dateHeader[3] };
      currentTime = null;
      continue;
    }
    const dateOnly = trimmed.match(DATE_LINE);
    if (dateOnly) {
      currentDate = { y: +dateOnly[1], m: +dateOnly[2], d: +dateOnly[3] };
      currentTime = null;
      continue;
    }

    let m = trimmed.match(ANDROID) ?? trimmed.match(PC);
    if (m) {
      const [, y, mo, d, ampm, h, mi, name, body] = m;
      const t = parseTime(ampm, +h, +mi);
      currentDate = { y: +y, m: +mo, d: +d };
      currentTime = t;
      push(name, body, toMs(+y, +mo, +d, t.hour, t.minute));
      parsedCount += 1;
      if (!formatSet) {
        format = trimmed.startsWith(`${y}년`) ? 'android' : 'pc';
        formatSet = true;
      }
      continue;
    }

    m = trimmed.match(IOS);
    if (m) {
      const [, name, ampm, h, mi, body] = m;
      const t = parseTime(ampm, +h, +mi);
      currentTime = t;
      const at = currentDate ? toMs(currentDate.y, currentDate.m, currentDate.d, t.hour, t.minute) : null;
      push(name, body, at);
      parsedCount += 1;
      if (!formatSet) {
        format = 'ios';
        formatSet = true;
      }
      continue;
    }

    m = trimmed.match(TIME_ONLY);
    if (m) {
      const [, ampm, h, mi, name, body] = m;
      const t = parseTime(ampm, +h, +mi);
      currentTime = t;
      const at = currentDate ? toMs(currentDate.y, currentDate.m, currentDate.d, t.hour, t.minute) : null;
      push(name, body, at);
      parsedCount += 1;
      continue;
    }

    m = trimmed.match(PLAIN);
    if (m && m[1].length <= 12 && !/^\d+$/.test(m[1])) {
      const [, name, body] = m;
      push(name, body, null);
      parsedCount += 1;
      continue;
    }

    // 이어지는 줄은 직전 메시지에 붙인다.
    if (messages.length) {
      messages[messages.length - 1].text += `\n${trimmed}`;
    }
  }

  // 이름/시스템 메시지 정리
  const counts = new Map<string, number>();
  for (const msg of messages) counts.set(msg.speaker, (counts.get(msg.speaker) ?? 0) + 1);
  const speakers = [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  if (speakers.length > 2) {
    warnings.push(`화자가 ${speakers.length}명으로 인식됐어요. 1:1 대화가 맞는지 확인해 주세요.`);
  }
  if (speakers.length < 2) {
    warnings.push('화자를 2명 이상 인식하지 못했어요. "이름 : 메시지" 형식인지 확인해 주세요.');
  }
  const withTime = messages.filter((msg) => msg.at !== null).length;
  if (withTime === 0) {
    warnings.push('시간 정보가 없어 답장 속도·선톡 분석은 하지 못했어요.');
  } else if (withTime / Math.max(messages.length, 1) < 0.7) {
    warnings.push('일부 메시지에만 시간 정보가 있어 시간 관련 지표는 참고용이에요.');
  }
  if (messages.length < 20) {
    warnings.push('메시지가 적어 분석 신뢰도가 낮아요. 최근 대화를 더 넣으면 정확해집니다.');
  }

  return {
    messages,
    speakers,
    hasTimestamps: withTime > 0,
    format,
    warnings,
  };
}

// ---------------------------------------------------------------------------
// 분석
// ---------------------------------------------------------------------------

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2764}\u{FE0F}]/u;
const LAUGH = /(ㅋ{2,}|ㅎ{2,}|ㅠ{1,}|ㅜ{1,}|!{2,}|[♥♡💕💗💘😍🥰😘])/g;

const INTEREST_WORDS = [
  '너',
  '네가',
  '니가',
  '너는',
  '오늘',
  '뭐해',
  '뭐 했',
  '뭐했',
  '주말',
  '취미',
  '좋아하는',
  '밥',
  '커피',
  '어디',
  '집',
  '회사',
  '학교',
  '알바',
  '시험',
  '생일',
  '기분',
  '잘 지내',
  '힘들',
  '괜찮',
  '잘 됐',
  '고마',
  '기대',
  '즐거',
  '재밌',
  '걱정',
  '다정',
  '보고 싶',
];

const MEETUP_WORDS = [
  '보자',
  '볼래',
  '만나',
  '만날',
  '언제 시간',
  '시간 돼',
  '시간 괜찮',
  '약속',
  '밥 먹',
  '커피',
  '술 한',
  '영화',
  '이번 주',
  '주말에',
  '다음 주',
  '몇 시',
  '갈래',
];

const MEMORY_WORDS = ['저번', '지난번', '지난주', '그때', '아까', '전에', '말했', '얘기했', '그거', '그날', '기억'];

const NEGATIVE_WORDS = ['바빠', '나중에', '다음에', '몰라', '글쎄', 'ㅇㅇ', '응', '피곤', '잘 자'];

function countMatches(text: string, words: string[]): number {
  let n = 0;
  for (const w of words) {
    const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    n += (text.match(re) ?? []).length;
  }
  return n;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function shortQuote(text: string, max = 44): string {
  const first = text.split('\n')[0].trim();
  return first.length > max ? `${first.slice(0, max)}…` : first;
}

function pickQuote(messages: ChatMessage[], predicate: (t: string) => boolean, speaker: string): string | null {
  const hit = messages.find((m) => m.speaker === speaker && predicate(m.text));
  return hit ? shortQuote(hit.text) : null;
}

export function analyzeChat(
  parsed: ParsedChat,
  myName: string,
  options: { maskNames?: boolean } = {},
): ChatAnalysis {
  const msgs = parsed.messages.filter((m) => m.text && m.text.length < 2000);
  const themName = parsed.speakers.find((s) => s.name !== myName)?.name ?? parsed.speakers[1]?.name ?? '상대';
  const mine = msgs.filter((m) => m.speaker === myName);
  const theirs = msgs.filter((m) => m.speaker === themName);
  const myCount = mine.length;
  const themCount = theirs.length;

  const mask = (text: string) => {
    if (!options.maskNames) return text;
    let out = text;
    for (const s of parsed.speakers) {
      if (s.name.length >= 2) out = out.split(s.name).join(`${s.name[0]}○○`);
    }
    return out;
  };

  const timeAvail = msgs.filter((m) => m.at !== null).length / Math.max(msgs.length, 1) > 0.6;
  const timestamps = msgs.filter((m) => m.at !== null);
  const days =
    timestamps.length > 1
      ? Math.max(1, Math.round((timestamps[timestamps.length - 1].at! - timestamps[0].at!) / 86400000))
      : 1;

  // 대화 세션: 시간 간격 8시간 이상이면 새 세션(하루 단위 대화로 본다)
  const sessions: ChatMessage[][] = [];
  let sessionStart = 0;
  if (timeAvail) {
    for (let i = 1; i < msgs.length; i += 1) {
      const prev = msgs[i - 1].at;
      const cur = msgs[i].at;
      if (prev !== null && cur !== null && cur - prev > 480 * 60000) {
        sessions.push(msgs.slice(sessionStart, i));
        sessionStart = i;
      }
    }
  } else {
    // 시간이 없으면 하루 경계 대신 전체를 한 세션으로
    sessionStart = 0;
  }
  sessions.push(msgs.slice(sessionStart));

  // 1. 선톡
  const startedSessions = sessions.filter((s) => s.length > 0);
  const themStarts = startedSessions.filter((s) => s[0].speaker === themName).length;
  const initiationRatio = startedSessions.length ? themStarts / startedSessions.length : 0;
  const initiationScore = clamp(32 + initiationRatio * 60, 20, 95);

  // 2. 답장 속도
  let themDeltas: number[] = [];
  let myDeltas: number[] = [];
  if (timeAvail) {
    for (let i = 1; i < msgs.length; i += 1) {
      const prev = msgs[i - 1];
      const cur = msgs[i];
      if (!prev.at || !cur.at || prev.speaker === cur.speaker) continue;
      const delta = (cur.at - prev.at) / 60000;
      if (delta < 0 || delta > 720) continue;
      if (cur.speaker === themName) themDeltas.push(delta);
      else myDeltas.push(delta);
    }
  }
  // 이상치 제거
  const trim = (arr: number[]) => {
    if (arr.length < 4) return arr;
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted.slice(0, Math.max(1, Math.floor(sorted.length * 0.9)));
  };
  themDeltas = trim(themDeltas);
  myDeltas = trim(myDeltas);
  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const themAvg = avg(themDeltas);
  const myAvg = avg(myDeltas);
  const speedAvail = timeAvail && themDeltas.length >= 3 && myDeltas.length >= 3;
  const speedScore = speedAvail
    ? clamp(55 + ((myAvg - themAvg) / Math.max(themAvg, myAvg, 1)) * 45, 20, 95)
    : 50;

  // 3. 질문 빈도
  const qThem = theirs.filter((m) => m.text.includes('?')).length / Math.max(themCount, 1);
  const qMe = mine.filter((m) => m.text.includes('?')).length / Math.max(myCount, 1);
  const questionScore = clamp(28 + qThem * 170 + (qThem - qMe) * 60, 15, 95);

  // 4. 대화 지속성
  let followUps = 0;
  let followChances = 0;
  for (let i = 0; i < msgs.length - 1; i += 1) {
    const cur = msgs[i];
    const next = msgs[i + 1];
    if (cur.speaker === myName && !cur.text.includes('?') && cur.text.length < 30) {
      followChances += 1;
      const substantive =
        next.speaker === themName &&
        (next.text.replace(/\s/g, '').length >= 8 || next.text.includes('?') || LAUGH.test(next.text) || EMOJI.test(next.text));
      if (substantive) followUps += 1;
    }
  }
  const followRate = followChances ? followUps / followChances : 0.5;
  const streaks: number[] = [];
  let streak = 1;
  for (let i = 1; i < msgs.length; i += 1) {
    if (msgs[i].speaker === msgs[i - 1].speaker) streak += 1;
    else {
      if (msgs[i - 1].speaker === themName) streaks.push(streak);
      streak = 1;
    }
  }
  if (msgs.length && msgs[msgs.length - 1].speaker === themName) streaks.push(streak);
  const themStreak = avg(streaks);
  const persistenceScore = clamp(30 + followRate * 55 + Math.min(themStreak, 3) * 5, 20, 95);

  // 5. 감정 표현
  const emotionCount = (m: ChatMessage) => (m.text.match(LAUGH) ?? []).length + (EMOJI.test(m.text) ? 1 : 0);
  const themEmotion = theirs.reduce((a, m) => a + emotionCount(m), 0) / Math.max(themCount, 1);
  const myEmotion = mine.reduce((a, m) => a + emotionCount(m), 0) / Math.max(myCount, 1);
  const emotionScore = clamp(30 + themEmotion * 90 + (themEmotion - myEmotion) * 30, 15, 95);

  // 6. 관심도
  const interestHits = theirs.reduce((a, m) => a + countMatches(m.text, INTEREST_WORDS), 0);
  const interestRate = interestHits / Math.max(themCount, 1);
  const interestScore = clamp(30 + interestRate * 55, 15, 95);

  // 7. 기억력/맥락
  const memoryHits = theirs.reduce((a, m) => a + countMatches(m.text, MEMORY_WORDS), 0);
  const memoryScore = clamp(42 + memoryHits * 9, 20, 95);

  // 8. 만남 제안
  const meetupMessages = theirs.filter((m) => countMatches(m.text, MEETUP_WORDS) > 0);
  const meetupScore = clamp(34 + Math.min(meetupMessages.length, 4) * 15, 20, 95);

  // 9. 대화 변화 (전반 vs 후반)
  const half = Math.floor(msgs.length / 2);
  const first = msgs.slice(0, half);
  const second = msgs.slice(half);
  const rate = (arr: ChatMessage[], fn: (m: ChatMessage) => boolean) => arr.filter(fn).length / Math.max(arr.length, 1);
  const firstThemRate = rate(first, (m) => m.speaker === themName);
  const secondThemRate = rate(second, (m) => m.speaker === themName);
  const changeAvail = msgs.length >= 20 && themCount >= 8;
  // 상대의 관여도(메시지 길이·질문·감정 표현)가 전반과 후반에 어떻게 달라졌는지 비교
  const engagement = (arr: ChatMessage[]) => {
    const their = arr.filter((m) => m.speaker === themName);
    if (!their.length) return 0;
    const len = avg(their.map((m) => m.text.length));
    const q = their.filter((m) => m.text.includes('?')).length / their.length;
    const emo = their.reduce((a, m) => a + emotionCount(m), 0) / their.length;
    return len / 12 + q * 2 + emo * 1.2;
  };
  const changeDelta = engagement(second) - engagement(first);
  const changeScore = changeAvail ? clamp(52 + Math.max(-1.2, Math.min(1.2, changeDelta)) * 26, 18, 88) : 50;

  // 10. 상호성
  const countBalance = Math.min(myCount, themCount) / Math.max(myCount, themCount, 1);
  const lenBalance = Math.min(avg(mine.map((m) => m.text.length)), avg(theirs.map((m) => m.text.length))) /
    Math.max(avg(mine.map((m) => m.text.length)), avg(theirs.map((m) => m.text.length)), 1);
  const questionBalance = Math.min(qThem, qMe) / Math.max(qThem, qMe, 0.001);
  const reciprocityScore = clamp(35 + (countBalance * 0.4 + lenBalance * 0.3 + questionBalance * 0.3) * 55, 20, 95);

  // 근거 문장
  const evidenceFor = (words: string[], note: string): Evidence[] => {
    const found: Evidence[] = [];
    for (const m of theirs) {
      if (countMatches(m.text, words) > 0) {
        found.push({ quote: mask(shortQuote(m.text)), speaker: 'them', note });
        if (found.length >= 2) break;
      }
    }
    return found;
  };

  const metrics: SignalMetric[] = [
    {
      key: 'initiation',
      label: '선톡 비율',
      score: initiationScore,
      weight: 12,
      available: startedSessions.length >= 2,
      value: `${startedSessions.length}번의 대화 중 ${themStarts}번 상대가 먼저`,
      detail:
        initiationRatio >= 0.6
          ? '상대가 먼저 말을 거는 비율이 높아요. 연락을 시작하는 쪽이 항상 나라면 더 분명한 신호가 됩니다.'
          : initiationRatio >= 0.35
            ? '먼저 연락하는 비율이 반반에 가까워요. 이 정도는 친구 사이에서도 흔해서 단독으로 판단하기는 어렵습니다.'
            : '대부분 내가 먼저 연락하고 있어요. 상대의 답장 온도는 좋아도 주도권은 아직 나에게 있습니다.',
      evidence: [],
      tone: initiationRatio >= 0.55 ? 'good' : initiationRatio <= 0.3 ? 'caution' : 'neutral',
    },
    {
      key: 'speed',
      label: '답장 속도',
      score: speedScore,
      weight: 10,
      available: speedAvail,
      value: speedAvail ? `상대 평균 ${Math.round(themAvg)}분 · 나 ${Math.round(myAvg)}분` : '시간 정보 부족',
      detail: speedAvail
        ? themAvg < myAvg
          ? `상대가 나보다 평균 ${Math.max(1, Math.round(myAvg - themAvg))}분 빠르게 답해요. 관심이 있으면 답장이 빨라지는 편이지만, 원래 연락이 빠른 사람도 있어요.`
          : '내 답장이 더 빠른 편이에요. 속도만으로 마음을 판단하지 말고, 늦게라도 내용이 성실한지 함께 보세요.'
        : '시간 정보가 없어 답장 속도는 계산하지 않았어요. 이 항목은 점수에서 제외했습니다.',
      evidence: [],
      tone: speedAvail ? (themAvg <= myAvg ? 'good' : 'caution') : 'neutral',
    },
    {
      key: 'question',
      label: '질문 빈도',
      score: questionScore,
      weight: 12,
      available: themCount >= 8,
      value: `상대 메시지의 ${Math.round(qThem * 100)}%가 질문`,
      detail:
        qThem >= 0.25
          ? '상대가 대화를 이어가려고 질문을 자주 해요. 관심을 확인하려는 가장 자연스러운 행동입니다.'
          : '상대의 질문이 많지 않아요. 답만 하는 대화는 호감이 있어도 표현이 서툰 경우가 많으니 다른 신호와 함께 보세요.',
      evidence: [],
      tone: qThem >= 0.25 ? 'good' : qThem < 0.12 ? 'caution' : 'neutral',
    },
    {
      key: 'persistence',
      label: '대화 지속성',
      score: persistenceScore,
      weight: 12,
      available: followChances >= 4,
      value: `내 짧은 답변 뒤 이어간 비율 ${Math.round(followRate * 100)}%`,
      detail:
        followRate >= 0.6
          ? '내가 짧게 답해도 상대가 대화를 이어가려는 편이에요. 대화를 끊지 않으려는 의지로 읽을 수 있습니다.'
          : '대화를 이어가는 쪽이 주로 나예요. 상대가 답만 하고 마무리하는 패턴인지 살펴보세요.',
      evidence: [],
      tone: followRate >= 0.6 ? 'good' : followRate < 0.35 ? 'caution' : 'neutral',
    },
    {
      key: 'emotion',
      label: '감정 표현',
      score: emotionScore,
      weight: 9,
      available: themCount >= 8,
      value: `상대 메시지당 리액션 ${themEmotion.toFixed(1)}회`,
      detail:
        themEmotion >= 1
          ? '"ㅋㅋㅋ", "ㅎㅎ", 이모티콘 같은 리액션이 많아요. 편안함과 호감이 함께 드러나는 신호입니다.'
          : '상대의 리액션이 담백한 편이에요. 원래 표현이 적은 유형일 수 있으니 MBTI 해석과 함께 보세요.',
      evidence: [],
      tone: themEmotion >= 1 ? 'good' : themEmotion < 0.4 ? 'caution' : 'neutral',
    },
    {
      key: 'interest',
      label: '관심 표현',
      score: interestScore,
      weight: 13,
      available: themCount >= 8,
      value: `상대 메시지당 관심 키워드 ${interestRate.toFixed(1)}개`,
      detail:
        interestRate >= 0.8
          ? '내 하루·기분·취향을 묻는 표현이 자주 나와요. 상대가 나를 알아가려는 신호입니다.'
          : '내 일상에 대한 질문이 적은 편이에요. 대화가 정보 교환에 가깝다면 호감보다는 편한 사이일 수 있습니다.',
      evidence: evidenceFor(INTEREST_WORDS, '내 일상과 기분을 묻는 표현'),
      tone: interestRate >= 0.8 ? 'good' : interestRate < 0.3 ? 'caution' : 'neutral',
    },
    {
      key: 'memory',
      label: '기억·맥락',
      score: memoryScore,
      weight: 7,
      available: themCount >= 8,
      value: `이전 대화를 떠올린 표현 ${memoryHits}회`,
      detail:
        memoryHits >= 3
          ? '이전에 했던 이야기를 기억하고 다시 꺼냈어요. 관심이 없으면 잘 남지 않는 정보입니다.'
          : '이전 대화를 다시 꺼내는 표현은 적어요. 대화가 짧다면 아직 판단하기 이릅니다.',
      evidence: evidenceFor(MEMORY_WORDS, '이전 대화를 기억한 표현'),
      tone: memoryHits >= 3 ? 'good' : memoryHits === 0 ? 'caution' : 'neutral',
    },
    {
      key: 'meetup',
      label: '만남 의지',
      score: meetupScore,
      weight: 13,
      available: themCount >= 8,
      value: `상대의 만남 제안 ${meetupMessages.length}회`,
      detail:
        meetupMessages.length >= 2
          ? '상대가 만남을 구체적으로 제안한 적이 있어요. 온라인 대화를 실제 관계로 옮기려는 가장 분명한 신호입니다.'
          : meetupMessages.length === 1
            ? '만남 제안이 한 번 있었어요. 그 약속이 실제로 실행됐는지가 중요합니다.'
            : '상대의 만남 제안이 아직 없어요. 대화가 길어져도 만남으로 이어지지 않으면 호감의 온도를 판단하기 어렵습니다.',
      evidence: meetupMessages.slice(0, 3).map((m) => ({ quote: mask(shortQuote(m.text)), speaker: 'them', note: '만남을 제안하거나 시간을 확인한 메시지' })),
      tone: meetupMessages.length >= 2 ? 'good' : meetupMessages.length === 0 ? 'caution' : 'neutral',
    },
    {
      key: 'change',
      label: '대화 변화',
      score: changeScore,
      weight: 6,
      available: changeAvail,
      value: changeAvail
        ? changeScore >= 60
          ? '후반에 상대의 관여도가 높아짐'
          : changeScore <= 44
            ? '후반에 상대의 관여도가 낮아짐'
            : '전반과 후반의 관여도가 비슷함'
        : '메시지가 적어 비교 보류',
      detail: changeAvail
        ? changeDelta > 0.1
          ? '대화 후반에 상대의 질문과 메시지 비중이 늘었어요. 관계가 가까워지는 방향의 변화입니다.'
          : changeDelta < -0.12
            ? '후반에 상대의 반응이 줄었어요. 초반의 온도와 비교해보면 흐름을 읽을 수 있습니다.'
            : '전반과 후반의 온도 차이가 크지 않아요. 꾸준한 편입니다.'
        : '비교할 만큼 메시지가 충분하지 않아 이 항목은 제외했어요.',
      evidence: [],
      tone: changeAvail ? (changeDelta > 0.15 ? 'good' : changeDelta < -0.12 ? 'caution' : 'neutral') : 'neutral',
    },
    {
      key: 'reciprocity',
      label: '상호성',
      score: reciprocityScore,
      weight: 6,
      available: myCount >= 8 && themCount >= 8,
      value: `메시지 나 ${myCount} : 상대 ${themCount}`,
      detail:
        countBalance >= 0.7
          ? '메시지 수와 길이가 크게 치우치지 않아요. 서로 비슷한 만큼 관심을 쓰고 있다는 뜻입니다.'
          : myCount > themCount
            ? '내가 보내는 양이 더 많아요. 상대가 부담을 느끼지 않도록 텀을 조절해 보세요.'
            : '상대가 먼저 보내는 양이 더 많아요. 답이 짧아도 자주 연락한다면 관심의 표현일 수 있습니다.',
      evidence: [],
      tone: countBalance >= 0.7 ? 'good' : myCount > themCount ? 'caution' : 'neutral',
    },
  ];

  const available = metrics.filter((m) => m.available);
  const totalWeight = available.reduce((a, m) => a + m.weight, 0) || 1;
  const score = Math.round(available.reduce((a, m) => a + m.score * m.weight, 0) / totalWeight);

  // 신뢰도
  let confidence = 20;
  if (msgs.length >= 15) confidence = 34;
  if (msgs.length >= 30) confidence = 50;
  if (msgs.length >= 60) confidence = 62;
  if (msgs.length >= 120) confidence = 74;
  if (msgs.length >= 300) confidence = 85;
  confidence += Math.min(8, days * 1.2);
  if (!timeAvail) confidence -= 8;
  if (Math.min(myCount, themCount) < 5) confidence -= 10;
  if (initiationRatio === 0 && startedSessions.length === 1) confidence -= 5;
  confidence = clamp(confidence, 5, 95);
  const confidenceLabel = confidence >= 75 ? '높음' : confidence >= 55 ? '보통' : confidence >= 35 ? '낮음' : '매우 낮음';

  // 긍정/주의 신호
  const positives: Evidence[] = [];
  for (const metric of available.filter((m) => m.score >= 68)) {
    if (metric.evidence.length) {
      positives.push(...metric.evidence.slice(0, 1));
    } else {
      positives.push({ quote: '', speaker: 'them', note: `${metric.label}: ${metric.value}` });
    }
    if (positives.length >= 3) break;
  }
  if (positives.length < 2) {
    for (const metric of available.filter((m) => m.score >= 58 && m.evidence.length)) {
      positives.push(metric.evidence[0]);
      if (positives.length >= 2) break;
    }
  }

  const cautions: Evidence[] = [];
  for (const metric of available.filter((m) => m.score <= 45)) {
    cautions.push({ quote: '', speaker: 'them', note: `${metric.label}: ${metric.detail.split('.')[0]}.` });
    if (cautions.length >= 2) break;
  }
  if (msgs.length < 40) {
    cautions.push({ quote: '', speaker: 'them', note: '대화량이 적어 신뢰도가 낮아요. 최근 대화를 더 넣으면 판단이 달라질 수 있습니다.' });
  }
  if (!timeAvail) {
    cautions.push({ quote: '', speaker: 'them', note: '시간 정보가 없어 선톡·답장 속도를 반영하지 못했어요.' });
  }

  const summary =
    score >= 75
      ? '대화에서 상대의 관심을 보여주는 신호가 여러 개 발견됐어요. 특히 대화를 이어가려는 태도와 내 쪽으로 향하는 질문이 눈에 띕니다.'
      : score >= 60
        ? '호감으로 읽을 수 있는 신호가 있지만, 친절함과 구분하기 어려운 지점도 있어요. 만남 제안과 지속성을 함께 보세요.'
        : score >= 45
          ? '신호가 엇갈려요. 대화는 편하지만 상대가 먼저 움직이는 부분이 적습니다. 결론을 서두르기보다 한두 번 더 확인해 보세요.'
          : '현재 대화에서는 호감 신호가 약하게 나타나요. 다만 대화량이 적다면 아직 판단하기 이릅니다.';

  return {
    myName,
    themName,
    messageCount: msgs.length,
    myCount,
    themCount,
    days,
    score,
    confidence,
    confidenceLabel,
    metrics,
    positives,
    cautions,
    summary,
  };
}

/** 원문에서 이름만 지운 안전한 미리보기 */
export function maskedPreview(raw: string, names: string[], max = 240): string {
  let out = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (const name of names) {
    if (name.length >= 2) out = out.split(name).join(`${name[0]}○○`);
  }
  const lines = out.split('\n').filter(Boolean).slice(0, 8);
  const joined = lines.join('\n');
  return joined.length > max ? `${joined.slice(0, max)}…` : joined;
}

export function detectSpeakers(raw: string): { name: string; count: number }[] {
  return parseChat(raw).speakers;
}

// ---------------------------------------------------------------------------
// 성향 카드에 넣을 '실제 발화' 뽑기
// 왜 그 말이 호감 신호인지까지 한 줄로 붙인다.
// ---------------------------------------------------------------------------

export interface QuoteSignal {
  quote: string;
  tag: string;
  why: string;
}

const PLAYFUL = /(심심|놀아|놀자|같이 놀|놀아줘)/;
const BORED = /(재밌는 거|할 거 없|뭐 하고 놀|뭐 할까|심심하지 않아)/;
const MISSING = /(보고 ?싶|보고싶|생각났|생각나|그리워|보고싶다)/;
const COMPLIMENT = /(예쁘|이쁘|귀엽|멋있|잘한다|대단|좋은데|좋아 보|센스)/;
const DAILY = /(뭐 ?해|뭐하|밥은|밥 먹|잤어|자니|일어났|퇴근|집 갔)/;
const TIME_LATE = /(자니|잘 자|잠들|새벽|밤에)/;

interface QuoteRule {
  tag: string;
  test: (text: string, at: number | null) => boolean;
  weight: number;
  why: string;
}

const QUOTE_RULES: QuoteRule[] = [
  {
    tag: '놀아달라는 말',
    test: (t) => PLAYFUL.test(t),
    weight: 12,
    why: '"심심하다, 놀아줘"는 아무에게나 하는 말이 아니에요. 시간이 비면 제일 먼저 떠오르는 사람이 나라는 뜻이거든요.',
  },
  {
    tag: '같이 놀자는 말',
    test: (t) => BORED.test(t),
    weight: 7,
    why: '같이 뭐 하자는 말은 그 시간을 나에게 쓰겠다는 뜻이에요. 관심이 없으면 굳이 제안하지 않아요.',
  },
  {
    tag: '만남 제안',
    test: (t) => countMatches(t, MEETUP_WORDS) > 0,
    weight: 11,
    why: '대화를 실제 약속으로 옮기려는 말이에요. 관심이 없으면 시간까지 확인하지 않아요.',
  },
  {
    tag: '보고 싶다는 말',
    test: (t) => MISSING.test(t),
    weight: 11,
    why: '보고 싶다는 말은 관계가 편해진 사람에게만 나와요. 이 사람 기준에서는 꽤 솔직한 표현이에요.',
  },
  {
    tag: '기억하고 꺼낸 말',
    test: (t) => countMatches(t, MEMORY_WORDS) > 0,
    weight: 9,
    why: '지난 이야기를 기억해서 다시 꺼냈다는 건, 내 말을 그만큼 곱씹었다는 뜻이에요.',
  },
  {
    tag: '늦은 밤 연락',
    test: (t, at) => {
      if (at === null) return TIME_LATE.test(t);
      const h = new Date(at).getHours();
      return h >= 22 || h <= 2;
    },
    weight: 8,
    why: '늦은 시간에 굳이 연락한 건, 잠들기 전 마지막으로 떠오른 사람이 나라는 뜻이에요.',
  },
  {
    tag: '칭찬',
    test: (t) => COMPLIMENT.test(t),
    weight: 7,
    why: '칭찬은 상대를 보고 있다는 증거예요. 특히 외모나 센스처럼 굳이 말하지 않아도 되는 걸 짚었다면 더 분명해요.',
  },
  {
    tag: '일상 물음',
    test: (t) => DAILY.test(t),
    weight: 6,
    why: '"뭐 해, 밥은 먹었어" 같은 말은 관심이 없으면 잘 안 물어요. 내 하루가 궁금하다는 뜻이에요.',
  },
  {
    tag: '질문',
    test: (t) => t.includes('?') && t.replace(/\s/g, '').length >= 6,
    weight: 5,
    why: '질문은 상대에게 관심을 쓰고 있다는 가장 자연스러운 증거예요.',
  },
];

/** 상대의 메시지 중 성향 카드에 넣을 만한 발화를 고른다. */
export function extractSignalQuotes(
  parsed: ParsedChat,
  myName: string,
  options: { maskNames?: boolean } = {},
  limit = 3,
): QuoteSignal[] {
  const themName = parsed.speakers.find((s) => s.name !== myName)?.name ?? parsed.speakers[1]?.name ?? '';
  const theirs = parsed.messages.filter((m) => m.speaker === themName && m.text && m.text.length < 400);
  if (!theirs.length) return [];

  const mask = (text: string) => {
    if (!options.maskNames) return text;
    let out = text;
    for (const s of parsed.speakers) {
      if (s.name.length >= 2) out = out.split(s.name).join(`${s.name[0]}○○`);
    }
    return out;
  };

  const scored: { quote: string; tag: string; why: string; weight: number; order: number }[] = [];
  theirs.forEach((m, index) => {
    const firstLine = m.text.split('\n')[0].trim();
    if (!firstLine) return;
    for (const rule of QUOTE_RULES) {
      if (!rule.test(m.text, m.at)) continue;
      // 뒤쪽 대화일수록 관계가 가까워진 말이라 조금 더 높게 본다.
      const recency = (index / Math.max(theirs.length - 1, 1)) * 2;
      const lengthBonus = firstLine.length <= 32 ? 1 : 0;
      scored.push({
        quote: mask(shortQuote(firstLine, 42)),
        tag: rule.tag,
        why: rule.why,
        weight: rule.weight + recency + lengthBonus,
        order: scored.length,
      });
      break;
    }
  });

  scored.sort((a, b) => b.weight - a.weight || b.order - a.order);
  const picked: QuoteSignal[] = [];
  const usedTags = new Set<string>();
  for (const item of scored) {
    if (picked.length >= limit) break;
    if (usedTags.has(item.tag)) continue;
    if (picked.some((p) => p.quote === item.quote)) continue;
    usedTags.add(item.tag);
    picked.push({ quote: item.quote, tag: item.tag, why: item.why });
  }
  // 태그가 겹쳐 개수가 모자라면 남은 후보로 채운다.
  for (const item of scored) {
    if (picked.length >= limit) break;
    if (picked.some((p) => p.quote === item.quote)) continue;
    picked.push({ quote: item.quote, tag: item.tag, why: item.why });
  }
  return picked;
}
