import Link from 'next/link';

const LINKS = [
  { href: '/privacy', label: '개인정보처리방침' },
  { href: '/terms', label: '이용약관' },
  { href: '/faq', label: '자주 묻는 질문' },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-mist-200 bg-mist-50">
      <div className="container-page flex flex-col gap-2 py-5 text-[11px] text-ink-400 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="transition hover:text-ink-900">
              {l.label}
            </Link>
          ))}
          <span className="text-ink-300">·</span>
          <span>기기 안에서만 처리돼요</span>
        </div>
        <p className="tnum">© {new Date().getFullYear()} 걔가 날 좋아할 확률</p>
      </div>
    </footer>
  );
}
