import type { MetadataRoute } from 'next';
import { CATEGORIES, PLATFORM_DIRECTORY } from '@/data/coupons';
import { categoryToSlug } from '@/lib/coupon-utils';

const BASE_URL = 'https://codepulse-deals.cloud.run';

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, changeFrequency: 'hourly', priority: 1 },
    { url: `${BASE_URL}/stores`, changeFrequency: 'daily', priority: 0.95 },
    { url: `${BASE_URL}/analyze`, changeFrequency: 'daily', priority: 0.85 },
    { url: `${BASE_URL}/wallet`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${BASE_URL}/profile`, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${BASE_URL}/saved`, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${BASE_URL}/affiliate-disclosure`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE_URL}/cashback-terms`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE_URL}/privacy`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${BASE_URL}/terms`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${BASE_URL}/contact`, changeFrequency: 'monthly', priority: 0.5 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = CATEGORIES.filter((c) => c !== 'All').map((cat) => ({
    url: `${BASE_URL}/category/${categoryToSlug(cat)}`,
    changeFrequency: 'daily',
    priority: 0.85,
  }));

  const storeRoutes: MetadataRoute.Sitemap = PLATFORM_DIRECTORY.map((p) => ({
    url: `${BASE_URL}/store/${encodeURIComponent(p.domain)}`,
    changeFrequency: 'daily',
    priority: 0.85,
  }));

  return [...staticRoutes, ...categoryRoutes, ...storeRoutes];
}
