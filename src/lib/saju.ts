/**
 * 결정론적 사주(四柱) 계산 모듈.
 * - 양력/음력 변환: 한국천문연구원(KARI) 기준 음양력 변환 라이브러리 사용
 * - 년주: 입춘(태양 황경 315°) 시각 기준
 * - 월주: 24절기 중 12절(節) 경계 = 태양 황경 15° 간격
 * - 일주: 1900-01-01(갑술일) 기준 60갑자 오프셋
 * - 시주: 일간 기준 시간(時) 천간, 출생지 경도 보정(태양시 근사)
 * AI 추측 없이 항상 같은 입력에 같은 결과를 돌려준다.
 */
import KoreanLunarCalendar from 'korean-lunar-calendar';

export const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'] as const;
export const STEMS_HANJA = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'] as const;
export const BRANCHES_HANJA = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

export type Element = '목' | '화' | '토' | '금' | '수';
export type YinYang = '양' | '음';

const STEM_ELEMENT: Element[] = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];
const BRANCH_ELEMENT: Element[] = ['수', '토', '목', '목', '토', '화', '화', '토', '금', '금', '토', '수'];

const ELEMENT_ORDER: Element[] = ['목', '화', '토', '금', '수'];
const ELEMENT_HANJA: Record<Element, string> = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };

/** 지장간(본기 우선, 나머지 중기·여기) */
const HIDDEN_STEMS: Record<number, number[]> = {
  0: [9], // 자: 계
  1: [5, 9, 7], // 축: 기 계 신
  2: [0, 2, 4], // 인: 갑 병 무
  3: [1], // 묘: 을
  4: [4, 1, 9], // 진: 무 을 계
  5: [2, 6, 4], // 사: 병 경 무
  6: [3, 5], // 오: 정 기
  7: [5, 3, 1], // 미: 기 정 을
  8: [6, 8, 4], // 신: 경 임 무
  9: [7], // 유: 신
  10: [4, 7, 3], // 술: 무 신 정
  11: [8, 0], // 해: 임 갑
};

const STAGE_NAMES = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'] as const;
const STAGE_START: Record<number, { at: number; forward: boolean }> = {
  0: { at: 11, forward: true }, // 갑: 해
  1: { at: 6, forward: false }, // 을: 오
  2: { at: 2, forward: true }, // 병: 인
  3: { at: 9, forward: false }, // 정: 유
  4: { at: 2, forward: true }, // 무: 인
  5: { at: 9, forward: false }, // 기: 유
  6: { at: 5, forward: true }, // 경: 사
  7: { at: 0, forward: false }, // 신: 자
  8: { at: 8, forward: true }, // 임: 신
  9: { at: 3, forward: false }, // 계: 묘
};

/** 일간 기준 십성 */
export type TenGod = '비견' | '겁재' | '식신' | '상관' | '편재' | '정재' | '편관' | '정관' | '편인' | '정인';

const PRODUCES: Record<Element, Element> = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
const CONTROLS: Record<Element, Element> = { 목: '토', 화: '금', 토: '수', 금: '목', 수: '화' };

export function tenGod(dayStem: number, targetStem: number): TenGod {
  const me = STEM_ELEMENT[dayStem];
  const other = STEM_ELEMENT[targetStem];
  const samePolarity = dayStem % 2 === targetStem % 2;
  if (me === other) return samePolarity ? '비견' : '겁재';
  if (PRODUCES[me] === other) return samePolarity ? '식신' : '상관';
  if (PRODUCES[other] === me) return samePolarity ? '편인' : '정인';
  if (CONTROLS[me] === other) return samePolarity ? '편재' : '정재';
  return samePolarity ? '편관' : '정관';
}

/** 신살: 년지/일지 삼합 기준 */
const SAMHAP_GROUP: Record<number, number> = {
  2: 0, 6: 0, 10: 0, // 인오술
  8: 1, 0: 1, 4: 1, // 신자진
  5: 2, 9: 2, 1: 2, // 사유
  11: 3, 3: 3, 7: 3, // 해묘미
};
const SAMHAP_SINSAL = [
  { dohwa: 3, yeokma: 8, hwagae: 10 },
  { dohwa: 9, yeokma: 2, hwagae: 4 },
  { dohwa: 6, yeokma: 11, hwagae: 1 },
  { dohwa: 0, yeokma: 5, hwagae: 7 },
];
/** 홍염살: 일간 기준 */
const HONGYEOM = [6, 6, 2, 7, 4, 4, 10, 9, 0, 8];

export type PillarKey = 'year' | 'month' | 'day' | 'hour';

export interface Pillar {
  key: PillarKey;
  label: string;
  stem: number;
  branch: number;
  stemName: string;
  branchName: string;
  hanja: string;
  /** 60갑자 인덱스 (갑자 = 0) */
  index: number;
  stemElement: Element;
  branchElement: Element;
  yinYang: YinYang;
}

export interface SinsalHit {
  name: string;
  where: string;
  note: string;
}

export interface SajuChart {
  input: BirthInput;
  solar: { year: number; month: number; day: number };
  lunar: { year: number; month: number; day: number; intercalation: boolean } | null;
  hourKnown: boolean;
  adjusted: { hour: number; minute: number; note: string };
  pillars: Pillar[];
  dayMaster: { stem: number; name: string; hanja: string; element: Element; yinYang: YinYang };
  elements: Record<Element, number>;
  elementsHanja: Record<Element, string>;
  tenGods: { pillar: string; stem: string; god: TenGod }[];
  hiddenGods: { pillar: string; branch: string; gods: { stem: string; god: TenGod }[] }[];
  stages: { pillar: string; branch: string; stage: string }[];
  sinsal: SinsalHit[];
  dayPillarName: string;
  dayPillarSlug: string;
  summary: string;
}

export interface BirthInput {
  nickname: string;
  calendar: 'solar' | 'lunar';
  year: number;
  month: number;
  day: number;
  intercalation?: boolean;
  hour: number | null;
  minute: number;
  region: string;
}

export interface RegionInfo {
  name: string;
  longitude: number;
}

/** 출생지역 경도(대략값). 시주 보정에만 사용한다. */
export const REGIONS: RegionInfo[] = [
  { name: '서울', longitude: 126.98 },
  { name: '경기·인천', longitude: 127.0 },
  { name: '부산', longitude: 129.04 },
  { name: '대구', longitude: 128.6 },
  { name: '광주', longitude: 126.85 },
  { name: '대전', longitude: 127.38 },
  { name: '울산', longitude: 129.31 },
  { name: '세종', longitude: 127.29 },
  { name: '강원', longitude: 127.73 },
  { name: '충북', longitude: 127.49 },
  { name: '충남', longitude: 126.66 },
  { name: '전북', longitude: 127.15 },
  { name: '전남', longitude: 126.95 },
  { name: '경북', longitude: 128.73 },
  { name: '경남', longitude: 128.68 },
  { name: '제주', longitude: 126.53 },
  { name: '해외·모름', longitude: 135 },
];

// ---------------------------------------------------------------------------
// 천문 계산 (Meeus 저정밀 태양 황경)
// ---------------------------------------------------------------------------

export function julianDay(ms: number): number {
  return ms / 86400000 + 2440587.5;
}

function normalize(deg: number): number {
  const d = deg % 360;
  return d < 0 ? d + 360 : d;
}

/** 태양의 겉보기 황경(도) */
export function sunLongitude(jd: number): number {
  const t = (jd - 2451545.0) / 36525;
  const l0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
  const m = 357.52911 + 35999.05029 * t - 0.0001537 * t * t;
  const mRad = (m * Math.PI) / 180;
  const c =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(mRad) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * mRad) +
    0.000289 * Math.sin(3 * mRad);
  const trueLong = l0 + c;
  const omega = 125.04 - 1934.136 * t;
  const apparent = trueLong - 0.00569 - 0.00478 * Math.sin((omega * Math.PI) / 180);
  return normalize(apparent);
}

/** targetLongitude(도)가 되는 순간(UTC ms)을 해당 연도 근처에서 찾는다. */
export function solarTermTime(year: number, targetLongitude: number): number {
  // 대략적인 시작점: 1월 1일(황경 약 280°)에서 목표까지의 각도 차이만큼 이동
  let ms = Date.UTC(year, 0, 1, 0, 0, 0);
  for (let i = 0; i < 8; i += 1) {
    const lon = sunLongitude(julianDay(ms));
    let diff = targetLongitude - lon;
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    ms += (diff / 360) * 365.2422 * 86400000;
  }
  return ms;
}

/** 입춘(315°) 시각 */
function inchunTime(year: number): number {
  return solarTermTime(year, 315);
}

// ---------------------------------------------------------------------------
// 기둥 계산
// ---------------------------------------------------------------------------

function pillar(key: PillarKey, index: number): Pillar {
  const stem = index % 10;
  const branch = index % 12;
  return {
    key,
    label: { year: '년주', month: '월주', day: '일주', hour: '시주' }[key],
    stem,
    branch,
    stemName: STEMS[stem],
    branchName: BRANCHES[branch],
    hanja: `${STEMS_HANJA[stem]}${BRANCHES_HANJA[branch]}`,
    index,
    stemElement: STEM_ELEMENT[stem],
    branchElement: BRANCH_ELEMENT[branch],
    yinYang: stem % 2 === 0 ? '양' : '음',
  };
}

const KST_OFFSET = 9 * 60 * 60 * 1000;

function daysBetween1900(y: number, m: number, d: number): number {
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1900, 0, 1)) / 86400000);
}

/** 1900-01-01 = 갑술(甲戌)일 기준 60갑자 */
export function dayPillarIndex(y: number, m: number, d: number): number {
  const days = daysBetween1900(y, m, d);
  return ((days + 10) % 60 + 60) % 60;
}

export function iljuName(index: number): string {
  const i = ((index % 60) + 60) % 60;
  return `${STEMS[i % 10]}${BRANCHES[i % 12]}`;
}

export const ILJU_SLUGS: string[] = [
  'gapja', 'eulchuk', 'byeongin', 'jeongmyo', 'mujin', 'gisa', 'gyeongo', 'sinmi', 'imsin', 'gyeyu',
  'gabsul', 'eulhae', 'byeongja', 'jeongchuk', 'muin', 'gimyo', 'gyeongjin', 'sinsa', 'imo', 'gyemi',
  'gabsin', 'eulyu', 'byeongsul', 'jeonghae', 'muja', 'gichuk', 'gyeongin', 'sinmyo', 'imjin', 'gyesa',
  'gabo', 'eulmi', 'byeongsin', 'jeongyu', 'musul', 'gihae', 'gyeongja', 'sinchuk', 'imin', 'gyemyo',
  'gabjin', 'eulsa', 'byeongo', 'jeongmi', 'musin', 'giyu', 'gyeongsul', 'sinhae', 'imja', 'gyechuk',
  'gabin', 'eulmyo', 'byeongjin', 'jeongsa', 'muo', 'gimi', 'gyeongsin', 'sinyu', 'imsul', 'gyehae',
];

export function iljuSlug(index: number): string {
  return ILJU_SLUGS[((index % 60) + 60) % 60];
}

export function iljuIndexFromSlug(slug: string): number {
  const i = ILJU_SLUGS.indexOf(slug);
  return i;
}

// ---------------------------------------------------------------------------
// 메인: 사주 차트
// ---------------------------------------------------------------------------

export class SajuError extends Error {}

export function buildSaju(input: BirthInput): SajuChart {
  if (!input.year || !input.month || !input.day) {
    throw new SajuError('생년월일을 모두 입력해 주세요.');
  }

  let solar = { year: input.year, month: input.month, day: input.day };
  let lunar: SajuChart['lunar'] = null;

  const calendar = new KoreanLunarCalendar();
  if (input.calendar === 'lunar') {
    const ok = calendar.setLunarDate(input.year, input.month, input.day, Boolean(input.intercalation));
    if (!ok) {
      throw new SajuError('음력 날짜를 변환하지 못했어요. 양력으로 바꿔 입력해 주세요.');
    }
    const s = calendar.getSolarCalendar();
    solar = { year: s.year, month: s.month, day: s.day };
    lunar = { year: input.year, month: input.month, day: input.day, intercalation: Boolean(input.intercalation) };
  } else {
    const ok = calendar.setSolarDate(input.year, input.month, input.day);
    if (!ok) {
      throw new SajuError('지원하지 않는 날짜예요. 1900년 이후 날짜로 입력해 주세요.');
    }
    const l = calendar.getLunarCalendar();
    lunar = { year: l.year, month: l.month, day: l.day, intercalation: Boolean(l.intercalation) };
  }

  const hourKnown = input.hour !== null && input.hour !== undefined;
  const region = REGIONS.find((r) => r.name === input.region) ?? REGIONS.find((r) => r.name === '서울')!;

  let adjMinutes = ((input.hour ?? 12) * 60 + (input.minute || 0)) + Math.round((region.longitude - 135) * 4);
  let solarDayShift = 0;
  if (adjMinutes < 0) {
    adjMinutes += 24 * 60;
    solarDayShift = -1;
  } else if (adjMinutes >= 24 * 60) {
    adjMinutes -= 24 * 60;
    solarDayShift = 1;
  }
  const adjHour = Math.floor(adjMinutes / 60);
  const adjMinute = adjMinutes % 60;

  const dayBase = new Date(Date.UTC(solar.year, solar.month - 1, solar.day + solarDayShift));
  const adjSolar = {
    year: dayBase.getUTCFullYear(),
    month: dayBase.getUTCMonth() + 1,
    day: dayBase.getUTCDate(),
  };

  // 년주: 입춘 기준
  const birthLocalMs = Date.UTC(adjSolar.year, adjSolar.month - 1, adjSolar.day, adjHour, adjMinute) - KST_OFFSET;
  const inchun = inchunTime(adjSolar.year);
  const sajuYear = birthLocalMs < inchun ? adjSolar.year - 1 : adjSolar.year;
  const yearIndex = ((sajuYear - 4) % 60 + 60) % 60;

  // 월주: 태양 황경 315° 기준 30° 구간 = 인월부터
  const lon = sunLongitude(julianDay(birthLocalMs));
  const monthIndexFromIn = Math.floor(normalize(lon - 315) / 30) % 12; // 0 = 인월
  const monthBranch = (2 + monthIndexFromIn) % 12; // 인 = 2
  const yearStem = yearIndex % 10;
  const monthStem = (yearStem * 2 + 2 + monthIndexFromIn) % 10;
  const monthIndex = ((6 * monthStem - 5 * monthBranch) % 60 + 60) % 60;
  // 위 식은 60갑자 인덱스 복원(천간/지지 조합). 검증: 인덱스 % 10 == monthStem, % 12 == monthBranch

  // 일주: 23시 이후는 다음 날로(조자시)
  let dayDate = new Date(Date.UTC(adjSolar.year, adjSolar.month - 1, adjSolar.day));
  if (hourKnown && adjHour >= 23) {
    dayDate = new Date(dayDate.getTime() + 86400000);
  }
  const dayIndex = dayPillarIndex(dayDate.getUTCFullYear(), dayDate.getUTCMonth() + 1, dayDate.getUTCDate());
  const dayStem = dayIndex % 10;
  const dayBranch = dayIndex % 12;

  // 시주
  let hourPillar: Pillar | null = null;
  if (hourKnown) {
    const hourBranch = Math.floor(((adjHour + 1) % 24) / 2) % 12;
    const hourStem = (dayStem * 2 + hourBranch) % 10;
    const hourIndex = ((6 * hourStem - 5 * hourBranch) % 60 + 60) % 60;
    hourPillar = pillar('hour', hourIndex);
  }

  const pillars: Pillar[] = [
    pillar('year', yearIndex),
    pillar('month', monthIndex),
    pillar('day', dayIndex),
    ...(hourPillar ? [hourPillar] : []),
  ];

  const elements: Record<Element, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  for (const p of pillars) {
    elements[p.stemElement] += 1;
    elements[p.branchElement] += 1;
  }

  const tenGods = pillars
    .filter((p) => p.key !== 'day')
    .map((p) => ({ pillar: p.label, stem: p.stemName, god: tenGod(dayStem, p.stem) }));

  const hiddenGods = pillars.map((p) => ({
    pillar: p.label,
    branch: p.branchName,
    gods: HIDDEN_STEMS[p.branch].map((s) => ({ stem: STEMS[s], god: tenGod(dayStem, s) })),
  }));

  const stages = pillars.map((p) => {
    const start = STAGE_START[dayStem];
    const offset = start.forward ? (p.branch - start.at + 12) % 12 : (start.at - p.branch + 12) % 12;
    return { pillar: p.label, branch: p.branchName, stage: STAGE_NAMES[offset] };
  });

  // 신살
  const sinsal: SinsalHit[] = [];
  const branchesInChart = pillars.map((p) => ({ branch: p.branch, label: p.label }));
  const samhapBase = [pillars[0].branch, pillars[2].branch];
  for (const base of samhapBase) {
    const group = SAMHAP_GROUP[base];
    if (group === undefined) continue;
    const rule = SAMHAP_SINSAL[group];
    const where = base === pillars[0].branch ? '년지' : '일지';
    for (const [name, value] of [
      ['도화', rule.dohwa],
      ['역마', rule.yeokma],
      ['화개', rule.hwagae],
    ] as const) {
      const hit = branchesInChart.find((b) => b.branch === value && b.label !== where);
      if (hit && !sinsal.some((s) => s.name === `${name}살`)) {
        sinsal.push({
          name: `${name}살`,
          where: `${where} 기준 ${hit.label}`,
          note:
            name === '도화'
              ? '사람을 끄는 매력과 인기가 있는 자리로 봅니다. 연애에서 먼저 다가오는 사람이 생기기 쉬운 구성이에요.'
              : name === '역마'
                ? '이동과 변화의 기운. 관계에서도 새로운 자리·여행·만남으로 흐름이 열리는 편이에요.'
                : '내면을 깊게 파고드는 기운. 표현은 느려도 한 사람에게 오래 마음을 두는 편이에요.',
        });
      }
    }
  }
  const hongyeomBranch = HONGYEOM[dayStem];
  if (branchesInChart.some((b) => b.branch === hongyeomBranch)) {
    sinsal.push({
      name: '홍염살',
      where: `일간 ${STEMS[dayStem]} 기준`,
      note: '호감을 표현하는 방식이 자연스럽고 다정하게 비치는 자리. 상대가 먼저 "썸인가?" 싶어 하는 분위기를 만듭니다.',
    });
  }

  const dayPillar = pillars[2];
  const strong = (Object.entries(elements) as [Element, number][]).sort((a, b) => b[1] - a[1]);
  const summary = `${STEMS[dayStem]}${ELEMENT_HANJA[STEM_ELEMENT[dayStem]]} 일간, ${dayPillar.branchName}${ELEMENT_HANJA[dayPillar.branchElement]} 일지의 ${dayPillar.stemName}${dayPillar.branchName}일주. ${strong[0][0]}(${strong[0][1]})이 가장 강하고 ${strong[4][0]}(${strong[4][1]})이 가장 약한 구성이에요.`;

  return {
    input,
    solar,
    lunar,
    hourKnown,
    adjusted: {
      hour: adjHour,
      minute: adjMinute,
      note: `${region.name} 기준 경도 보정 ${Math.round((region.longitude - 135) * 4)}분 적용(태양시 근사)`,
    },
    pillars,
    dayMaster: {
      stem: dayStem,
      name: STEMS[dayStem],
      hanja: STEMS_HANJA[dayStem],
      element: STEM_ELEMENT[dayStem],
      yinYang: dayStem % 2 === 0 ? '양' : '음',
    },
    elements,
    elementsHanja: ELEMENT_HANJA,
    tenGods,
    hiddenGods,
    stages,
    sinsal,
    dayPillarName: iljuName(dayIndex),
    dayPillarSlug: iljuSlug(dayIndex),
    summary,
  };
}

// ---------------------------------------------------------------------------
// 궁합
// ---------------------------------------------------------------------------

const YUKHAP: [number, number][] = [
  [0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7],
];
const CHUNG: [number, number][] = [
  [0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11],
];
const PA: [number, number][] = [
  [0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10],
];
const HAE: [number, number][] = [
  [0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10],
];
const WONJIN: [number, number][] = [
  [0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10],
];
const HYEONG_GROUPS: number[][] = [
  [2, 5, 8], // 인사신
  [1, 10, 7], // 축술미
  [0, 3], // 자묘
];
const SAMHAP: [number, number, number][] = [
  [2, 6, 10], [8, 0, 4], [5, 9, 1], [11, 3, 7],
];
const STEM_HAP: [number, number][] = [
  [0, 5], [1, 6], [2, 7], [3, 8], [4, 9],
];

function hasPair(list: [number, number][], a: number, b: number): boolean {
  return list.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

function branchRelation(a: number, b: number): string | null {
  if (a === b) return '같은 자리';
  if (hasPair(YUKHAP, a, b)) return '육합';
  if (hasPair(CHUNG, a, b)) return '충';
  if (hasPair(PA, a, b)) return '파';
  if (hasPair(HAE, a, b)) return '해';
  if (hasPair(WONJIN, a, b)) return '원진';
  if (HYEONG_GROUPS.some((g) => g.includes(a) && g.includes(b))) return '형';
  if (SAMHAP.some((g) => g.includes(a) && g.includes(b))) return '삼합';
  return null;
}

export interface CompatItem {
  title: string;
  detail: string;
  tone: 'good' | 'caution' | 'neutral';
}

export interface CompatResult {
  score: number;
  label: string;
  items: CompatItem[];
  summary: string;
  dayRelation: string;
  elementFit: string;
}

const RELATION_SCORE: Record<string, number> = {
  육합: 12,
  삼합: 10,
  '같은 자리': 4,
  형: -5,
  파: -7,
  해: -4,
  원진: -7,
  충: -11,
};

export function sajuCompatibility(a: SajuChart, b: SajuChart): CompatResult {
  let score = 55;
  const items: CompatItem[] = [];
  const aDay = a.pillars[2];
  const bDay = b.pillars[2];
  const dayRelation = branchRelation(aDay.branch, bDay.branch) ?? '무관';
  score += RELATION_SCORE[dayRelation] ?? 0;

  if (dayRelation === '육합' || dayRelation === '삼합') {
    items.push({
      title: `배우자궁 ${aDay.branchName}·${bDay.branchName} — ${dayRelation}`,
      detail: `두 사람의 일지가 ${dayRelation}으로 묶입니다. 함께 있을 때 리듬이 맞고, 대화가 끊겨도 다시 이어지는 힘이 있는 조합이에요.`,
      tone: 'good',
    });
  } else if (dayRelation === '충') {
    items.push({
      title: `배우자궁 ${aDay.branchName}·${bDay.branchName} — 충(沖)`,
      detail: '일지가 정면으로 부딪히는 자리예요. 끌림은 강하지만 생활 리듬·표현 방식이 달라 오해가 생기기 쉬워요. 속도를 조절하면 오히려 자극이 됩니다.',
      tone: 'caution',
    });
  } else if (dayRelation === '형' || dayRelation === '파' || dayRelation === '해' || dayRelation === '원진') {
    items.push({
      title: `배우자궁 ${aDay.branchName}·${bDay.branchName} — ${dayRelation}`,
      detail: `${dayRelation}의 기운은 서로를 밀어내기보다 긴장을 만드는 자리예요. 말을 줄이고 행동으로 확인하는 편이 안전합니다.`,
      tone: 'caution',
    });
  } else {
    items.push({
      title: `배우자궁 ${aDay.branchName}·${bDay.branchName} — ${dayRelation === '무관' ? '무난한 조합' : dayRelation}`,
      detail: '특별히 부딪히지도, 강하게 묶이지도 않는 자리예요. 관계의 온도는 사주보다 실제 대화와 행동이 더 크게 좌우합니다.',
      tone: 'neutral',
    });
  }

  // 일간 관계
  const aStemEl = a.dayMaster.element;
  const bStemEl = b.dayMaster.element;
  let elementFit = '무난';
  if (hasPair(STEM_HAP, a.dayMaster.stem, b.dayMaster.stem)) {
    score += 9;
    elementFit = '천간합';
    items.push({
      title: `일간 ${a.dayMaster.name}·${b.dayMaster.name} — 천간합`,
      detail: '두 사람의 중심 기운이 자연스럽게 끌리는 합이에요. 처음 만났을 때 이유 없이 편했던 감각이 여기에 해당할 수 있어요.',
      tone: 'good',
    });
  } else if (PRODUCES[aStemEl] === bStemEl) {
    score += 6;
    elementFit = '상생';
    items.push({
      title: `일간 ${aStemEl} → ${bStemEl} 상생`,
      detail: `${a.dayMaster.name}의 기운이 ${b.dayMaster.name}을 북돋는 흐름이에요. 내가 먼저 챙길수록 상대가 편안해하는 구조입니다.`,
      tone: 'good',
    });
  } else if (PRODUCES[bStemEl] === aStemEl) {
    score += 6;
    elementFit = '상생(역방향)';
    items.push({
      title: `일간 ${bStemEl} → ${aStemEl} 상생`,
      detail: `${b.dayMaster.name}의 기운이 나를 채워 주는 흐름이에요. 상대가 먼저 다가올 때 관계가 자연스럽게 풀립니다.`,
      tone: 'good',
    });
  } else if (CONTROLS[aStemEl] === bStemEl || CONTROLS[bStemEl] === aStemEl) {
    score -= 3;
    elementFit = '상극';
    items.push({
      title: `일간 ${aStemEl}·${bStemEl} 상극`,
      detail: '서로의 방식을 제어하려는 기운이 있어요. 조언보다 질문이, 지적보다 인정이 관계를 오래 유지합니다.',
      tone: 'caution',
    });
  } else {
    items.push({
      title: `일간 ${aStemEl}·${bStemEl} 같은 기운`,
      detail: '비슷한 결이라 편하지만, 둘 다 같은 방식으로 표현해서 서운함이 쌓일 수 있어요. 한쪽이 먼저 말로 꺼내는 연습이 필요합니다.',
      tone: 'neutral',
    });
  }

  // 나머지 지지 관계
  const otherPairs: string[] = [];
  const aBranches = a.pillars.filter((p) => p.key !== 'day');
  const bBranches = b.pillars.filter((p) => p.key !== 'day');
  for (const pa of aBranches) {
    for (const pb of bBranches) {
      const rel = branchRelation(pa.branch, pb.branch);
      if (rel && rel !== '같은 자리') {
        otherPairs.push(`${pa.branchName}·${pb.branchName} ${rel}`);
      }
    }
  }
  if (otherPairs.length) {
    const good = otherPairs.filter((p) => p.includes('합')).length;
    const bad = otherPairs.length - good;
    score += Math.min(good, 3) * 2 - Math.min(bad, 3) * 1.5;
    items.push({
      title: '주변 기둥의 연결',
      detail: `년·월·시지에서 ${otherPairs.slice(0, 3).join(', ')} 관계가 보여요. ${
        good >= bad ? '전체적으로 이어지는 힘이 더 많은 편입니다.' : '부딪히는 자리가 조금 있지만 일지 관계보다 영향은 작습니다.'
      }`,
      tone: good >= bad ? 'good' : 'caution',
    });
  }

  // 오행 보완
  const aNeed = ELEMENT_ORDER.filter((e) => a.elements[e] === 0);
  const bHas = aNeed.filter((e) => b.elements[e] > 0);
  if (aNeed.length && bHas.length) {
    score += 3;
    items.push({
      title: '오행 보완',
      detail: `내 사주에 없는 ${bHas.join('·')} 기운을 상대가 가지고 있어요. 함께 있을 때 부족한 부분이 채워지는 느낌을 받기 쉬운 조합입니다.`,
      tone: 'good',
    });
  }

  score = Math.max(12, Math.min(96, Math.round(score)));
  const label =
    score >= 80 ? '기운이 잘 맞는 조합' : score >= 65 ? '무난하게 이어질 조합' : score >= 50 ? '노력이 필요한 조합' : '속도를 조절할 조합';

  return {
    score,
    label,
    items,
    dayRelation,
    elementFit,
    summary: `${a.dayPillarName}일주와 ${b.dayPillarName}일주. 배우자궁은 ${dayRelation}, 일간은 ${elementFit} 관계로 ${label}이에요. 사주 궁합은 타고난 결을 보는 참고 지표이고, 실제 관계는 대화와 행동으로 완성됩니다.`,
  };
}

export function elementLabel(e: Element): string {
  return `${e}(${ELEMENT_HANJA[e]})`;
}

// ---------------------------------------------------------------------------
// 월별 흐름 · 좋은 날 (화면에는 쉬운 말로만 쓴다)
// 내부 계산은 위 만세력 로직을 그대로 쓰고, 바깥으로는 의미 키만 넘긴다.
// ---------------------------------------------------------------------------

/** 두 사람 사이의 결: pull=끌림, clash=정면 충돌, friction=어긋남, same=같은 결, none=무난 */
export type BondKind = 'pull' | 'clash' | 'friction' | 'same' | 'none';

/** 기운의 방향: boost=그 달이 나를 채워줌, drain=내가 기운을 내줌, same=같은 결, friction=부딪힘 */
export type FlowKind = 'boost' | 'drain' | 'same' | 'friction';

const BOND_DELTA: Record<BondKind, number> = { pull: 20, clash: -17, friction: -9, same: 6, none: 0 };
const FLOW_DELTA: Record<FlowKind, number> = { boost: 9, drain: 4, same: 5, friction: -7 };

export function bondOf(a: number, b: number): BondKind {
  const rel = branchRelation(a, b);
  if (!rel) return 'none';
  if (rel === '육합' || rel === '삼합') return 'pull';
  if (rel === '충') return 'clash';
  if (rel === '형' || rel === '파' || rel === '해' || rel === '원진') return 'friction';
  return 'same';
}

export function flowOf(monthElement: Element, personElement: Element): FlowKind {
  if (PRODUCES[monthElement] === personElement) return 'boost';
  if (PRODUCES[personElement] === monthElement) return 'drain';
  if (CONTROLS[monthElement] === personElement || CONTROLS[personElement] === monthElement) return 'friction';
  return 'same';
}

/** 매력이 살아나는 자리(홍염·도화)의 지지 번호 */
export function charmBranches(chart: SajuChart): number[] {
  const out = new Set<number>();
  const dayStem = chart.pillars[2].stem;
  const yearBranch = chart.pillars[0].branch;
  const dayBranch = chart.pillars[2].branch;
  out.add(HONGYEOM[dayStem]);
  const gYear = SAMHAP_GROUP[yearBranch];
  if (gYear !== undefined) out.add(SAMHAP_SINSAL[gYear].dohwa);
  const gDay = SAMHAP_GROUP[dayBranch];
  if (gDay !== undefined) out.add(SAMHAP_SINSAL[gDay].dohwa);
  return [...out].filter((b) => b >= 0 && b < 12);
}

/** 해당 양력 연·월의 월 기둥(절기 기준). day는 그 달 중순 기본값. */
export function monthPillarAt(year: number, month: number, day = 15): { stem: number; branch: number; element: Element } {
  const ms = Date.UTC(year, month - 1, day, 3, 0, 0); // 12:00 KST
  const lon = sunLongitude(julianDay(ms));
  const indexFromIn = Math.floor(normalize(lon - 315) / 30) % 12;
  const branch = (2 + indexFromIn) % 12;
  const sajuYear = ms < inchunTime(year) ? year - 1 : year;
  const yearStem = (((sajuYear - 4) % 10) + 10) % 10;
  const stem = (yearStem * 2 + 2 + indexFromIn) % 10;
  return { stem, branch, element: STEM_ELEMENT[stem] };
}

export interface MonthSignal {
  /** 한 사람 기준: 그 달이 그 사람의 중심과 어떻게 맞물리는지 */
  bond: BondKind;
  flow: FlowKind;
  charm: boolean;
}

export interface MonthFlowPoint {
  year: number;
  month: number;
  score: number;
  them: MonthSignal;
  me: MonthSignal;
}

function signalFor(chart: SajuChart, monthBranch: number, monthElement: Element): MonthSignal {
  return {
    bond: bondOf(chart.pillars[2].branch, monthBranch),
    flow: flowOf(monthElement, chart.dayMaster.element),
    charm: charmBranches(chart).includes(monthBranch),
  };
}

const clampRound = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(n)));

/** 앞으로 N개월의 월별 호감·연애 흐름 점수 */
export function monthlyFlow(me: SajuChart, them: SajuChart, from: Date = new Date(), months = 12): MonthFlowPoint[] {
  const points: MonthFlowPoint[] = [];
  for (let i = 0; i < months; i += 1) {
    const d = new Date(from.getFullYear(), from.getMonth() + i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const mp = monthPillarAt(year, month, 15);
    const themSignal = signalFor(them, mp.branch, mp.element);
    const meSignal = signalFor(me, mp.branch, mp.element);
    const themDelta = BOND_DELTA[themSignal.bond] + FLOW_DELTA[themSignal.flow] + (themSignal.charm ? 9 : 0);
    const meDelta = BOND_DELTA[meSignal.bond] + FLOW_DELTA[meSignal.flow] + (meSignal.charm ? 7 : 0);
    // 상대 쪽 마음이 점수의 중심(0.62), 내 쪽이 받쳐주는 정도(0.38)
    const score = clampRound(50 + (themDelta * 0.62 + meDelta * 0.38) * 1.18, 26, 95);
    points.push({ year, month, score, them: themSignal, me: meSignal });
  }
  return points;
}

export interface DayFlowCandidate {
  year: number;
  month: number;
  day: number;
  /** 오늘로부터 며칠 뒤인지 */
  offset: number;
  score: number;
  them: { bond: BondKind; flow: FlowKind; charm: boolean };
  me: { bond: BondKind; flow: FlowKind; charm: boolean };
}

/**
 * 앞으로 horizon일 안에서 두 사람 기운이 가장 잘 맞물리는 날을 고른다.
 * 서로 정면으로 부딪히는 날은 후보에서 뺀다.
 */
export function bestDays(
  me: SajuChart,
  them: SajuChart,
  from: Date = new Date(),
  count = 3,
  horizonDays = 200,
  preferredMonths: { year: number; month: number; bonus: number }[] = [],
): DayFlowCandidate[] {
  const candidates: DayFlowCandidate[] = [];
  const themCharms = charmBranches(them);
  const meCharms = charmBranches(me);

  for (let offset = 1; offset <= horizonDays; offset += 1) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const index = dayPillarIndex(y, m, day);
    const stem = index % 10;
    const branch = index % 12;
    const element = STEM_ELEMENT[stem];

    const themSignal = { bond: bondOf(them.pillars[2].branch, branch), flow: flowOf(element, them.dayMaster.element), charm: themCharms.includes(branch) };
    const meSignal = { bond: bondOf(me.pillars[2].branch, branch), flow: flowOf(element, me.dayMaster.element), charm: meCharms.includes(branch) };

    if (themSignal.bond === 'clash' || meSignal.bond === 'clash') continue;

    const themDelta = BOND_DELTA[themSignal.bond] + FLOW_DELTA[themSignal.flow] + (themSignal.charm ? 8 : 0);
    const meDelta = BOND_DELTA[meSignal.bond] + FLOW_DELTA[meSignal.flow] + (meSignal.charm ? 6 : 0);
    // 흐름이 좋은 달에 있는 날은 우선순위를 더 준다(달 → 날 순서로 고르기 위해).
    const monthBonus = preferredMonths.find((p) => p.year === y && p.month === m)?.bonus ?? 0;
    // 점수는 '그 사람 기운과 얼마나 자연스럽게 이어지는지'가 중심. 조금 먼 날은 살짝 감점.
    const score = clampRound(52 + themDelta * 0.78 + meDelta * 0.42 - offset * 0.035 + monthBonus, 30, 98);
    candidates.push({ year: y, month: m, day, offset, score, them: themSignal, me: meSignal });
  }

  candidates.sort((a, b) => b.score - a.score || a.offset - b.offset);

  const picked: DayFlowCandidate[] = [];
  for (const c of candidates) {
    if (picked.length >= count) break;
    if (picked.some((p) => Math.abs(p.offset - c.offset) < 12)) continue;
    picked.push(c);
  }
  return picked.sort((a, b) => b.score - a.score || a.offset - b.offset);
}
