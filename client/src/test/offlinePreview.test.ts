import axios from 'axios';
import { beforeAll, describe, expect, it } from 'vitest';
import { createOfflinePreviewAdapter } from '../lib/offlinePreview';

const products = Array.from({ length: 6 }, (_, index) => ({
  id: index + 1,
  slug: index === 0 ? 'vira-docmind' : `product-${index + 1}`,
  title_fa: `محصول ${index + 1}`,
  title_en: index === 0 ? 'VIRA DocMind' : `Product ${index + 1}`,
  summary_fa: 'توضیح فارسی محصول',
  summary_en: 'Enterprise AI solution',
  description_fa: 'شرح محصول',
  description_en: 'Product description',
  category: 'enterprise-ai',
  badge: '',
  badge_en: '',
  image_url: '/banners/banner-1.jpg',
  features: [],
  features_en: [],
  target_sector: 'enterprise',
  isic_code: '620101',
  demo_available: true,
  is_featured: index < 3,
  is_published: true,
  sort_order: index + 1,
  created_at: '2026-10-27T00:00:00.000Z',
  updated_at: '2026-10-27T00:00:00.000Z',
}));

const articles = Array.from({ length: 4 }, (_, index) => ({
  id: index + 1,
  slug: index === 0 ? 'enterprise-rag-architecture-iran' : `article-${index + 1}`,
  title_fa: `مقاله ${index + 1}`,
  title_en: index === 0 ? 'Enterprise RAG Architecture' : `Article ${index + 1}`,
  excerpt_fa: 'چکیده فارسی',
  excerpt_en: 'RAG research',
  content_fa: 'متن مقاله',
  content_en: 'Article text',
  cover_image: '/banners/banner-1.jpg',
  category: index === 0 ? 'هوش مصنوعی سازمانی' : 'فناوری اطلاعات',
  tags: ['RAG'],
  author_name: 'VPH Labs',
  reading_time_minutes: 5,
  meta_title: '',
  meta_description: '',
  meta_keywords: '',
  views_count: 0,
  likes_count: 0,
  is_published: true,
  published_at: `2026-10-${String(27 - index).padStart(2, '0')}T00:00:00.000Z`,
  created_at: '2026-10-27T00:00:00.000Z',
  updated_at: '2026-10-27T00:00:00.000Z',
}));

const liveInteractionSectors = [
  ...Array.from({ length: 4 }, (_, index) => ({
    id: index + 1,
    slug: `sector-${index + 1}`,
    is_active: true,
    has_html: false,
    html_content: null,
    file_name: null,
    size_bytes: null,
  })),
  {
    id: 5,
    slug: 'docmind',
    is_active: true,
    has_html: true,
    html_content: '<html><style>src: url(data:font/woff2;base64,AA==)</style></html>',
    file_name: 'vira-docmind-interactive-demo.html',
    size_bytes: 80,
  },
];

const offlineData = {
  contents: {},
  banners: Array.from({ length: 3 }, (_, index) => ({ id: index + 1, is_active: true })),
  services: Array.from({ length: 12 }, (_, index) => ({ id: index + 1, is_active: true })),
  teamMembers: Array.from({ length: 3 }, (_, index) => ({ id: index + 1, is_active: true })),
  courses: [{ id: 1, is_active: true }],
  liveInteractionSectors,
  liveInteraction: null,
  products,
  articles,
};

function createPreviewClient() {
  const client = axios.create({ baseURL: '/api' });
  client.defaults.adapter = createOfflinePreviewAdapter();
  return client;
}

beforeAll(() => {
  const dataElement = document.createElement('script');
  dataElement.id = 'vph-offline-data';
  dataElement.type = 'application/json';
  dataElement.textContent = JSON.stringify(offlineData);
  document.head.append(dataElement);
});

describe('offline preview API adapter', () => {
  it('serves the public bootstrap and keeps interactive demo HTML lazy-loaded', async () => {
    const client = createPreviewClient();
    const response = await client.get('/content/bootstrap');
    const data = response.data.data;

    expect(data.banners).toHaveLength(3);
    expect(data.services).toHaveLength(12);
    expect(data.teamMembers).toHaveLength(3);
    expect(data.courses).toHaveLength(1);
    expect(data.liveInteractionSectors).toHaveLength(5);
    expect(data.liveInteractionSectors.find((sector: { slug: string }) => sector.slug === 'docmind'))
      .toMatchObject({ has_html: true });
    expect(data.liveInteractionSectors.find((sector: { slug: string }) => sector.slug === 'docmind'))
      .not.toHaveProperty('html_content');
  });

  it('filters and paginates the seeded product and article collections', async () => {
    const client = createPreviewClient();
    const productResponse = await client.get('/products?featured=true&limit=2');
    const articleResponse = await client.get('/articles?q=RAG&limit=6');

    expect(productResponse.data.data).toHaveLength(2);
    expect(productResponse.data.pagination).toMatchObject({ total: 3, totalPages: 2 });
    expect(articleResponse.data.data.some((article: { slug: string }) => article.slug === 'enterprise-rag-architecture-iran'))
      .toBe(true);
    expect(articleResponse.data.categories).toContain('هوش مصنوعی سازمانی');
  });

  it('returns product/article details and the bundled interactive demo HTML', async () => {
    const client = createPreviewClient();
    const productResponse = await client.get('/products/vira-docmind');
    const articleResponse = await client.get('/articles/enterprise-rag-architecture-iran');
    const demoResponse = await client.get('/content/live-interaction/sectors/5/html');

    expect(productResponse.data.data.title_en).toContain('DocMind');
    expect(articleResponse.data.data.title_en).toContain('RAG Architecture');
    expect(demoResponse.data.data.html_content).toContain('data:font/woff2;base64,');
  });

  it('does not pretend that offline contact submissions were sent', async () => {
    const client = createPreviewClient();

    await expect(client.post('/contacts', { full_name: 'Preview' })).rejects.toMatchObject({
      response: { status: 501 },
      message: 'ارسال فرم در نسخه پیش‌نمایش آفلاین غیرفعال است؛ هیچ درخواستی ثبت نشده است.',
    });
  });
});
