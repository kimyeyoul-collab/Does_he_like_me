import type { Metadata } from 'next';
import Link from 'next/link';
import { allIlju } from '@/lib/ilju';
import { STEMS, STEMS_HANJA } from '@/lib/saju';
import { JsonLd } from '@/components/JsonLd';
import { canonical } from '@/lib/site';

export const metadata: Metadata = {
  title: '사주 일주 연애 성향 — 60갑자 전체 보기',
  description:
    '갑자부터 계해까지 60갑자 일주별 기본 성격과 연애 성향, 좋아하는 사람에게 보이는 행동, 연락 스타일, 잘 맞는 일주를 같은 기준으로 정리했습니다.',
  alternates: { canonical: canonical('/saju') },
};

export default function SajuIndexPage() {
  const iljus = allIlju();
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: '사주 일주 연애 성향 60갑자',
          url: canonical('/saju'),
          hasPart: iljus.map((i) => ({
            '@type': 'Article',
            headline: `${i.name}일주 연애 성향`,
            url: canonical(`/saju/${i.slug}`),
          })),
        }}
      />

      <section className="bg-blush-gradient">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow">Saju Study</p>
          <h1 className="mt-4 max-w-2xl font-serif text-[32px] font-semibold leading-[1.3] tracking-tight text-charcoal-900 sm:text-[42px]">
            태어난 날의 간지가
            <br />
            연애의 결을 보여 준다
          </h1>
          <p className="mt-5 max-w-xl text-[14px] leading-7 text-charcoal-600">
            사주에서 ‘나’를 나타내는 것은 태어난 날의 천간(일간)과 지지(일지)입니다. 두 글자를 합친 것이 일주이고,
            같은 일주는 관계에서 비슷한 방식으로 마음을 표현합니다.
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link href="/test" className="btn-primary !py-2.5 text-[12px]">
              내 일주로 분석하기
            </Link>
            <Link href="/dating-guide/saju-compatibility" className="btn-ghost !py-2.5 text-[12px]">
              사주 궁합 보는 법
            </Link>
          </div>
        </div>
      </section>

      <div className="container-page py-14">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ['일간', '태어난 날의 천간. 목·화·토·금·수와 음양으로 성향의 중심을 이룹니다.'],
            ['일지', '배우자궁. 관계에서 드러나는 태도와 잘 맞는 상대를 보여 줍니다.'],
            ['일주', '일간과 일지를 합친 60가지 조합. 이 페이지에서 유형별로 확인할 수 있어요.'],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-2xl border border-blush-200/60 bg-white/70 p-5">
              <p className="text-[12px] font-semibold text-wine-600">{title}</p>
              <p className="mt-1.5 text-[11.5px] leading-6 text-charcoal-500">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 space-y-12">
          {STEMS.map((stem, stemIndex) => {
            const group = iljus.filter((i) => i.index % 10 === stemIndex);
            return (
              <section key={stem}>
                <div className="flex items-end justify-between gap-4 border-b border-blush-200/70 pb-3">
                  <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                    {stem}일간 <span className="ml-1 text-[12px] font-normal text-charcoal-400">{STEMS_HANJA[stemIndex]}</span>
                  </h2>
                  <span className="text-[10.5px] text-charcoal-400">{group.length}개 일주</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                  {group.map((i) => (
                    <Link
                      key={i.slug}
                      href={`/saju/${i.slug}`}
                      className="group rounded-2xl border border-blush-200/60 bg-white/70 p-3.5 transition hover:-translate-y-0.5 hover:border-wine-600/25 hover:bg-white"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-[15px] font-semibold text-charcoal-900">{i.name}</span>
                        <span className="text-[9.5px] tracking-widest text-charcoal-300">{i.hanja}</span>
                      </div>
                      <p className="mt-1.5 text-[10.5px] font-medium text-wine-600">{i.keyword}</p>
                      <p className="mt-1 line-clamp-2 text-[10.5px] leading-4 text-charcoal-500">{i.oneLiner}</p>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <div className="mt-14 rounded-2xl bg-cream-100/70 p-5 text-[11.5px] leading-6 text-charcoal-500">
          일주는 만세력에서 태어난 날의 60갑자를 계산해 정해집니다. 이 서비스는 1900년 1월 1일(갑술일) 기준
          오프셋과 절기(태양 황경)를 사용해 계산하며, 같은 생년월일이면 항상 같은 결과가 나옵니다. 사주 해석은
          전통 명리학 자료를 바탕으로 한 참고 내용입니다.
        </div>
      </div>
    </>
  );
}
