import Link from 'next/link';

const NAV = [
  { href: '/test', label: '호감도 테스트' },
  { href: '/mbti', label: 'MBTI 연구소' },
  { href: '/saju', label: '사주 연구소' },
  { href: '/dating-guide', label: '연애 심리' },
  { href: '/faq', label: 'FAQ' },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-blush-200/60 bg-cream-50/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="홈으로">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-blush-200 text-wine-600 transition group-hover:bg-blush-300">
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true" fill="currentColor">
              <path d="M12 21s-7.5-4.7-9.3-9A5.3 5.3 0 0 1 12 6.4 5.3 5.3 0 0 1 21.3 12C19.5 16.3 12 21 12 21Z" />
            </svg>
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-[15px] font-semibold tracking-tight text-charcoal-900">
              걔가 날 좋아할 확률
            </span>
            <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.24em] text-wine-600/80">
              Does He Like Me?
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="주요 메뉴">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[13px] font-medium text-charcoal-700 transition hover:text-wine-600"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Link href="/test" className="btn-primary hidden !px-5 !py-2.5 text-[13px] sm:inline-flex">
          분석 시작하기
        </Link>
      </div>

      <div className="border-t border-blush-200/50 md:hidden">
        <nav
          className="no-scrollbar container-page flex gap-2 overflow-x-auto py-2.5"
          aria-label="모바일 메뉴"
        >
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-full border border-blush-200/80 bg-white/70 px-3.5 py-1.5 text-[12px] font-medium text-charcoal-700"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
