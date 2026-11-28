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
import { SITE, asset, canonical } from '@/lib/site';

export const metadata: Metadata = {
  title: '걔가 날 좋아할 확률 | MBTI · 사주 · 카톡 대화 호감도 분석',
  description: SITE.description,
  alternates: { canonical: canonical('/') },
};

const FEATURED_TYPES = ['INTJ', 'ENFP', 'INFJ', 'ESTP', 'ISFJ', 'ENTP', 'ISFP', 'ENTJ'];
const FEATURED_ILJU = ['갑자', '무인', '신유', '계해', '병오', '기묘'];

function Arrow({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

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
      <section className="relative overflow-hidden">
        <div className="container-page relative grid gap-14 pb-16 pt-14 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:pb-24">
          <div>
            <div className="flex max-w-[460px] items-end justify-between gap-3 sm:max-w-[520px] sm:gap-6 lg:max-w-none">
              <h1 className="text-[40px] font-extrabold leading-[1.14] tracking-tightest text-ink-900 sm:text-[58px] lg:text-[62px]">
                걔가 나를
                <br />
                좋아할까?
              </h1>
              {/* 제목 옆에서 같이 고민하는 고양이 */}
              <span className="mb-1 shrink-0 sm:mb-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={asset('/mascot-curious.png')}
                  alt="턱을 괴고 고민하는 검은 고양이 마스코트"
                  width={600}
                  height={600}
                  className="h-[100px] w-auto select-none drop-shadow-[0_12px_16px_rgba(17,18,20,0.16)] sm:h-[124px] lg:h-[146px]"
                />
              </span>
            </div>
            <p className="mt-6 max-w-md text-[15px] leading-7 text-ink-500 sm:text-[16px] sm:leading-8">
              사주와 MBTI, 그리고 실제 카톡 대화까지.
              <br className="hidden sm:block" /> 세 가지를 겹쳐서 지금의 마음을 확인합니다.
            </p>

            <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
              <Link href="/test" className="btn-primary w-full !py-4 sm:w-auto !px-7">
                호감도 테스트 시작
                <Arrow />
              </Link>
              <Link href="/analysis/result" className="btn-ghost w-full sm:w-auto">
                결과 예시 보기
              </Link>
            </div>
            <p className="mt-4 text-[12px] text-ink-400">
              두 사람 정보만 있으면 2분 · 회원가입 없이 무료
            </p>

            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-mist-200 pt-6">
              {[
                ['10가지', '대화 분석 지표'],
                ['60갑자', '일주별 해석'],
                ['16유형', 'MBTI 연애'],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="text-[17px] font-extrabold tracking-tightest text-ink-900">{value}</dt>
                  <dd className="mt-1 text-[11.5px] leading-4 text-ink-400">{label}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* 리포트 예시 카드 + 마스코트 */}
          <div className="relative mx-auto w-full max-w-[430px]">
            <div className="-mb-3 flex justify-center sm:-mb-4 lg:justify-end">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={asset('/mascot.png')}
                alt="편지를 든 검은 고양이 마스코트"
                width={800}
                height={800}
                className="h-[186px] w-auto select-none drop-shadow-[0_18px_24px_rgba(17,18,20,0.18)] sm:h-[220px] lg:h-[248px]"
              />
            </div>
            <div className="relative rounded-[28px] border border-mist-200 bg-white p-6 shadow-card sm:p-7">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-olive-700">분석 예시</p>
                  <p className="mt-1.5 text-[18px] font-extrabold tracking-tightest text-ink-900">
                    지윤 <span className="text-olive-500">♥</span> 도현
                  </p>
                </div>
                <span className="rounded-full bg-mist-100 px-2.5 py-1 text-[10.5px] font-semibold text-ink-500">
                  대화 포함
                </span>
              </div>

              <div className="mt-6 flex items-center gap-5">
                <ScoreRing value={73} size={126} stroke={8} label="호감도" />
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-bold leading-6 text-ink-900">호감 신호가 꽤 보여요</p>
                  <p className="mt-1.5 text-[11.5px] leading-5 text-ink-500">
                    먼저 묻는 질문과 대화를 잇는 태도가 보여요.
                  </p>
                  <div className="mt-3.5 space-y-2">
                    {[
                      ['대화 패턴', 78],
                      ['실제 행동', 82],
                      ['사주 궁합', 68],
                    ].map(([label, v]) => (
                      <div key={label as string} className="flex items-center gap-2">
                        <span className="w-14 text-[10px] text-ink-400">{label}</span>
                        <span className="h-1 flex-1 overflow-hidden rounded-full bg-mist-200">
                          <span className="block h-full rounded-full bg-olive-600" style={{ width: `${v}%` }} />
                        </span>
                        <span className="tnum w-6 text-right text-[10px] font-semibold text-ink-600">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2.5 border-t border-mist-200 pt-4">
                {[
                  ['기억', '“지난주에 준비한다고 했잖아”'],
                  ['만남', '“토요일 11시 어때?”'],
                ].map(([tag, quote]) => (
                  <div key={tag} className="flex items-start gap-2.5">
                    <span className="mt-0.5 shrink-0 rounded bg-olive-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-olive-700">
                      {tag}
                    </span>
                    <p className="text-[11.5px] leading-5 text-ink-600">{quote}</p>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-4 text-center text-[10.5px] text-ink-400">
              실제 결과 화면을 요약한 예시입니다 · 점수는 참고 지표
            </p>
          </div>
        </div>
      </section>

      {/* 신뢰 스트립 */}
      <section className="border-y border-mist-200">
        <div className="container-page grid gap-6 py-7 sm:grid-cols-3">
          {[
            ['기기 안에서만', '입력한 대화 원문은 서버로 전송되지 않아요'],
            ['만세력 계산', '절기와 일진을 직접 계산해 사주를 만들어요'],
            ['근거 있는 신호', '호감 신호마다 실제 대화 문장을 붙여요'],
          ].map(([title, desc]) => (
            <div key={title} className="flex items-start gap-3">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-olive-50 text-olive-700">
                <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <path d="M2.5 8.5 6 12l7.5-8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <p className="text-[12.5px] font-semibold text-ink-900">{title}</p>
                <p className="mt-0.5 text-[11.5px] leading-5 text-ink-500">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 무엇을 알 수 있나 */}
      <section className="container-page pt-20">
        <SectionHeading
          align="center"
          eyebrow="리포트 구성"
          title="한 장에 정리되는 세 가지"
          description="대화의 온도, 성향의 결, 태어난 날의 기운을 각각 따로 보고 마지막에 겹쳐 읽습니다."
        />
        <div className="mt-11 grid gap-4 sm:grid-cols-3">
          {[
            {
              title: '대화 신호',
              desc: '선톡 방향, 답장 속도, 질문 빈도, 만남 제안까지 10가지 지표를 실제 문장과 함께.',
              icon: (
                <path d="M3 5.5h14v9H9l-4 3v-3H3z" strokeLinecap="round" strokeLinejoin="round" />
              ),
            },
            {
              title: '성향 비교',
              desc: '두 사람의 MBTI가 만났을 때 생기는 표현 차이와 오해 지점을 짚어 줍니다.',
              icon: (
                <>
                  <circle cx="7" cy="7" r="2.6" />
                  <circle cx="14" cy="9" r="2.2" />
                  <path d="M3 17c0-2.2 1.8-3.6 4-3.6s4 1.4 4 3.6M12 17c0-1.8 1.3-3 3-3s3 1.1 3 2.6" strokeLinecap="round" />
                </>
              ),
            },
            {
              title: '사주 궁합',
              desc: '일주와 배우자궁, 오행의 합과 충을 계산해 관계의 결을 해석합니다.',
              icon: (
                <>
                  <circle cx="10" cy="10" r="6.5" />
                  <path d="M10 3.5c2.4 2 2.4 11 0 13M10 3.5c-2.4 2-2.4 11 0 13M3.5 10h13" strokeLinecap="round" />
                </>
              ),
            },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-mist-200 p-6">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-olive-50 text-olive-700">
                <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
                  {item.icon}
                </svg>
              </span>
              <h3 className="mt-5 text-[16px] font-bold tracking-tight text-ink-900">{item.title}</h3>
              <p className="mt-2 text-[12.5px] leading-6 text-ink-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW */}
      <section className="container-page pt-20">
        <SectionHeading
          eyebrow="진행 순서"
          title="세 단계면 끝납니다"
          description="사주와 MBTI는 성향의 결을 보고, 실제 대화는 지금의 온도를 봅니다. 셋을 겹쳐야 ‘친절한 사람’과 ‘나에게 관심 있는 사람’이 구분됩니다."
        />
        <div className="mt-9 grid gap-3 md:grid-cols-3">
          {[
            {
              no: '01',
              title: '두 사람 정보',
              desc: '별명, MBTI, 생년월일과 출생시간, 태어난 지역. 출생시간을 몰라도 시주만 빼고 봅니다.',
              chip: '약 2분',
            },
            {
              no: '02',
              title: '실제 대화 추가',
              desc: '카카오톡 TXT 업로드 또는 붙여넣기. 샘플 대화로 먼저 해볼 수도 있어요.',
              chip: '선택',
            },
            {
              no: '03',
              title: '호감도 리포트',
              desc: '점수와 신뢰도, 긍정·주의 신호, 근거 문장까지 한 번에 확인합니다.',
              chip: '결과',
            },
          ].map((step) => (
            <Link
              key={step.no}
              href="/test"
              className="group rounded-2xl border border-mist-200 bg-white p-6 transition hover:border-ink-900"
            >
              <div className="flex items-center justify-between">
                <span className="tnum text-[12px] font-bold text-olive-700">{step.no}</span>
                <span className="rounded-full bg-mist-100 px-2.5 py-1 text-[10.5px] font-medium text-ink-500">
                  {step.chip}
                </span>
              </div>
              <h3 className="mt-7 text-[17px] font-bold tracking-tight text-ink-900">{step.title}</h3>
              <p className="mt-2 text-[12.5px] leading-6 text-ink-500">{step.desc}</p>
              <span className="mt-5 inline-flex items-center gap-1 text-[12px] font-semibold text-ink-900">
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
      <section className="container-page pt-20">
        <SectionHeading
          eyebrow="MBTI"
          title="좋아할 때만 달라지는 행동이 있다"
          description="같은 INTJ라도 좋아하는 사람 앞에서는 연락 패턴이 달라집니다. 유형별로 ‘평소’와 ‘좋아할 때’를 나눠 정리했습니다."
          action={
            <Link href="/mbti" className="btn-ghost">
              16유형 전체
            </Link>
          }
        />
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {types.map((t) => (
            <Link
              key={t.code}
              href={`/mbti/${t.code.toLowerCase()}`}
              className="group rounded-2xl border border-mist-200 p-5 transition hover:border-ink-900 hover:bg-mist-50"
            >
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-extrabold tracking-tight text-ink-900">{t.code}</span>
                <span className="text-[10px] font-medium text-ink-400">{t.group}</span>
              </div>
              <p className="mt-1 text-[11.5px] font-medium text-olive-700">{t.nickname}</p>
              <p className="mt-2.5 line-clamp-2 text-[11.5px] leading-5 text-ink-500">{t.tagline}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* SAJU */}
      <section className="mt-20 border-y border-mist-200 bg-mist-50 py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="사주"
            title="일주로 읽는 연애의 결"
            description="태어난 날의 간지(일주)는 관계에서 드러나는 기본 성향을 보여 줍니다. 60갑자 전체를 같은 기준으로 해석했어요."
            action={
              <Link href="/saju" className="btn-ghost">
                60일주 전체
              </Link>
            }
          />
          <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {iljus.map((i) => (
              <Link
                key={i.slug}
                href={`/saju/${i.slug}`}
                className="group flex items-center gap-4 rounded-2xl border border-mist-200 bg-white p-4 transition hover:border-ink-900"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-olive-50 text-[13px] font-bold text-olive-800">
                  {i.hanja}
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-ink-900">
                    {i.name}일주{' '}
                    <span className="ml-1 text-[10.5px] font-normal text-ink-400">{i.keyword}</span>
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-5 text-ink-500">{i.oneLiner}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CHAT EXAMPLE */}
      <section className="container-page pt-20">
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <p className="eyebrow">대화 분석</p>
            <h2 className="mt-3 text-[26px] font-extrabold leading-[1.32] tracking-tightest text-ink-900 sm:text-[32px]">
              “좋아하는 것 같기도 하고”
              <br />
              이제 문장으로 확인하세요
            </h2>
            <p className="mt-4 text-[14px] leading-7 text-ink-500">
              카톡 대화에서 선톡 방향, 답장 속도, 질문, 대화 지속성, 기억력, 만남 제안까지 10가지 지표를
              계산합니다. 결과에는 추측이 아니라 실제 문장이 근거로 붙어요.
            </p>
            <ul className="mt-6 space-y-2.5">
              {['선톡 비율과 답장 속도 변화', '질문 빈도와 대화 지속성', '이전 대화를 기억하는 표현', '만남 제안의 구체성'].map(
                (item) => (
                  <li key={item} className="flex items-center gap-2.5 text-[13px] text-ink-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-olive-600" />
                    {item}
                  </li>
                ),
              )}
            </ul>
            <Link
              href="/dating-guide/kakao-signals"
              className="mt-7 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-900"
            >
              카톡 호감 신호 12가지 읽기
              <Arrow className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-[26px] border border-mist-200 bg-white p-5 shadow-card sm:p-7">
            <div className="flex items-center justify-between border-b border-mist-200 pb-3">
              <p className="text-[11.5px] font-semibold text-ink-700">카카오톡 대화 분석 예시</p>
              <span className="text-[10px] text-ink-400">이름 가림 적용</span>
            </div>
            <div className="mt-4 space-y-2.5">
              <div className="flex justify-start">
                <div className="max-w-[80%] rounded-2xl rounded-tl-md bg-mist-100 px-4 py-2.5 text-[12.5px] leading-6 text-ink-700">
                  오늘 발표 있었다며
                  <br />
                  어떻게 됐어?
                </div>
              </div>
              <div className="flex justify-end">
                <div className="max-w-[80%] rounded-2xl rounded-tr-md bg-ink-900 px-4 py-2.5 text-[12.5px] leading-6 text-white">
                  ㅋㅋ 기억하고 있었어? 무사히 끝났어
                </div>
              </div>
              <div className="flex justify-start">
                <div className="max-w-[80%] rounded-2xl rounded-tl-md bg-mist-100 px-4 py-2.5 text-[12.5px] leading-6 text-ink-700">
                  당연히 기억하지, 지난주에 계속 준비한다고 했잖아
                  <br />
                  커피라도 사줄라고
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2 rounded-2xl bg-olive-50 p-4">
              <p className="text-[10.5px] font-semibold text-olive-800">포착된 신호</p>
              {[
                ['이전 대화 기억', '“지난주에 준비한다고 했잖아”'],
                ['먼저 다가가는 제안', '“커피라도 사줄라고”'],
              ].map(([t, q]) => (
                <div key={t} className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0 rounded bg-white px-1.5 py-0.5 text-[9.5px] font-semibold text-olive-700">
                    {t}
                  </span>
                  <p className="text-[11px] leading-5 text-ink-600">{q}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* GUIDES */}
      <section className="container-page pt-20">
        <SectionHeading
          eyebrow="연애 심리"
          title="읽어 두면 덜 헷갈리는 기준"
          action={
            <Link href="/dating-guide" className="btn-ghost">
              글 전체
            </Link>
          }
        />
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {GUIDES.slice(0, 4).map((g) => (
            <Link
              key={g.slug}
              href={`/dating-guide/${g.slug}`}
              className="group rounded-2xl border border-mist-200 p-5 transition hover:border-ink-900 hover:bg-mist-50"
            >
              <div className="flex items-center gap-2 text-[10.5px] font-medium text-olive-700">
                <span>{g.category}</span>
                <span className="text-ink-300">·</span>
                <span className="text-ink-400">{g.readMinutes}분</span>
              </div>
              <h3 className="mt-2 text-[14.5px] font-bold leading-6 text-ink-900">{g.title}</h3>
              <p className="mt-1.5 line-clamp-2 text-[12px] leading-5 text-ink-500">{g.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page pt-20">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading
            eyebrow="자주 묻는 질문"
            title="궁금할 만한 것들"
            description="분석 방식과 개인정보 처리에 대해 가장 많이 받는 질문입니다."
          />
          <div className="space-y-2.5">
            {FAQ_HOME.map((f) => (
              <FaqAccordion key={f.q} q={f.q} a={f.a} />
            ))}
            <Link href="/faq" className="inline-flex items-center gap-1 pt-2 text-[12.5px] font-semibold text-ink-900">
              전체 질문 보기
              <Arrow className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page pt-20">
        <div className="card-matte-dark rounded-[28px] px-6 py-14 text-center sm:px-12 sm:py-16">
          <p className="text-[12px] font-semibold text-olive-300">지금 확인해 보세요</p>
          <h2 className="mt-3 text-[26px] font-extrabold leading-[1.35] tracking-tightest text-white sm:text-[34px]">
            그 사람의 마음,
            <br className="sm:hidden" /> 추측 대신 근거로
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-[13px] leading-6 text-ink-200">
            정보 입력 2분, 대화는 붙여넣기만 하면 됩니다. 결과는 내 기기에만 저장돼요.
          </p>
          <Link
            href="/test"
            className="btn-matte-light mt-8 inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-[14px] font-semibold text-ink-900"
          >
            호감도 테스트 시작
            <Arrow />
          </Link>
          <p className="mt-4 text-[11px] text-ink-400">무료 · 회원가입 없이 · 기기 안에서만 처리</p>
        </div>
      </section>
    </>
  );
}
