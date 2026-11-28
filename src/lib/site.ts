const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

// 사이트 주소에 basePath가 이미 붙어 들어와도(예: https://owner.github.io/repo) 경로가 두 번 붙지 않도록 정규화한다.
const rawSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://example.github.io').replace(/\/+$/, '');
const siteOrigin = basePath && rawSiteUrl.endsWith(basePath) ? rawSiteUrl.slice(0, -basePath.length) : rawSiteUrl;

export const SITE = {
  name: '걔가 날 좋아할 확률',
  englishName: 'Does He Like Me?',
  tagline: '사주 · MBTI · 실제 대화로 읽는 호감 신호',
  description:
    '사주, MBTI, 실제 카카오톡 대화를 함께 분석해 상대방의 숨겨진 호감 신호를 정리해 주는 연애 심리 리포트. 생년월일과 대화만 있으면 지금 바로 확인할 수 있어요.',
  basePath,
  siteUrl: siteOrigin,
  siteBaseUrl: `${siteOrigin}${basePath}`,
} as const;

/** Path with the deployment basePath (for raw <img>, icons, static files). */
export function asset(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE.basePath}${clean}`;
}

/** Absolute canonical URL for a route path (already including trailing slash convention). */
export function canonical(path: string): string {
  const clean = path === '/' ? '/' : `${path.replace(/\/+$/, '')}/`;
  return `${SITE.siteUrl}${SITE.basePath}${clean}`;
}
