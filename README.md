# 걔가 날 좋아할 확률 (Does He Like Me?)

사주(四柱) 만세력 계산 + MBTI 16유형 + 실제 카카오톡 대화 분석을 한 번에 엮은 호감 신호 리포트 웹 서비스입니다.
Next.js App Router + TypeScript + Tailwind CSS로 만들었고, **정적 내보내기(`output: 'export'`)** 로 GitHub Pages에 바로 배포할 수 있습니다.

```
프로젝트 경로: projects/does-he-like-me
```

## 빠르게 실행하기

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck    # tsc --noEmit
npm run build        # out/ 에 정적 파일 생성
npx serve out        # 빌드 결과 확인 (또는 python3 -m http.server -d out)
```

## 배포 (GitHub Pages)

`next.config.mjs`는 아래 두 환경변수를 받습니다.

| 변수 | 로컬 | GitHub Pages (프로젝트 저장소) | GitHub Pages (사용자 저장소 `owner.github.io`) |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_BASE_PATH` | 빈 문자열 | `/{repo-name}` | 빈 문자열 |
| `NEXT_PUBLIC_SITE_URL` | 기본값(`https://example.github.io`) | `https://{owner}.github.io` | `https://{owner}.github.io` |

```bash
NEXT_PUBLIC_BASE_PATH=/does-he-like-me NEXT_PUBLIC_SITE_URL=https://example.github.io npm run build
```

### 현재 배포 상태

- 저장소: <https://github.com/kimyeyoul-collab/Does_he_like_me> (public)
- 주소: <https://kimyeyoul-collab.github.io/Does_he_like_me/>
- 방식: `main` = 소스, `gh-pages` = 빌드 결과(`out/`) 정적 푸시
  (Settings → Pages → Source: `gh-pages` / `(root)`)

```bash
./scripts/deploy-pages.sh   # 빌드 + gh-pages 푸시
```

`scripts/deploy-pages.sh`가 `NEXT_PUBLIC_BASE_PATH=/Does_he_like_me`, `NEXT_PUBLIC_SITE_URL=https://kimyeyoul-collab.github.io/Does_he_like_me`로
빌드해 `gh-pages` 브랜치에 밀어 넣습니다. `public/.nojekyll`이 함께 올라가 `_next` 디렉터리가 무시되지 않습니다.

### GitHub Actions 워크플로(보류)

`.github/workflows/deploy.yml`은 저장소에 올리지 않았습니다. 현재 연결된 GitHub 앱 토큰에 `workflows` 권한이 없어
워크플로 파일이 포함된 푸시가 거절되기 때문입니다. GitHub에서 해당 권한을 허용하면 파일을 커밋해
Settings → Pages → Source를 **GitHub Actions**로 바꾸는 방식으로 전환할 수 있습니다.

## 유료 잠금 상태 — 미리보기 전체 공개

결과 리포트 4·5·6번(월별 흐름·대화 심층 분석·다가가기 플랜)의 유료 잠금은 지금 **미리보기용으로 전체 공개** 상태입니다.

| 파일 | 스위치 |
| --- | --- |
| `src/lib/analyze.ts` | `export const UNLOCK_ALL_FOR_PREVIEW = true` |

- `true` — 결제 없이 1~6번이 모두 보이고, 무료 50/유료 50 비율 바, 잠금 카드, 하단 `LOVE SIGNAL PREMIUM · 4,900원` 결제 유도 카드, 결제 모달이 숨겨집니다. (잠금 해제 블록은 일반 상세 블록과 같은 모양으로 그려집니다.)
- `false` — 원래대로 4·5·6번만 잠그고 결제 유도를 보여 줍니다. 이 한 줄만 바꾸고 다시 빌드·배포하면 됩니다.

검증: `node scripts/verify-v11.mjs local` (또는 라이브 URL) — 전체 공개·잠금 UI 0건·콘솔 에러 0건·사진 저장 동작을 확인합니다.

## 구현 범위

### 페이지

| 경로 | 내용 |
| --- | --- |
| `/` | 히어로: 제목·고민하는 고양이·한 줄 설명 → 편지 든 고양이 미니 카드('이것만 입력하면 된다냥') → 카드 바로 아래 단일 CTA('호감도 테스트 시작') → 3포인트 신뢰 바. 그 아래로는 얇은 푸터뿐. 헤더에는 CTA 없이 로고·사이트명(모바일) / + '자주 묻는 질문' 텍스트 링크(데스크톱)만 |
| `/test` | `1. 정보 입력`(두 사람 별명·생년월일·MBTI + 관계 정보 — 관계·먼저 연락하는 쪽·만남 횟수·행동 체크·궁금한 점을 접지 않고 처음부터 펼쳐서 노출) → `2. 카톡 대화`(TXT 파일만, 선택, 대화 없이 바로 결과) → `3. 결과` |
| `/analysis/result` | 호감도 점수·신뢰도·4영역, 긍정·주의 신호, 대화 지표, MBTI·사주 근거, 조언 (noindex) |
| `/faq`, `/privacy`, `/terms`, `/contact` | FAQ(JSON-LD), 개인정보처리방침, 이용약관, 문의 안내 |
| `/sitemap.xml`, `/robots.txt` | 정적 생성, `/analysis/` 색인 제외 |

> 2026-11-28 개편으로 `/mbti`, `/saju`, `/dating-guide`(연애 가이드) 콘텐츠 페이지와 관련 라이브러리·섹션을 모두 제거했습니다. 사용자는 `정보 입력 → 결과` 두 단계만 보면 됩니다.

### 사주 계산 (`src/lib/saju.ts`)

모든 값은 AI 추측이 아니라 결정론적으로 계산합니다.

- **년주**: 태양 황경 315°(입춘) 시각을 Meeus 저정밀 태양 위치식으로 구해 비교 (예: 2020-02-04 18:03 KST 전후로 년주가 바뀜)
- **월주**: 태양 황경 15° 간격(12절)으로 월지 결정, 년간에 따른 월간 배속
- **일주**: 1900-01-01(갑술일) 기준 60갑자 오프셋. KARI 음양력 라이브러리의 일주와 12개 표본 교차 검증
- **시주**: 일간 기준 시간 천간, 출생지 경도 보정(태양시 근사), 23시 이후는 다음 날 일주(조자시)
- **음력**: `korean-lunar-calendar`(KARI 기준)로 양력 변환
- **부가**: 오행 분포, 십성(지장간 포함), 십이운성, 도화·홍염·역마·화개, 육합·삼합·충·형·파·해·원진 기반 배우자궁 궁합

`scripts/test-saju.ts`로 검증합니다.

```bash
npm run test:saju       # 사주 엔진 34개 케이스
npm run test:analyze    # 샘플 대화 3종 + 대화 없음 분석
npm run test:spread     # 대화 없이 보는 기본 점수의 변별력(30~80점대 분포)
```

### 대화 분석 (`src/lib/chat-analyzer.ts`)

- 카카오톡 TXT 3형식(PC / Android / iOS) + `이름 : 내용` 자유 텍스트 파싱, 여러 줄 메시지 병합
- 화자 자동 분리, 내 이름 선택, 이름 마스킹
- 10개 지표: 선톡 비율, 답장 속도, 질문 빈도, 대화 지속성, 감정 표현, 관심 표현, 기억·맥락, 만남 의지, 대화 변화, 상호성
- 지표마다 실제 메시지 인용 근거 + 점수 + 해석, 시간 정보가 없으면 해당 지표를 가중치에서 제외
- 메시지 수·기간·시간 정보·발화 균형으로 **분석 신뢰도**를 별도 산출

### 점수 (`src/lib/analyze.ts`)

- 대화 포함: 실제 행동 35% · 대화 패턴 35% · MBTI 15% · 사주 15%
- 대화가 없거나 8개 미만이면 **확률로 단정하지 않고** `성향 케미 참고 지수`로 전환, 신뢰도 하향, 대화 가중치 제외
  - 대화가 없을 때 가중치: MBTI 35% · 사주 35% · 행동·상황 30% (MBTI를 모르면 사주 50% · 행동·상황 50%)
- 행동·상황 점수: 관계 단계 보정(썸 +10 · 소개팅 이후 +6 · 연락만 +2 · 친구 0 · 직장 동료 -2 · 전 연인 -4)을 반영하고, **만남 0회는 감점하지 않음**
- 사주·MBTI 원점수는 `sajuCompatibility`·`mbtiCompatibility`가 40~82 / 58~81에만 값이 생겨 그대로 평균하면 50점대에 몰리므로, `analyze.ts`에서 중심값 기준으로 대비를 키워(스트레칭, 사주 24~85 · MBTI 30~85) 결과가 30점대~80점대까지 갈리게 함. 원본 함수와 `test:saju`는 그대로 둠
- 결과·입력값은 `localStorage`에만 저장하며 서버 전송이 없습니다. 결과 화면에서 즉시 삭제 가능

## 검증 결과

- `npx tsc --noEmit` 통과 (에러 0)
- `npm run build` 성공 · 정적 페이지 12개(홈·테스트·결과·FAQ·약관·문의·404·robots·sitemap)
- 사주 엔진 자체 테스트 34/34 통과
  - 일주는 KARI 기준 음양력 라이브러리의 간지와 12개 표본 대조 일치
  - 2026-11-28 → `병오년 기해월 병오일`로 외부 만세력(사주길·12zi 등)과 일치
- Playwright 라이브(https://kimyeyoul-collab.github.io/Does_he_like_me) 검증, 데스크톱 1280×900·모바일 390×844
  - 홈·헤더·푸터에 연애 가이드/MBTI/사주 링크·섹션 없음, 헤더 1줄(모바일 57px·데스크톱 65px), 모바일 2줄 탭 없음
  - 모바일 홈 전체 높이 854px로 한 화면 안에 들어옴, 가로 스크롤 없음
  - `/test` 입력 → TXT 대화 → `/analysis/result` 생성, 대화 없이 분석(참고 지수) 모두 확인
  - 결과 화면에 프리미엄·홍보 배너 없음
  - 제거 페이지 `/mbti/`·`/saju/`·`/dating-guide/` 404, sitemap에서도 제외
  - 콘솔 에러·페이지 에러 0건
- 2026-11-28 v6(피드백 반영): 헤더 우측 상단 '테스트 시작' 버튼 제거(데스크톱은 '자주 묻는 질문' 텍스트만), 홈 카피를 냥체로 바꾸고 CTA를 고양이 카드 아래로 이동 — 모바일·데스크톱 모두 카드 → 버튼 순서, 가로 스크롤 0, 콘솔 에러 0건 (`node scripts/verify-home-v6.mjs`)

## 디자인 시스템 (2026-11 재개편)

- **팔레트**: 블랙·올리브 그린 미니멀. 배경 화이트(`#FFFFFF`) / 소프트 스톤(`#F7F8F5`), 포인트 다크 `#111214`·`#1C1E21`, 포인트 올리브 `#556B2F`·`#5D7034`·`#6F8342`(틴트 `#EEF2E6`, 보더 `#DCE2D0`), 본문 `#111214`·`#52564E`. 블러시 핑크·와인·보라 계열은 전부 제거했습니다.
- **타이포**: Pretendard 단일 산세리프(제목 800, 자간 `-0.03em`, 숫자 `tabular-nums`). Noto Serif KR은 로드하지 않습니다.
- **토큰 위치**: `tailwind.config.ts`의 `ink / olive / mist / sand / clay / khaki / sage`, 공통 클래스는 `src/app/globals.css`(`.container-page`, `.eyebrow`, `.card`, `.btn-primary`(블랙 알약), `.btn-ghost`, `.btn-chip`, `.field-input`).
- **매트 클레이 3D**: 유광 유리 대신 보송한 세라믹/클레이 입체감. `.btn-primary`·`.btn-ghost`·`.btn-chip-active`가 기본으로 쓰고, 큰 다크 판에는 `.card-matte-dark`, 작은 다크 배지에는 `.badge-matte-dark`, 흰 알약에는 `.btn-matte-light`를 붙입니다(그라데이션 + 안쪽 하이라이트/음영 + 부드러운 외곽 그림자).
- **카피 원칙**: 영문 템플릿 라벨(`LOVE SIGNAL REPORT` 등)과 장식 이모지를 쓰지 않고, 짧은 한국어 라벨로만 표기합니다.
- **마스코트**: 올리브 스카프를 두르고 하트 편지를 든 검은 고양이(`public/mascot.png`, 800×800 투명 PNG). 홈 히어로의 '이것만 입력하면 된다냥' 미니 카드 위에 올라앉아 있고, 결과 페이지 빈 상태와 공유 미리보기(`public/og-image.png`)에도 씁니다. 원본 `downloads/char-mix-1-letter.png`에서 `python3 scripts/make-mascot.py`로 배경을 투명화해 생성합니다.
- **마스코트 v3**: 헤더 로고는 목도리·몸통을 뺀 머리만 크롭한 `public/mascot-head.png`(512×512, `python3 scripts/make-mascot-head.py`), 홈 히어로 제목 오른쪽에는 턱을 괴고 고민하는 다른 자세의 고양이 `public/mascot-curious.png`(600×600, `python3 scripts/make-mascot-v3.py` · 원본 `downloads/char-cat-pose2.png`)를 씁니다. 둘 다 흰 배경을 고정밀 알파 역산으로 투명화한 PNG입니다.

## 디렉터리

```
src/app/          라우트 (홈, test, analysis/result, faq, privacy, terms, contact)
src/components/   헤더·푸터·TestWizard·ResultView·ScoreRing·FaqAccordion·JsonLd
src/lib/          saju / mbti / chat-analyzer / analyze / payment(카카오페이 스텁) / report-image(PNG 저장) / samples / faq / site
scripts/          test-saju.ts (사주 검증), verify.mjs (Playwright 검증), make-mascot.py · make-mascot-v3.py · make-mascot-head.py (마스코트 누끼), deploy-pages.sh
public/           favicon.svg, og-image.png, mascot.png, mascot-avatar.png, mascot-head.png, mascot-curious.png, .nojekyll
```

## 남은 단계 (MVP 이후)

- 카카오페이(또는 포트원) 연동과 서버 측 결제 검증 — `src/lib/payment.ts`의 `requestKakaoPayCheckout()`·`verifyKakaoPayPayment()` 몸통만 서버 API로 교체
- Supabase 기반 계정·분석 기록 동기화(현재는 기기 로컬 저장)
- 캡처 이미지 OCR 입력
- Google Search Console / 네이버 서치어드바이저 등록 (도메인 확정 후)
