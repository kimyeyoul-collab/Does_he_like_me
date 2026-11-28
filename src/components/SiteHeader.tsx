'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { asset } from '@/lib/site';

export default function SiteHeader() {
  const pathname = usePathname() || '/';
  const isFaq = pathname.startsWith('/faq');

  return (
    <header className="sticky top-0 z-40 border-b border-mist-200 bg-white/95 backdrop-blur-md">
      <div className="container-page flex h-14 items-center justify-between gap-3 sm:h-16">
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
          <span className="truncate text-[15px] font-extrabold tracking-tightest text-ink-900 sm:text-[16px]">
            걔가 날 좋아할 확률
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <Link
            href="/faq"
            aria-current={isFaq ? 'page' : undefined}
            className={`hidden text-[12.5px] transition sm:inline ${
              isFaq ? 'font-bold text-ink-900' : 'font-medium text-ink-500 hover:text-ink-900'
            }`}
          >
            자주 묻는 질문
          </Link>
          <Link href="/test" className="btn-primary !px-4 !py-2 text-[12.5px] sm:!px-5 sm:!py-2.5 sm:text-[13px]">
            테스트 시작
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}
