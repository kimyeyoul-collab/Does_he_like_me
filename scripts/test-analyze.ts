import { analyze } from '../src/lib/analyze.ts';
import type { TestPayload } from '../src/lib/analyze.ts';
import { CHAT_SAMPLES } from '../src/lib/samples.ts';

const base: TestPayload = {
  version: 1,
  createdAt: Date.now(),
  me: { nickname: '지윤', gender: '여성', mbti: 'ENFP', calendar: 'solar', year: 1999, month: 3, day: 14, intercalation: false, hourKnown: true, hour: 8, minute: 30, region: '서울' },
  them: { nickname: '도현', gender: '남성', mbti: 'INTJ', calendar: 'solar', year: 1998, month: 7, day: 22, intercalation: false, hourKnown: false, hour: 12, minute: 0, region: '부산' },
  situation: { relation: '썸 타는 중', initiator: '상대가 먼저', meetings: '2~3회', behaviors: ['remembers', 'meetup', 'attention'], question: '' },
  chat: null,
  consent: true,
};

for (const s of CHAT_SAMPLES) {
  const payload: TestPayload = { ...base, chat: { raw: s.raw, myName: s.me, maskNames: true } };
  const r = analyze(payload);
  console.log(`\n[${s.id}] mode=${r.mode} score=${r.score} conf=${r.confidence}(${r.confidenceLabel}) chat=${r.chat?.score} msgs=${r.chat?.messageCount} days=${r.chat?.days}`);
  console.log('  areas:', r.areas.map((a) => `${a.label} ${a.score}/${a.weight}`).join(', '));
  console.log('  metrics:', r.chat?.metrics.filter((m) => m.available).map((m) => `${m.label}:${m.score}`).join(' | '));
  console.log('  positives:', r.positives.map((p) => p.title + (p.quote ? ` “${p.quote}”` : '')).join(' / '));
  console.log('  cautions:', r.cautions.map((c) => c.detail.slice(0, 40)).join(' / '));
}

const basic = analyze(base);
console.log(`\n[basic] mode=${basic.mode} score=${basic.score} conf=${basic.confidence} label=${basic.scoreLabel}`);
console.log('  areas:', basic.areas.map((a) => `${a.label} ${a.score}/${a.weight}`).join(', '));
console.log('  advice:', basic.advice.slice(0, 3).join(' | '));
