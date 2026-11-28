import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MBTI_TYPES, mbtiByCode } from '@/lib/mbti';
import { JsonLd } from '@/components/JsonLd';
import { canonical } from '@/lib/site';

export function generateStaticParams() {
  return MBTI_TYPES.map((t) => ({ type: t.code.toLowerCase() }));
}

export const dynamicParams = false;

type Params = { type: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { type } = await params;
  const t = mbtiByCode(type);
  if (!t) return {};
  const title = `${t.code} 연애 스타일 — 좋아할 때 행동 ${t.signals.length}가지`;
  const description = `${t.code}(${t.nickname})가 좋아하는 사람 앞에서 보이는 행동과 연락 스타일, 플러팅, 질투, 관심이 식을 때의 신호. “${t.tagline}”`;
  return {
    title,
    description,
    alternates: { canonical: canonical(`/mbti/${t.code.toLowerCase()}`) },
    openGraph: { title, description, url: canonical(`/mbti/${t.code.toLowerCase()}`), type: 'article' },
  };
}

export default async function MbtiTypePage({ params }: { params: Promise<Params> }) {
  const { type } = await params;
  const t = mbtiByCode(type);
  if (!t) notFound();

  const others = MBTI_TYPES.filter((x) => x.group === t.group && x.code !== t.code);

  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: `${t.code} 연애 스타일과 호감 신호`,
            description: t.summary,
            inLanguage: 'ko-KR',
            mainEntityOfPage: canonical(`/mbti/${t.code.toLowerCase()}`),
            author: { '@type': 'Organization', name: '걔가 날 좋아할 확률' },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: '홈', item: canonical('/') },
              { '@type': 'ListItem', position: 2, name: 'MBTI 연구소', item: canonical('/mbti') },
              { '@type': 'ListItem', position: 3, name: t.code, item: canonical(`/mbti/${t.code.toLowerCase()}`) },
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
              <Link href="/mbti" className="hover:text-wine-600">
                MBTI 연구소
              </Link>
              <span className="mx-1.5">/</span>
              <span className="text-charcoal-600">{t.code}</span>
            </nav>

            <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
              <div className="max-w-2xl">
                <p className="eyebrow">
                  {t.group} · {t.nickname}
                </p>
                <h1 className="mt-3 font-serif text-[40px] font-semibold leading-none tracking-tight text-charcoal-900 sm:text-[54px]">
                  {t.code}
                </h1>
                <p className="mt-4 font-serif text-lg leading-7 text-wine-600">“{t.tagline}”</p>
                <p className="mt-4 text-[13.5px] leading-7 text-charcoal-600">{t.summary}</p>
              </div>
              <div className="rounded-2xl border border-white/70 bg-white/70 px-5 py-4 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-wine-600">호감 행동</p>
                <p className="mt-1 font-serif text-3xl font-semibold text-charcoal-900">{t.signals.length}</p>
                <p className="text-[10px] text-charcoal-400">가지 정리</p>
              </div>
            </div>
          </div>
        </header>

        <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_300px]">
          <div className="min-w-0">
            <section>
              <h2 className="font-serif text-xl font-semibold text-charcoal-900">기본 성향</h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {t.traits.map((trait) => (
                  <li key={trait} className="flex gap-2 rounded-xl bg-cream-100/70 px-3.5 py-3 text-[12.5px] leading-6 text-charcoal-600">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-wine-600" />
                    {trait}
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-12">
              <div className="flex items-end justify-between">
                <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                  {t.code}가 좋아하는 사람 앞에서 보이는 행동
                </h2>
                <span className="text-[11px] text-charcoal-400">{t.signals.length}가지</span>
              </div>
              <ol className="mt-5 space-y-3">
                {t.signals.map((signal, i) => (
                  <li key={i} className="flex gap-3 rounded-2xl border border-blush-200/60 bg-white/70 p-4">
                    <span className="font-serif text-[13px] font-semibold text-blush-400">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <p className="text-[12.5px] leading-6 text-charcoal-700">{signal}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section className="mt-12 grid gap-4 sm:grid-cols-2">
              {[
                ['연락 스타일', t.contact],
                ['플러팅', t.flirting],
                ['질투', t.jealousy],
                ['관심이 식을 때', t.cooling],
                ['연애 스타일', t.dating],
                ['주의사항', t.caution],
              ].map(([title, body]) => (
                <div key={title} className="rounded-2xl bg-cream-100/60 p-5">
                  <h3 className="text-[12px] font-semibold text-wine-600">{title}</h3>
                  <p className="mt-2 text-[12px] leading-6 text-charcoal-600">{body}</p>
                </div>
              ))}
            </section>

            <section className="mt-12 rounded-3xl bg-blush-50 p-6">
              <h2 className="font-serif text-lg font-semibold text-charcoal-900">이 유형을 좋아하고 있다면</h2>
              <p className="mt-2 text-[12.5px] leading-6 text-charcoal-600">
                {t.code}의 신호는 화려하지 않아서 놓치기 쉽습니다. 위 행동 중 3가지 이상이 ‘나에게만’ 나타난다면,
                대화를 조금 더 이어가 보세요. 판단이 어렵다면 실제 카톡 대화를 넣어 객관적인 지표로 확인해 볼 수
                있습니다.
              </p>
              <Link href="/test" className="btn-primary mt-5 !py-2.5 text-[12px]">
                대화로 호감도 확인하기
              </Link>
            </section>
          </div>

          <aside className="space-y-5">
            <div className="rounded-3xl border border-blush-200/70 bg-white/70 p-5">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-wine-600">잘 맞는 유형</h2>
              <div className="mt-3 space-y-2">
                {t.best.map((code) => {
                  const b = mbtiByCode(code);
                  return (
                    <Link
                      key={code}
                      href={`/mbti/${code.toLowerCase()}`}
                      className="flex items-center justify-between rounded-xl bg-cream-100/70 px-3 py-2 transition hover:bg-blush-50"
                    >
                      <span className="text-[12px] font-semibold text-charcoal-900">
                        {code} <span className="ml-1 font-normal text-charcoal-400">{b?.nickname}</span>
                      </span>
                      <span className="text-[10px] text-wine-600">보기</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-blush-200/70 bg-white/70 p-5">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-wine-600">같은 그룹</h2>
              <div className="mt-3 space-y-2">
                {others.map((o) => (
                  <Link
                    key={o.code}
                    href={`/mbti/${o.code.toLowerCase()}`}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-[12px] text-charcoal-600 transition hover:bg-cream-100"
                  >
                    <span>{o.code}</span>
                    <span className="text-[10px] text-charcoal-400">{o.nickname}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-wine-600 p-5 text-center">
              <p className="font-serif text-[15px] font-semibold text-cream-50">호감도 테스트</p>
              <p className="mt-1.5 text-[11px] leading-5 text-blush-100/90">
                MBTI·사주·실제 대화를 한 번에 분석해요.
              </p>
              <Link
                href="/test"
                className="mt-4 inline-flex w-full justify-center rounded-full bg-cream-50 px-4 py-2.5 text-[12px] font-semibold text-wine-600"
              >
                시작하기
              </Link>
            </div>
          </aside>
        </div>
      </article>
    </>
  );
}
