import type { Metadata } from 'next';
import TestWizard from '@/components/TestWizard';
import { canonical } from '@/lib/site';

export const metadata: Metadata = {
  title: '호감도 테스트 — 정보 입력',
  description:
    '내 MBTI와 타고난 기질, 상대방의 정보, 현재 관계와 실제 카톡 대화를 입력하면 호감 신호를 분석해 드립니다. 출생시간을 몰라도 가능하고, 대화 없이도 참고 지수를 볼 수 있어요.',
  alternates: { canonical: canonical('/test') },
  robots: { index: true, follow: true },
};

export default function TestPage() {
  return <TestWizard />;
}
