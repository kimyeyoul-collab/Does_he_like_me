'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnalysisResult, clearLocal, loadResult } from '@/lib/analyze';
import { asset } from '@/lib/site';
import ScoreRing from '@/components/ScoreRing';

const LEVEL_BAR: Record<string, string> = {
  peak: 'bg-olive-700',
  high: 'bg-olive-500',
  steady: 'bg-olive-300',
  low: 'bg-olive-200',
};

/** 받침에 맞춰 조사를 고른다. */
function withJosa(word: string, withBatchim: string, without: string): string {
  const code = word.trim().slice(-1).charCodeAt(0);
  const hasBatchim = code >= 0xac00 && code <= 0xd7a3 ? (code - 0xac00) % 28 !== 0 : false;
  return `${word}${hasBatchim ? withBatchim : without}`;
}

function StatCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border border-mist-200 bg-white px-4 py-3.5">
      <p className="text-[10.5px] font-semibold text-ink-400">{label}</p>
      <p className="tnum mt-1 text-[17px] font-extrabold leading-none tracking-tightest text-ink-900">{value}</p>
      <p className="mt-1.5 text-[10.5px] leading-4 text-ink-400">{note}</p>
    </div>
  );
}

function SectionHead({ index, title, caption }: { index: string; title: string; caption?: string }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink-900 text-[11px] font-bold text-white">
        {index}
      </span>
      <div>
        <h2 className="text-[19px] font-extrabold tracking-tightest text-ink-900 sm:text-[22px]">{title}</h2>
        {caption ? <p className="mt-1 text-[11.5px] leading-5 text-ink-500">{caption}</p> : null}
      </div>
    </div>
  );
}

export default function ResultView() {
  const router = useRouter();
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setResult(loadResult());
    setLoaded(true);
  }, []);

  const dateText = useMemo(() => {
    if (!result) return '';
    try {
      return new Date(result.createdAt).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  }, [result]);

  if (!loaded) {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center">
        <p className="text-[13px] text-ink-400">리포트를 불러오는 중…</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="container-page max-w-xl py-16 text-center sm:py-24">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset('/mascot-avatar.png')}
          alt=""
          width={400}
          height={400}
          className="mx-auto h-20 w-20 rounded-full bg-olive-50 ring-1 ring-mist-200"
        />
        <h1 className="mt-6 text-[24px] font-extrabold tracking-tightest text-ink-900 sm:text-[28px]">
          아직 만든 리포트가 없어요
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[13.5px] leading-7 text-ink-500">
          두 사람의 별명과 생년월일만 있으면 2분 안에 호감도 리포트를 만들 수 있어요. 카톡 대화는 넣지 않아도
          됩니다.
        </p>
        <div className="mt-7">
          <Link href="/test" className="btn-primary w-full !py-[17px] sm:w-auto sm:min-w-[260px]">
            호감도 테스트 시작
            <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
        <p className="mt-4 text-[11.5px] leading-5 text-ink-400">
          리포트는 이 기기에만 저장돼요. 앞서 만든 결과가 있다면 같은 브라우저에서 다시 열어 주세요.
        </p>
      </div>
    );
  }

  const { me, them, hero, themProfile, monthly, plan, chat } = result;
  const peak = monthly.points.find((p) => p.isPeak);

  return (
    <div className="container-page max-w-4xl pb-20">
      {/* 헤더 */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-mist-200 py-6">
        <div>
          <p className="eyebrow">호감도 리포트</p>
          <h1 className="mt-1.5 text-[23px] font-extrabold tracking-tightest text-ink-900 sm:text-[28px]">
            {me.nickname} <span className="text-olive-400">♥</span> {them.nickname}
          </h1>
          <p className="mt-1.5 text-[11.5px] text-ink-500">
            {dateText} · {result.mode === 'full' ? '카톡 대화까지 반영' : '대화 없이 기본 분석'} · {result.situation.relation}
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <button type="button" onClick={() => window.print()} className="btn-ghost !py-2.5 text-[12px]">
            PDF로 저장
          </button>
          <Link href="/test" className="btn-primary !py-2.5 text-[12px]">
            다시 분석
          </Link>
        </div>
      </div>

      {/* ① 호감도 */}
      <section className="border-b border-mist-200 py-9 sm:py-11">
        <SectionHead index="1" title="호감도 점수" caption="지금 이 사람이 나를 보는 온도를 숫자 하나로 정리했어요." />

        <div className="mt-6 grid gap-7 lg:grid-cols-[auto_1fr] lg:items-center">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-7">
            <ScoreRing value={result.score} size={168} stroke={11} label="호감도" />
            <div className="text-center sm:text-left">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-olive-50 px-3 py-1 text-[11px] font-semibold text-olive-700">
                {result.mode === 'full' ? '대화 반영' : '기본 분석'} · 신뢰도 {result.confidence}
              </p>
              <p className="mt-2.5 max-w-[16em] text-[17px] font-bold leading-6 text-ink-900">{hero.headline}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
            {hero.stats.map((s) => (
              <StatCard key={s.label} label={s.label} value={s.value} note={s.note} />
            ))}
          </div>
        </div>

        <p className="mt-7 max-w-3xl text-[13px] leading-7 text-ink-600">{hero.message}</p>
      </section>

      {/* ② 상대방의 성향 */}
      <section className="border-b border-mist-200 py-9 sm:py-11">
        <SectionHead
          index="2"
          title={`${withJosa(them.nickname, '은', '는')} 어떤 사람인가`}
          caption="MBTI와 타고난 기질을 하나로 엮어서 읽었어요."
        />

        <div className="mt-6 overflow-hidden rounded-2xl border border-mist-200 bg-white">
          <div className="border-b border-mist-200 bg-mist-50 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              {themProfile.mbti ? (
                <span className="rounded-full bg-ink-900 px-2.5 py-1 text-[11px] font-bold text-white">
                  {themProfile.mbti.code}
                </span>
              ) : (
                <span className="rounded-full bg-mist-200 px-2.5 py-1 text-[11px] font-semibold text-ink-500">MBTI 모름</span>
              )}
              {themProfile.mbti ? (
                <span className="text-[11.5px] font-medium text-ink-500">{themProfile.mbti.name}</span>
              ) : null}
              <span className="rounded-full bg-olive-100 px-2.5 py-1 text-[11px] font-semibold text-olive-800">
                {themProfile.nature.title}
              </span>
            </div>
            <p className="mt-3 text-[15.5px] font-extrabold leading-6 tracking-tight text-ink-900">
              “{themProfile.headline}”
            </p>
          </div>

          <div className="space-y-5 px-5 py-5 sm:px-6">
            {themProfile.mbti ? (
              <div>
                <p className="text-[11px] font-bold text-olive-700">엠비티아이로 보면</p>
                <p className="mt-1.5 text-[12.5px] leading-6 text-ink-600">{themProfile.mbti.line}</p>
              </div>
            ) : null}

            <div>
              <p className="text-[11px] font-bold text-olive-700">타고난 기질로 보면</p>
              <p className="mt-1.5 text-[12.5px] leading-6 text-ink-600">{themProfile.nature.line}</p>
              <p className="mt-1.5 text-[12.5px] leading-6 text-ink-600">{themProfile.nature.detail}</p>
            </div>

            <div className="rounded-xl bg-olive-50 px-4 py-3.5">
              <p className="text-[11px] font-bold text-olive-800">둘을 합치면</p>
              <p className="mt-1.5 text-[12.5px] leading-6 text-ink-700">{themProfile.blend}</p>
            </div>

            <div>
              <p className="text-[11px] font-bold text-ink-500">이 사람에게 통하는 방식</p>
              <p className="mt-1.5 text-[12.5px] leading-6 text-ink-600">{themProfile.approach}</p>
            </div>
          </div>
        </div>

        {/* 좋아하는 사람 아니면 안 하는 것 */}
        <div className="mt-3 rounded-2xl border border-mist-200 bg-white px-5 py-5 sm:px-6">
          <p className="text-[14px] font-extrabold text-ink-900">
            좋아하는 사람이 아니면 잘 안 하는 것
          </p>
          <p className="mt-1 text-[11.5px] leading-5 text-ink-500">
            이 사람이 이 중 하나라도 보인다면, 그건 친절이 아니라 관심일 확률이 높아요.
          </p>
          <ul className="mt-3.5 space-y-2.5">
            {themProfile.onlyIfLike.map((item, i) => (
              <li key={i} className="flex gap-2.5 text-[12.5px] leading-6 text-ink-700">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-olive-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 실제 대화 인용 */}
        <div className="mt-3 rounded-2xl border border-mist-200 bg-white px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[14px] font-extrabold text-ink-900">실제 대화에서 잡힌 장면</p>
            {chat ? <p className="text-[10.5px] text-ink-400">메시지 {chat.messageCount}개 중에서</p> : null}
          </div>

          {themProfile.quotes.length ? (
            <ul className="mt-3.5 space-y-3">
              {themProfile.quotes.map((q, i) => (
                <li key={i} className="rounded-xl bg-mist-100 px-4 py-3.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-white px-2 py-0.5 text-[9.5px] font-bold text-olive-700 ring-1 ring-olive-200">
                      {q.tag}
                    </span>
                    <span className="text-[10.5px] text-ink-400">{them.nickname}의 말</span>
                  </div>
                  <p className="mt-2 text-[14px] font-semibold leading-6 text-ink-900">“{q.quote}”</p>
                  <p className="mt-1.5 text-[12px] leading-5 text-ink-600">{q.why}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-xl border border-dashed border-mist-300 bg-mist-50 px-4 py-3.5 text-[12px] leading-5 text-ink-500">
              {themProfile.hint}{' '}
              <Link href="/test" className="font-semibold text-ink-900 underline underline-offset-2">
                대화 넣고 다시 보기
              </Link>
            </p>
          )}
        </div>
      </section>

      {/* ③ 월별 점수 */}
      <section className="border-b border-mist-200 py-9 sm:py-11">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <SectionHead index="3" title="월별 연애 흐름" caption="앞으로 1년, 이 사람 마음이 언제 움직이는지 봤어요." />
          {peak ? (
            <span className="rounded-full bg-olive-700 px-3 py-1 text-[11px] font-semibold text-white">
              가장 뜨거운 달 · {peak.label}
            </span>
          ) : null}
        </div>

        {/* 막대 그래프 */}
        <div className="mt-6 rounded-2xl border border-mist-200 bg-white px-3 pb-4 pt-6 sm:px-5">
          <div className="flex h-[168px] items-end gap-[3px] sm:gap-2">
            {monthly.points.map((p) => {
              const height = Math.max(10, Math.round(((p.score - 20) / 80) * 100));
              return (
                <div key={p.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span
                    className={`tnum text-[9.5px] font-bold sm:text-[10.5px] ${
                      p.isPeak ? 'text-olive-800' : p.level === 'low' ? 'text-ink-300' : 'text-ink-400'
                    }`}
                  >
                    {p.isPeak || p.score >= 60 ? p.score : ''}
                  </span>
                  <div
                    className={`w-full rounded-t-[4px] ${LEVEL_BAR[p.level]} ${p.isPeak ? 'ring-2 ring-olive-200' : ''}`}
                    style={{ height: `${height}%` }}
                    title={`${p.label} ${p.score}점`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-[3px] border-t border-mist-200 pt-2 sm:gap-2">
            {monthly.points.map((p) => (
              <div key={`label-${p.key}`} className="flex-1 text-center">
                <span
                  className={`text-[9.5px] sm:text-[10.5px] ${
                    p.isPeak ? 'font-extrabold text-olive-800' : 'font-medium text-ink-400'
                  }`}
                >
                  <span className="hidden sm:inline">{p.label}</span>
                  <span className="sm:hidden">{p.month}</span>
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-center text-[10px] leading-4 text-ink-400">월 · 점수</p>
        </div>

        <p className="mt-5 max-w-3xl text-[13px] leading-7 text-ink-700">{monthly.story}</p>

        {/* 달별 한 줄 설명 */}
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {[...monthly.points]
            .sort((a, b) => b.score - a.score)
            .slice(0, 4)
            .map((p) => (
              <div
                key={`rowier-${p.key}`}
                className={`rounded-xl border px-4 py-3 ${
                  p.isPeak ? 'border-olive-300 bg-olive-50' : 'border-mist-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-[12.5px] font-bold text-ink-900">
                    {p.label} <span className="ml-1 font-medium text-ink-400">{p.headline}</span>
                  </p>
                  <span className={`tnum text-[12px] font-extrabold ${p.isPeak ? 'text-olive-800' : 'text-ink-500'}`}>{p.score}</span>
                </div>
                <p className="mt-1.5 text-[11.5px] leading-5 text-ink-600">{p.reason}</p>
              </div>
            ))}
        </div>
        <p className="mt-3 text-[10.5px] leading-5 text-ink-400">{monthly.note}</p>
      </section>

      {/* ④ 이렇게 하라냥 */}
      <section className="py-9 sm:py-11">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset('/mascot-avatar.png')}
            alt=""
            width={400}
            height={400}
            className="h-12 w-12 shrink-0 rounded-full bg-olive-50 ring-1 ring-mist-200"
          />
          <div>
            <p className="text-[11px] font-semibold text-olive-700">4번째 이야기 · 좋은 날과 방법</p>
            <h2 className="mt-0.5 text-[19px] font-extrabold tracking-tightest text-ink-900 sm:text-[22px]">
              이렇게 하라냥
            </h2>
            <p className="mt-1 text-[11.5px] leading-5 text-ink-500">두 사람 기질을 합쳐서, 실제로 움직일 날과 방법을 골랐어요.</p>
          </div>
        </div>

        {/* 좋은 날짜 */}
        <p className="mt-5 rounded-xl bg-olive-50 px-4 py-3 text-[12.5px] font-medium leading-6 text-olive-900">
          {plan.monthLine}
        </p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          {plan.dates.map((d, i) => (
            <div
              key={d.iso}
              className={`rounded-2xl border px-4 py-4 ${
                i === 0 ? 'border-olive-600 bg-olive-700 text-white' : 'border-mist-200 bg-white'
              }`}
            >
              <p className={`text-[10px] font-semibold ${i === 0 ? 'text-olive-100' : 'text-ink-400'}`}>
                {i === 0 ? '가장 좋은 날' : `후보 ${i + 1}`}
              </p>
              <p className={`tnum mt-1 text-[18px] font-extrabold tracking-tightest ${i === 0 ? 'text-white' : 'text-ink-900'}`}>
                {d.label}
              </p>
              <p className={`mt-2 text-[11.5px] leading-5 ${i === 0 ? 'text-olive-50' : 'text-ink-600'}`}>{d.why}</p>
              <p className={`mt-2 border-t pt-2 text-[11px] leading-5 ${i === 0 ? 'border-olive-600 text-olive-100' : 'border-mist-200 text-ink-500'}`}>
                {d.tip}
              </p>
            </div>
          ))}
        </div>

        {/* 행동 추천 */}
        <div className="mt-3 rounded-2xl border border-mist-200 bg-mist-50 px-5 py-5 sm:px-6">
          <p className="text-[13.5px] font-extrabold text-ink-900">이렇게 다가가 보라냥</p>
          <ul className="mt-3.5 space-y-3">
            {plan.actions.map((a, i) => (
              <li key={i} className="flex gap-2.5 text-[12.5px] leading-6 text-ink-700">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink-900 text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                <span>{a}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-xl bg-white px-4 py-3 text-[12px] leading-6 text-olive-800">{plan.closing}</p>
        </div>
      </section>

      <section className="border-t border-mist-200 pt-4">
        <p className="text-[11px] leading-5 text-ink-500">{result.disclaimer}</p>
        <div className="mt-3 flex flex-wrap gap-3 print:hidden">
          <Link href="/test" className="text-[11px] font-medium text-olive-700 underline underline-offset-2">
            다시 분석하기
          </Link>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('이 기기에 저장된 분석 결과를 지울까요?')) {
                clearLocal();
                router.push('/test');
              }
            }}
            className="text-[11px] font-medium text-ink-400 underline underline-offset-2 hover:text-olive-700"
          >
            저장된 분석 지우기
          </button>
          <Link href="/privacy" className="text-[11px] font-medium text-ink-400 underline underline-offset-2">
            개인정보처리방침
          </Link>
        </div>
      </section>
    </div>
  );
}
