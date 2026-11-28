import Link from 'next/link';

const NAV = [
  { href: '/test', label: '호감도 테스트' },
  { href: '/mbti', label: 'MBTI 연애' },
  { href: '/saju', label: '사주 일주' },
  { href: '/dating-guide', label: '연애 심리' },
  { href: '/faq', label: '자주 묻는 질문' },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-mist-200 bg-white/90 backdrop-blur-md">
      <div className="container-page flex h-14 items-center justify-between gap-4 sm:h-16">
        <Link href="/" className="flex items-center gap-2.5" aria-label="홈으로">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-ink-900">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-olive-300" aria-hidden="true" fill="currentColor">
              <path d="M12 21s-7.5-4.7-9.3-9A5.3 5.3 0 0 1 12 6.4 5.3 5.3 0 0 1 21.3 12C19.5 16.3 12 21 12 21Z" />
            </svg>
          </span>
          <span className="text-[15.5px] font-extrabold tracking-tightest text-ink-900">걔가 날 좋아할 확률</span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="주요 메뉴">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[13.5px] font-medium text-ink-600 transition hover:text-ink-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Link href="/test" className="btn-primary hidden !px-5 !py-2.5 text-[13px] sm:inline-flex">
          분석 시작
        </Link>
      </div>

      <div className="border-t border-mist-200 md:hidden">
        <nav className="no-scrollbar container-page flex gap-1 overflow-x-auto py-2" aria-label="모바일 메뉴">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-full px-3 py-1.5 text-[12.5px] font-medium text-ink-500"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
