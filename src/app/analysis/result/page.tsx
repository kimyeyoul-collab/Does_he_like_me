import type { Metadata } from 'next';
import ResultView from '@/components/ResultView';
import { canonical } from '@/lib/site';

export const metadata: Metadata = {
  title: '호감도 분석 결과',
  description: '내 호감도 분석 결과 리포트. 개인 분석 결과는 검색엔진에 노출되지 않습니다.',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  alternates: { canonical: canonical('/analysis/result') },
};

export default function ResultPage() {
  return <ResultView />;
}
