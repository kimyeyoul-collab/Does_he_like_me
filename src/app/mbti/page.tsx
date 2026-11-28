import type { Metadata } from 'next';
import Link from 'next/link';
import { MBTI_GROUPS, MBTI_TYPES } from '@/lib/mbti';
import { JsonLd } from '@/components/JsonLd';
import { SITE, canonical } from '@/lib/site';

export const metadata: Metadata = {
  title: 'MBTI별 연애 스타일 · 좋아할 때 행동 16유형',
  description:
    'INTJ부터 ESFP까지 16가지 MBTI 유형의 연애 성향, 좋아하는 사람 앞에서 보이는 행동, 연락 스타일, 플러팅, 질투와 관심이 식을 때의 신호를 정리했습니다.',
  alternates: { canonical: canonical('/mbti') },
  openGraph: {
    title: 'MBTI별 연애 스타일 · 좋아할 때 행동 16유형',
    description: '16가지 유형의 호감 표현과 연락 스타일을 한눈에 비교해 보세요.',
    url: canonical('/mbti'),
  },
};

export default function MbtiIndexPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'MBTI별 연애 스타일',
          url: canonical('/mbti'),
          isPartOf: { '@type': 'WebSite', name: SITE.name, url: canonical('/') },
          hasPart: MBTI_TYPES.map((t) => ({
            '@type': 'Article',
            headline: `${t.code} 연애 스타일과 호감 신호`,
            url: canonical(`/mbti/${t.code.toLowerCase()}`),
          })),
        }}
      />

      <section className="bg-blush-gradient">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow">MBTI Study</p>
          <h1 className="mt-4 max-w-2xl font-serif text-[32px] font-semibold leading-[1.3] tracking-tight text-charcoal-900 sm:text-[42px]">
            같은 유형도
            <br />
            좋아할 때는 달라진다
          </h1>
          <p className="mt-5 max-w-xl text-[14px] leading-7 text-charcoal-600">
            MBTI는 성격의 ‘기본값’을 설명합니다. 호감이 생기면 그 기본값에서 벗어나는 행동이 나타나죠. 16유형
            각각의 평소 모습과 좋아할 때의 변화를 나눠 정리했습니다.
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            {MBTI_GROUPS.map((g) => (
              <a
                key={g.name}
                href={`#${g.name}`}
                className="rounded-full border border-wine-600/15 bg-white/70 px-3.5 py-1.5 text-[11.5px] font-medium text-wine-600"
              >
                {g.name} {g.codes.length}
              </a>
            ))}
          </div>
        </div>
      </section>

      <div className="container-page py-14">
        <div className="rounded-2xl border border-blush-200/60 bg-cream-50/80 p-5 text-[12px] leading-6 text-charcoal-500">
          MBTI 유형별 행동은 검증된 호감 공식이 아니라 해석 참고자료입니다. 같은 유형이라도 자란 환경과 관계
          경험에 따라 표현 방식이 달라요. 실제 판단은 대화와 행동을 중심으로 해 주세요.
        </div>

        <div className="mt-12 space-y-14">
          {MBTI_GROUPS.map((group) => (
            <section key={group.name} id={group.name} className="scroll-mt-24">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="eyebrow">{group.name}</p>
                  <h2 className="mt-2 font-serif text-2xl font-semibold text-charcoal-900">
                    {group.name} 4유형
                  </h2>
                </div>
                <span className="text-[11px] text-charcoal-400">
                  {group.codes.map((c) => c.toLowerCase()).join(' · ')}
                </span>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {group.codes.map((code) => {
                  const t = MBTI_TYPES.find((x) => x.code === code)!;
                  return (
                    <Link
                      key={code}
                      href={`/mbti/${code.toLowerCase()}`}
                      className="group rounded-3xl border border-blush-200/70 bg-white/70 p-6 transition hover:-translate-y-0.5 hover:border-wine-600/25 hover:bg-white hover:shadow-card"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-serif text-xl font-semibold tracking-wide text-wine-600">{t.code}</p>
                          <p className="mt-0.5 text-[12px] font-medium text-charcoal-700">{t.nickname}</p>
                        </div>
                        <span className="rounded-full bg-blush-50 px-2.5 py-1 text-[9.5px] font-medium text-wine-600">
                          {t.group}
                        </span>
                      </div>
                      <p className="mt-4 font-serif text-[14px] leading-6 text-charcoal-900">“{t.tagline}”</p>
                      <p className="mt-2 line-clamp-2 text-[12px] leading-6 text-charcoal-500">{t.summary}</p>
                      <div className="mt-4 flex items-center gap-2 text-[11px] font-medium text-charcoal-400">
                        <span>호감 행동 {t.signals.length}가지</span>
                        <span>·</span>
                        <span>잘 맞는 유형 {t.best.join(', ')}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <section className="mt-16 rounded-[28px] bg-wine-600 px-6 py-12 text-center sm:px-12">
          <h2 className="font-serif text-[24px] font-semibold text-cream-50 sm:text-[30px]">
            유형은 참고, 진짜 신호는 대화에 있어요
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[12.5px] leading-6 text-blush-100/90">
            MBTI와 사주, 실제 카톡 대화를 함께 분석하면 ‘이 사람이 원래 이런 사람인지, 나에게만 다른지’를 더
            구체적으로 볼 수 있습니다.
          </p>
          <Link
            href="/test"
            className="mt-7 inline-flex rounded-full bg-cream-50 px-6 py-3 text-[13px] font-semibold text-wine-600 transition hover:bg-white"
          >
            내 호감도 분석하기
          </Link>
        </section>
      </div>
    </>
  );
}
