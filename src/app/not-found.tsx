import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="font-serif text-[64px] font-semibold leading-none text-blush-300">404</p>
      <h1 className="mt-4 font-serif text-2xl font-semibold text-charcoal-900">페이지를 찾지 못했어요</h1>
      <p className="mt-3 max-w-md text-[13px] leading-6 text-charcoal-500">
        주소가 바뀌었거나 아직 준비되지 않은 페이지입니다. 아래에서 원하는 메뉴로 이동해 주세요.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <Link href="/" className="btn-primary !py-2.5 text-[12px]">
          홈으로
        </Link>
        <Link href="/test" className="btn-ghost !py-2.5 text-[12px]">
          호감도 테스트
        </Link>
        <Link href="/mbti" className="btn-ghost !py-2.5 text-[12px]">
          MBTI 연구소
        </Link>
      </div>
    </div>
  );
}
