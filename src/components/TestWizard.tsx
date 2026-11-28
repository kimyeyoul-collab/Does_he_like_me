'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BEHAVIORS,
  INITIATORS,
  Initiator,
  MEETINGS,
  MeetingCount,
  PersonInput,
  RELATIONS,
  RelationType,
  SituationInput,
  TestPayload,
  analyze,
  previousScoreFor,
  saveLocal,
} from '@/lib/analyze';
import { REGIONS } from '@/lib/saju';
import { MBTI_TYPES } from '@/lib/mbti';
import { parseChat, ParsedChat } from '@/lib/chat-analyzer';
import { asset } from '@/lib/site';

const STEPS = ['두 사람 정보', '카톡 대화', '결과 확인'];
const STEP_SHORT = ['정보', '대화', '결과'];

function defaultPerson(nickname = ''): PersonInput {
  return {
    nickname,
    gender: '선택 안 함',
    mbti: '',
    calendar: 'solar',
    year: 0,
    month: 0,
    day: 0,
    intercalation: false,
    hourKnown: false,
    hour: 12,
    minute: 0,
    region: '서울',
  };
}

const YEARS = Array.from({ length: 2015 - 1930 + 1 }, (_, i) => 2015 - i);

function daysInMonth(year: number, month: number): number {
  if (!year || !month) return 31;
  return new Date(year, month, 0).getDate();
}

function Chip({
  active,
  children,
  onClick,
  className = '',
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`btn-chip ${active ? 'btn-chip-active' : ''} ${className}`}
    >
      {children}
    </button>
  );
}

function PersonFields({
  person,
  onChange,
  badge,
  title,
  hint,
  idPrefix,
}: {
  person: PersonInput;
  onChange: (next: PersonInput) => void;
  badge: string;
  title: string;
  hint: string;
  idPrefix: string;
}) {
  const set = (patch: Partial<PersonInput>) => onChange({ ...person, ...patch });
  const maxDay = daysInMonth(person.year, person.month);

  return (
    <div id={`${idPrefix}-card`} className="rounded-2xl border border-mist-200 bg-white p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink-900 text-[11px] font-bold text-white">
          {badge}
        </span>
        <h3 className="text-[16px] font-extrabold tracking-tight text-ink-900">{title}</h3>
      </div>
      <p className="mt-1.5 text-[11.5px] leading-5 text-ink-500">{hint}</p>

      {/* 별명 */}
      <div className="mt-5">
        <label className="field-label" htmlFor={`${idPrefix}-nick`}>
          별명 <span className="font-normal text-ink-400">(실명은 넣지 않아도 돼요)</span>
        </label>
        <input
          id={`${idPrefix}-nick`}
          className="field-input"
          value={person.nickname}
          maxLength={12}
          placeholder="예: 지윤, 그 사람"
          onChange={(e) => set({ nickname: e.target.value })}
        />
      </div>

      {/* 생년월일 */}
      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="field-label !mb-0">생년월일</span>
          <div className="flex items-center gap-1.5">
            <Chip active={person.calendar === 'solar'} onClick={() => set({ calendar: 'solar' })} className="!px-3 !py-1.5 text-[12px]">
              양력
            </Chip>
            <Chip active={person.calendar === 'lunar'} onClick={() => set({ calendar: 'lunar' })} className="!px-3 !py-1.5 text-[12px]">
              음력
            </Chip>
            {person.calendar === 'lunar' ? (
              <Chip
                active={person.intercalation}
                onClick={() => set({ intercalation: !person.intercalation })}
                className="!px-3 !py-1.5 text-[12px]"
              >
                윤달
              </Chip>
            ) : null}
          </div>
        </div>
        <div className="mt-2 grid grid-cols-[1.35fr_1fr_1fr] gap-2">
          <select
            aria-label={`${title} 출생 연도`}
            className={`field-input !px-2 text-center text-[14px] ${person.year ? '' : 'text-ink-400'}`}
            value={person.year}
            onChange={(e) => {
              const year = Number(e.target.value);
              const day = person.day && person.day > daysInMonth(year, person.month) ? 0 : person.day;
              set({ year, day });
            }}
          >
            <option value={0}>년도</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}년
              </option>
            ))}
          </select>
          <select
            aria-label={`${title} 출생 월`}
            className={`field-input !px-2 text-center text-[14px] ${person.month ? '' : 'text-ink-400'}`}
            value={person.month}
            onChange={(e) => {
              const month = Number(e.target.value);
              const day = person.day && person.day > daysInMonth(person.year, month) ? 0 : person.day;
              set({ month, day });
            }}
          >
            <option value={0}>월</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {m}월
              </option>
            ))}
          </select>
          <select
            aria-label={`${title} 출생 일`}
            className={`field-input !px-2 text-center text-[14px] ${person.day ? '' : 'text-ink-400'}`}
            value={person.day}
            onChange={(e) => set({ day: Number(e.target.value) })}
          >
            <option value={0}>일</option>
            {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d}일
              </option>
            ))}
          </select>
        </div>
        {person.calendar === 'lunar' ? (
          <p className="mt-1.5 text-[11px] text-ink-400">음력은 양력으로 바꿔서 계산해요.</p>
        ) : null}
      </div>

      {/* MBTI */}
      <div className="mt-5">
        <span className="field-label">MBTI</span>
        <div className="grid grid-cols-4 gap-1.5">
          {MBTI_TYPES.map((t) => (
            <button
              key={t.code}
              type="button"
              onClick={() => set({ mbti: t.code })}
              aria-pressed={person.mbti === t.code}
              className={`rounded-lg border py-2 text-[12px] font-semibold transition ${
                person.mbti === t.code
                  ? 'border-ink-900 bg-ink-900 text-white'
                  : 'border-mist-200 bg-white text-ink-700 hover:border-olive-300'
              }`}
            >
              {t.code}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => set({ mbti: '' })}
          aria-pressed={person.mbti === ''}
          className={`mt-1.5 w-full rounded-lg border py-2 text-[12px] transition ${
            person.mbti === ''
              ? 'border-ink-300 bg-mist-100 font-semibold text-ink-700'
              : 'border-dashed border-mist-300 bg-white text-ink-400 hover:text-ink-700'
          }`}
        >
          모름
        </button>
      </div>

      {/* 출생시간 */}
      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="field-label !mb-0">출생시간</span>
          <div className="flex items-center gap-1.5">
            <Chip active={person.hourKnown} onClick={() => set({ hourKnown: true })} className="!px-3 !py-1.5 text-[12px]">
              알아요
            </Chip>
            <Chip active={!person.hourKnown} onClick={() => set({ hourKnown: false })} className="!px-3 !py-1.5 text-[12px]">
              모름
            </Chip>
          </div>
        </div>
        {person.hourKnown ? (
          <div className="mt-2 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label={`${title} 출생 시`}
                className="field-input !px-2 text-center text-[14px]"
                value={person.hour}
                onChange={(e) => set({ hour: Number(e.target.value) })}
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}시
                  </option>
                ))}
              </select>
              <select
                aria-label={`${title} 출생 분`}
                className="field-input !px-2 text-center text-[14px]"
                value={person.minute}
                onChange={(e) => set({ minute: Number(e.target.value) })}
              >
                {[0, 10, 20, 30, 40, 50].map((m) => (
                  <option key={m} value={m}>
                    {String(m).padStart(2, '0')}분
                  </option>
                ))}
              </select>
            </div>
            <select
              aria-label={`${title} 출생지역`}
              className="field-input !px-3 text-[14px]"
              value={person.region}
              onChange={(e) => set({ region: e.target.value })}
            >
              {REGIONS.map((r) => (
                <option key={r.name} value={r.name}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <p className="mt-1.5 text-[11px] leading-5 text-ink-400">몰라도 괜찮아요. 시주만 빼고 분석해요.</p>
        )}
      </div>
    </div>
  );
}

export default function TestWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [me, setMe] = useState<PersonInput>(() => defaultPerson('나'));
  const [them, setThem] = useState<PersonInput>(() => defaultPerson('상대'));
  const [situation, setSituation] = useState<SituationInput>({
    relation: '썸 타는 중',
    initiator: '모름',
    meetings: '0회',
    behaviors: [],
    question: '',
  });
  const [chatRaw, setChatRaw] = useState('');
  const [myName, setMyName] = useState('');
  const [maskNames, setMaskNames] = useState(true);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedChat | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const hasChat = chatRaw.trim().length > 0;

  const validatePeople = (): string | null => {
    if (!me.nickname.trim()) return '내 별명을 입력해 주세요.';
    if (!me.year || !me.month || !me.day) return '내 생년월일을 선택해 주세요.';
    if (!them.nickname.trim()) return '상대방 별명을 입력해 주세요.';
    if (!them.year || !them.month || !them.day) return '상대방 생년월일을 선택해 주세요.';
    return null;
  };

  const goNext = () => {
    const msg = validatePeople();
    if (msg) {
      setError(msg);
      return;
    }
    setError(null);
    setStep(1);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goPrev = () => {
    setError(null);
    setStep(0);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const runParse = (raw: string) => {
    const result = parseChat(raw);
    setParsed(result);
    if (result.speakers.length >= 2) {
      const previous = result.speakers.find((s) => s.name === myName);
      if (!previous) setMyName(result.speakers[1].name);
    }
    return result;
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('파일이 너무 커요. 4MB 이하 TXT 파일을 넣어 주세요.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      setChatRaw(text);
      const result = runParse(text);
      setError(
        result.messages.length === 0
          ? '대화를 인식하지 못했어요. 카카오톡에서 내보낸 TXT인지 확인해 주세요.'
          : null,
      );
    };
    reader.onerror = () => setError('파일을 읽지 못했어요. 다른 파일로 시도해 주세요.');
    reader.readAsText(file, 'utf-8');
  };

  const submit = (skipChat: boolean) => {
    const msg = validatePeople();
    if (msg) {
      setError(msg);
      setStep(0);
      return;
    }
    const withChat = !skipChat && hasChat;
    if (withChat) {
      const result = parsed ?? parseChat(chatRaw);
      if (result.speakers.length < 2) {
        setError('화자를 2명 이상 인식하지 못했어요. "이름 : 메시지" 형식을 확인해 주세요.');
        return;
      }
      if (!myName) {
        setError('대화에서 내가 누구인지 선택해 주세요.');
        return;
      }
      if (!consent) {
        setError('대화를 분석하려면 아래 동의에 체크해 주세요.');
        return;
      }
    }

    const payload: TestPayload = {
      version: 1,
      createdAt: Date.now(),
      me,
      them,
      situation,
      chat: withChat ? { raw: chatRaw, myName, maskNames } : null,
      consent: withChat ? consent : true,
    };

    try {
      setSubmitting(true);
      const previous = previousScoreFor(them.nickname);
      const result = analyze(payload, { previousScore: previous });
      saveLocal(payload, result);
      router.push('/analysis/result');
    } catch (e) {
      setSubmitting(false);
      setError(e instanceof Error ? e.message : '분석 중 문제가 생겼어요. 날짜를 확인해 주세요.');
    }
  };

  const toggleBehavior = (id: string) => {
    setSituation((s) => ({
      ...s,
      behaviors: s.behaviors.includes(id) ? s.behaviors.filter((b) => b !== id) : [...s.behaviors, id],
    }));
  };

  const speakerHint = useMemo(() => (parsed ? parsed.speakers : []), [parsed]);

  return (
    <div className="container-page max-w-3xl pb-24 pt-6 sm:pt-10">
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset('/mascot-avatar.png')}
          alt=""
          width={400}
          height={400}
          className="mx-auto mb-2 h-12 w-12 rounded-full bg-olive-50 ring-1 ring-mist-200 sm:mb-3 sm:h-[68px] sm:w-[68px]"
        />
        <p className="eyebrow">호감도 테스트</p>
        <h1 className="mt-2 text-[23px] font-extrabold leading-tight text-ink-900 sm:mt-3 sm:text-[32px]">
          두 사람 정보만 있으면 끝나요
        </h1>
        <p className="mt-1.5 text-[12px] text-ink-500 sm:mt-2 sm:text-[12.5px]">약 2분 · 회원가입 없이 무료 · 입력한 정보는 내 기기에만</p>
      </div>

      {/* 진행 표시 */}
      <div className="mt-6 sm:mt-8">
        <div className="flex items-start gap-1">
          {STEPS.map((label, i) => (
            <div key={label} className="flex flex-1 flex-col items-center gap-1.5">
              <span
                className={`grid h-7 w-7 place-items-center rounded-full text-[11px] font-semibold transition ${
                  i < step
                    ? 'bg-olive-600 text-white'
                    : i === step
                      ? 'bg-ink-900 text-white ring-4 ring-mist-100'
                      : 'bg-mist-100 text-ink-400'
                }`}
              >
                {i < step ? '✓' : i + 1}
              </span>
              <span className={`text-[10.5px] ${i === step ? 'font-semibold text-ink-900' : 'text-ink-400'}`}>
                <span className="sm:hidden">{STEP_SHORT[i]}</span>
                <span className="hidden sm:inline">{label}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {step === 0 ? (
        <div className="mt-6 space-y-3">
          <PersonFields
            person={me}
            onChange={setMe}
            badge="나"
            title="나의 정보"
            hint="결과지에 표시될 별명이에요. 실명 대신 아무 이름이나 괜찮아요."
            idPrefix="me"
          />
          <PersonFields
            person={them}
            onChange={setThem}
            badge="상대"
            title="상대방 정보"
            hint="모르는 항목은 그냥 넘어가도 돼요. 별명과 생년월일만 있으면 결과가 나와요."
            idPrefix="them"
          />

          {error ? (
            <p role="alert" className="rounded-xl bg-olive-50 px-4 py-3 text-[12.5px] font-medium text-olive-700">
              {error}
            </p>
          ) : null}

          <div className="pt-2">
            <button type="button" onClick={goNext} className="btn-primary w-full !py-[17px] text-[15px]">
              다음: 카톡 대화 넣기
              <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <p className="mt-2.5 text-center text-[11px] text-ink-400">다음 단계에서 바로 결과를 볼 수도 있어요</p>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="card">
            <div>
              <h3 className="text-[18px] font-extrabold tracking-tight text-ink-900">
                2단계 · 카톡 대화 <span className="text-[13px] font-semibold text-olive-700">(선택)</span>
              </h3>
              <p className="mt-1.5 text-[12px] leading-6 text-ink-500">
                대화를 넣으면 선톡·답장 속도·질문 같은 실제 신호까지 반영돼요. 대화 원문은 브라우저 밖으로 나가지
                않아요.
              </p>
            </div>

            {/* 대화 없이 바로 결과 */}
            <div className="mt-4 rounded-2xl bg-olive-50 p-4">
              <p className="text-[12.5px] font-semibold text-ink-900">대화 없이도 지금 바로 볼 수 있어요</p>
              <p className="mt-1 text-[11.5px] leading-5 text-ink-600">
                MBTI·사주만으로 참고 지수를 계산해 드려요.
              </p>
              <button
                type="button"
                onClick={() => submit(true)}
                disabled={submitting}
                className="btn-ghost mt-3 w-full !py-3 text-[13px] sm:w-auto sm:!px-5"
              >
                대화 없이 바로 결과 보기
                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            {/* 파일 업로드 */}
            <div className="mt-6">
              <span className="field-label">1) 카톡 대화 TXT 파일 올리기</span>
              <input
                ref={fileRef}
                type="file"
                accept=".txt,text/plain"
                className="sr-only"
                id="chat-file"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed border-olive-300 bg-olive-50/50 px-4 py-6 transition hover:border-olive-500 hover:bg-olive-50 active:translate-y-px"
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6 text-olive-700" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="text-[13.5px] font-semibold text-ink-900">TXT 파일 선택</span>
                <span className="text-[11px] text-ink-500">카카오톡에서 내보낸 .txt · 4MB 이하</span>
              </button>

              <details className="mt-2 rounded-2xl border border-mist-200 bg-mist-50">
                <summary className="cursor-pointer px-4 py-3 text-[12.5px] font-semibold text-ink-800">
                  카톡 대화 내보내기 10초 방법
                </summary>
                <ol className="space-y-1.5 px-4 pb-4 text-[12px] leading-6 text-ink-600">
                  <li>1. 그 사람과의 채팅방을 열어요.</li>
                  <li>
                    2. 오른쪽 위 <b className="font-semibold text-ink-900">≡</b> → <b className="font-semibold text-ink-900">설정</b>을
                    눌러요.
                  </li>
                  <li>
                    3. <b className="font-semibold text-ink-900">대화 내용 내보내기</b>를 골라요.
                  </li>
                  <li>
                    4. <b className="font-semibold text-ink-900">텍스트 파일 저장</b>을 누르고, 위에서 그 파일을 선택하면
                    끝이에요.
                  </li>
                </ol>
              </details>
            </div>

            {/* 붙여넣기 */}
            <div className="mt-6">
              <label className="field-label" htmlFor="chat-text">
                2) 또는 대화 붙여넣기
              </label>
              <textarea
                id="chat-text"
                className="field-input min-h-[130px] resize-y font-mono text-[12px] leading-6"
                placeholder={'2026년 11월 20일 오후 9:12, 서연 : 오늘 뭐했어?\n2026년 11월 20일 오후 9:15, 민준 : 그냥 집에 있었어'}
                value={chatRaw}
                onChange={(e) => {
                  const value = e.target.value;
                  setChatRaw(value);
                  if (value.trim().length > 0) {
                    setParsed(parseChat(value));
                  } else {
                    setParsed(null);
                  }
                }}
              />
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className="text-[11.5px] font-semibold text-olive-700 underline underline-offset-2"
                  onClick={() => {
                    const result = runParse(chatRaw);
                    setError(result.messages.length ? null : '대화를 인식하지 못했어요.');
                  }}
                >
                  대화 인식 확인
                </button>
                <span className="text-[10.5px] text-ink-400">이름·시간 형식 여러 가지를 자동으로 인식해요</span>
              </div>
            </div>

            {parsed && parsed.messages.length > 0 ? (
              <div className="mt-4 rounded-2xl bg-mist-100 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11.5px] font-semibold text-ink-900">
                    메시지 {parsed.messages.length}개 · 화자 {parsed.speakers.length}명 인식
                  </p>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-ink-500">
                    {parsed.hasTimestamps ? '시간 정보 포함' : '시간 정보 없음'}
                  </span>
                </div>
                {speakerHint.length >= 2 ? (
                  <div className="mt-3">
                    <p className="text-[11px] text-ink-500">대화에서 나는 누구인가요?</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {speakerHint.map((s) => (
                        <Chip key={s.name} active={myName === s.name} onClick={() => setMyName(s.name)}>
                          {s.name} <span className="ml-1 text-[10px] opacity-60">{s.count}</span>
                        </Chip>
                      ))}
                    </div>
                  </div>
                ) : null}
                {parsed.warnings.length ? (
                  <ul className="mt-3 space-y-1">
                    {parsed.warnings.map((w) => (
                      <li key={w} className="text-[10.5px] leading-5 text-olive-700">
                        · {w}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            {/* 동의 */}
            <div className="mt-5 space-y-2">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-mist-200 bg-white/70 p-3.5">
                <input
                  type="checkbox"
                  checked={maskNames}
                  onChange={(e) => setMaskNames(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#556B2F]"
                />
                <span className="text-[12px] leading-5 text-ink-600">
                  이름을 가려서 표시하기 <span className="text-ink-400">(권장)</span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-mist-200 bg-white/70 p-3.5">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#556B2F]"
                />
                <span className="text-[12px] leading-5 text-ink-600">
                  상대방과의 대화를 분석하는 데 동의해요. 민감한 내용은 넣지 않았고, 이 기기 안에서만 처리되는 것을
                  확인했어요.
                </span>
              </label>
            </div>

            {/* 관계 정보 (선택) */}
            <details className="mt-5 rounded-2xl border border-mist-200">
              <summary className="cursor-pointer px-4 py-3.5 text-[12.5px] font-semibold text-ink-800">
                관계 정보 더 넣기 <span className="font-normal text-ink-400">(선택 · 점수가 조금 더 정확해져요)</span>
              </summary>
              <div className="space-y-5 px-4 pb-5">
                <div>
                  <span className="field-label">지금 우리 관계는</span>
                  <div className="flex flex-wrap gap-2">
                    {RELATIONS.map((r: RelationType) => (
                      <Chip key={r} active={situation.relation === r} onClick={() => setSituation((s) => ({ ...s, relation: r }))}>
                        {r}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="field-label">먼저 연락하는 사람은</span>
                  <div className="flex flex-wrap gap-2">
                    {INITIATORS.map((v: Initiator) => (
                      <Chip key={v} active={situation.initiator === v} onClick={() => setSituation((s) => ({ ...s, initiator: v }))}>
                        {v}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="field-label">최근 한 달 만남 횟수</span>
                  <div className="flex flex-wrap gap-2">
                    {MEETINGS.map((v: MeetingCount) => (
                      <Chip key={v} active={situation.meetings === v} onClick={() => setSituation((s) => ({ ...s, meetings: v }))}>
                        {v}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="field-label">상대가 보이는 행동 (여러 개 선택)</span>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {BEHAVIORS.map((b) => {
                      const active = situation.behaviors.includes(b.id);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => toggleBehavior(b.id)}
                          aria-pressed={active}
                          className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left text-[12.5px] leading-5 transition ${
                            active
                              ? 'border-olive-600 bg-olive-50 text-ink-900'
                              : 'border-mist-200 bg-white text-ink-600 hover:border-olive-300'
                          }`}
                        >
                          <span
                            className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border ${
                              active ? 'border-ink-900 bg-ink-900 text-white' : 'border-olive-300 bg-white'
                            }`}
                          >
                            {active ? (
                              <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                                <path d="M1.5 5 4 7.5 8.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            ) : null}
                          </span>
                          <span>{b.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="field-label" htmlFor="question">
                    지금 가장 궁금한 점 <span className="font-normal text-ink-400">(선택)</span>
                  </label>
                  <textarea
                    id="question"
                    className="field-input min-h-[80px] resize-y"
                    maxLength={200}
                    placeholder="예: 이 사람이 그냥 친절한 건지, 나에게 관심이 있는 건지 궁금해요."
                    value={situation.question}
                    onChange={(e) => setSituation((s) => ({ ...s, question: e.target.value }))}
                  />
                </div>
              </div>
            </details>

            {error ? (
              <p role="alert" className="mt-5 rounded-xl bg-olive-50 px-4 py-3 text-[12.5px] font-medium text-olive-700">
                {error}
              </p>
            ) : null}

            <div className="mt-6 flex flex-col-reverse gap-2 border-t border-mist-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={goPrev} className="btn-ghost">
                이전
              </button>
              <button
                type="button"
                onClick={() => submit(false)}
                disabled={submitting}
                className="btn-primary w-full !py-[17px] text-[15px] sm:w-auto sm:min-w-[220px]"
              >
                {submitting ? '분석 중…' : hasChat ? '결과 보기' : '결과 보기 (대화 없이)'}
                <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="mt-5 text-center text-[10.5px] leading-5 text-ink-400">
        분석은 참고용이며 실제 관계를 단정하지 않습니다. 상대방의 사적인 정보는 최소한으로 다뤄 주세요.
      </p>
    </div>
  );
}
