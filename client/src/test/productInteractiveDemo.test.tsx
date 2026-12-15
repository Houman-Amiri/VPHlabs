import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import '../i18n';
import i18n from '../i18n';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { useSiteStore } from '../store/useSiteStore';
import { useThemeStore } from '../store/useThemeStore';
import apiClient from '../lib/axios';
import type { LiveInteractionSector, Product } from '../types';

const DOCMIND_PRODUCT: Product = {
  id: 42,
  slug: 'vira-docmind-ai',
  title_fa: 'ویرا داک‌مایند',
  title_en: 'VIRA DocMind AI',
  summary_fa: 'دستیار هوشمند اسناد سازمانی',
  summary_en: 'Enterprise document intelligence assistant',
  description_fa: 'معرفی راهکار داک‌مایند.\n\nمعماری پیشنهادی برای استقرار امن.',
  description_en: 'DocMind solution overview.\n\nA secure deployment architecture.',
  category: 'enterprise-ai',
  badge: 'هوش مصنوعی سازمانی',
  badge_en: 'Enterprise AI',
  image_url: '',
  features: ['جست‌وجوی معنایی'],
  features_en: ['Semantic search'],
  target_sector: 'government',
  isic_code: '6201',
  demo_available: true,
  is_featured: true,
  is_published: true,
  sort_order: 1,
  created_at: '',
  updated_at: '',
};

function makeDocMindSector(
  overrides: Partial<LiveInteractionSector> = {}
): LiveInteractionSector {
  return {
    id: 5,
    slug: 'docmind-ai',
    label_fa: 'ویرا داک‌مایند',
    label_en: 'VIRA DocMind AI',
    architecture_fa: 'معماری داک‌مایند',
    architecture_en: 'DocMind architecture',
    impact_fa: 'بازیابی دقیق دانش سازمانی',
    impact_en: 'Accurate enterprise knowledge retrieval',
    deployment_fa: 'استقرار داخلی',
    deployment_en: 'On-premise deployment',
    recommended_slug: 'vira-docmind-ai',
    recommended_name_fa: 'ویرا داک‌مایند',
    recommended_name_en: 'VIRA DocMind AI',
    product_url: '/products/vira-docmind-ai',
    product_cta_fa: 'مشاهده جزئیات',
    product_cta_en: 'View details',
    consultation_url_fa: '/contact?department=ai-consulting',
    consultation_url_en: '/contact?department=ai-consulting',
    consultation_cta_fa: 'درخواست مشاوره',
    consultation_cta_en: 'Request consultation',
    icon_name: 'Building2',
    sort_order: 1,
    is_active: true,
    has_html: true,
    html_content: null,
    file_name: 'vira-docmind-interactive-demo.html',
    size_bytes: 1200,
    created_at: '',
    updated_at: '',
    ...overrides,
  };
}

let originalScrollIntoView: PropertyDescriptor | undefined;

function renderProductPage(path = '/products/vira-docmind-ai') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/products/:id" element={<ProductDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProductDetailPage interactive sample', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('fa');
    useThemeStore.getState().setTheme('dark');
    useSiteStore.setState({ liveInteractionSectors: [makeDocMindSector()] });
  });

  afterEach(() => {
    cleanup();
    if (originalScrollIntoView) {
      Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalScrollIntoView);
    } else {
      delete (HTMLElement.prototype as unknown as { scrollIntoView?: unknown }).scrollIntoView;
    }
    originalScrollIntoView = undefined;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads the matching product HTML below its overview and architecture card', async () => {
    const sampleHtml = '<!doctype html><html lang="fa"><body><main>DocMind product-page sample</main></body></html>';
    const getSpy = vi.spyOn(apiClient, 'get');
    getSpy
      .mockResolvedValueOnce({ data: { data: DOCMIND_PRODUCT } } as never)
      .mockResolvedValueOnce({ data: { data: { html_content: sampleHtml } } } as never);

    const { container } = renderProductPage();

    const frame = await screen.findByTitle('نمونه تعاملی ویرا داک‌مایند');
    expect(frame).toHaveAttribute('sandbox', 'allow-scripts');
    expect(frame.getAttribute('srcdoc')).toContain('DocMind product-page sample');
    expect(getSpy).toHaveBeenCalledWith('/products/vira-docmind-ai');
    expect(getSpy).toHaveBeenCalledWith('/content/live-interaction/sectors/5/html', {
      timeout: 0,
    });

    const overviewCard = container.querySelector('.hero-card');
    const interactiveDemo = container.querySelector('#interactive-demo');
    expect(overviewCard).not.toBeNull();
    expect(interactiveDemo).not.toBeNull();
    expect(overviewCard?.nextElementSibling).toBe(interactiveDemo);
    expect(screen.getByRole('heading', { name: 'معرفی و معماری راهکار' })).toBeInTheDocument();
  });

  it('scrolls to the product sample when the interactive-demo anchor is present', async () => {
    const sampleHtml = '<!doctype html><p>Scroll target content</p>';
    const scrollIntoView = vi.fn();
    originalScrollIntoView = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      'scrollIntoView'
    );
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    });
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const getSpy = vi.spyOn(apiClient, 'get');
    getSpy
      .mockResolvedValueOnce({ data: { data: DOCMIND_PRODUCT } } as never)
      .mockResolvedValueOnce({ data: { data: { html_content: sampleHtml } } } as never);

    renderProductPage('/products/vira-docmind-ai#interactive-demo');

    await screen.findByTitle('نمونه تعاملی ویرا داک‌مایند');
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    }));
  });

  it('does not show or fetch a sector sample for a product with a different slug', async () => {
    const otherProduct = { ...DOCMIND_PRODUCT, slug: 'other-product' };
    const getSpy = vi.spyOn(apiClient, 'get');
    getSpy.mockResolvedValueOnce({ data: { data: otherProduct } } as never);

    const { container } = renderProductPage('/products/other-product');

    expect(await screen.findByRole('heading', { name: 'ویرا داک‌مایند' })).toBeInTheDocument();
    expect(container.querySelector('#interactive-demo')).toBeNull();
    expect(getSpy).toHaveBeenCalledTimes(1);
  });
});
