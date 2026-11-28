'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AnalysisResult,
  TestPayload,
  analyze,
  clearLocal,
  loadResult,
} from '@/lib/analyze';
import { CHAT_SAMPLES } from '@/lib/samples';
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

function buildSample(): AnalysisResult {
  const sample = CHAT_SAMPLES[0];
  const payload: TestPayload = {
    version: 1,
    createdAt: Date.now(),
    me: {
      nickname: '도윤',
      gender: '남성',
      mbti: 'ENFP',
      calendar: 'solar',
      year: 1999,
      month: 3,
      day: 14,
      intercalation: false,
      hourKnown: true,
      hour: 8,
      minute: 30,
      region: '서울',
    },
    them: {
      nickname: '하린',
      gender: '여성',
      mbti: 'INTJ',
      calendar: 'solar',
      year: 1998,
      month: 7,
      day: 22,
      intercalation: false,
      hourKnown: false,
      hour: 12,
      minute: 0,
      region: '서울',
    },
    situation: {
      relation: '썸 타는 중',
      initiator: '상대가 먼저',
      meetings: '2~3회',
      behaviors: ['remembers', 'meetup', 'attention', 'reactions'],
      question: '그냥 친절한 건지, 나에게 관심이 있는 건지 궁금해요.',
    },
    chat: { raw: sample.raw, myName: sample.me, maskNames: true },
    consent: true,
  };
  return analyze(payload);
}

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

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="4" y="9" width="12" height="8" rx="2" />
      <path d="M7 9V7a3 3 0 0 1 6 0v2" strokeLinecap="round" />
    </svg>
  );
}

export default function ResultView() {
  const router = useRouter();
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [showPremium, setShowPremium] = useState(false);
  const [isSample, setIsSample] = useState(false);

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
      <div className="container-page max-w-2xl py-20 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-olive-100 text-olive-700">
          <LockIcon />
        </div>
        <h1 className="mt-6 text-2xl font-extrabold text-ink-900">아직 저장된 리포트가 없어요</h1>
        <p className="mx-auto mt-3 max-w-md text-[13.5px] leading-7 text-ink-500">
          정보를 입력하고 대화를 추가하면 호감 신호 리포트를 만들 수 있어요. 먼저 샘플 결과로 분위기를 확인해
          볼 수도 있습니다.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/test" className="btn-primary">
            내 호감도 분석하기
          </Link>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setResult(buildSample());
              setIsSample(true);
            }}
          >
            샘플 결과 미리보기
          </button>
        </div>
      </div>
    );
  }

  const { chat, mbti, saju, me, them } = result;
  const meType = MBTI_TYPES.find((t) => t.code === me.mbti);
  const themType = MBTI_TYPES.find((t) => t.code === them.mbti);
  const premiumAdvice = result.advice.slice(2);

  return (
    <div className="pb-24">
      {isSample ? (
        <div className="card-matte-dark py-2 text-center text-[11px] font-medium text-white">
          샘플 리포트를 보고 있어요 · 실제 분석을 하려면 정보를 입력해 주세요
        </div>
      ) : null}

      {/* 리포트 헤더 */}
      <section className="border-b border-mist-200 bg-white">
        <div className="container-page py-10 sm:py-16">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={asset('/mascot-avatar.png')}
                  alt=""
                  width={400}
                  height={400}
                  className="h-6 w-6 rounded-full bg-olive-50 ring-1 ring-mist-200"
                />
                <p className="eyebrow">분석 리포트</p>
              </div>
              <h1 className="mt-2 text-[26px] font-extrabold text-ink-900 sm:text-[32px]">
                {me.nickname} <span className="text-olive-400">♥</span> {them.nickname}
              </h1>
              <p className="mt-2 text-[11.5px] text-ink-500">
                {dateText} · {result.mode === 'full' ? '대화 포함 정밀 분석' : 'MBTI·사주 기본 분석'} ·{' '}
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

          <div className="mt-8 grid gap-7 lg:grid-cols-[auto_1fr] lg:items-center">
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-6">
              <ScoreRing value={result.score} size={176} stroke={10} label="호감도" />
              <div className="text-center sm:text-left">
                <p className="inline-flex items-center gap-1.5 rounded-full bg-olive-50 px-3 py-1 text-[11px] font-semibold text-olive-700">
                  {result.mode === 'full' ? '호감 점수' : '참고 지수'}
                </p>
                <p className="mt-2.5 text-xl font-semibold text-ink-900 sm:text-2xl">
                  {result.scoreLabel}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span className="rounded-full border border-olive-300 bg-white/70 px-2.5 py-1 text-[10.5px] font-medium text-ink-700">
                    분석 신뢰도 {result.confidence} · {result.confidenceLabel}
                  </span>
                  {result.mode === 'basic' ? (
                    <span className="rounded-full bg-sand-100 px-2.5 py-1 text-[10.5px] font-medium text-clay-700">
                      대화 미포함
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="grid gap-4 rounded-3xl border border-white/70 bg-white/60 p-5 sm:grid-cols-2">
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

          <p className="mt-7 max-w-3xl text-[13px] leading-7 text-ink-600">{result.scoreMessage}</p>
        </div>
      </section>

      <div className="container-page mt-12 space-y-12">
        {/* 신호 요약 */}
        <section className="grid items-start gap-5 lg:grid-cols-2">
          <div className="card">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-ink-900">긍정 호감 신호</h2>
              <span className="rounded-full bg-olive-100 px-2 py-0.5 text-[10px] font-semibold text-olive-700">
                {result.positives.length}개
              </span>
            </div>
            <ul className="mt-4 space-y-4">
              {result.positives.map((p, i) => (
                <li key={`${p.title}-${i}`} className="rounded-2xl bg-mist-100 p-4">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 text-[13px] font-semibold text-olive-700">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-ink-900">{p.title}</p>
                      <p className="mt-1 text-[12px] leading-6 text-ink-600">{p.detail}</p>
                      {p.quote ? (
                        <p className="mt-2 rounded-lg bg-white px-2.5 py-1.5 text-[11.5px] leading-5 text-ink-700">
                          “{p.quote}”
                        </p>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-ink-900">주의·모호 신호</h2>
              <span className="rounded-full bg-mist-200 px-2 py-0.5 text-[10px] font-medium text-ink-500">
                함께 볼 것
              </span>
            </div>
            <ul className="mt-4 space-y-4">
              {result.cautions.map((c, i) => (
                <li key={`${c.title}-${i}`} className="rounded-2xl border border-mist-200 p-4">
                  <p className="text-[13px] font-semibold text-ink-900">{c.title}</p>
                  <p className="mt-1 text-[12px] leading-6 text-ink-600">{c.detail}</p>
                </li>
              ))}
            </ul>
            <p className="mt-4 rounded-xl bg-mist-100 px-3 py-2 text-[10.5px] leading-5 text-ink-500">
              친절한 성격과 호감은 겉으로 비슷합니다. ‘나에게만’ 나타나는 변화인지가 핵심이에요.
            </p>
          </div>
        </section>

        {/* 대화 분석 */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">대화</p>
              <h2 className="mt-2 text-xl font-extrabold text-ink-900 sm:text-2xl">실제 대화 분석</h2>
            </div>
            {chat ? (
              <p className="text-[11px] text-ink-400">
                메시지 {chat.messageCount}개 · {chat.myCount} : {chat.themCount} · {chat.days}일
              </p>
            ) : null}
          </div>

          {chat ? (
            <>
              <div className="mt-4 rounded-2xl bg-mist-100 p-4 text-[12.5px] leading-6 text-ink-600">
                {chat.summary}
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {(showPremium ? chat.metrics : chat.metrics.filter((m) => m.available).slice(0, 4)).map((m) => (
                  <div key={m.key} className="rounded-2xl border border-mist-200 bg-white/70 p-4">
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
                    <p className="mt-1 text-[10.5px] text-ink-400">{m.value}</p>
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
              {!showPremium && chat.metrics.filter((m) => m.available).length > 4 ? (
                <p className="mt-3 text-center text-[11px] text-ink-400">
                  나머지 {chat.metrics.filter((m) => m.available).length - 4}개 지표는 프리미엄 리포트에서 확인할 수 있어요.
                </p>
              ) : null}
              {chat.cautions.some((c) => c.note.includes('대화량')) ? (
                <p className="mt-4 rounded-2xl bg-sand-50 px-4 py-3 text-[11.5px] leading-5 text-clay-700">
                  대화가 짧아 신뢰도가 낮아요. 최근 대화 100줄 이상을 넣으면 결과가 더 안정적입니다.
                </p>
              ) : null}
            </>
          ) : (
            <div className="mt-4 card-soft">
              <p className="text-[13px] font-semibold text-ink-900">대화 데이터가 없어 이 영역은 비어 있어요</p>
              <p className="mt-2 text-[12px] leading-6 text-ink-500">
                MBTI와 사주만으로는 상대의 호감을 판단할 수 없습니다. 최근 카톡 대화를 추가하면 대화 패턴 35%가
                반영되고 신뢰도도 올라가요.
              </p>
              <Link href="/test" className="btn-ghost mt-4 !py-2 text-[12px]">
                대화 추가해서 다시 분석
              </Link>
            </div>
          )}
        </section>

        {/* MBTI */}
        <section>
          <p className="eyebrow">MBTI</p>
          <h2 className="mt-2 text-xl font-extrabold text-ink-900 sm:text-2xl">두 사람의 표현 방식</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr]">
            {[meType, themType].map((t, i) => (
              <div key={i} className="card-soft">
                <div className="flex items-center justify-between">
                  <p className="text-base font-semibold text-olive-700">{t ? t.code : '모름'}</p>
                  <span className="text-[10px] text-ink-400">{i === 0 ? me.nickname : them.nickname}</span>
                </div>
                <p className="mt-1 text-[12.5px] font-medium text-ink-900">{t ? t.nickname : 'MBTI 미입력'}</p>
                <p className="mt-2 text-[11.5px] leading-6 text-ink-500">
                  {t ? t.summary.split('.')[0] + '.' : 'MBTI를 입력하면 표현 방식을 함께 해석해 드려요.'}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl border border-mist-200 bg-white/70 p-5">
            <p className="text-[12.5px] leading-6 text-ink-600">{mbti.summary}</p>
            <ul className="mt-3 space-y-2">
              {(showPremium ? mbti.items : mbti.items.slice(0, 2)).map((item, i) => (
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
          <p className="eyebrow">사주</p>
          <h2 className="mt-2 text-xl font-extrabold text-ink-900 sm:text-2xl">사주 원국과 궁합</h2>

          <div className="mt-5 space-y-5">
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

                <div className="mt-4 grid grid-cols-4 gap-2">
                  {p.chart.pillars.map((pillar) => (
                    <div key={pillar.key} className="rounded-xl border border-mist-200 bg-white p-2.5 text-center">
                      <p className="text-[9.5px] text-ink-400">{pillar.label}</p>
                      <p className="mt-1 text-[19px] font-semibold text-ink-900">
                        {pillar.stemName}
                        <span className="ml-0.5">{pillar.branchName}</span>
                      </p>
                      <p className="text-[9.5px] tracking-widest text-ink-300">{pillar.hanja}</p>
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

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[10.5px] font-semibold text-ink-500">오행 분포</p>
                    <div className="mt-2 grid grid-cols-5 gap-1.5">
                      {(['목', '화', '토', '금', '수'] as const).map((e) => (
                        <div key={e} className="text-center">
                          <div className="text-[10px] text-ink-400">{elementLabel(e)}</div>
                          <div className="mt-1 flex h-14 items-end rounded-md bg-mist-50 p-1">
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
                    <div className="mt-2 flex flex-wrap gap-1.5">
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
                    {showPremium ? (
                      <div className="mt-3 space-y-2">
                        <p className="text-[10.5px] font-semibold text-ink-500">신살</p>
                        {p.chart.sinsal.length ? (
                          p.chart.sinsal.map((s) => (
                            <div key={s.name + s.where} className="rounded-lg bg-white px-2.5 py-2 ring-1 ring-mist-200">
                              <p className="text-[10.5px] font-semibold text-olive-700">
                                {s.name} <span className="font-normal text-ink-400">({s.where})</span>
                              </p>
                              <p className="mt-0.5 text-[10.5px] leading-4 text-ink-500">{s.note}</p>
                            </div>
                          ))
                        ) : (
                          <p className="text-[10.5px] text-ink-400">두드러지는 신살은 없어요.</p>
                        )}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-2xl border border-mist-200 bg-white/70 p-5">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold text-ink-900">
                배우자궁 {saju.dayRelation} · {saju.label}
              </p>
              <span className="text-lg font-semibold text-olive-700">{saju.score}</span>
            </div>
            <p className="mt-2 text-[12px] leading-6 text-ink-600">{saju.summary}</p>
            <ul className="mt-3 space-y-2">
              {(showPremium ? saju.items : saju.items.slice(0, 2)).map((item, i) => (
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
            <p className="mt-3 text-[10px] leading-4 text-ink-400">
              사주는 전통 해석 자료입니다. 절기와 시간을 계산해 원국을 만들지만, 관계를 단정하지는 않습니다.
            </p>
          </div>
        </section>

        {/* 조언 */}
        <section className="rounded-3xl border border-mist-300 bg-olive-50 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={asset('/mascot-avatar.png')}
              alt=""
              width={400}
              height={400}
              className="h-16 w-16 shrink-0 rounded-full bg-white/70 ring-1 ring-olive-200 sm:h-[72px] sm:w-[72px]"
            />
            <div className="pt-1">
              <p className="eyebrow">다음 단계</p>
              <h2 className="mt-1.5 text-xl font-extrabold text-ink-900 sm:text-2xl">관계 발전을 위한 조언</h2>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5">
            {result.advice.slice(0, 2).map((a, i) => (
              <li key={i} className="flex gap-2.5 text-[12.5px] leading-6 text-ink-700">
                <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-ink-900 text-[9px] font-bold text-white">
                  {i + 1}
                </span>
                {a}
              </li>
            ))}
          </ul>
          {result.advice.length > 2 ? (
            <p className="mt-3 text-[11px] text-ink-400">
              {showPremium ? '나머지 조언은 위 프리미엄 리포트에 정리했어요.' : `추가 조언 ${result.advice.length - 2}개는 프리미엄 리포트에 있어요.`}
            </p>
          ) : null}
        </section>

        {/* 프리미엄 */}
        <section className="overflow-hidden rounded-[28px] border border-mist-200 bg-white">
          <div className="border-b border-mist-200 bg-gradient-to-br from-mist-50 to-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-olive-700">정밀 리포트</p>
                <h2 className="mt-2 text-xl font-extrabold text-ink-900 sm:text-2xl">
                  정밀 리포트 미리보기
                </h2>
                <p className="mt-1.5 max-w-xl text-[12px] leading-6 text-ink-500">
                  전체 10개 지표의 근거 문장, 상대의 연락 스타일, 사주 십성·신살 심층 해석, 다음에 취하면 좋을
                  행동까지 확인할 수 있어요.
                </p>
              </div>
              <span className="rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-medium text-olive-700">
                MVP 데모 · 결제 없이 열람
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            {showPremium ? (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white p-4 ring-1 ring-mist-200">
                    <p className="text-[11px] font-semibold text-olive-700">상대의 연락 스타일</p>
                    <p className="mt-1.5 text-[12px] leading-6 text-ink-600">
                      {chat
                        ? chat.metrics.find((m) => m.key === 'speed')?.detail
                        : '대화를 추가하면 답장 속도·시간대를 바탕으로 상대의 연락 리듬을 분석합니다.'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white p-4 ring-1 ring-mist-200">
                    <p className="text-[11px] font-semibold text-olive-700">나에게 보이는 특별한 행동</p>
                    <p className="mt-1.5 text-[12px] leading-6 text-ink-600">
                      {themType
                        ? `${them.nickname}의 유형상 ${themType.flirting}`
                        : '상대의 MBTI를 입력하면 유형별 호감 표현을 함께 볼 수 있어요.'}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-ink-500">신호 상세 비교</p>
                  <div className="mt-2 overflow-hidden rounded-2xl ring-1 ring-mist-200">
                    <table className="w-full text-left text-[11.5px]">
                      <thead className="bg-mist-100 text-[10.5px] text-ink-500">
                        <tr>
                          <th className="px-3 py-2 font-medium">지표</th>
                          <th className="px-3 py-2 font-medium">측정</th>
                          <th className="px-3 py-2 text-right font-medium">점수</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-mist-200 bg-white">
                        {(chat?.metrics ?? []).map((m) => (
                          <tr key={m.key} className={m.available ? '' : 'opacity-40'}>
                            <td className="px-3 py-2 font-medium text-ink-800">{m.label}</td>
                            <td className="px-3 py-2 text-ink-500">{m.value}</td>
                            <td className="px-3 py-2 text-right font-semibold text-olive-700">{m.score}</td>
                          </tr>
                        ))}
                        {!chat ? (
                          <tr>
                            <td colSpan={3} className="px-3 py-4 text-center text-ink-400">
                              대화 데이터가 없어 지표를 계산하지 못했어요.
                            </td>
                          </tr>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                </div>

                {premiumAdvice.length ? (
                  <div>
                    <p className="text-[11px] font-semibold text-ink-500">다음에 취하면 좋을 행동</p>
                    <ul className="mt-2 space-y-2">
                      {premiumAdvice.map((a, i) => (
                        <li key={i} className="flex gap-2 rounded-xl bg-white p-3 text-[12px] leading-6 text-ink-600 ring-1 ring-mist-200">
                          <span className="text-olive-700">→</span>
                          {a}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {themType && meType ? (
                  <div className="rounded-2xl bg-white p-4 ring-1 ring-mist-200">
                    <p className="text-[11px] font-semibold text-olive-700">사주 60일주 심층</p>
                    <p className="mt-1.5 text-[12px] leading-6 text-ink-600">
                      {them.nickname}의 {them.ilju}일주는 ‘{themType.nickname}’의 표현 방식과 겹쳐 볼 때, {themType.contact}
                    </p>
                  </div>
                ) : null}

                <div className="flex flex-col items-start justify-between gap-3 rounded-2xl bg-olive-50 p-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-[11.5px] font-semibold text-ink-900">정식 출시 알림</p>
                    <p className="mt-1 text-[11px] text-ink-500">
                      AI 대화 정밀 분석 2,900원 · 종합 리포트 4,900원 · 월간 관계 분석 5,900원
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1.5 text-[10.5px] font-medium text-olive-700">
                    결제 연동 준비 중
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { name: 'AI 대화 정밀 분석', price: '2,900원', desc: '10개 지표 전체와 근거 문장' },
                  { name: '사주·MBTI 종합 리포트', price: '4,900원', desc: '일주·십성·신살 심층 해석' },
                  { name: '월간 관계 분석', price: '5,900원', desc: '관계 변화 추적과 월간 리포트' },
                ].map((plan) => (
                  <div key={plan.name} className="rounded-2xl border border-mist-200 bg-white/80 p-4">
                    <p className="text-[11.5px] font-semibold text-ink-900">{plan.name}</p>
                    <p className="mt-1 text-lg font-semibold text-olive-700">{plan.price}</p>
                    <p className="mt-1 text-[10.5px] leading-4 text-ink-400">{plan.desc}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
              <button type="button" onClick={() => setShowPremium((v) => !v)} className="btn-primary">
                {showPremium ? <LockIcon /> : null}
                {showPremium ? '프리미엄 리포트 닫기' : '프리미엄 리포트 미리 열어보기'}
              </button>
              <span className="text-[10.5px] leading-5 text-ink-400">
                데모용 열람입니다. 실제 결제는 이루어지지 않아요.
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-mist-200 bg-white/60 p-5">
          <p className="text-[11px] leading-5 text-ink-500">{result.disclaimer}</p>
          <div className="mt-4 flex flex-wrap gap-3 print:hidden">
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
            <Link href="/test" className="text-[11px] font-medium text-olive-700 underline underline-offset-2">
              다시 분석하기
            </Link>
            <Link href="/privacy" className="text-[11px] font-medium text-ink-400 underline underline-offset-2">
              개인정보처리방침
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
