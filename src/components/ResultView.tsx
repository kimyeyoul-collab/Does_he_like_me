'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnalysisResult, clearLocal, loadResult } from '@/lib/analyze';
import { MBTI_TYPES } from '@/lib/mbti';
import { elementLabel } from '@/lib/saju';
import { asset } from '@/lib/site';
import ScoreRing from '@/components/ScoreRing';

const ELEMENT_COLOR: Record<string, string> = {
  목: 'bg-olive-100 text-olive-800',
  화: 'bg-clay-100 text-clay-700',
  토: 'bg-khaki-100 text-khaki-700',
  금: 'bg-mist-100 text-ink-600',
  수: 'bg-sage-100 text-sage-700',
};

const ELEMENT_FILL: Record<string, string> = {
  목: 'bg-olive-500',
  화: 'bg-clay-700',
  토: 'bg-khaki-700',
  금: 'bg-ink-300',
  수: 'bg-sage-700',
};

function Bar({ value, label }: { value: number; label?: string }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-ink-600">{label}</span>
        <span className="font-semibold text-olive-700">{value}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-olive-100">
        <div className="h-full rounded-full bg-olive-600/80" style={{ width: `${Math.min(100, value)}%` }} />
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

  const { chat, mbti, saju, me, them } = result;
  const meType = MBTI_TYPES.find((t) => t.code === me.mbti);
  const themType = MBTI_TYPES.find((t) => t.code === them.mbti);

  return (
    <div className="container-page max-w-4xl pb-20">
      {/* 점수 — 한눈에 */}
      <section className="border-b border-mist-200 py-8 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">분석 리포트</p>
            <h1 className="mt-1.5 text-[24px] font-extrabold tracking-tightest text-ink-900 sm:text-[30px]">
              {me.nickname} <span className="text-olive-400">♥</span> {them.nickname}
            </h1>
            <p className="mt-1.5 text-[11.5px] text-ink-500">
              {dateText} · {result.mode === 'full' ? '대화 포함 분석' : 'MBTI·사주 기본 분석'} ·{' '}
              {result.situation.relation}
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

        <div className="mt-6 grid gap-6 lg:grid-cols-[auto_1fr] lg:items-center">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-6">
            <ScoreRing value={result.score} size={160} stroke={10} label="호감도" />
            <div className="text-center sm:text-left">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-olive-50 px-3 py-1 text-[11px] font-semibold text-olive-700">
                {result.mode === 'full' ? '호감 점수' : '참고 지수'}
              </p>
              <p className="mt-2 text-lg font-semibold text-ink-900 sm:text-xl">{result.scoreLabel}</p>
              <p className="mt-2 text-[11px] text-ink-500">
                분석 신뢰도 {result.confidence} · {result.confidenceLabel}
                {result.mode === 'basic' ? ' · 대화 미포함' : ''}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {result.areas.map((area) => (
              <div key={area.key} className={area.weight === 0 ? 'opacity-40' : ''}>
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-semibold text-ink-700">{area.label}</p>
                  <span className="text-[10px] text-ink-400">
                    {area.weight === 0 ? '제외' : `${area.weight}%`}
                  </span>
                </div>
                <div className="mt-2">
                  <Bar value={area.score} />
                </div>
                <p className="mt-1.5 text-[10.5px] leading-4 text-ink-400">{area.note}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-6 max-w-3xl text-[13px] leading-7 text-ink-600">{result.scoreMessage}</p>
      </section>

      <div className="mt-9 space-y-10">
        {/* 신호 */}
        <section className="grid items-start gap-4 lg:grid-cols-2">
          <div className="card">
            <h2 className="text-[17px] font-extrabold text-ink-900">
              긍정 호감 신호 <span className="ml-1 text-[11px] font-semibold text-olive-700">{result.positives.length}</span>
            </h2>
            <ul className="mt-3 space-y-3">
              {result.positives.map((p, i) => (
                <li key={`${p.title}-${i}`} className="rounded-xl bg-mist-100 p-3.5">
                  <p className="text-[12.5px] font-semibold text-ink-900">{p.title}</p>
                  <p className="mt-1 text-[11.5px] leading-5 text-ink-600">{p.detail}</p>
                  {p.quote ? (
                    <p className="mt-1.5 rounded bg-white px-2.5 py-1.5 text-[11px] leading-5 text-ink-700">
                      “{p.quote}”
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <h2 className="text-[17px] font-extrabold text-ink-900">주의·모호 신호</h2>
            <ul className="mt-3 space-y-3">
              {result.cautions.map((c, i) => (
                <li key={`${c.title}-${i}`} className="rounded-xl border border-mist-200 p-3.5">
                  <p className="text-[12.5px] font-semibold text-ink-900">{c.title}</p>
                  <p className="mt-1 text-[11.5px] leading-5 text-ink-600">{c.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 대화 */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-[18px] font-extrabold text-ink-900 sm:text-xl">실제 대화 분석</h2>
            {chat ? (
              <p className="text-[11px] text-ink-400">
                메시지 {chat.messageCount}개 · {chat.myCount} : {chat.themCount} · {chat.days}일
              </p>
            ) : null}
          </div>

          {chat ? (
            <>
              <p className="mt-3 rounded-xl bg-mist-100 px-4 py-3 text-[12px] leading-6 text-ink-600">{chat.summary}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {chat.metrics
                  .filter((m) => m.available)
                  .map((m) => (
                    <div key={m.key} className="rounded-xl border border-mist-200 bg-white p-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[12.5px] font-semibold text-ink-900">{m.label}</p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${
                            m.tone === 'good'
                              ? 'bg-olive-100 text-olive-800'
                              : m.tone === 'caution'
                                ? 'bg-sand-100 text-clay-700'
                                : 'bg-mist-100 text-ink-500'
                          }`}
                        >
                          {m.score}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-ink-400">{m.value}</p>
                      <div className="mt-2">
                        <Bar value={m.score} />
                      </div>
                      <p className="mt-2 text-[11.5px] leading-5 text-ink-600">{m.detail}</p>
                      {m.evidence.length ? (
                        <div className="mt-2 space-y-1">
                          {m.evidence.map((e, i) => (
                            <p key={i} className="rounded bg-mist-100 px-2 py-1 text-[10.5px] leading-5 text-ink-600">
                              “{e.quote}”
                            </p>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
              </div>
              {chat.cautions.some((c) => c.note.includes('대화량')) ? (
                <p className="mt-3 rounded-xl bg-sand-50 px-4 py-3 text-[11.5px] leading-5 text-clay-700">
                  대화가 짧아 신뢰도가 낮아요. 최근 대화 100줄 이상을 넣으면 결과가 더 안정적입니다.
                </p>
              ) : null}
            </>
          ) : (
            <p className="mt-3 rounded-xl border border-mist-200 bg-mist-50 px-4 py-3 text-[12px] leading-6 text-ink-500">
              대화를 넣지 않아 MBTI·사주만으로 계산했어요. 카톡 대화를 넣으면 선톡·답장 속도·질문 같은 신호까지
              반영돼요.{' '}
              <Link href="/test" className="font-semibold text-ink-900 underline underline-offset-2">
                대화 넣고 다시 분석
              </Link>
            </p>
          )}
        </section>

        {/* MBTI */}
        <section>
          <h2 className="text-[18px] font-extrabold text-ink-900 sm:text-xl">MBTI — 두 사람의 표현 방식</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[meType, themType].map((t, i) => (
              <div key={i} className="card-soft">
                <div className="flex items-center justify-between">
                  <p className="text-base font-semibold text-olive-700">{t ? t.code : '모름'}</p>
                  <span className="text-[10px] text-ink-400">{i === 0 ? me.nickname : them.nickname}</span>
                </div>
                <p className="mt-1 text-[12.5px] font-medium text-ink-900">{t ? t.nickname : 'MBTI 미입력'}</p>
                <p className="mt-1.5 text-[11.5px] leading-5 text-ink-500">
                  {t ? t.summary.split('.')[0] + '.' : 'MBTI를 입력하면 표현 방식을 함께 해석해 드려요.'}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-xl border border-mist-200 bg-white p-4">
            <p className="text-[12px] leading-6 text-ink-600">{mbti.summary}</p>
            <ul className="mt-2.5 space-y-1.5">
              {mbti.items.map((item, i) => (
                <li key={i} className="flex gap-2 text-[11.5px] leading-5 text-ink-600">
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                      item.tone === 'good' ? 'bg-olive-600' : item.tone === 'caution' ? 'bg-clay-700/70' : 'bg-mist-300'
                    }`}
                  />
                  <span>
                    <strong className="font-semibold text-ink-900">{item.title}</strong> — {item.detail}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 사주 */}
        <section>
          <h2 className="text-[18px] font-extrabold text-ink-900 sm:text-xl">사주 원국과 궁합</h2>

          <div className="mt-3 space-y-3">
            {[me, them].map((p, idx) => (
              <div key={idx} className="card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-semibold text-ink-900">
                      {p.nickname} · {p.ilju}일주
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-ink-400">
                      {p.chart.solar.year}. {p.chart.solar.month}. {p.chart.solar.day}. 양력 기준
                      {p.chart.lunar ? ` · 음력 ${p.chart.lunar.month}월 ${p.chart.lunar.day}일` : ''}
                      {p.chart.hourKnown ? ' · 시주 포함' : ' · 시주 제외'}
                    </p>
                  </div>
                  <span className="rounded-full bg-olive-100 px-2.5 py-1 text-[10px] font-medium text-olive-700">
                    일간 {p.chart.dayMaster.name}({p.chart.dayMaster.element})
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-4 gap-2">
                  {p.chart.pillars.map((pillar) => (
                    <div key={pillar.key} className="rounded-lg border border-mist-200 bg-white p-2 text-center">
                      <p className="text-[9.5px] text-ink-400">{pillar.label}</p>
                      <p className="mt-0.5 text-[18px] font-semibold text-ink-900">
                        {pillar.stemName}
                        <span className="ml-0.5">{pillar.branchName}</span>
                      </p>
                      <p className="text-[9px] tracking-widest text-ink-300">{pillar.hanja}</p>
                      <div className="mt-1 flex justify-center gap-1">
                        <span className={`rounded px-1 py-0.5 text-[9px] ${ELEMENT_COLOR[pillar.stemElement]}`}>
                          {pillar.stemElement}
                        </span>
                        <span className={`rounded px-1 py-0.5 text-[9px] ${ELEMENT_COLOR[pillar.branchElement]}`}>
                          {pillar.branchElement}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[10.5px] font-semibold text-ink-500">오행 분포</p>
                    <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                      {(['목', '화', '토', '금', '수'] as const).map((e) => (
                        <div key={e} className="text-center">
                          <div className="text-[10px] text-ink-400">{elementLabel(e)}</div>
                          <div className="mt-1 flex h-12 items-end rounded bg-mist-50 p-1">
                            <div
                              className={`w-full rounded-sm ${ELEMENT_FILL[e]}`}
                              style={{ height: `${Math.max(8, (p.chart.elements[e] / 8) * 100)}%` }}
                            />
                          </div>
                          <div className="mt-1 text-[10px] font-semibold text-ink-700">{p.chart.elements[e]}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10.5px] font-semibold text-ink-500">십성 · 십이운성</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {p.chart.tenGods.map((g, i) => (
                        <span key={i} className="rounded-full bg-white px-2 py-1 text-[10px] text-ink-600 ring-1 ring-mist-200">
                          {g.pillar} {g.god}
                        </span>
                      ))}
                      {p.chart.stages.map((s, i) => (
                        <span key={`s-${i}`} className="rounded-full bg-mist-200 px-2 py-1 text-[10px] text-ink-500">
                          {s.pillar} {s.stage}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 rounded-xl border border-mist-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold text-ink-900">
                배우자궁 {saju.dayRelation} · {saju.label}
              </p>
              <span className="text-base font-semibold text-olive-700">{saju.score}</span>
            </div>
            <p className="mt-1.5 text-[12px] leading-6 text-ink-600">{saju.summary}</p>
            <ul className="mt-2.5 space-y-1.5">
              {saju.items.map((item, i) => (
                <li key={i} className="flex gap-2 text-[11.5px] leading-5 text-ink-600">
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                      item.tone === 'good' ? 'bg-olive-600' : item.tone === 'caution' ? 'bg-clay-700/70' : 'bg-mist-300'
                    }`}
                  />
                  <span>
                    <strong className="font-semibold text-ink-900">{item.title}</strong> — {item.detail}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 조언 */}
        <section className="rounded-2xl border border-mist-300 bg-olive-50 p-5 sm:p-6">
          <h2 className="text-[17px] font-extrabold text-ink-900">관계 발전을 위한 조언</h2>
          <ul className="mt-3 space-y-2">
            {result.advice.map((a, i) => (
              <li key={i} className="flex gap-2.5 text-[12.5px] leading-6 text-ink-700">
                <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-ink-900 text-[9px] font-bold text-white">
                  {i + 1}
                </span>
                {a}
              </li>
            ))}
          </ul>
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
    </div>
  );
}
