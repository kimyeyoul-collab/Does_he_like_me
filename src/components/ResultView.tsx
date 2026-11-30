'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AnalysisResult,
  LockedPreview,
  PaywallView,
  UNLOCK_ALL_FOR_PREVIEW,
  clearLocal,
  isPremiumUnlocked,
  loadResult,
} from '@/lib/analyze';
import { asset } from '@/lib/site';
import { PAYMENT, isPaymentConnected, requestKakaoPayCheckout } from '@/lib/payment';
import { captureReportImage, downloadBlob } from '@/lib/report-image';
import ScoreRing from '@/components/ScoreRing';

const LEVEL_BAR: Record<string, string> = {
  peak: 'bg-olive-700',
  high: 'bg-olive-500',
  steady: 'bg-olive-300',
  low: 'bg-olive-200',
};

/** 공유 시트로 내보낼 준비가 끝난 리포트 사진 */
type PendingShare = { file: File; title: string; text: string };

/** 받침에 맞춰 조사를 고른다. */
function withJosa(word: string, withBatchim: string, without: string): string {
  const code = word.trim().slice(-1).charCodeAt(0);
  const hasBatchim = code >= 0xac00 && code <= 0xd7a3 ? (code - 0xac00) % 28 !== 0 : false;
  return `${word}${hasBatchim ? withBatchim : without}`;
}

function StatCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border border-mist-200 bg-white px-4 py-3.5">
      <p className="text-[10.5px] font-semibold text-ink-400">{label}</p>
      <p className="tnum mt-1 text-[17px] font-extrabold leading-none tracking-tightest text-ink-900">{value}</p>
      <p className="mt-1.5 text-[10.5px] leading-4 text-ink-400">{note}</p>
    </div>
  );
}

function SectionHead({
  index,
  title,
  caption,
  aside,
}: {
  index: string;
  title: string;
  caption?: string;
  aside?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-baseline gap-3">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink-900 text-[11px] font-bold text-white">
          {index}
        </span>
        <div>
          <h2 className="text-[19px] font-extrabold tracking-tightest text-ink-900 sm:text-[22px]">{title}</h2>
          {caption ? <p className="mt-1 text-[11.5px] leading-5 text-ink-500">{caption}</p> : null}
        </div>
      </div>
      {aside}
    </div>
  );
}

function PremiumBadge() {
  return (
    <span className="badge-matte-dark inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9.5px] font-bold tracking-[0.12em] text-olive-200">
      <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="currentColor" aria-hidden="true">
        <path d="M8 1.5 9.7 5l3.8.5-2.8 2.7.7 3.8L8 10.2 4.6 12l.7-3.8L2.5 5.5 6.3 5 8 1.5Z" />
      </svg>
      PREMIUM
    </span>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <rect x="3.2" y="6.8" width="9.6" height="7" rx="2" />
      <path d="M5.6 6.8V5a2.4 2.4 0 0 1 4.8 0v1.8" strokeLinecap="round" />
    </svg>
  );
}

/** 잠긴 유료 섹션 — 제목·설명·포함 항목만 보이고, 유료 내용은 DOM에 렌더링하지 않는다. */
function LockedCard({ preview, onUnlock }: { preview: LockedPreview; onUnlock: () => void }) {
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-mist-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mist-200 bg-mist-50 px-5 py-3.5">
        <div className="flex items-center gap-2 text-ink-500">
          <LockIcon />
          <p className="text-[12.5px] font-bold text-ink-800">{preview.title}</p>
        </div>
        <PremiumBadge />
      </div>

      <div className="px-5 py-4 sm:px-6">
        <p className="text-[11.5px] leading-5 text-ink-500">{preview.description}</p>

        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {preview.items.map((item) => (
            <li key={item} className="flex items-start gap-2 text-[11.5px] leading-5 text-ink-700">
              <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-mist-200 text-ink-400">
                <LockIcon />
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {/* 미리보기 — 내용은 가려 두고 자리만 보여 준다 */}
        <p className="mt-4 text-[10px] font-semibold text-ink-300">미리보기</p>
        <div className="mt-1.5 space-y-1.5" aria-hidden="true">
          <span className="block h-2 w-full rounded-full bg-mist-200/80" />
          <span className="block h-2 w-[92%] rounded-full bg-mist-200/70" />
          <span className="block h-2 w-[68%] rounded-full bg-mist-200/60" />
        </div>

        <button
          type="button"
          onClick={onUnlock}
          data-capture-ignore="true"
          className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-olive-700 underline underline-offset-2 hover:text-olive-800"
        >
          잠긴 내용 열어보기 · 카카오페이 4,900원
          <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/** 잠금이 풀렸을 때만 그리는 블록. 미리보기 전체 공개에서는 일반 상세 블록으로 그린다. */
function PremiumBlock({ title, children }: { title: string; children: React.ReactNode }) {
  if (UNLOCK_ALL_FOR_PREVIEW) {
    return <DetailBlock title={title}>{children}</DetailBlock>;
  }
  return (
    <div className="mt-4 rounded-2xl border border-olive-200 bg-olive-50/60 px-5 py-5 sm:px-6">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12.5px] font-extrabold text-olive-900">{title}</p>
        <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-bold tracking-[0.1em] text-olive-700 ring-1 ring-olive-200">
          UNLOCKED
        </span>
      </div>
      <div className="mt-3 space-y-2.5">{children}</div>
    </div>
  );
}

/** 잠금 없이 처음부터 끝까지 보여 주는 상세 블록 — 섹션 2·3 */
function DetailBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 rounded-2xl border border-mist-200 bg-white px-5 py-5 sm:px-6">
      <p className="text-[12.5px] font-extrabold text-ink-900">{title}</p>
      <div className="mt-2.5 space-y-2.5">{children}</div>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M3.5 8.4 6.4 11 12.5 5.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PaywallCard({ paywall, onOpen }: { paywall: PaywallView; onOpen: () => void }) {
  return (
    <div className="card-matte-dark relative overflow-hidden rounded-[26px] px-5 py-7 text-white sm:px-8 sm:py-9" data-capture-ignore="true">
      <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-olive-500/20 blur-2xl" aria-hidden="true" />

      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[9.5px] font-bold tracking-[0.16em] text-olive-200">
        <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="currentColor" aria-hidden="true">
          <path d="M8 1.5 9.7 5l3.8.5-2.8 2.7.7 3.8L8 10.2 4.6 12l.7-3.8L2.5 5.5 6.3 5 8 1.5Z" />
        </svg>
        {paywall.productName}
      </span>

      <h2 className="mt-4 text-[21px] font-extrabold leading-8 tracking-tightest sm:text-[25px]">
        {paywall.headline}
        <br className="hidden sm:block" />{' '}
        <span className="text-olive-300">{paywall.subline}</span>
      </h2>

      <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
        {paywall.items.map((item) => (
          <li key={item} className="flex items-start gap-2 text-[12px] leading-5 text-mist-100/90">
            <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-olive-600/40 text-olive-100">
              <CheckIcon />
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={onOpen}
        className="btn-matte-light mt-6 flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-[14px] font-extrabold text-ink-900 transition active:translate-y-px sm:text-[15px]"
      >
        {paywall.ctaLabel}
        <span className="rounded-full bg-ink-900 px-2.5 py-1 text-[11.5px] font-bold text-white">{paywall.priceLabel}</span>
      </button>

      <p className="mt-3 text-center text-[10.5px] leading-4 text-mist-200/70">
        {paywall.totalLabel} · 추가 결제 없음
      </p>
    </div>
  );
}

export default function ResultView() {
  const router = useRouter();
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [photoNote, setPhotoNote] = useState<string | null>(null);
  /** 공유 시트를 바로 열지 못했을 때(사파리 사용자 제스처 만료 등) 버튼으로 다시 시도할 파일 */
  const [pendingShare, setPendingShare] = useState<PendingShare | null>(null);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);
  const themName = result?.free.them.nickname ?? '';

  /** 준비된 파일을 공유 시트로 내보낸다. 실패하면 파일로 내려받는다. */
  const sharePhoto = useCallback(async (pending: PendingShare) => {
    try {
      await navigator.share({ files: [pending.file], title: pending.title, text: pending.text });
      setPendingShare(null);
      setPhotoNote('리포트 사진을 공유했어요. 공유 시트에서 ‘이미지 저장’을 누르면 사진첩에 들어가요.');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return; // 사용자가 닫음
      downloadBlob(pending.file, pending.file.name);
      setPendingShare(null);
      setPhotoNote('공유가 막혀 파일로 저장했어요. 다운로드 폴더에서 확인해 주세요.');
    }
  }, []);

  /** 리포트를 PNG 사진 한 장으로 저장한다. 모바일은 공유 시트, 그 외는 바로 다운로드. */
  const saveReportPhoto = useCallback(async () => {
    const node = reportRef.current;
    if (!node || savingPhoto) return;
    setSavingPhoto(true);
    setPhotoNote(null);
    setPendingShare(null);
    try {
      const image = await captureReportImage(node, result ? result.free.them.nickname : '리포트');
      const file = new File([image.blob], image.fileName, { type: 'image/png' });
      const pending: PendingShare = {
        file,
        title: '호감도 리포트',
        text: result ? `${result.me.nickname} ♥ ${result.free.them.nickname} 호감도 리포트` : '호감도 리포트',
      };
      const shareData: ShareData = { files: [file], title: pending.title, text: pending.text };

      if (typeof navigator !== 'undefined' && navigator.canShare?.(shareData) && navigator.share) {
        try {
          await navigator.share(shareData);
          setPhotoNote('리포트 사진을 공유했어요. 공유 시트에서 ‘이미지 저장’을 누르면 사진첩에 들어가요.');
          return;
        } catch (err) {
          // 사용자가 공유 시트를 닫은 경우만 조용히 끝낸다.
          if (err instanceof DOMException && err.name === 'AbortError') return;
          // 그 밖의 이유로 공유가 막히면(사용자 제스처 만료 등) 버튼으로 한 번 더 시도할 수 있게 둔다.
          setPendingShare(pending);
          setPhotoNote('사진을 만들었어요. 아래 ‘사진첩에 저장’을 누르면 저장할 수 있어요.');
          return;
        }
      }

      downloadBlob(image.blob, image.fileName);
      const isIOS =
        /iP(hone|ad|od)/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      setPhotoNote(
        isIOS
          ? '리포트 사진을 저장했어요. 아이폰 사파리에서는 공유 시트에서 ‘이미지 저장’을 누르면 사진첩에 들어가요.'
          : '리포트 사진을 저장했어요. 다운로드 폴더에서 확인해 주세요.',
      );
    } catch {
      setPhotoNote('사진을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    } finally {
      setSavingPhoto(false);
    }
  }, [result, savingPhoto]);

  /** 카카오페이 결제 시작점 — 서버가 붙기 전에는 결제가 진행되지 않는다고 그대로 알린다. */
  const startKakaoPayCheckout = useCallback(async () => {
    if (!isPaymentConnected()) {
      setCheckoutNotice(
        '지금은 결제 서버가 연결되지 않아 결제가 진행되지 않았어요. 결제된 금액은 없습니다.',
      );
      return;
    }
    try {
      await requestKakaoPayCheckout({
        orderId: `dhlm-${Date.now().toString(36)}`,
        amount: PAYMENT.amount,
        productName: PAYMENT.productName,
      });
      setCheckoutNotice('카카오페이 결제창으로 이동한 뒤 결제를 마치면 이 화면이 열려요.');
    } catch {
      setCheckoutNotice(
        '카카오페이 결제를 시작하지 못했어요. 결제된 금액은 없습니다. 잠시 뒤 다시 시도해 주세요.',
      );
    }
  }, []);

  useEffect(() => {
    setResult(loadResult());
    setUnlocked(isPremiumUnlocked());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!paywallOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPaywallOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paywallOpen]);

  const dateText = useMemo(() => {
    if (!result) return '';
    try {
      return new Date(result.createdAt).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  }, [result]);

  if (!loaded) {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center">
        <p className="text-[13px] text-ink-400">리포트를 불러오는 중…</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="container-page max-w-xl py-16 text-center sm:py-24">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset('/mascot-avatar.png')}
          alt=""
          width={400}
          height={400}
          className="mx-auto h-20 w-20 rounded-full bg-olive-50 ring-1 ring-mist-200"
        />
        <h1 className="mt-6 text-[24px] font-extrabold tracking-tightest text-ink-900 sm:text-[28px]">
          아직 만든 리포트가 없어요
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[13.5px] leading-7 text-ink-500">
          두 사람의 별명과 생년월일만 있으면 2분 안에 호감도 리포트를 만들 수 있어요. 카톡 대화는 넣지 않아도
          됩니다.
        </p>
        <div className="mt-7">
          <Link href="/test" className="btn-primary w-full !py-[17px] sm:w-auto sm:min-w-[260px]">
            호감도 테스트 시작
            <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
        <p className="mt-4 text-[11.5px] leading-5 text-ink-400">
          리포트는 이 기기에만 저장돼요. 앞서 만든 결과가 있다면 같은 브라우저에서 다시 열어 주세요.
        </p>
      </div>
    );
  }

  const { free, premium, paywall, locked } = result;
  const lowConfidence = free.confidence < 50;

  const lockedOf = (key: LockedPreview['key']) => locked.find((l) => l.key === key) ?? locked[0];
  /** 미리보기 전체 공개 플래그가 켜져 있으면 결제 관련 UI를 전부 숨긴다. */
  const showPaywall = !UNLOCK_ALL_FOR_PREVIEW && !unlocked;
  const openPaywall = () => {
    setCheckoutNotice(null);
    setPaywallOpen(true);
  };

  return (
    <div className="container-page max-w-4xl pb-20" ref={reportRef}>
      {/* 헤더 */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-mist-200 py-6">
        <div>
          <p className="eyebrow">호감도 리포트</p>
          <h1 className="mt-1.5 text-[23px] font-extrabold tracking-tightest text-ink-900 sm:text-[28px]">
            {result.me.nickname} <span className="text-olive-400">♥</span> {themName}
          </h1>
          <p className="mt-1.5 text-[11.5px] text-ink-500">
            {dateText} · {result.mode === 'full' ? '카톡 대화까지 반영' : '대화 없이 기본 분석'} · {result.situation.relation}
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-2 print:hidden" data-capture-ignore="true">
          <button
            type="button"
            onClick={saveReportPhoto}
            disabled={savingPhoto}
            aria-busy={savingPhoto}
            className="btn-ghost !py-2.5 text-[12px] disabled:opacity-60"
          >
            {savingPhoto ? '이미지 만드는 중...' : '사진으로 저장'}
          </button>
          <Link href="/test" className="btn-primary !py-2.5 text-[12px]">
            다시 분석
          </Link>
        </div>
      </div>

      {/* 사진 저장 안내 (캡처에는 들어가지 않는다) */}
      <div aria-live="polite" data-capture-ignore="true">
        {photoNote ? (
          <p className="mt-3 rounded-xl bg-mist-50 px-4 py-2.5 text-[11.5px] leading-5 text-ink-600">
            {photoNote}
          </p>
        ) : null}
        {pendingShare ? (
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => sharePhoto(pendingShare)}
              className="btn-primary !py-2.5 text-[12px]"
            >
              사진첩에 저장
            </button>
            <button
              type="button"
              onClick={() => {
                downloadBlob(pendingShare.file, pendingShare.file.name);
                setPendingShare(null);
                setPhotoNote('리포트 사진을 저장했어요. 다운로드 폴더에서 확인해 주세요.');
              }}
              className="btn-ghost !py-2.5 text-[12px]"
            >
              파일로 내려받기
            </button>
          </div>
        ) : null}
      </div>

      {/* 무료/유료 비율 */}
      {showPaywall ? (
        <div className="mt-4 rounded-2xl border border-mist-200 bg-mist-50 px-4 py-3 print:hidden" data-capture-ignore="true">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-olive-800">지금 열린 부분 · 무료 50%</span>
            <span className="text-ink-400">잠긴 부분 · 유료 50%</span>
          </div>
          <div className="mt-2 flex gap-1" aria-hidden="true">
            {Array.from({ length: 10 }).map((_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i < 5 ? 'bg-olive-600' : 'bg-mist-300'}`} />
            ))}
          </div>
        </div>
      ) : null}

      {/* ① 호감도 점수 — 무료 100% */}
      <section className="border-b border-mist-200 py-9 sm:py-11">
        <SectionHead index="1" title="호감도 점수" caption="지금 이 사람이 나를 보는 온도를 숫자 하나로 정리했어요." />

        <div className="mt-6 grid gap-7 lg:grid-cols-[auto_1fr] lg:items-center">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-7">
            <ScoreRing value={free.score} size={168} stroke={11} label="호감도" />
            <div className="text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                <span className="rounded-full bg-ink-900 px-2.5 py-1 text-[10.5px] font-semibold text-white">
                  {result.mode === 'full' ? '대화 반영' : '기본 분석'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${
                    lowConfidence ? 'bg-clay-100 text-clay-700' : 'bg-olive-50 text-olive-700'
                  }`}
                >
                  신뢰도 {free.confidence} · {free.confidenceLabel}
                </span>
              </div>
              <p className="mt-2.5 max-w-[16em] text-[17px] font-bold leading-6 text-ink-900">{free.scoreHeadline}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
            {free.stats.map((s) => (
              <StatCard key={s.label} label={s.label} value={s.value} note={s.note} />
            ))}
          </div>
        </div>

        <div
          className={`mt-5 flex gap-2.5 rounded-xl px-4 py-3 ${
            lowConfidence ? 'bg-clay-100/60' : 'bg-mist-50'
          }`}
        >
          <span className={`mt-0.5 shrink-0 text-[11px] font-bold ${lowConfidence ? 'text-clay-700' : 'text-olive-700'}`}>
            신뢰도
          </span>
          <p className="text-[11.5px] leading-5 text-ink-600">
            이 점수는 확정된 확률이 아니에요. {free.confidenceNote}
          </p>
        </div>

        <p className="mt-5 max-w-3xl text-[13px] leading-7 text-ink-600">{free.scoreMessage}</p>
      </section>

      {/* ② 상대방은 어떤 사람인가 */}
      <section className="border-b border-mist-200 py-9 sm:py-11">
        <SectionHead
          index="2"
          title={`${withJosa(themName, '은', '는')} 어떤 사람인가`}
          caption="MBTI와 타고난 기질로 성격부터 연애 스타일, 속마음까지 읽었어요."
        />

        <div className="mt-6 overflow-hidden rounded-2xl border border-mist-200 bg-white">
          <div className="border-b border-mist-200 bg-mist-50 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              {free.them.mbti ? (
                <>
                  <span className="rounded-full bg-ink-900 px-2.5 py-1 text-[11px] font-bold text-white">
                    {free.them.mbti.code}
                  </span>
                  <span className="text-[11.5px] font-medium text-ink-500">{free.them.mbti.name}</span>
                </>
              ) : (
                <span className="rounded-full bg-mist-200 px-2.5 py-1 text-[11px] font-semibold text-ink-500">MBTI 모름</span>
              )}
              <span className="rounded-full bg-olive-100 px-2.5 py-1 text-[11px] font-semibold text-olive-800">
                {free.them.natureTitle}
              </span>
            </div>
            <p className="mt-3 text-[15.5px] font-extrabold leading-6 tracking-tight text-ink-900">
              “{free.them.tagline}”
            </p>
          </div>

          <div className="space-y-4 px-5 py-5 sm:px-6">
            {free.them.mbti ? (
              <div>
                <p className="text-[11px] font-bold text-olive-700">엠비티아이로 보면</p>
                <p className="mt-1.5 text-[12.5px] leading-6 text-ink-600">{free.them.mbti.line}</p>
              </div>
            ) : null}
            <div>
              <p className="text-[11px] font-bold text-olive-700">타고난 기질로 보면</p>
              <p className="mt-1.5 text-[12.5px] leading-6 text-ink-600">{free.them.natureLine}</p>
            </div>
          </div>
        </div>

        <DetailBlock title={premium.them.style.title}>
          {premium.them.style.lines.map((line) => (
            <p key={line} className="text-[12.5px] leading-6 text-ink-600">
              {line}
            </p>
          ))}
        </DetailBlock>
        <DetailBlock title={premium.them.onlyIfLike.title}>
          <ul className="space-y-2">
            {premium.them.onlyIfLike.items.map((item) => (
              <li key={item} className="flex gap-2 text-[12.5px] leading-6 text-ink-600">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-olive-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </DetailBlock>
        <DetailBlock title={premium.them.hiddenMind.title}>
          {premium.them.hiddenMind.lines.map((line) => (
            <p key={line} className="text-[12.5px] leading-6 text-ink-600">
              {line}
            </p>
          ))}
        </DetailBlock>
      </section>

      {/* ③ 두 사람의 기본 케미 */}
      <section className="border-b border-mist-200 py-9 sm:py-11">
        <SectionHead
          index="3"
          title="두 사람의 기본 케미"
          caption="타고난 기질이 어떻게 맞물리는지, 어디서 부딪히고 무엇이 오래 가게 하는지 정리했어요."
        />

        <div className="mt-6 grid gap-3 sm:grid-cols-[190px_1fr]">
          <div className="rounded-2xl border border-mist-200 bg-white px-5 py-5 text-center">
            <p className="text-[10.5px] font-semibold text-ink-400">타고난 기질 케미</p>
            <p className="tnum mt-2 text-[36px] font-extrabold leading-none tracking-tightest text-ink-900">
              {free.bond.score}
              <span className="ml-0.5 text-[15px] font-bold text-ink-400">점</span>
            </p>
            <span className="mt-3 inline-flex rounded-full bg-olive-50 px-3 py-1 text-[10.5px] font-semibold text-olive-800">
              {free.bond.label}
            </span>
          </div>
          <div className="rounded-2xl border border-mist-200 bg-white px-5 py-5">
            <p className="text-[13px] font-semibold leading-6 text-ink-900">{free.bond.line}</p>
            <p className="mt-2 text-[12px] leading-6 text-ink-500">{free.bond.detail}</p>
          </div>
        </div>

        <DetailBlock title={premium.bond.fit.title}>
          {premium.bond.fit.lines.map((line) => (
            <p key={line} className="text-[12.5px] leading-6 text-ink-600">
              {line}
            </p>
          ))}
        </DetailBlock>
        <DetailBlock title={premium.bond.clash.title}>
          {premium.bond.clash.lines.map((line) => (
            <p key={line} className="text-[12.5px] leading-6 text-ink-600">
              {line}
            </p>
          ))}
        </DetailBlock>
        <DetailBlock title={premium.bond.lasting.title}>
          {premium.bond.lasting.lines.map((line) => (
            <p key={line} className="text-[12.5px] leading-6 text-ink-600">
              {line}
            </p>
          ))}
        </DetailBlock>
      </section>

      {/* ④ 월별 관계 흐름 */}
      <section className="border-b border-mist-200 py-9 sm:py-11">
        <SectionHead
          index="4"
          title="월별 관계 흐름"
          caption="앞으로 1년, 이 사람 마음이 언제 움직이는지 봤어요."
          aside={
            <span className="rounded-full bg-olive-700 px-3 py-1 text-[11px] font-semibold text-white">
              가장 뜨거운 달 · {free.monthly.peak.label}
            </span>
          }
        />

        {/* 막대 그래프 — 12개월 전체 공개 */}
        <div className="mt-6 rounded-2xl border border-mist-200 bg-white px-3 pb-4 pt-6 sm:px-5">
          <div className="flex h-[168px] items-end gap-[3px] sm:gap-2">
            {free.monthly.points.map((p) => {
              const height = Math.max(10, Math.round(((p.score - 20) / 80) * 100));
              return (
                <div key={p.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span
                    className={`tnum text-[9.5px] font-bold sm:text-[10.5px] ${
                      p.isPeak ? 'text-olive-800' : p.level === 'low' ? 'text-ink-300' : 'text-ink-400'
                    }`}
                  >
                    {p.isPeak || p.score >= 60 ? p.score : ''}
                  </span>
                  <div
                    className={`w-full rounded-t-[4px] ${LEVEL_BAR[p.level]} ${p.isPeak ? 'ring-2 ring-olive-200' : ''}`}
                    style={{ height: `${height}%` }}
                    title={`${p.label} ${p.score}점`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-[3px] border-t border-mist-200 pt-2 sm:gap-2">
            {free.monthly.points.map((p) => (
              <div key={`label-${p.key}`} className="flex-1 text-center">
                <span
                  className={`text-[9.5px] sm:text-[10.5px] ${
                    p.isPeak ? 'font-extrabold text-olive-800' : 'font-medium text-ink-400'
                  }`}
                >
                  <span className="hidden sm:inline">{p.label}</span>
                  <span className="sm:hidden">{p.month}</span>
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-center text-[10px] leading-4 text-ink-400">월 · 점수</p>
        </div>

        {/* 가장 좋은 달 1개만 상세 공개 */}
        <div className="mt-4 rounded-2xl border border-olive-300 bg-olive-50 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12.5px] font-extrabold text-olive-900">
              가장 좋은 달 · {free.monthly.peak.label}{' '}
              <span className="ml-1 font-medium text-olive-700">{free.monthly.peak.headline}</span>
            </p>
            <span className="tnum text-[12px] font-extrabold text-olive-800">
              {free.monthly.points.find((p) => p.isPeak)?.score ?? ''}점
            </span>
          </div>
          <p className="mt-1.5 text-[12px] leading-6 text-ink-700">{free.monthly.peak.reason}</p>
        </div>
        <p className="mt-2.5 text-[10.5px] leading-5 text-ink-400">{free.monthly.note}</p>

        {unlocked ? (
          <>
            <PremiumBlock title="달마다 흐름이 달라지는 이유">
              <div className="grid gap-2 sm:grid-cols-2">
                {premium.monthly.points.map((p) => (
                  <div key={p.key} className="rounded-xl bg-white px-3.5 py-3 ring-1 ring-olive-100">
                    <div className="flex items-center justify-between">
                      <p className="text-[11.5px] font-bold text-ink-900">
                        {p.label} <span className="ml-1 font-medium text-ink-400">{p.headline}</span>
                      </p>
                      <span className="tnum text-[11px] font-extrabold text-olive-800">{p.score}</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-5 text-ink-600">{p.reason}</p>
                  </div>
                ))}
              </div>
              <p className="pt-1 text-[12px] leading-6 text-ink-700">{premium.monthly.story}</p>
            </PremiumBlock>
            <PremiumBlock title="먼저 연락하기 좋은 시기">
              <p className="text-[12.5px] leading-6 text-ink-700">{premium.monthly.contactWindow}</p>
            </PremiumBlock>
            <PremiumBlock title="관계가 멀어질 수 있는 시기">
              <p className="text-[12.5px] leading-6 text-ink-700">{premium.monthly.distanceWindow}</p>
            </PremiumBlock>
          </>
        ) : (
          <LockedCard preview={lockedOf('monthly')} onUnlock={openPaywall} />
        )}
      </section>

      {/* ⑤ 실제 대화 분석 */}
      <section className="border-b border-mist-200 py-9 sm:py-11">
        <SectionHead
          index="5"
          title="실제 대화 분석"
          caption="카톡 대화에서 호감 신호를 찾아 읽었어요."
        />

        {free.chat.included ? (
          <div className="mt-6 rounded-2xl border border-mist-200 bg-white px-5 py-5 sm:px-6">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <StatCard
                label="대화 온도"
                value={`${free.chat.temperature}점`}
                note="선톡·질문·지속성 등 반영"
              />
              <div className="col-span-2 rounded-2xl border border-mist-200 bg-white px-4 py-3.5 sm:col-span-2">
                <p className="text-[10.5px] font-semibold text-ink-400">대화량</p>
                <p className="mt-1 text-[12.5px] font-bold leading-5 text-ink-900">{free.chat.volume}</p>
              </div>
            </div>

            {free.chat.signal ? (
              <div className="mt-3 rounded-xl bg-mist-100 px-4 py-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-olive-700 px-2 py-0.5 text-[9.5px] font-bold text-white">무료 맛보기</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[9.5px] font-bold text-olive-700 ring-1 ring-olive-200">
                    {free.chat.signal.tag}
                  </span>
                  <span className="text-[10.5px] text-ink-400">{themName}의 말</span>
                </div>
                {free.chat.signal.quote ? (
                  <p className="mt-2 text-[14px] font-semibold leading-6 text-ink-900">“{free.chat.signal.quote}”</p>
                ) : null}
                <p className="mt-1.5 text-[12px] leading-5 text-ink-600">{free.chat.signal.why}</p>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-mist-300 bg-mist-50 px-5 py-5">
            <p className="text-[12.5px] leading-6 text-ink-600">
              {free.chat.hint}{' '}
              <Link href="/test" className="font-semibold text-ink-900 underline underline-offset-2">
                대화 넣고 다시 보기
              </Link>
            </p>
          </div>
        )}

        {unlocked ? (
          <PremiumBlock title="대화 심층 분석">
            <p className="text-[12.5px] leading-6 text-ink-700">
              <span className="font-bold text-ink-900">질문 빈도</span> — {premium.chat.questionLine}
            </p>
            <p className="text-[12.5px] leading-6 text-ink-700">
              <span className="font-bold text-ink-900">선톡 패턴 변화</span> — {premium.chat.initiationLine}
            </p>
            <p className="text-[12.5px] leading-6 text-ink-700">
              <span className="font-bold text-ink-900">관심 변화</span> — {premium.chat.changeLine}
            </p>
            <p className="text-[12.5px] leading-6 text-ink-700">
              <span className="font-bold text-ink-900">관심 표현</span> — {premium.chat.interestLine}
            </p>
            {premium.chat.quotes.length ? (
              <ul className="space-y-2 pt-1">
                {premium.chat.quotes.map((q, i) => (
                  <li key={`${q.quote}-${i}`} className="rounded-xl bg-white px-4 py-3 ring-1 ring-olive-100">
                    <span className="rounded-full bg-olive-50 px-2 py-0.5 text-[9.5px] font-bold text-olive-700">{q.tag}</span>
                    {q.quote ? <p className="mt-1.5 text-[13px] font-semibold text-ink-900">“{q.quote}”</p> : null}
                    <p className="mt-1 text-[11.5px] leading-5 text-ink-600">{q.why}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12px] leading-6 text-ink-500">{premium.chat.hint}</p>
            )}
          </PremiumBlock>
        ) : (
          <LockedCard preview={lockedOf('chat')} onUnlock={openPaywall} />
        )}
      </section>

      {/* ⑥ 이렇게 다가가 보라냥 */}
      <section className="border-b border-mist-200 py-9 sm:py-11">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset('/mascot-avatar.png')}
            alt=""
            width={400}
            height={400}
            className="h-12 w-12 shrink-0 rounded-full bg-olive-50 ring-1 ring-mist-200"
          />
          <div>
            <p className="text-[11px] font-semibold text-olive-700">6번째 이야기</p>
            <h2 className="mt-0.5 text-[19px] font-extrabold tracking-tightest text-ink-900 sm:text-[22px]">이렇게 다가가 보라냥</h2>
            <p className="mt-1 text-[11.5px] leading-5 text-ink-500">두 사람 기질을 합쳐서, 실제로 움직일 날과 방법을 골랐어요.</p>
          </div>
        </div>

        {!unlocked ? (
          <div className="mt-5 rounded-2xl border border-mist-200 bg-white px-5 py-5">
            <p className="text-[13px] font-extrabold leading-6 text-ink-900">
              가장 좋은 날짜 3개와 다가가는 방법도 분석해 뒀다냥
            </p>
            <p className="mt-1.5 text-[11.5px] leading-5 text-ink-500">
              언제 연락하면 좋은지, 무슨 말로 시작하면 되는지, 피해야 할 행동까지 준비해 뒀다냥.
            </p>
          </div>
        ) : null}

        {unlocked ? (
          <>
            <PremiumBlock title="가장 좋은 날짜 TOP 3">
              <div className="grid gap-2.5 sm:grid-cols-3">
                {premium.plan.dates.map((d, i) => (
                  <div
                    key={d.iso}
                    className={`rounded-2xl px-4 py-4 ${
                      i === 0 ? 'bg-olive-700 text-white' : 'bg-white text-ink-900 ring-1 ring-olive-100'
                    }`}
                  >
                    <p className={`text-[10px] font-semibold ${i === 0 ? 'text-olive-100' : 'text-ink-400'}`}>
                      {i === 0 ? '가장 좋은 날' : `후보 ${i + 1}`}
                    </p>
                    <p className="tnum mt-1 text-[16px] font-extrabold tracking-tightest">{d.label}</p>
                    <p className={`mt-2 text-[11px] leading-5 ${i === 0 ? 'text-olive-50' : 'text-ink-600'}`}>{d.why}</p>
                    <p className={`mt-2 border-t pt-2 text-[11px] leading-5 ${i === 0 ? 'border-olive-600 text-olive-100' : 'border-mist-200 text-ink-500'}`}>
                      {d.tip}
                    </p>
                  </div>
                ))}
              </div>
            </PremiumBlock>
            <PremiumBlock title="먼저 연락해도 좋은 시기">
              <p className="text-[12.5px] leading-6 text-ink-700">{premium.plan.contactTip}</p>
            </PremiumBlock>
            <PremiumBlock title="추천 대화 주제">
              <ul className="space-y-2">
                {premium.plan.topics.map((t) => (
                  <li key={t} className="flex gap-2 text-[12.5px] leading-6 text-ink-700">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-olive-600" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </PremiumBlock>
            <PremiumBlock title="효과적인 접근 방식">
              {premium.plan.approach.map((a) => (
                <p key={a} className="text-[12.5px] leading-6 text-ink-700">
                  {a}
                </p>
              ))}
            </PremiumBlock>
            <PremiumBlock title="피해야 할 행동">
              <ul className="space-y-2">
                {premium.plan.avoid.map((a) => (
                  <li key={a} className="flex gap-2 text-[12.5px] leading-6 text-ink-700">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-clay-200" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </PremiumBlock>
            <PremiumBlock title="관계 발전 액션 플랜">
              <ul className="space-y-3">
                {premium.plan.actions.map((a, i) => (
                  <li key={a} className="flex gap-2.5 text-[12.5px] leading-6 text-ink-700">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink-900 text-[10px] font-bold text-white">
                      {i + 1}
                    </span>
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
              <p className="rounded-xl bg-white px-4 py-3 text-[12px] leading-6 text-olive-800">{premium.plan.closing}</p>
            </PremiumBlock>
          </>
        ) : (
          <LockedCard preview={lockedOf('plan')} onUnlock={openPaywall} />
        )}
      </section>

      {/* ⑦ 결제 유도 — 잠금이 풀리면 사라진다 */}
      {showPaywall ? (
        <section id="premium" className="py-9 sm:py-11" data-capture-ignore="true">
          <PaywallCard paywall={paywall} onOpen={openPaywall} />
          <p className="mt-3 text-center text-[10.5px] leading-5 text-ink-400">{paywall.note}</p>
        </section>
      ) : null}

      <section className="border-t border-mist-200 pt-4">
        <p className="text-[11px] leading-5 text-ink-500">{result.disclaimer}</p>
        <div className="mt-3 flex flex-wrap gap-3 print:hidden" data-capture-ignore="true">
          <Link href="/test" className="text-[11px] font-medium text-olive-700 underline underline-offset-2">
            다시 분석하기
          </Link>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('이 기기에 저장된 분석 결과를 지울까요?')) {
                clearLocal();
                router.push('/test');
              }
            }}
            className="text-[11px] font-medium text-ink-400 underline underline-offset-2 hover:text-olive-700"
          >
            저장된 분석 지우기
          </button>
          <Link href="/privacy" className="text-[11px] font-medium text-ink-400 underline underline-offset-2">
            개인정보처리방침
          </Link>
        </div>
      </section>

      {/* 결제 안내 모달 */}
      {showPaywall && paywallOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-ink-900/55 px-5 py-8 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="paywall-title"
          onClick={() => setPaywallOpen(false)}
        >
          <div
            className="w-full max-w-[400px] rounded-3xl bg-white px-6 py-6 shadow-lift"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-bold tracking-[0.14em] text-olive-700">{PAYMENT.productName}</span>
              <span className="tnum text-[12px] font-extrabold text-ink-900">{PAYMENT.amountLabel}</span>
            </div>
            <h3 id="paywall-title" className="mt-3 text-[18px] font-extrabold tracking-tightest text-ink-900">
              카카오페이 결제 연결 전이에요
            </h3>
            <p className="mt-2.5 text-[12.5px] leading-6 text-ink-600">
              지금 배포된 화면은 결제 서버가 없는 정적 페이지라서 카카오페이 결제를 실제로 진행할 수 없어요.
              결제는 백엔드 서버(Vercel 등)와 카카오페이·포트원 가맹점 키를 연결한 뒤에 열립니다.
            </p>

            <div className="mt-3 rounded-xl bg-mist-50 px-4 py-3">
              <p className="text-[10.5px] font-bold text-ink-400">결제 수단</p>
              <p className="mt-1 text-[12px] font-semibold text-ink-900">{PAYMENT.summaryLabel}</p>
              <p className="mt-1 text-[11px] leading-5 text-ink-500">
                결제가 연결되면 이 화면의 잠긴 부분(4·5·6번)이 바로 열리고, 추가 결제는 없어요.
              </p>
            </div>

            <div className="mt-3 rounded-xl border border-mist-200 px-4 py-3">
              <p className="text-[10.5px] font-bold text-ink-400">연결 준비 중인 것</p>
              <ul className="mt-1.5 space-y-1 text-[11px] leading-5 text-ink-600">
                <li>· 결제 서버(Vercel 등)에 카카오페이 결제 준비·승인 API 올리기</li>
                <li>· 카카오페이(또는 포트원) 가맹점 키·CID 등록하기</li>
                <li>· 승인 금액을 서버에서 확인한 뒤 잠금 풀기</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={startKakaoPayCheckout}
              data-capture-ignore="true"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FEE500] px-4 py-3.5 text-[13px] font-extrabold text-[#191919] transition active:translate-y-px"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M10 3c-4 0-7.2 2.5-7.2 5.6 0 2 1.3 3.7 3.3 4.7l-.8 3 3.3-2.1c.5.1.9.1 1.4.1 4 0 7.2-2.5 7.2-5.7S14 3 10 3Z" />
              </svg>
              카카오페이로 결제하기 · {PAYMENT.amountLabel}
            </button>

            <div aria-live="polite">
              {checkoutNotice ? (
                <p className="mt-2.5 rounded-xl bg-clay-100 px-4 py-2.5 text-[11px] leading-5 text-clay-700">
                  {checkoutNotice}
                </p>
              ) : (
                <p className="mt-2 text-center text-[10.5px] leading-4 text-ink-400">
                  지금 버튼을 눌러도 결제는 진행되지 않아요.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setPaywallOpen(false)}
              className="btn-primary mt-4 w-full !py-3.5 text-[13px]"
            >
              닫기
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
