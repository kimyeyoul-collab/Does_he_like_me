import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';
import { MBTI_TYPES } from '@/lib/mbti';
import { allIlju } from '@/lib/ilju';
import { GUIDES } from '@/lib/guides';

export const dynamic = 'force-static';

const base = `${SITE.siteUrl}${SITE.basePath}`;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticPaths: { path: string; priority: number; freq: 'daily' | 'weekly' | 'monthly' | 'yearly' }[] = [
    { path: '/', priority: 1, freq: 'weekly' },
    { path: '/test', priority: 0.9, freq: 'monthly' },
    { path: '/mbti', priority: 0.9, freq: 'weekly' },
    { path: '/saju', priority: 0.9, freq: 'weekly' },
    { path: '/dating-guide', priority: 0.8, freq: 'weekly' },
    { path: '/faq', priority: 0.6, freq: 'monthly' },
    { path: '/privacy', priority: 0.3, freq: 'yearly' },
    { path: '/terms', priority: 0.3, freq: 'yearly' },
    { path: '/contact', priority: 0.3, freq: 'yearly' },
  ];

  return [
    ...staticPaths.map((p) => ({
      url: `${base}${p.path === '/' ? '/' : `${p.path}/`}`,
      lastModified: now,
      changeFrequency: p.freq,
      priority: p.priority,
    })),
    ...MBTI_TYPES.map((t) => ({
      url: `${base}/mbti/${t.code.toLowerCase()}/`,
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...allIlju().map((i) => ({
      url: `${base}/saju/${i.slug}/`,
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: 0.65,
    })),
    ...GUIDES.map((g) => ({
      url: `${base}/dating-guide/${g.slug}/`,
      lastModified: new Date(g.updated),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];
}
