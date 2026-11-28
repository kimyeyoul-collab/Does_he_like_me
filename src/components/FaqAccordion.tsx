interface Props {
  q: string;
  a: string;
  defaultOpen?: boolean;
}

export default function FaqAccordion({ q, a, defaultOpen = false }: Props) {
  return (
    <details
      className="group rounded-2xl border border-mist-200 bg-white/70 px-5 py-4 transition open:bg-white"
      open={defaultOpen}
    >
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[14px] font-semibold text-ink-900 marker:hidden">
        <span className="leading-6">{q}</span>
        <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-olive-300 text-olive-700 transition group-open:rotate-45">
          <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M6 1v10M1 6h10" strokeLinecap="round" />
          </svg>
        </span>
      </summary>
      <p className="mt-3 text-[13.5px] leading-7 text-ink-500">{a}</p>
    </details>
  );
}
