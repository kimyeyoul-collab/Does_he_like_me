import type { Metadata } from 'next';
import Link from 'next/link';
import { FAQ_ALL, FAQ_HOME } from '@/lib/faq';
import FaqAccordion from '@/components/FaqAccordion';
import { JsonLd } from '@/components/JsonLd';
import { canonical } from '@/lib/site';

export const metadata: Metadata = {
  title: '자주 묻는 질문',
  description:
    '호감도 분석 방식, 카카오톡 대화 파일 형식, 사주 계산 기준, 개인정보 처리까지. 서비스 이용 전에 가장 많이 묻는 질문을 정리했습니다.',
  alternates: { canonical: canonical('/faq') },
};

export default function FaqPage() {
  const all = [...FAQ_HOME, ...FAQ_ALL.flatMap((c) => c.items)];
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: all.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        }}
      />

      <section className="border-b border-mist-200">
        <div className="container-page max-w-3xl py-14 sm:py-20">
          <p className="eyebrow">자주 묻는 질문</p>
          <h1 className="mt-4 text-[33px] font-extrabold leading-[1.22] tracking-tightest text-ink-900 sm:text-[42px]">
            자주 묻는 질문
          </h1>
          <p className="mt-4 text-[14px] leading-7 text-ink-500">
            분석 방식과 개인정보 처리에 대해 가장 많이 받는 질문입니다. 더 궁금한 점은 문의 페이지를 이용해
            주세요.
          </p>
        </div>
      </section>

      <div className="container-page max-w-3xl py-12">
        {FAQ_ALL.map((group) => (
          <section key={group.category} className="mb-10">
            <h2 className="text-xl font-extrabold text-ink-900">{group.category}</h2>
            <div className="mt-4 space-y-2.5">
              {group.items.map((f) => (
                <FaqAccordion key={f.q} q={f.q} a={f.a} />
              ))}
            </div>
          </section>
        ))}

        <section className="rounded-3xl bg-mist-100 p-6">
          <h2 className="text-lg font-extrabold text-ink-900">아직 궁금한 점이 있다면</h2>
          <p className="mt-2 text-[12.5px] leading-6 text-ink-500">
            서비스 이용 중 문제가 생기면 문의 페이지를 확인해 주세요. 개인정보 처리에 대한 자세한 내용은
            개인정보처리방침에 정리되어 있습니다.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/contact" className="btn-ghost !py-2 text-[12px]">
              문의하기
            </Link>
            <Link href="/privacy" className="btn-ghost !py-2 text-[12px]">
              개인정보처리방침
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
