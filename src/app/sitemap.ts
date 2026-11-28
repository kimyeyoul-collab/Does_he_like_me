import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

export const dynamic = 'force-static';

const base = `${SITE.siteUrl}${SITE.basePath}`;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const paths: { path: string; priority: number; freq: 'daily' | 'weekly' | 'monthly' | 'yearly' }[] = [
    { path: '/', priority: 1, freq: 'weekly' },
    { path: '/test', priority: 0.9, freq: 'monthly' },
    { path: '/faq', priority: 0.6, freq: 'monthly' },
    { path: '/privacy', priority: 0.3, freq: 'yearly' },
    { path: '/terms', priority: 0.3, freq: 'yearly' },
    { path: '/contact', priority: 0.3, freq: 'yearly' },
  ];

  return paths.map((p) => ({
    url: `${base}${p.path === '/' ? '/' : `${p.path}/`}`,
    lastModified: now,
    changeFrequency: p.freq,
    priority: p.priority,
  }));
}
