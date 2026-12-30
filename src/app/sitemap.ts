import type { MetadataRoute } from 'next';
import { PLATFORM_DIRECTORY } from '@/data/coupons';

const BASE_URL = 'https://codepulse-deals.cloud.run';

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, changeFrequency: 'hourly', priority: 1 },
    { url: `${BASE_URL}/stores`, changeFrequency: 'daily', priority: 0.95 },
    { url: `${BASE_URL}/analyze`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE_URL}/wallet`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${BASE_URL}/saved`, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${BASE_URL}/submit`, changeFrequency: 'weekly', priority: 0.7 },
  ];

  const storeRoutes: MetadataRoute.Sitemap = PLATFORM_DIRECTORY.map((p) => ({
    url: `${BASE_URL}/store/${encodeURIComponent(p.domain)}`,
    changeFrequency: 'daily',
    priority: 0.85,
  }));

  return [...staticRoutes, ...storeRoutes];
}
