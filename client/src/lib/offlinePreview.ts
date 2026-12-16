import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import type {
  Article,
  Banner,
  CourseItem,
  LiveInteractionSector,
  Product,
  ServiceItem,
  SiteContentMap,
  TeamMember,
} from '../types';

interface OfflinePreviewData {
  contents: SiteContentMap;
  banners: Banner[];
  services: ServiceItem[];
  teamMembers: TeamMember[];
  courses: CourseItem[];
  liveInteractionSectors: LiveInteractionSector[];
  liveInteraction: null;
  products: Product[];
  articles: Article[];
}

interface OfflinePageResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

let cachedOfflineData: OfflinePreviewData | null = null;
const BASE_URL = 'https://offline-preview.invalid';

function getOfflineData(): OfflinePreviewData {
  if (cachedOfflineData) return cachedOfflineData;
  const dataElement = typeof document === 'undefined'
    ? null
    : document.getElementById('vph-offline-data');
  if (!dataElement?.textContent) {
    throw new Error('Offline preview data was not embedded in this HTML file.');
  }
  cachedOfflineData = JSON.parse(dataElement.textContent) as OfflinePreviewData;
  return cachedOfflineData;
}

function response(
  config: InternalAxiosRequestConfig,
  data: unknown,
  extra: Record<string, unknown> = {}
): AxiosResponse {
  return {
    data: { success: true, data, ...extra },
    status: 200,
    statusText: 'OK',
    headers: new AxiosHeaders(),
    config,
  };
}

function rejectRequest(
  config: InternalAxiosRequestConfig,
  message: string,
  status = 501,
  code = 'OFFLINE_PREVIEW_UNAVAILABLE'
): Promise<never> {
  const body = { error: { code, message } };
  const failedResponse: AxiosResponse = {
    data: body,
    status,
    statusText: status === 404 ? 'Not Found' : 'Not Implemented',
    headers: new AxiosHeaders(),
    config,
  };

  return Promise.reject(
    new AxiosError(message, AxiosError.ERR_BAD_RESPONSE, config, undefined, failedResponse)
  );
}

function getPathAndQuery(config: InternalAxiosRequestConfig) {
  const requestUrl = config.url || '/';
  const fullUrl = /^https?:\/\//i.test(requestUrl)
    ? requestUrl
    : `${config.baseURL || ''}${requestUrl}`;
  const parsed = new URL(fullUrl, BASE_URL);
  const path = parsed.pathname.replace(/^\/api(?=\/|$)/, '') || '/';
  return { path, query: parsed.searchParams };
}

function paginate<T>(items: T[], query: URLSearchParams, defaultLimit = 6): OfflinePageResult<T> {
  const requestedPage = Number.parseInt(query.get('page') || '1', 10);
  const requestedLimit = Number.parseInt(query.get('limit') || String(defaultLimit), 10);
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const limit = Number.isFinite(requestedLimit) && requestedLimit > 0
    ? Math.min(requestedLimit, 100)
    : defaultLimit;
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const offset = (page - 1) * limit;

  return {
    items: items.slice(offset, offset + limit),
    pagination: { page, limit, total, totalPages },
  };
}

function includesQuery(value: unknown, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  if (Array.isArray(value)) return value.some((part) => includesQuery(part, normalizedQuery));
  return String(value ?? '').toLocaleLowerCase().includes(normalizedQuery);
}

function getProductResults(query: URLSearchParams) {
  const offlineData = getOfflineData();
  const normalizedQuery = (query.get('q') || '').trim().toLocaleLowerCase();
  const category = query.get('category') || '';
  const sector = query.get('sector') || '';
  const featured = query.get('featured') === 'true';
  const sortBy = query.get('sortBy') || 'sort_order';
  const descending = query.get('order') === 'desc';

  const items = offlineData.products
    .filter((product) => product.is_published)
    .filter((product) => !category || product.category === category)
    .filter((product) => !sector || product.target_sector === sector)
    .filter((product) => !featured || product.is_featured)
    .filter((product) =>
      !normalizedQuery || [
        product.title_fa,
        product.title_en,
        product.summary_fa,
        product.summary_en,
        product.description_fa,
        product.description_en,
        product.category,
        product.features,
        product.features_en,
      ].some((value) => includesQuery(value, normalizedQuery))
    )
    .slice()
    .sort((left, right) => {
      const a = left[sortBy as keyof Product];
      const b = right[sortBy as keyof Product];
      const comparison = typeof a === 'number' && typeof b === 'number'
        ? a - b
        : String(a ?? '').localeCompare(String(b ?? ''), 'fa');
      return descending ? -comparison : comparison;
    });

  return paginate(items, query);
}

function getArticleResults(query: URLSearchParams) {
  const offlineData = getOfflineData();
  const normalizedQuery = (query.get('q') || '').trim().toLocaleLowerCase();
  const category = query.get('category') || '';
  const tag = query.get('tag') || '';
  const items = offlineData.articles
    .filter((article) => article.is_published)
    .filter((article) => !category || article.category === category)
    .filter((article) => !tag || article.tags.includes(tag))
    .filter((article) =>
      !normalizedQuery || [
        article.title_fa,
        article.title_en,
        article.excerpt_fa,
        article.excerpt_en,
        article.content_fa,
        article.content_en,
        article.category,
        article.tags,
      ].some((value) => includesQuery(value, normalizedQuery))
    )
    .slice()
    .sort((left, right) => right.published_at.localeCompare(left.published_at));

  return paginate(items, query);
}

function findRecord<T extends { id: number; slug?: string }>(rows: T[], id: string): T | undefined {
  let decodedId = id;
  try {
    decodedId = decodeURIComponent(id);
  } catch {
    // Keep the original route parameter when it is not valid URI encoding.
  }
  return rows.find((row) => row.slug === decodedId || String(row.id) === decodedId);
}

function routeRequest(config: InternalAxiosRequestConfig): AxiosResponse | Promise<never> {
  const offlineData = getOfflineData();
  const method = (config.method || 'get').toLowerCase();
  const { path, query } = getPathAndQuery(config);

  if (method !== 'get') {
    const message = method === 'post' && path === '/contacts'
      ? 'ارسال فرم در نسخه پیش‌نمایش آفلاین غیرفعال است؛ هیچ درخواستی ثبت نشده است.'
      : 'این عملیات در نسخه پیش‌نمایش آفلاین در دسترس نیست.';
    return rejectRequest(config, message);
  }

  if (path === '/content/bootstrap') {
    const { contents, banners, services, teamMembers, courses, liveInteractionSectors, liveInteraction } = offlineData;
    return response(config, {
      contents,
      banners: banners.filter((banner) => banner.is_active),
      services: services.filter((service) => service.is_active),
      teamMembers: teamMembers.filter((member) => member.is_active),
      courses: courses.filter((course) => course.is_active),
      liveInteractionSectors: liveInteractionSectors.filter((sector) => sector.is_active).map(({ html_content: _html, ...sector }) => sector),
      liveInteraction,
    });
  }

  if (path === '/products') {
    const result = getProductResults(query);
    return response(config, result.items, { pagination: result.pagination });
  }

  const productMatch = path.match(/^\/products\/([^/]+)$/);
  if (productMatch) {
    const product = findRecord(offlineData.products, productMatch[1]);
    return product
      ? response(config, product)
      : rejectRequest(config, 'محصول مورد نظر یافت نشد.', 404, 'PRODUCT_NOT_FOUND');
  }

  if (path === '/articles') {
    const result = getArticleResults(query);
    const categories = [...new Set(offlineData.articles.map((article) => article.category))];
    return response(config, result.items, {
      categories,
      pagination: result.pagination,
    });
  }

  const articleMatch = path.match(/^\/articles\/([^/]+)$/);
  if (articleMatch) {
    const article = findRecord(offlineData.articles, articleMatch[1]);
    if (!article) {
      return rejectRequest(config, 'مقاله مورد نظر یافت نشد.', 404, 'ARTICLE_NOT_FOUND');
    }
    const related = offlineData.articles
      .filter((item) => item.id !== article.id)
      .slice()
      .sort((left, right) => right.published_at.localeCompare(left.published_at))
      .slice(0, 3);
    return response(config, article, { related });
  }

  if (path === '/courses') {
    return response(config, offlineData.courses.filter((course) => course.is_active));
  }

  if (path === '/services') {
    return response(config, offlineData.services.filter((service) => service.is_active));
  }

  if (path === '/search') {
    const queryText = (query.get('q') || '').trim().toLocaleLowerCase();
    const matches = <T extends object>(rows: T[], fields: Array<keyof T>) => rows
      .filter((row) => fields.some((field) => includesQuery(row[field], queryText)))
      .slice(0, 5);
    const products = matches(offlineData.products, [
      'title_fa', 'title_en', 'summary_fa', 'summary_en', 'category',
    ] as Array<keyof Product>);
    const articles = matches(offlineData.articles, [
      'title_fa', 'title_en', 'excerpt_fa', 'excerpt_en', 'category', 'tags',
    ] as Array<keyof Article>);
    return response(config, { query: query.get('q') || '', products, articles });
  }

  const demoMatch = path.match(/^\/content\/live-interaction\/sectors\/(\d+)\/html$/);
  if (demoMatch) {
    const sector = offlineData.liveInteractionSectors.find((item) => item.id === Number(demoMatch[1]));
    return sector?.html_content
      ? response(config, { html_content: sector.html_content })
      : rejectRequest(config, 'نمونه تعاملی در پیش‌نمایش آفلاین موجود نیست.', 404, 'DEMO_NOT_FOUND');
  }

  return rejectRequest(config, 'این داده در پیش‌نمایش آفلاین موجود نیست.', 404, 'OFFLINE_DATA_NOT_FOUND');
}

export function createOfflinePreviewAdapter(): AxiosAdapter {
  return async (config) => routeRequest(config);
}

export function installOfflinePreviewAdapter(client: AxiosInstance) {
  client.defaults.adapter = createOfflinePreviewAdapter();
}
