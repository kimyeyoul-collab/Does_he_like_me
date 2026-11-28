import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-blush-200/70 bg-cream-100/70">
      <div className="container-page py-12">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="max-w-sm">
            <p className="font-serif text-lg font-semibold text-charcoal-900">걔가 날 좋아할 확률</p>
            <p className="mt-3 text-[13px] leading-6 text-charcoal-500">
              사주와 MBTI는 전통 해석과 성격 유형 참고 자료이고, 실제 호감 판단은 대화와 행동
              데이터를 중심으로 봅니다. 결과는 재미와 자기 이해를 위한 참고용이며, 관계를
              단정하지 않습니다.
            </p>
            <p className="mt-4 text-[11px] leading-5 text-charcoal-400">
              대화 분석은 사용자의 브라우저 안에서만 이루어지며, 입력한 대화 원문은 서버로
              전송되지 않습니다.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-12 gap-y-3 text-[13px] text-charcoal-700 sm:grid-cols-3">
            <Link href="/test" className="transition hover:text-wine-600">
              호감도 테스트
            </Link>
            <Link href="/mbti" className="transition hover:text-wine-600">
              MBTI 연구소
            </Link>
            <Link href="/saju" className="transition hover:text-wine-600">
              사주 연구소
            </Link>
            <Link href="/dating-guide" className="transition hover:text-wine-600">
              연애 심리 연구소
            </Link>
            <Link href="/faq" className="transition hover:text-wine-600">
              자주 묻는 질문
            </Link>
            <Link href="/terms" className="transition hover:text-wine-600">
              이용약관
            </Link>
            <Link href="/privacy" className="transition hover:text-wine-600">
              개인정보처리방침
            </Link>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-blush-200/60 pt-6 text-[11px] text-charcoal-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Does He Like Me? · 참고용 심리 콘텐츠</p>
          <p>만 19세 이상 권장 · 의료·법률·심리 상담을 대체하지 않습니다</p>
        </div>
      </div>
    </footer>
  );
}
