import type { Metadata } from 'next';
import Link from 'next/link';
import { GUIDES } from '@/lib/guides';
import { JsonLd } from '@/components/JsonLd';
import { canonical } from '@/lib/site';

export const metadata: Metadata = {
  title: '연애 심리 연구소 — 카톡 호감 신호와 관계 가이드',
  description:
    '카톡 호감 신호, 선톡의 의미, 회피형 행동, 소개팅 애프터, 사주 궁합 보는 법까지. 관계에서 헷갈리는 순간을 정리한 연애 심리 가이드 모음.',
  alternates: { canonical: canonical('/dating-guide') },
};

export default function DatingGuideIndex() {
  const [featured, ...rest] = GUIDES;
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: '연애 심리 연구소',
          url: canonical('/dating-guide'),
          hasPart: GUIDES.map((g) => ({
            '@type': 'Article',
            headline: g.title,
            url: canonical(`/dating-guide/${g.slug}`),
          })),
        }}
      />

      <section className="bg-blush-gradient">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow">Dating Guide</p>
          <h1 className="mt-4 max-w-2xl font-serif text-[32px] font-semibold leading-[1.3] tracking-tight text-charcoal-900 sm:text-[42px]">
            헷갈리는 관계에는
            <br />
            기준이 필요하다
          </h1>
          <p className="mt-5 max-w-xl text-[14px] leading-7 text-charcoal-600">
            카톡의 한 줄, 답장의 속도, 만남을 잡는 방식. 감이 아니라 기준으로 읽을 수 있도록 실제로 확인할 수
            있는 신호들을 정리했습니다.
          </p>
        </div>
      </section>

      <div className="container-page py-12">
        <Link
          href={`/dating-guide/${featured.slug}`}
          className="group block overflow-hidden rounded-[28px] border border-blush-200/70 bg-white/70 p-6 transition hover:border-wine-600/25 hover:shadow-card sm:p-9"
        >
          <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-medium text-wine-600">
            <span className="rounded-full bg-blush-100 px-2.5 py-1">{featured.category}</span>
            <span className="text-charcoal-400">읽는 시간 {featured.readMinutes}분</span>
          </div>
          <h2 className="mt-4 max-w-2xl font-serif text-[22px] font-semibold leading-[1.45] text-charcoal-900 group-hover:text-wine-600 sm:text-[26px]">
            {featured.title}
          </h2>
          <p className="mt-3 max-w-2xl text-[13px] leading-7 text-charcoal-500">{featured.description}</p>
          <span className="mt-5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-wine-600">
            읽어 보기
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </Link>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {rest.map((g) => (
            <Link
              key={g.slug}
              href={`/dating-guide/${g.slug}`}
              className="group flex flex-col rounded-3xl border border-blush-200/60 bg-white/60 p-6 transition hover:-translate-y-0.5 hover:border-wine-600/25 hover:bg-white hover:shadow-soft"
            >
              <div className="flex items-center gap-2 text-[10px] font-medium text-wine-600">
                <span>{g.category}</span>
                <span className="text-charcoal-300">·</span>
                <span className="text-charcoal-400">{g.readMinutes}분</span>
              </div>
              <h2 className="mt-2.5 font-serif text-[16px] font-semibold leading-7 text-charcoal-900 group-hover:text-wine-600">
                {g.title}
              </h2>
              <p className="mt-2 line-clamp-3 flex-1 text-[12px] leading-6 text-charcoal-500">{g.description}</p>
              <span className="mt-4 text-[11px] font-medium text-charcoal-400">업데이트 {g.updated}</span>
            </Link>
          ))}
        </div>

        <section className="mt-14 rounded-[28px] bg-cream-100/70 p-6 sm:p-9">
          <p className="eyebrow">Before you decide</p>
          <h2 className="mt-2 font-serif text-xl font-semibold text-charcoal-900">글만으로 결론 내리지 마세요</h2>
          <p className="mt-2 max-w-2xl text-[12.5px] leading-6 text-charcoal-500">
            같은 행동도 관계의 단계와 상대의 성격에 따라 의미가 달라집니다. 내 상황의 대화를 직접 넣어 10가지
            지표로 확인하면 훨씬 구체적으로 판단할 수 있어요.
          </p>
          <Link href="/test" className="btn-primary mt-5 !py-2.5 text-[12px]">
            내 대화로 확인하기
          </Link>
        </section>
      </div>
    </>
  );
}
