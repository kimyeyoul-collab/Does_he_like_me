interface Props {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  caption?: string;
}

export default function ScoreRing({ value, size = 168, stroke = 10, label, caption }: Props) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#E6E8E0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#5D7034"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 900ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {label ? <span className="text-[11px] font-semibold text-ink-400">{label}</span> : null}
        <span className="tnum mt-1 text-[42px] font-extrabold leading-none tracking-tightest text-ink-900">
          {clamped}
        </span>
        <span className="mt-1 whitespace-nowrap text-[11px] font-medium text-ink-300">/ 100</span>
        {caption ? <span className="mt-1.5 text-[11px] font-semibold text-olive-700">{caption}</span> : null}
      </div>
    </div>
  );
}
