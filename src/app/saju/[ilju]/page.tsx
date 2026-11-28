import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { allIlju, getIlju } from '@/lib/ilju';
import { JsonLd } from '@/components/JsonLd';
import { canonical } from '@/lib/site';

export function generateStaticParams() {
  return allIlju().map((i) => ({ ilju: i.slug }));
}

export const dynamicParams = false;

type Params = { ilju: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { ilju } = await params;
  const info = getIlju(ilju);
  if (!info) return {};
  const title = `${info.name}일주 연애 성향 — ${info.keyword}`;
  const description = `${info.name}(${info.hanja})일주는 ${info.oneLiner}. 기본 성격, 연애 성향, 호감 표현, 연락 스타일, 장점과 주의점, 잘 맞는 일주를 정리했습니다.`;
  return {
    title,
    description,
    alternates: { canonical: canonical(`/saju/${info.slug}`) },
    openGraph: { title, description, url: canonical(`/saju/${info.slug}`), type: 'article' },
  };
}

export default async function IljuPage({ params }: { params: Promise<Params> }) {
  const { ilju } = await params;
  const info = getIlju(ilju);
  if (!info) notFound();

  const sameStem = allIlju().filter((i) => i.stem === info.stem && i.index !== info.index);
  const all = allIlju();
  const nearby = [all[(info.index + 59) % 60], all[(info.index + 1) % 60]];

  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: `${info.name}일주 연애 성향`,
            description: info.oneLiner,
            inLanguage: 'ko-KR',
            mainEntityOfPage: canonical(`/saju/${info.slug}`),
            author: { '@type': 'Organization', name: '걔가 날 좋아할 확률' },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: '홈', item: canonical('/') },
              { '@type': 'ListItem', position: 2, name: '사주 연구소', item: canonical('/saju') },
              { '@type': 'ListItem', position: 3, name: `${info.name}일주`, item: canonical(`/saju/${info.slug}`) },
            ],
          },
        ]}
      />

      <article>
        <header className="bg-blush-gradient">
          <div className="container-page py-12 sm:py-16">
            <nav className="text-[11px] text-charcoal-400" aria-label="breadcrumb">
              <Link href="/" className="hover:text-wine-600">
                홈
              </Link>
              <span className="mx-1.5">/</span>
              <Link href="/saju" className="hover:text-wine-600">
                사주 연구소
              </Link>
              <span className="mx-1.5">/</span>
              <span className="text-charcoal-600">{info.name}일주</span>
            </nav>

            <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
              <div className="max-w-2xl">
                <p className="eyebrow">
                  {info.stem}({info.stemImage}) 일간 · {info.branch}일지
                </p>
                <div className="mt-3 flex items-end gap-3">
                  <h1 className="font-serif text-[42px] font-semibold leading-none tracking-tight text-charcoal-900 sm:text-[54px]">
                    {info.name}
                  </h1>
                  <span className="mb-1 text-[16px] tracking-[0.2em] text-charcoal-300">{info.hanja}</span>
                </div>
                <p className="mt-4 font-serif text-lg leading-7 text-wine-600">“{info.keyword}”</p>
                <p className="mt-3 text-[13.5px] leading-7 text-charcoal-600">{info.oneLiner}.</p>
              </div>
              <div className="rounded-2xl border border-white/70 bg-white/70 px-6 py-4 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-wine-600">일주</p>
                <p className="mt-1.5 font-serif text-3xl font-semibold tracking-widest text-charcoal-900">{info.hanja}</p>
                <p className="mt-1 text-[10px] text-charcoal-400">60갑자 {info.index + 1}번째</p>
              </div>
            </div>
          </div>
        </header>

        <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_300px]">
          <div className="min-w-0 space-y-11">
            <section>
              <h2 className="font-serif text-xl font-semibold text-charcoal-900">기본 성격</h2>
              {info.personality.map((p, i) => (
                <p key={i} className="mt-3 text-[13px] leading-7 text-charcoal-600">
                  {p}
                </p>
              ))}
            </section>

            <section>
              <h2 className="font-serif text-xl font-semibold text-charcoal-900">연애 성향</h2>
              {info.love.map((p, i) => (
                <p key={i} className="mt-3 text-[13px] leading-7 text-charcoal-600">
                  {p}
                </p>
              ))}
            </section>

            <section>
              <h2 className="font-serif text-xl font-semibold text-charcoal-900">좋아하는 사람에게 보이는 행동</h2>
              <ul className="mt-4 space-y-3">
                {info.signal.map((s, i) => (
                  <li key={i} className="flex gap-3 rounded-2xl border border-blush-200/60 bg-white/70 p-4 text-[12.5px] leading-6 text-charcoal-700">
                    <span className="font-serif text-[13px] font-semibold text-blush-400">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {s}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-xl font-semibold text-charcoal-900">연락 스타일</h2>
              <p className="mt-3 rounded-2xl bg-cream-100/70 p-5 text-[12.5px] leading-7 text-charcoal-600">
                {info.contact}
              </p>
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-emerald-50/60 p-5">
                <h2 className="text-[12px] font-semibold text-emerald-800">관계에서의 장점</h2>
                {info.strengths.map((s, i) => (
                  <p key={i} className="mt-2 text-[12px] leading-6 text-charcoal-600">
                    {s}
                  </p>
                ))}
              </div>
              <div className="rounded-2xl bg-rose-50/60 p-5">
                <h2 className="text-[12px] font-semibold text-rose-700">주의점</h2>
                {info.cautions.map((s, i) => (
                  <p key={i} className="mt-2 text-[12px] leading-6 text-charcoal-600">
                    {s}
                  </p>
                ))}
              </div>
            </section>

            <section>
              <h2 className="font-serif text-xl font-semibold text-charcoal-900">잘 맞는 일주</h2>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {info.matches.map((m, i) => (
                  <div key={i} className="rounded-2xl border border-blush-200/60 bg-white/70 p-4">
                    <p className="text-[13px] font-semibold text-charcoal-900">{m.name}</p>
                    <p className="mt-0.5 text-[10.5px] text-wine-600">{m.reason}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10.5px] leading-5 text-charcoal-400">
                일지의 육합·삼합 관계를 기준으로 정리한 참고 조합입니다. 같은 일주라도 전체 원국에 따라 해석이
                달라질 수 있어요.
              </p>
            </section>

            <section className="rounded-3xl bg-blush-50 p-6">
              <h2 className="font-serif text-lg font-semibold text-charcoal-900">
                {info.name}일주와 상대의 궁합이 궁금하다면
              </h2>
              <p className="mt-2 text-[12.5px] leading-6 text-charcoal-600">
                두 사람의 생년월일과 출생시간을 넣으면 배우자궁·오행·합충 관계를 계산해 궁합을 정리해 드립니다.
                실제 카톡 대화까지 넣으면 호감 신호 점수로 이어집니다.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href="/test" className="btn-primary !py-2.5 text-[12px]">
                  궁합 분석하기
                </Link>
                <Link href="/saju" className="btn-ghost !py-2.5 text-[12px]">
                  60일주 전체 보기
                </Link>
              </div>
            </section>
          </div>

          <aside className="space-y-5">
            <div className="rounded-3xl border border-blush-200/70 bg-white/70 p-5">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-wine-600">같은 일간</h2>
              <div className="mt-3 space-y-1.5">
                {sameStem.map((o) => (
                  <Link
                    key={o.slug}
                    href={`/saju/${o.slug}`}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-[12px] text-charcoal-600 transition hover:bg-cream-100"
                  >
                    <span className="font-medium">{o.name}</span>
                    <span className="text-[10px] text-charcoal-400">{o.keyword}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-blush-200/70 bg-white/70 p-5">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-wine-600">이웃 일주</h2>
              <div className="mt-3 space-y-1.5">
                {nearby.map((o) => (
                  <Link
                    key={o.slug}
                    href={`/saju/${o.slug}`}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-[12px] text-charcoal-600 transition hover:bg-cream-100"
                  >
                    <span className="font-medium">{o.name}</span>
                    <span className="text-[10px] text-charcoal-400">{o.keyword}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-wine-600 p-5 text-center">
              <p className="font-serif text-[15px] font-semibold text-cream-50">내 호감도는?</p>
              <p className="mt-1.5 text-[11px] leading-5 text-blush-100/90">
                사주·MBTI·대화를 함께 보는 리포트
              </p>
              <Link
                href="/test"
                className="mt-4 inline-flex w-full justify-center rounded-full bg-cream-50 px-4 py-2.5 text-[12px] font-semibold text-wine-600"
              >
                분석 시작하기
              </Link>
            </div>
          </aside>
        </div>
      </article>
    </>
  );
}
