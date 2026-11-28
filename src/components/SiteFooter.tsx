import Link from 'next/link';

const LINKS = [
  { href: '/test', label: '호감도 테스트' },
  { href: '/mbti', label: 'MBTI 연애' },
  { href: '/saju', label: '사주 일주' },
  { href: '/dating-guide', label: '연애 심리' },
  { href: '/faq', label: '자주 묻는 질문' },
  { href: '/terms', label: '이용약관' },
  { href: '/privacy', label: '개인정보처리방침' },
];

export default function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-mist-200 bg-mist-50">
      <div className="container-page py-12">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="max-w-sm">
            <p className="text-[16px] font-extrabold tracking-tightest text-ink-900">걔가 날 좋아할 확률</p>
            <p className="mt-3 text-[12.5px] leading-6 text-ink-500">
              사주와 MBTI는 전통 해석과 성격 유형을 참고하고, 실제 호감은 대화와 행동을 중심으로 봅니다. 결과는
              재미와 자기 이해를 위한 참고용이며 관계를 단정하지 않습니다.
            </p>
            <p className="mt-3 text-[11.5px] leading-5 text-ink-400">
              대화 분석은 브라우저 안에서만 이루어지고, 입력한 대화 원문은 서버로 전송되지 않습니다.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-10 gap-y-2.5 text-[13px] text-ink-600 sm:grid-cols-3">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="transition hover:text-ink-900">
                {l.label}
              </Link>
            ))}
            <Link href="/contact" className="transition hover:text-ink-900">
              문의
            </Link>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-1.5 border-t border-mist-200 pt-6 text-[11px] text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p className="tnum">© {new Date().getFullYear()} 걔가 날 좋아할 확률</p>
          <p>만 19세 이상 권장 · 의료·법률·심리 상담을 대체하지 않습니다</p>
        </div>
      </div>
    </footer>
  );
}
