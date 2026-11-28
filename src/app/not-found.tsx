import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="text-[64px] font-semibold leading-none text-olive-300">404</p>
      <h1 className="mt-4 text-2xl font-extrabold text-ink-900">페이지를 찾지 못했어요</h1>
      <p className="mt-3 max-w-md text-[13px] leading-6 text-ink-500">
        주소가 바뀌었거나 아직 준비되지 않은 페이지입니다.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <Link href="/" className="btn-primary !py-2.5 text-[12px]">
          홈으로
        </Link>
        <Link href="/test" className="btn-ghost !py-2.5 text-[12px]">
          호감도 테스트
        </Link>
      </div>
    </div>
  );
}
