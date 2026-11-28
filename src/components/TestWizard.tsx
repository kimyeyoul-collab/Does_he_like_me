'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BEHAVIORS,
  Gender,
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
import { CHAT_SAMPLES } from '@/lib/samples';
import { parseChat, ParsedChat } from '@/lib/chat-analyzer';
import { asset } from '@/lib/site';

const STEPS = ['나의 정보', '상대방 정보', '관계와 상황', '실제 대화'];
const STEP_SHORT = ['나', '상대', '관계', '대화'];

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

const GENDERS: Gender[] = ['선택 안 함', '여성', '남성', '기타'];

function dateParts(p: PersonInput): string {
  if (!p.year || !p.month || !p.day) return '';
  const mm = String(p.month).padStart(2, '0');
  const dd = String(p.day).padStart(2, '0');
  return `${p.year}-${mm}-${dd}`;
}

function parseDateParts(value: string): { year: number; month: number; day: number } | null {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { year: +m[1], month: +m[2], day: +m[3] };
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
  title,
  hint,
}: {
  person: PersonInput;
  onChange: (next: PersonInput) => void;
  title: string;
  hint: string;
}) {
  const set = (patch: Partial<PersonInput>) => onChange({ ...person, ...patch });

  return (
    <div className="space-y-7">
      <div>
        <h3 className="text-xl font-extrabold text-ink-900">{title}</h3>
        <p className="mt-1.5 text-[12.5px] leading-6 text-ink-500">{hint}</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor={`${title}-nick`}>
            별명 <span className="font-normal text-ink-400">(실명은 넣지 않아도 돼요)</span>
          </label>
          <input
            id={`${title}-nick`}
            className="field-input"
            value={person.nickname}
            maxLength={12}
            placeholder="예: 지윤, 그 사람"
            onChange={(e) => set({ nickname: e.target.value })}
          />
        </div>
        <div>
          <span className="field-label">성별 (선택)</span>
          <div className="flex flex-wrap gap-2">
            {GENDERS.map((g) => (
              <Chip key={g} active={person.gender === g} onClick={() => set({ gender: g })}>
                {g}
              </Chip>
            ))}
          </div>
        </div>
      </div>

      <div>
        <span className="field-label">MBTI</span>
        <div className="grid grid-cols-4 gap-2">
          {MBTI_TYPES.map((t) => (
            <button
              key={t.code}
              type="button"
              onClick={() => set({ mbti: t.code })}
              aria-pressed={person.mbti === t.code}
              className={`rounded-xl border px-1 py-2 text-[12px] font-semibold transition ${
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
          className={`mt-2 text-[11.5px] font-medium ${
            person.mbti === '' ? 'text-olive-700 underline underline-offset-2' : 'text-ink-400 hover:text-ink-700'
          }`}
        >
          MBTI를 잘 모르겠어요
        </button>
      </div>

      <div>
        <span className="field-label">생년월일</span>
        <div className="flex gap-2">
          <Chip active={person.calendar === 'solar'} onClick={() => set({ calendar: 'solar' })}>
            양력
          </Chip>
          <Chip active={person.calendar === 'lunar'} onClick={() => set({ calendar: 'lunar' })}>
            음력
          </Chip>
          {person.calendar === 'lunar' ? (
            <Chip active={person.intercalation} onClick={() => set({ intercalation: !person.intercalation })}>
              윤달
            </Chip>
          ) : null}
        </div>
        <input
          type="date"
          min="1900-01-01"
          max="2050-12-31"
          value={dateParts(person)}
          onChange={(e) => {
            const parsed = parseDateParts(e.target.value);
            if (parsed) set(parsed);
            else set({ year: 0, month: 0, day: 0 });
          }}
          className="field-input mt-3"
        />
        {person.calendar === 'lunar' ? (
          <p className="mt-1.5 text-[11px] text-ink-400">
            음력 날짜는 한국천문연구원 기준으로 양력 변환 후 사주를 계산해요.
          </p>
        ) : null}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <span className="field-label">출생시간</span>
          <div className="flex flex-wrap items-center gap-2">
            <Chip active={person.hourKnown} onClick={() => set({ hourKnown: true })}>
              시간을 알아요
            </Chip>
            <Chip active={!person.hourKnown} onClick={() => set({ hourKnown: false })}>
              모름
            </Chip>
          </div>
          {person.hourKnown ? (
            <div className="mt-3 flex items-center gap-2">
              <select
                aria-label="출생 시"
                className="field-input"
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
                aria-label="출생 분"
                className="field-input"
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
          ) : (
            <p className="mt-2 text-[11px] leading-5 text-ink-400">시주를 제외한 세 기둥으로 분석해요.</p>
          )}
        </div>

        <div>
          <label className="field-label" htmlFor={`${title}-region`}>
            출생지역
          </label>
          <select
            id={`${title}-region`}
            className="field-input"
            value={person.region}
            onChange={(e) => set({ region: e.target.value })}
          >
            {REGIONS.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-[11px] text-ink-400">시주 계산에 경도 보정으로만 사용해요.</p>
        </div>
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
  const [sampleId, setSampleId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const speakers = useMemo(() => parsed?.speakers ?? [], [parsed]);

  const validate = (target: number): string | null => {
    if (target >= 0) {
      if (!me.nickname.trim()) return '내 별명을 입력해 주세요.';
      if (!me.year || !me.month || !me.day) return '내 생년월일을 선택해 주세요.';
    }
    if (target >= 1) {
      if (!them.nickname.trim()) return '상대방 별명을 입력해 주세요.';
      if (!them.year || !them.month || !them.day) return '상대방 생년월일을 선택해 주세요.';
    }
    return null;
  };

  const goNext = () => {
    const msg = validate(step);
    if (msg) {
      setError(msg);
      return;
    }
    setError(null);
    setStep((s) => Math.min(3, s + 1));
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goPrev = () => {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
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

  const loadSample = (id: string) => {
    const sample = CHAT_SAMPLES.find((s) => s.id === id);
    if (!sample) return;
    setChatRaw(sample.raw);
    setMyName(sample.me);
    setSampleId(id);
    setConsent(true);
    const result = parseChat(sample.raw);
    setParsed(result);
    setError(null);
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
      setSampleId(null);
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
    const msg = validate(3);
    if (msg) {
      setError(msg);
      return;
    }
    const hasChat = !skipChat && chatRaw.trim().length > 0;
    if (hasChat) {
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
        setError('상대방과의 대화를 분석하는 데 동의해 주세요.');
        return;
      }
    }

    const payload: TestPayload = {
      version: 1,
      createdAt: Date.now(),
      me,
      them,
      situation,
      chat: hasChat ? { raw: chatRaw, myName, maskNames } : null,
      consent: hasChat ? consent : true,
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

  return (
    <div className="container-page max-w-3xl pb-24 pt-10">
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset('/mascot-avatar.png')}
          alt=""
          width={400}
          height={400}
          className="mx-auto mb-3 h-16 w-16 rounded-full bg-olive-50 ring-1 ring-mist-200 sm:h-[72px] sm:w-[72px]"
        />
        <p className="eyebrow">호감도 테스트</p>
        <h1 className="mt-3 text-[28px] font-extrabold leading-tight text-ink-900 sm:text-[34px]">
          호감도 분석 시작하기
        </h1>
        <p className="mt-2 text-[13px] text-ink-500">입력한 정보는 내 기기에만 저장돼요 · 약 2분</p>
      </div>

      {/* 진행 표시 */}
      <div className="mt-9">
        <div className="flex items-center justify-between gap-1">
          {STEPS.map((label, i) => (
            <div key={label} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex w-full items-center">
                <span
                  className={`mx-auto grid h-7 w-7 place-items-center rounded-full text-[11px] font-semibold transition ${
                    i < step
                      ? 'bg-olive-600 text-white'
                      : i === step
                        ? 'bg-ink-900 text-white ring-4 ring-mist-100'
                        : 'bg-mist-100 text-ink-400'
                  }`}
                >
                  {i < step ? '✓' : i + 1}
                </span>
              </div>
              <span className={`text-[10.5px] ${i === step ? 'font-semibold text-ink-900' : 'text-ink-400'}`}>
                <span className="sm:hidden">{STEP_SHORT[i]}</span>
                <span className="hidden sm:inline">{label}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="card mt-8">
        {step === 0 ? (
          <PersonFields
            person={me}
            onChange={setMe}
            title="1단계 · 나의 정보"
            hint="사주 원국과 성향 해석에 쓰여요. 별명은 결과지에 표시되는 이름입니다."
          />
        ) : null}

        {step === 1 ? (
          <PersonFields
            person={them}
            onChange={setThem}
            title="2단계 · 상대방 정보"
            hint="상대의 사주와 MBTI를 같은 기준으로 계산해요. 모르는 항목은 비워 두어도 됩니다."
          />
        ) : null}

        {step === 2 ? (
          <div className="space-y-8">
            <div>
              <h3 className="text-xl font-extrabold text-ink-900">3단계 · 관계와 상황</h3>
              <p className="mt-1.5 text-[12.5px] leading-6 text-ink-500">
                지금의 맥락을 알면 같은 대화도 다르게 읽힙니다. 실제 행동 점수의 근거가 돼요.
              </p>
            </div>

            <div>
              <span className="field-label">지금 우리 관계는</span>
              <div className="flex flex-wrap gap-2">
                {RELATIONS.map((r) => (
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
              <span className="field-label">상대가 나에게 보이는 행동 (여러 개 선택)</span>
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
                className="field-input min-h-[88px] resize-y"
                maxLength={200}
                placeholder="예: 이 사람이 그냥 친절한 건지, 나에게 관심이 있는 건지 궁금해요."
                value={situation.question}
                onChange={(e) => setSituation((s) => ({ ...s, question: e.target.value }))}
              />
              <p className="mt-1 text-right text-[10.5px] text-ink-400">{situation.question.length}/200</p>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-7">
            <div>
              <h3 className="text-xl font-extrabold text-ink-900">4단계 · 실제 대화 추가</h3>
              <p className="mt-1.5 text-[12.5px] leading-6 text-ink-500">
                카카오톡 TXT 파일을 올리거나, 복사한 대화를 붙여넣어 주세요. 대화 원문은 브라우저 밖으로 나가지 않아요.
              </p>
            </div>

            <div className="rounded-2xl border border-dashed border-olive-300 bg-olive-50/60 p-5 text-center">
              <input
                ref={fileRef}
                type="file"
                accept=".txt,text/plain"
                className="sr-only"
                id="chat-file"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              <p className="text-[12.5px] font-medium text-ink-700">카카오톡 대화 내보내기 TXT</p>
              <p className="mt-1 text-[11px] leading-5 text-ink-400">
                채팅방 설정 → 대화 내보내기 → 텍스트만 저장
              </p>
              <button type="button" className="btn-ghost mt-3 !py-2 text-[12px]" onClick={() => fileRef.current?.click()}>
                TXT 파일 선택
              </button>
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="field-label !mb-0">샘플 대화로 먼저 체험해 보기</span>
                <span className="text-[10.5px] text-ink-400">실제 대화 없이도 결과를 볼 수 있어요</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {CHAT_SAMPLES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => loadSample(s.id)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      sampleId === s.id
                        ? 'border-ink-900 bg-olive-50'
                        : 'border-mist-200 bg-white hover:border-olive-300'
                    }`}
                  >
                    <span className="text-[12px] font-semibold text-ink-900">{s.title}</span>
                    <span className="mt-1 block text-[10.5px] leading-4 text-ink-500">{s.subtitle}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="chat-text">
                대화 붙여넣기 <span className="font-normal text-ink-400">(선택)</span>
              </label>
              <textarea
                id="chat-text"
                className="field-input min-h-[150px] resize-y font-mono text-[12px] leading-6"
                placeholder={'2026년 11월 20일 오후 9:12, 서연 : 오늘 뭐했어?\n2026년 11월 20일 오후 9:15, 민준 : 그냥 집에 있었어'}
                value={chatRaw}
                onChange={(e) => {
                  const value = e.target.value;
                  setChatRaw(value);
                  setSampleId(null);
                  if (value.trim().length > 0) {
                    const result = parseChat(value);
                    setParsed(result);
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
                <span className="text-[10.5px] text-ink-400">이름·시간 형식 3종 자동 인식</span>
              </div>
            </div>

            {parsed ? (
              <div className="rounded-2xl bg-mist-100 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11.5px] font-semibold text-ink-900">
                    인식된 메시지 {parsed.messages.length}개 · 화자 {parsed.speakers.length}명
                  </p>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-ink-500">
                    {parsed.hasTimestamps ? '시간 정보 포함' : '시간 정보 없음'}
                  </span>
                </div>
                {parsed.speakers.length >= 2 ? (
                  <div className="mt-3">
                    <p className="text-[11px] text-ink-500">대화에서 나는 누구인가요?</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {parsed.speakers.map((s) => (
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

            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-mist-200 bg-white/70 p-4">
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

            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-mist-200 bg-white/70 p-4">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#556B2F]"
              />
              <span className="text-[12px] leading-5 text-ink-600">
                상대방과의 대화를 분석하는 데 동의합니다. 민감한 정보는 넣지 않았고, 이 기기 안에서만 처리되는 것을
                확인했어요.
              </span>
            </label>

            <p className="rounded-2xl bg-mist-100 p-4 text-[11px] leading-5 text-ink-500">
              대화를 넣지 않고 MBTI·사주만으로도 결과를 볼 수 있어요. 다만 이 경우 호감을 확률로 단정하지 않고
              신뢰도를 낮춰 참고 지수로만 보여 드립니다.
            </p>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-6 rounded-xl bg-olive-50 px-4 py-3 text-[12.5px] font-medium text-olive-700">
            {error}
          </p>
        ) : null}

        <div className="mt-8 flex flex-col-reverse gap-2 border-t border-mist-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          {step > 0 ? (
            <button type="button" onClick={goPrev} className="btn-ghost">
              이전
            </button>
          ) : (
            <span className="hidden text-[11px] text-ink-400 sm:block">회원가입 없이 바로 시작</span>
          )}

          {step < 3 ? (
            <button type="button" onClick={goNext} className="btn-primary">
              다음 단계
            </button>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => submit(true)} className="btn-ghost" disabled={submitting}>
                대화 없이 분석하기
              </button>
              <button type="button" onClick={() => submit(false)} className="btn-primary" disabled={submitting}>
                {submitting ? '분석 중…' : '결과 보기'}
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="mt-5 text-center text-[10.5px] leading-5 text-ink-400">
        분석은 참고용이며 실제 관계를 단정하지 않습니다. 상대방의 사적인 정보는 최소한으로 다뤄 주세요.
      </p>
    </div>
  );
}
