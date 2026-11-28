'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { asset } from '@/lib/site';

/**
 * 상단 헤더 — 왼쪽 고양이 머리 로고 + 사이트 이름만 남기고,
 * 데스크톱에서만 오른쪽에 작은 '자주 묻는 질문' 텍스트 링크를 둔다.
 * (본문 CTA와 중복되던 우측 상단 '테스트 시작 →' 버튼은 제거)
 */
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

        <Link
          href="/faq"
          aria-current={isFaq ? 'page' : undefined}
          className={`hidden shrink-0 text-[12.5px] transition sm:inline ${
            isFaq ? 'font-bold text-ink-900' : 'font-medium text-ink-500 hover:text-ink-900'
          }`}
        >
          자주 묻는 질문
        </Link>
      </div>
    </header>
  );
}
