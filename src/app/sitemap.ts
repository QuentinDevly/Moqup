import { MetadataRoute } from 'next';
import { locales, type Locale } from '@/i18n/config';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://moqup.io';

/**
 * Static pages that should be indexed
 */
const staticPages = [
  '',
  '/features',
  '/pricing',
  '/about',
  '/contact',
  '/login',
  '/signup',
  '/blog',
];

/**
 * Generate alternates for hreflang
 */
function generateAlternates(path: string): Record<string, string> {
  const alternates: Record<string, string> = {};

  for (const locale of locales) {
    const localePath = path === '' ? '' : path;
    alternates[locale] = `${BASE_URL}/${locale}${localePath}`;
  }

  // Add x-default pointing to default locale
  alternates['x-default'] = `${BASE_URL}/fr${path === '' ? '' : path}`;

  return alternates;
}

/**
 * Generate sitemap with multilingual support
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sitemap: MetadataRoute.Sitemap = [];

  // Add static pages for each locale
  for (const page of staticPages) {
    for (const locale of locales) {
      const localePath = page === '' ? '' : page;

      sitemap.push({
        url: `${BASE_URL}/${locale}${localePath}`,
        lastModified: new Date(),
        changeFrequency: page === '' ? 'daily' : 'weekly',
        priority: page === '' ? 1 : 0.8,
        alternates: {
          languages: generateAlternates(page),
        },
      });
    }
  }

  // TODO: Add dynamic pages (projects, blog posts, etc.)
  // This would query the database for public content

  return sitemap;
}
