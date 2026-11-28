import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

export const dynamic = 'force-static';

const base = `${SITE.siteUrl}${SITE.basePath}`;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/analysis/', '/analysis/result/'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: SITE.siteUrl,
  };
}
