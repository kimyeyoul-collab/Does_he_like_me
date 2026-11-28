import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GUIDES, getGuide } from '@/lib/guides';
import { JsonLd } from '@/components/JsonLd';
import { canonical } from '@/lib/site';

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export const dynamicParams = false;

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) return {};
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: canonical(`/dating-guide/${g.slug}`) },
    openGraph: {
      title: g.title,
      description: g.description,
      url: canonical(`/dating-guide/${g.slug}`),
      type: 'article',
    },
  };
}

export default async function GuidePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) notFound();

  const related = GUIDES.filter((x) => x.slug !== g.slug).slice(0, 3);

  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: g.title,
            description: g.description,
            datePublished: g.updated,
            dateModified: g.updated,
            inLanguage: 'ko-KR',
            mainEntityOfPage: canonical(`/dating-guide/${g.slug}`),
            author: { '@type': 'Organization', name: '걔가 날 좋아할 확률' },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: '홈', item: canonical('/') },
              { '@type': 'ListItem', position: 2, name: '연애 심리 연구소', item: canonical('/dating-guide') },
              { '@type': 'ListItem', position: 3, name: g.title, item: canonical(`/dating-guide/${g.slug}`) },
            ],
          },
        ]}
      />

      <article>
        <header className="bg-blush-gradient">
          <div className="container-page max-w-3xl py-12 sm:py-16">
            <nav className="text-[11px] text-charcoal-400" aria-label="breadcrumb">
              <Link href="/" className="hover:text-wine-600">
                홈
              </Link>
              <span className="mx-1.5">/</span>
              <Link href="/dating-guide" className="hover:text-wine-600">
                연애 심리 연구소
              </Link>
            </nav>
            <div className="mt-5 flex items-center gap-2 text-[10.5px] font-medium text-wine-600">
              <span className="rounded-full bg-white/70 px-2.5 py-1">{g.category}</span>
              <span className="text-charcoal-400">읽는 시간 {g.readMinutes}분 · 업데이트 {g.updated}</span>
            </div>
            <h1 className="mt-4 font-serif text-[30px] font-semibold leading-[1.35] tracking-tight text-charcoal-900 sm:text-[38px]">
              {g.title}
            </h1>
            <p className="mt-4 text-[13.5px] leading-7 text-charcoal-600">{g.intro}</p>
          </div>
        </header>

        <div className="container-page max-w-3xl py-12">
          <div className="prose-editorial">
            {g.sections.map((section, i) => (
              <section key={i} className={i > 0 ? 'mt-9' : ''}>
                <h2>{section.heading}</h2>
                {section.paragraphs?.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
                {section.list ? (
                  <ul>
                    {section.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>

          <section className="mt-12 rounded-3xl bg-blush-50 p-6">
            <h2 className="font-serif text-lg font-semibold text-charcoal-900">한 줄 정리</h2>
            <ul className="mt-3 space-y-2">
              {g.takeaway.map((t) => (
                <li key={t} className="flex gap-2.5 text-[12.5px] leading-6 text-charcoal-700">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-wine-600" />
                  {t}
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-8 rounded-3xl border border-blush-200/70 bg-white/70 p-6 text-center">
            <p className="font-serif text-[17px] font-semibold text-charcoal-900">
              내 대화에서는 어떤 신호가 나올까?
            </p>
            <p className="mx-auto mt-2 max-w-md text-[12px] leading-6 text-charcoal-500">
              카톡 대화를 넣으면 선톡·질문·지속성·만남 제안까지 10가지 지표를 계산해 실제 문장과 함께 보여
              드립니다.
            </p>
            <Link href="/test" className="btn-primary mt-5 !py-2.5 text-[12px]">
              호감도 분석하기
            </Link>
          </section>

          <section className="mt-12">
            <h2 className="font-serif text-lg font-semibold text-charcoal-900">이어서 읽기</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/dating-guide/${r.slug}`}
                  className="rounded-2xl border border-blush-200/60 bg-white/60 p-4 transition hover:border-wine-600/25 hover:bg-white"
                >
                  <p className="text-[10px] font-medium text-wine-600">{r.category}</p>
                  <p className="mt-1.5 text-[12px] font-semibold leading-5 text-charcoal-900">{r.title}</p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </article>
    </>
  );
}
