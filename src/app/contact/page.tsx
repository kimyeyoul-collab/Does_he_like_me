import type { Metadata } from 'next';
import Link from 'next/link';
import { canonical } from '@/lib/site';

export const metadata: Metadata = {
  title: '문의',
  description: '걔가 날 좋아할 확률 서비스 문의 안내.',
  alternates: { canonical: canonical('/contact') },
};

export default function ContactPage() {
  return (
    <div className="container-page max-w-2xl py-16">
      <p className="eyebrow">Contact</p>
      <h1 className="mt-3 font-serif text-[30px] font-semibold text-charcoal-900">문의</h1>
      <p className="mt-4 text-[13.5px] leading-7 text-charcoal-600">
        서비스 이용 중 오류를 발견했거나 분석 결과에 대한 문의가 있다면 아래 내용을 확인해 주세요. 현재 MVP
        데모 단계로 별도의 고객센터 채널을 준비하고 있습니다.
      </p>

      <div className="mt-8 space-y-4">
        {[
          ['분석이 되지 않을 때', '생년월일이 1900년~2050년 범위인지, 음력 선택 시 실제 음력 날짜인지 확인해 주세요.'],
          ['대화가 인식되지 않을 때', '카카오톡에서 “텍스트만 저장”으로 내보낸 TXT인지 확인해 주세요. “이름 : 메시지” 형식이면 자유 텍스트도 인식됩니다.'],
          ['개인정보 삭제', '결과 화면 하단의 “저장된 분석 지우기”를 누르면 기기에 저장된 데이터가 삭제됩니다.'],
          ['제휴·건의', '서비스 개선 제안은 운영 채널이 마련되는 대로 안내드리겠습니다.'],
        ].map(([title, body]) => (
          <div key={title} className="rounded-2xl border border-blush-200/60 bg-white/70 p-5">
            <p className="text-[12.5px] font-semibold text-charcoal-900">{title}</p>
            <p className="mt-1.5 text-[12px] leading-6 text-charcoal-500">{body}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex gap-2">
        <Link href="/faq" className="btn-ghost !py-2.5 text-[12px]">
          FAQ 보기
        </Link>
        <Link href="/privacy" className="btn-ghost !py-2.5 text-[12px]">
          개인정보처리방침
        </Link>
      </div>
    </div>
  );
}
