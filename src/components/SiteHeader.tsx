'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { asset } from '@/lib/site';

const NAV = [
  { href: '/test', label: '호감도 테스트' },
  { href: '/dating-guide', label: '연애 가이드' },
  { href: '/faq', label: '자주 묻는 질문' },
];

export default function SiteHeader() {
  const pathname = usePathname() || '/';
  const isActive = (href: string) => pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 border-b border-mist-200 bg-white/95 backdrop-blur-md">
      <div className="container-page flex h-14 items-center justify-between gap-4 sm:h-16">
        <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="홈으로">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset('/mascot-head.png')}
            alt=""
            width={512}
            height={512}
            aria-hidden="true"
            className="h-8 w-8 shrink-0 select-none drop-shadow-[0_3px_5px_rgba(17,18,20,0.18)] sm:h-[34px] sm:w-[34px]"
          />
          <span className="truncate text-[15.5px] font-extrabold tracking-tightest text-ink-900">걔가 날 좋아할 확률</span>
        </Link>

        {/* 데스크톱: 3개 메뉴 */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="주요 메뉴">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? 'page' : undefined}
              className={`text-[13.5px] transition ${
                isActive(item.href) ? 'font-bold text-ink-900' : 'font-medium text-ink-600 hover:text-ink-900'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Link href="/test" className="btn-primary hidden !px-5 !py-2.5 text-[13px] md:inline-flex">
          분석 시작
        </Link>
      </div>

      {/* 모바일: 3개 탭을 3등분해 한 화면에 (가로 스크롤·잘림 없음) */}
      <div className="border-t border-mist-200 md:hidden">
        <nav className="container-page grid grid-cols-3 gap-1 py-1.5" aria-label="모바일 메뉴">
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center justify-center rounded-full px-1 py-2 text-center text-[12.5px] leading-4 transition ${
                  active ? 'bg-ink-900 font-semibold text-white' : 'font-medium text-ink-500 active:bg-mist-100'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
