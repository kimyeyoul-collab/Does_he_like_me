import Link from 'next/link';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { SITE, asset, canonical } from '@/lib/site';

export const metadata: Metadata = {
  title: '걔가 날 좋아할 확률 | 사주 · MBTI · 카톡 대화 호감도 테스트',
  description: SITE.description,
  alternates: { canonical: canonical('/') },
};

function Arrow({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const TRUST = [
  ['기기 안에서만', '대화 원문은 서버로 전송되지 않아요'],
  ['만세력 계산', '절기와 일진으로 사주를 직접 계산해요'],
  ['근거 있는 신호', '호감 신호마다 실제 대화 문장을 붙여요'],
];

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: SITE.name,
          alternateName: SITE.englishName,
          url: canonical('/'),
          description: SITE.description,
          inLanguage: 'ko-KR',
        }}
      />

      {/* 히어로 — 제목 → 고양이 카드 → 시작 버튼 순서로 읽히게 */}
      <section className="container-page flex flex-1 flex-col content-center pb-10 pt-8 sm:pb-14 sm:pt-14 lg:pb-16">
        <div className="grid gap-7 sm:gap-10 lg:grid-cols-[1.04fr_0.96fr] lg:items-center lg:gap-14">
          {/* 좌: 제목 + 고민하는 고양이 + 한 줄 설명 */}
          <div>
            <div className="flex items-end gap-4 sm:gap-6">
              <h1 className="text-[42px] font-extrabold leading-[1.1] tracking-tightest text-ink-900 sm:text-[58px] lg:text-[64px]">
                걔가 나를
                <br />
                좋아할까?
              </h1>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={asset('/mascot-curious.png')}
                alt="턱을 괴고 고민하는 검은 고양이 마스코트"
                width={600}
                height={600}
                className="mb-1 h-[96px] w-auto shrink-0 select-none drop-shadow-[0_12px_16px_rgba(17,18,20,0.16)] sm:h-[124px] lg:h-[140px]"
              />
            </div>

            <p className="mt-5 text-[15px] leading-7 text-ink-500 sm:text-[16px]">
              사주 · MBTI · 카톡 대화로 지금 마음을 확인해요
            </p>
          </div>

          {/* 우: 편지 든 고양이 + 카드, 그 바로 아래에 시작 버튼 */}
          <div className="relative mx-auto w-full max-w-[380px] lg:max-w-[400px]">
            <div className="-mb-4 flex justify-center lg:justify-end lg:pr-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={asset('/mascot.png')}
                alt="편지를 든 검은 고양이 마스코트"
                width={800}
                height={800}
                className="h-[126px] w-auto select-none drop-shadow-[0_18px_24px_rgba(17,18,20,0.18)] sm:h-[180px] lg:h-[196px]"
              />
            </div>
            <div className="relative rounded-[26px] border border-mist-200 bg-white p-6 shadow-card">
              <p className="text-[15px] font-extrabold tracking-tight text-ink-900">이것만 입력하면 된다냥</p>
              <ul className="mt-3.5 space-y-3">
                <li className="flex items-start gap-2.5 text-[13.5px] leading-6 text-ink-800">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-mist-100 text-[10.5px] font-bold text-ink-600">
                    1
                  </span>
                  상대와 나의 사주와 MBTI
                </li>
                <li className="flex items-start gap-2.5 text-[13.5px] leading-6 text-ink-800">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-mist-100 text-[10.5px] font-bold text-ink-600">
                    2
                  </span>
                  <span>
                    카톡 대화 <span className="text-[11.5px] font-normal text-ink-400">(선택)</span>
                  </span>
                </li>
              </ul>
              <p className="mt-4 border-t border-mist-200 pt-3.5 text-[12.5px] leading-6 text-ink-500">
                사주와 엠비티아이 기반으로 상대의 호감도를 자세하게 분석해준다냥. 대화를 첨부하면 더
                정확하다냥. 입력한 정보는 수집되지 않으니 안심하라냥.
              </p>
            </div>

            {/* 카드 바로 아래 — 매트 3D 다크 버튼 */}
            <div className="mt-6">
              <Link
                href="/test"
                className="btn-primary w-full !px-8 !py-[18px] text-[15.5px]"
              >
                호감도 테스트 시작
                <Arrow className="h-[18px] w-[18px]" />
              </Link>
              <p className="mt-3 text-center text-[12px] text-ink-400">약 2분 · 회원가입 없이 무료</p>
            </div>
          </div>
        </div>
      </section>

      {/* 얇은 신뢰 바 */}
      <section className="border-y border-mist-200 bg-mist-50">
        <div className="container-page grid grid-cols-3 gap-3 py-4 sm:gap-6 sm:py-5">
          {TRUST.map(([title, desc]) => (
            <div key={title} className="flex items-start gap-2 sm:gap-2.5">
              <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-olive-100 text-olive-700 sm:h-5 sm:w-5">
                <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M2.5 8.5 6 12l7.5-8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold text-ink-900 sm:text-[12.5px]">{title}</p>
                <p className="mt-0.5 hidden text-[11.5px] leading-5 text-ink-500 sm:block">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
