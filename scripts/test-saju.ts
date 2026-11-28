/**
 * 사주 엔진 자체 검증 스크립트.
 * KARI 기준 음양력 라이브러리의 간지 문자열과 대조한다.
 * 실행: node --experimental-strip-types scripts/test-saju.ts
 */
import KoreanLunarCalendar from 'korean-lunar-calendar';
import { buildSaju } from '../src/lib/saju.ts';
import type { SajuChart } from '../src/lib/saju.ts';

let pass = 0;
let fail = 0;

function check(label: string, actual: string, expected: string) {
  if (actual === expected) {
    pass += 1;
  } else {
    fail += 1;
    console.error(`  ✗ ${label}: got ${actual}, expected ${expected}`);
  }
}

function chart(y: number, m: number, d: number, hour: number | null = 12, minute = 0): SajuChart {
  return buildSaju({
    nickname: '테스트',
    calendar: 'solar',
    year: y,
    month: m,
    day: d,
    hour,
    minute,
    region: '서울',
  });
}

const samples: [number, number, number][] = [
  [1990, 1, 15],
  [1995, 6, 30],
  [2000, 1, 1],
  [2002, 5, 10],
  [2005, 12, 31],
  [2010, 3, 1],
  [2017, 6, 24],
  [2023, 10, 9],
  [2024, 2, 10],
  [2026, 11, 28],
  [2026, 1, 20],
  [2026, 12, 20],
];

console.log('— 년/월/일 간지 대조 (KARI 라이브러리) —');
for (const [y, m, d] of samples) {
  const c = chart(y, m, d);
  const lib = new KoreanLunarCalendar();
  lib.setSolarDate(y, m, d);
  const gapja = lib.getKoreanGapja();
  const year = c.pillars[0];
  const month = c.pillars[1];
  const day = c.pillars[2];
  // 참고: korean-lunar-calendar의 월주는 음력월 기준이라 절기 기준 만세력과 다르다.
  // 따라서 일주(60갑자 오프셋)만 교차 검증하고, 년/월주는 아래 절기 경계 케이스로 검증한다.
  check(`${y}-${m}-${d} 일주`, `${day.stemName}${day.branchName}`, gapja.day.replace('일', ''));
  const expectedYear = m <= 1 || (m === 2 && d <= 3) ? y - 1 : y;
  const yStem = (((expectedYear - 4) % 10) + 10) % 10;
  const yBranch = (((expectedYear - 4) % 12) + 12) % 12;
  check(`${y}-${m}-${d} 년주`, `${year.stemName}${year.branchName}`, `${'갑을병정무기경신임계'[yStem]}${'자축인묘진사오미신유술해'[yBranch]}`);
  console.log(
    `  ${y}-${m}-${d}: ${year.stemName}${year.branchName}년 ${month.stemName}${month.branchName}월 ${day.stemName}${day.branchName}일 · 일간 ${c.dayMaster.name}(${c.dayMaster.element}) · 신살 ${c.sinsal.map((s) => s.name).join(',') || '없음'}`,
  );
}

console.log('\n— 입춘 경계 —');
{
  const before = chart(2024, 2, 3);
  const after = chart(2024, 2, 5);
  check('2024-02-03 년주', `${before.pillars[0].stemName}${before.pillars[0].branchName}`, '계묘');
  check('2024-02-05 년주', `${after.pillars[0].stemName}${after.pillars[0].branchName}`, '갑진');
  // 2020년 입춘은 2월 4일 18:03(KST). 같은 날이라도 시각에 따라 년주가 달라진다.
  const before1803 = chart(2020, 2, 4, 12, 0);
  const after1803 = chart(2020, 2, 4, 20, 0);
  check('2020-02-04 12:00 년주', `${before1803.pillars[0].stemName}${before1803.pillars[0].branchName}`, '기해');
  check('2020-02-04 20:00 년주', `${after1803.pillars[0].stemName}${after1803.pillars[0].branchName}`, '경자');
  check('2020-02-04 12:00 월주', `${before1803.pillars[1].stemName}${before1803.pillars[1].branchName}`, '정축');
  check('2020-02-04 20:00 월주', `${after1803.pillars[1].stemName}${after1803.pillars[1].branchName}`, '무인');
}

console.log('\n— 시주/출생시간 모름 —');
{
  const c = chart(2002, 5, 10, 14, 30);
  check('시주 존재', String(c.pillars.length), '4');
  const noHour = chart(2002, 5, 10, null);
  check('시간 모름 시주 제외', String(noHour.pillars.length), '3');
  check('시간 모름 안내', String(noHour.hourKnown), 'false');
}

console.log('\n— 음력 변환 —');
{
  const c = buildSaju({
    nickname: '테스트',
    calendar: 'lunar',
    year: 2024,
    month: 1,
    day: 1,
    hour: null,
    minute: 0,
    region: '서울',
  });
  check('음력 2024-01-01 → 양력', `${c.solar.year}-${c.solar.month}-${c.solar.day}`, '2024-2-10');
}

console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
if (fail > 0) process.exit(1);
