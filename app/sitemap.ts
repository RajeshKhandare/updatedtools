import type { MetadataRoute } from 'next';
import { TOOLS_REGISTRY } from '@/data/toolsRegistry';
import { SITE_URL, SITE_URL_CONFIGURED } from '@/config/site';
import { INDEXABLE_LOCALES, localizedToolPath } from '@/data/internationalSeo';

export const dynamic = 'force-static';

const withTrailingSlash = (url: string) => url.endsWith('/') ? url : url + '/';

export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE_URL_CONFIGURED) return [];

  // Normalize the configured origin once; Cloudflare env values may include a trailing slash.
  const siteRoot = SITE_URL.replace(/\/+$/, '');
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: withTrailingSlash(siteRoot), lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: withTrailingSlash(siteRoot + '/tools'), lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: withTrailingSlash(siteRoot + '/about'), lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: withTrailingSlash(siteRoot + '/contact'), lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: withTrailingSlash(siteRoot + '/privacy-policy'), lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
    { url: withTrailingSlash(siteRoot + '/terms'), lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
  ];

  const toolRoutes: MetadataRoute.Sitemap = TOOLS_REGISTRY.map((tool) => ({
    url: withTrailingSlash(siteRoot + '/tools/' + tool.slug),
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.85,
  }));

  const localizedStaticRoutes: MetadataRoute.Sitemap = INDEXABLE_LOCALES
    .filter((locale) => locale.code !== 'en')
    .flatMap((locale) => [
      { url: withTrailingSlash(siteRoot + '/' + locale.code), lastModified: now, changeFrequency: 'daily' as const, priority: 0.9 },
      { url: withTrailingSlash(siteRoot + '/' + locale.code + '/tools'), lastModified: now, changeFrequency: 'weekly' as const, priority: 0.85 },
      { url: withTrailingSlash(siteRoot + '/' + locale.code + '/about'), lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 },
      { url: withTrailingSlash(siteRoot + '/' + locale.code + '/contact'), lastModified: now, changeFrequency: 'monthly' as const, priority: 0.6 },
      { url: withTrailingSlash(siteRoot + '/' + locale.code + '/privacy-policy'), lastModified: now, changeFrequency: 'yearly' as const, priority: 0.4 },
      { url: withTrailingSlash(siteRoot + '/' + locale.code + '/terms'), lastModified: now, changeFrequency: 'yearly' as const, priority: 0.4 },
    ]);

  const navratriDayRoutes: MetadataRoute.Sitemap = [
    ...Array.from({ length: 9 }, (_, i) => withTrailingSlash(siteRoot + '/tools/navratri-colors-2026/day-' + (i + 1))),
    ...['hi'].flatMap((locale) => Array.from({ length: 9 }, (_, i) => withTrailingSlash(siteRoot + '/' + locale + '/tools/navratri-colors-2026/day-' + (i + 1)))),
  ].map((url) => ({ url, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.78 }));

  const localizedRoutes: MetadataRoute.Sitemap = INDEXABLE_LOCALES
    .filter((locale) => locale.code !== 'en')
    .flatMap((locale) =>
      TOOLS_REGISTRY.filter((tool) => tool.category !== 'Festival').map((tool) => ({
        url: withTrailingSlash(siteRoot + localizedToolPath(locale.code, tool.slug)),
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: 0.75,
      }))
    );

  // Festival tools are intentionally localized only in Hindi; include those
  // indexable pages explicitly instead of silently omitting them from the sitemap.
  const localizedFestivalRoutes: MetadataRoute.Sitemap = TOOLS_REGISTRY
    .filter((tool) => tool.category === 'Festival')
    .map((tool) => ({
      url: withTrailingSlash(siteRoot + localizedToolPath('hi', tool.slug)),
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.78,
    }));

  return [...staticRoutes, ...toolRoutes, ...localizedStaticRoutes, ...localizedRoutes, ...localizedFestivalRoutes, ...navratriDayRoutes];
}
