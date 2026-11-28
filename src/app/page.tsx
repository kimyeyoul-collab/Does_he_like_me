import Link from 'next/link';
import type { Metadata } from 'next';
import SectionHeading from '@/components/SectionHeading';
import FaqAccordion from '@/components/FaqAccordion';
import ScoreRing from '@/components/ScoreRing';
import { JsonLd } from '@/components/JsonLd';
import { FAQ_HOME } from '@/lib/faq';
import { MBTI_TYPES } from '@/lib/mbti';
import { allIlju } from '@/lib/ilju';
import { GUIDES } from '@/lib/guides';
import { SITE, canonical } from '@/lib/site';

export const metadata: Metadata = {
  title: '걔가 날 좋아할 확률 | MBTI · 사주 · 카톡 대화 호감도 분석',
  description: SITE.description,
  alternates: { canonical: canonical('/') },
};

const FEATURED_TYPES = ['INTJ', 'ENFP', 'INFJ', 'ESTP', 'ISFJ', 'ENTP', 'ISFP', 'ENTJ'];
const FEATURED_ILJU = ['갑자', '무인', '신유', '계해', '병오', '기묘'];

export default function HomePage() {
  const types = MBTI_TYPES.filter((t) => FEATURED_TYPES.includes(t.code));
  const iljus = allIlju().filter((i) => FEATURED_ILJU.includes(i.name));

  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: SITE.name,
            alternateName: SITE.englishName,
            url: canonical('/'),
            description: SITE.description,
            inLanguage: 'ko-KR',
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQ_HOME.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
        ]}
      />

      {/* HERO */}
      <section className="relative overflow-hidden bg-blush-gradient">
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-blush-200/50 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 top-32 h-80 w-80 rounded-full bg-cream-200/70 blur-3xl" />
        <div className="container-page relative grid gap-14 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-28">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-wine-600/15 bg-white/60 px-3.5 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-wine-600" />
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-wine-600">
                Love Signal Report
              </span>
            </div>
            <h1 className="mt-6 font-serif text-[38px] font-semibold leading-[1.22] tracking-tight text-charcoal-900 sm:text-[54px] lg:text-[58px]">
              걔가 나를
              <br />
              좋아할 확률은?
            </h1>
            <p className="mt-6 max-w-md text-[15px] leading-7 text-charcoal-700 sm:text-base">
              사주, MBTI, 실제 대화를 분석해
              <br className="hidden sm:block" /> 상대방의 숨겨진 호감 신호를 알아보세요.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/test" className="btn-primary w-full sm:w-auto">
                내 호감도 분석하기
                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
              <div className="flex gap-2">
                <Link href="/mbti" className="btn-ghost flex-1 sm:flex-none">
                  MBTI별 연애 스타일
                </Link>
                <Link href="/saju" className="btn-ghost flex-1 sm:flex-none">
                  사주 궁합
                </Link>
              </div>
            </div>

            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-wine-600/10 pt-6">
              {[
                ['10가지', '대화 분석 지표'],
                ['60갑자', '일주별 해석'],
                ['16유형', 'MBTI 연애 데이터'],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="font-serif text-lg font-semibold text-wine-600">{value}</dt>
                  <dd className="mt-1 text-[11px] leading-4 text-charcoal-500">{label}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* 리포트 미리보기 카드 */}
          <div className="relative mx-auto w-full max-w-[420px]">
            <div className="absolute -right-3 -top-3 h-16 w-16 rounded-full bg-blush-300/50 blur-xl" />
            <div className="relative rotate-[1.2deg] rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-card backdrop-blur">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.26em] text-wine-600/80">
                    Your Love Signal
                  </p>
                  <p className="mt-1.5 font-serif text-[17px] font-semibold text-charcoal-900">
                    지윤 ♥ 도현
                  </p>
                </div>
                <span className="rounded-full bg-blush-100 px-2.5 py-1 text-[10px] font-semibold text-wine-600">
                  신뢰도 보통
                </span>
              </div>

              <div className="mt-6 flex items-center gap-5">
                <ScoreRing value={73} size={132} stroke={9} label="Score" />
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-[15px] font-semibold leading-6 text-charcoal-900">
                    호감 신호가 꽤 보여요
                  </p>
                  <p className="mt-2 text-[11.5px] leading-5 text-charcoal-500">
                    먼저 묻는 질문과 대화를 잇는 태도가 보여요.
                  </p>
                  <div className="mt-3 space-y-1.5">
                    {[
                      ['대화 패턴', 78],
                      ['실제 행동', 82],
                      ['사주 궁합', 68],
                    ].map(([label, v]) => (
                      <div key={label as string} className="flex items-center gap-2">
                        <span className="w-14 text-[9.5px] text-charcoal-400">{label}</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-blush-100">
                          <span
                            className="block h-full rounded-full bg-wine-600/70"
                            style={{ width: `${v}%` }}
                          />
                        </span>
                        <span className="w-6 text-right text-[9.5px] font-medium text-charcoal-700">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2.5 border-t border-blush-200/70 pt-4">
                {[
                  ['기억', '“지난주에 준비한다고 했잖아”'],
                  ['만남', '“토요일 11시 어때?”'],
                ].map(([tag, quote]) => (
                  <div key={tag} className="flex items-start gap-2.5">
                    <span className="mt-0.5 rounded-md bg-wine-600/8 px-1.5 py-0.5 text-[9px] font-semibold text-wine-600">
                      {tag}
                    </span>
                    <p className="text-[11px] leading-5 text-charcoal-700">{quote}</p>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-4 text-center text-[10px] text-charcoal-400">
              실제 분석 결과 예시 · 점수는 참고 지표입니다
            </p>
          </div>
        </div>
      </section>

      {/* 신뢰 스트립 */}
      <section className="border-y border-blush-200/60 bg-cream-50/80">
        <div className="container-page grid gap-6 py-7 sm:grid-cols-3">
          {[
            ['기기 안에서만', '입력한 대화 원문은 서버로 전송되지 않아요'],
            ['만세력 계산', '절기와 일진을 직접 계산해 사주를 만들어요'],
            ['근거 있는 신호', '모든 호감 신호에 실제 대화 문장을 붙여요'],
          ].map(([title, desc]) => (
            <div key={title} className="flex items-start gap-3">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blush-100 text-wine-600">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <path d="M2.5 8.5 6 12l7.5-8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <p className="text-[12.5px] font-semibold text-charcoal-900">{title}</p>
                <p className="mt-0.5 text-[11.5px] leading-5 text-charcoal-500">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW */}
      <section className="container-page pt-20 sm:pt-24">
        <SectionHeading
          eyebrow="How it works"
          title="세 가지를 모으면, 하나의 리포트가 됩니다"
          description="사주와 MBTI는 성향의 결을 보고, 실제 대화는 지금의 온도를 봅니다. 셋을 겹쳐야 ‘친절한 사람’과 ‘나에게 관심 있는 사람’이 구분됩니다."
        />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            {
              no: '01',
              title: '두 사람의 정보',
              desc: '별명, MBTI, 생년월일과 출생시간, 태어난 지역. 출생시간을 몰라도 시주만 빼고 분석합니다.',
              href: '/test',
              chip: '약 2분',
            },
            {
              no: '02',
              title: '실제 대화 추가',
              desc: '카카오톡 TXT 업로드 또는 붙여넣기. 샘플 대화로 먼저 체험해 볼 수도 있어요.',
              href: '/test',
              chip: '선택',
            },
            {
              no: '03',
              title: '호감도 리포트',
              desc: 'LOVE SIGNAL SCORE, 신뢰도, 긍정·주의 신호와 실제 대화 근거까지 한 번에 확인합니다.',
              href: '/test',
              chip: '결과',
            },
          ].map((step) => (
            <Link
              key={step.no}
              href={step.href}
              className="group relative overflow-hidden rounded-3xl border border-blush-200/70 bg-white/70 p-6 transition hover:-translate-y-0.5 hover:border-blush-300 hover:shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="font-serif text-2xl text-blush-300">{step.no}</span>
                <span className="rounded-full bg-cream-100 px-2.5 py-1 text-[10px] font-medium text-charcoal-500">
                  {step.chip}
                </span>
              </div>
              <h3 className="mt-6 font-serif text-lg font-semibold text-charcoal-900">{step.title}</h3>
              <p className="mt-2 text-[13px] leading-6 text-charcoal-500">{step.desc}</p>
              <span className="mt-5 inline-flex items-center gap-1 text-[12px] font-semibold text-wine-600">
                시작하기
                <svg viewBox="0 0 16 16" className="h-3 w-3 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* MBTI */}
      <section className="container-page pt-20 sm:pt-24">
        <SectionHeading
          eyebrow="MBTI Study"
          title="좋아할 때만 달라지는 행동이 있다"
          description="같은 INTJ라도 좋아하는 사람 앞에서는 연락 패턴이 달라집니다. 유형별로 ‘평소’와 ‘좋아할 때’를 나눠 정리했습니다."
          action={
            <Link href="/mbti" className="btn-ghost">
              16유형 전체 보기
            </Link>
          }
        />
        <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {types.map((t) => (
            <Link
              key={t.code}
              href={`/mbti/${t.code.toLowerCase()}`}
              className="group rounded-2xl border border-blush-200/70 bg-white/70 p-4 transition hover:-translate-y-0.5 hover:border-wine-600/30 hover:bg-white"
            >
              <div className="flex items-center justify-between">
                <span className="font-serif text-[15px] font-semibold tracking-wide text-wine-600">{t.code}</span>
                <span className="text-[9px] font-medium text-charcoal-400">{t.group}</span>
              </div>
              <p className="mt-1 text-[11.5px] font-medium text-charcoal-700">{t.nickname}</p>
              <p className="mt-2 line-clamp-2 text-[11px] leading-5 text-charcoal-500">{t.tagline}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* SAJU */}
      <section className="mt-20 bg-cream-100/70 py-20 sm:mt-24">
        <div className="container-page">
          <SectionHeading
            eyebrow="Saju Study"
            title="일주로 읽는 연애의 결"
            description="태어난 날의 간지(일주)는 관계에서 드러나는 기본 성향을 보여 줍니다. 60갑자 전체를 같은 기준으로 해석했어요."
            action={
              <Link href="/saju" className="btn-ghost">
                60일주 전체 보기
              </Link>
            }
          />
          <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {iljus.map((i) => (
              <Link
                key={i.slug}
                href={`/saju/${i.slug}`}
                className="group flex items-center gap-4 rounded-2xl border border-blush-200/60 bg-white/80 p-4 transition hover:border-wine-600/25 hover:shadow-soft"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blush-100 font-serif text-[13px] font-semibold text-wine-600">
                  {i.hanja}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-charcoal-900">
                    {i.name}일주 <span className="ml-1 text-[10px] font-normal text-charcoal-400">{i.keyword}</span>
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-5 text-charcoal-500">{i.oneLiner}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CHAT EXAMPLE */}
      <section className="container-page pt-20 sm:pt-24">
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <p className="eyebrow">Conversation Analysis</p>
            <h2 className="mt-3 font-serif text-[26px] font-semibold leading-[1.35] text-charcoal-900 sm:text-[32px]">
              “좋아하는 것 같기도 하고…”
              <br />
              이제 문장으로 확인하세요
            </h2>
            <p className="mt-4 text-[14px] leading-7 text-charcoal-500">
              카톡 대화에서 선톡 방향, 답장 속도, 질문, 대화 지속성, 기억력, 만남 제안까지 10가지 지표를
              계산합니다. 결과에는 추측이 아니라 실제 문장이 근거로 붙어요.
            </p>
            <ul className="mt-6 space-y-2.5">
              {[
                '선톡 비율과 답장 속도 변화',
                '질문 빈도와 대화 지속성',
                '이전 대화를 기억하는 표현',
                '만남 제안의 구체성',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5 text-[13px] text-charcoal-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-wine-600" />
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/dating-guide/kakao-signals" className="mt-7 inline-flex items-center gap-1.5 text-[13px] font-semibold text-wine-600">
              카톡 호감 신호 12가지 읽기
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>

          <div className="rounded-[28px] border border-blush-200/70 bg-white/80 p-5 shadow-card sm:p-7">
            <div className="flex items-center justify-between border-b border-blush-200/60 pb-3">
              <p className="text-[11px] font-semibold text-charcoal-700">카카오톡 대화 분석 예시</p>
              <span className="text-[10px] text-charcoal-400">이름 마스킹 적용</span>
            </div>
            <div className="mt-4 space-y-3">
              <div className="flex justify-start">
                <div className="max-w-[78%] rounded-2xl rounded-tl-md bg-cream-100 px-4 py-2.5 text-[12.5px] leading-6 text-charcoal-700">
                  오늘 발표 있었다며
                  <br />
                  어떻게 됐어? 😊
                </div>
              </div>
              <div className="flex justify-end">
                <div className="max-w-[78%] rounded-2xl rounded-tr-md bg-blush-200 px-4 py-2.5 text-[12.5px] leading-6 text-charcoal-900">
                  ㅋㅋ 기억하고 있었어? 무사히 끝났어
                </div>
              </div>
              <div className="flex justify-start">
                <div className="max-w-[78%] rounded-2xl rounded-tl-md bg-cream-100 px-4 py-2.5 text-[12.5px] leading-6 text-charcoal-700">
                  당연히 기억하지, 지난주에 계속 준비한다고 했잖아
                  <br />
                  커피라도 사줄라고
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2 rounded-2xl bg-blush-50/70 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-wine-600">Detected</p>
              {[
                ['이전 대화 기억', '“지난주에 준비한다고 했잖아”'],
                ['먼저 다가가는 제안', '“커피라도 사줄라고”'],
              ].map(([t, q]) => (
                <div key={t} className="flex items-start gap-2">
                  <span className="mt-0.5 rounded bg-white px-1.5 py-0.5 text-[9px] font-semibold text-wine-600">{t}</span>
                  <p className="text-[11px] leading-5 text-charcoal-700">{q}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* GUIDES */}
      <section className="container-page pt-20 sm:pt-24">
        <SectionHeading
          eyebrow="Dating Guide"
          title="읽어 두면 덜 헷갈리는 관계의 기준"
          action={
            <Link href="/dating-guide" className="btn-ghost">
              가이드 전체
            </Link>
          }
        />
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {GUIDES.slice(0, 4).map((g) => (
            <Link
              key={g.slug}
              href={`/dating-guide/${g.slug}`}
              className="group rounded-2xl border border-blush-200/60 bg-white/60 p-5 transition hover:border-wine-600/25 hover:bg-white"
            >
              <div className="flex items-center gap-2 text-[10px] font-medium text-wine-600">
                <span>{g.category}</span>
                <span className="text-charcoal-300">·</span>
                <span className="text-charcoal-400">{g.readMinutes}분</span>
              </div>
              <h3 className="mt-2 text-[14px] font-semibold leading-6 text-charcoal-900 group-hover:text-wine-600">
                {g.title}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-[12px] leading-5 text-charcoal-500">{g.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page pt-20 sm:pt-24">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading eyebrow="FAQ" title="자주 묻는 질문" description="분석 방식과 개인정보 처리에 대해 가장 많이 받는 질문이에요." />
          <div className="space-y-2.5">
            {FAQ_HOME.map((f) => (
              <FaqAccordion key={f.q} q={f.q} a={f.a} />
            ))}
            <Link href="/faq" className="inline-flex items-center gap-1 pt-2 text-[12.5px] font-semibold text-wine-600">
              전체 FAQ 보기
              <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page pt-20 sm:pt-24">
        <div className="relative overflow-hidden rounded-[32px] bg-wine-600 px-6 py-14 text-center sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -left-10 -top-10 h-48 w-48 rounded-full bg-blush-300/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 right-0 h-56 w-56 rounded-full bg-blush-300/15 blur-2xl" />
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-blush-200">Start your report</p>
          <h2 className="mt-4 font-serif text-[27px] font-semibold leading-[1.4] text-cream-50 sm:text-[34px]">
            그 사람의 마음,
            <br className="sm:hidden" /> 추측 대신 근거로 확인해 보세요
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-[13px] leading-6 text-blush-100/90">
            정보 입력 2분, 대화는 붙여넣기만 하면 됩니다. 결과는 내 기기에만 저장돼요.
          </p>
          <Link
            href="/test"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-cream-50 px-7 py-3.5 text-[14px] font-semibold text-wine-600 transition hover:bg-white"
          >
            내 호감도 분석하기
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <p className="mt-4 text-[10.5px] text-blush-100/70">무료 · 회원가입 없이 · 기기 안에서만 처리</p>
        </div>
      </section>
    </>
  );
}
