import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import '../i18n';
import i18n from '../i18n';
import { BannerCarousel } from '../components/home/BannerCarousel';
import { LiveSolutionMatcher } from '../components/home/LiveSolutionMatcher';
import { SandboxedHtmlFrame } from '../components/common/SandboxedHtmlFrame';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { AboutPage } from '../pages/AboutPage';
import { TrainingPage } from '../pages/TrainingPage';
import { ContactPage } from '../pages/ContactPage';
import { AdminLayout } from '../pages/admin/AdminLayout';
import { AdminLiveInteractionPage } from '../pages/admin/AdminLiveInteractionPage';
import { AdminLoginPage } from '../pages/admin/AdminLoginPage';
import { RequireRole } from '../components/auth/RouteGuards';
import { useThemeStore } from '../store/useThemeStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSiteStore } from '../store/useSiteStore';
import apiClient from '../lib/axios';
import { contactFormSchema } from '../schemas/forms';
import type { Banner, LiveInteractionSector } from '../types';

const SAMPLE_BANNERS: Banner[] = [
  {
    id: 1,
    image_url: '/banners/banner-1.jpg',
    target_url: '/products',
    alt_fa: 'بنر اول ویرا پردازش هومان',
    alt_en: 'First Banner',
    badge_fa: 'هوش مصنوعی و مهندسی نرم‌افزار سفارشی',
    badge_en: 'Enterprise AI & Custom Software',
    title_fa: 'طراحی و تولید نرم‌افزارهای سفارشی و سامانه‌های هوش مصنوعی سازمانی',
    title_en: 'Custom Enterprise Software & Sovereign AI Platforms',
    subtitle_fa: 'مشاوره، تحلیل، طراحی و پشتیبانی نرم‌افزارهای سفارش مشتری بر اساس اساسنامه',
    subtitle_en: 'Consulting, design & deployment',
    sort_order: 1,
    is_active: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 2,
    image_url: '/banners/banner-2.jpg',
    target_url: '/services',
    alt_fa: 'بنر دوم ویرا پردازش هومان',
    alt_en: 'Second Banner',
    badge_fa: 'اتوماسیون صنعتی هوشمند',
    badge_en: 'Smart Industrial Automation',
    title_fa: 'طراحی و اجرای سیستم‌های کنترل و اتوماسیون صنعتی هوشمند',
    title_en: 'Industrial Control & Edge AI Automation',
    subtitle_fa: 'پایش هوشمند خطوط تولید و نگهداری پیش‌بینانه تجهیزات',
    subtitle_en: 'Predictive maintenance & industrial telemetry',
    sort_order: 2,
    is_active: true,
    created_at: '',
    updated_at: '',
  },
];

function makeLiveSector(
  overrides: Partial<LiveInteractionSector> = {}
): LiveInteractionSector {
  return {
    id: 1,
    slug: 'government',
    label_fa: 'ادارات، سازمان‌ها و بانک‌ها',
    label_en: 'Government Offices & Banking',
    architecture_fa: 'معماری پیشنهادی بخش دولتی',
    architecture_en: 'Recommended government architecture',
    impact_fa: 'کاهش زمان پاسخگویی اداری',
    impact_en: 'Faster administrative response',
    deployment_fa: 'استقرار داخلی',
    deployment_en: 'On-premise deployment',
    recommended_slug: 'vira-docmind',
    recommended_name_fa: 'ویرا داک‌مایند',
    recommended_name_en: 'VIRA DocMind',
    product_url: '/products/vira-docmind',
    product_cta_fa: 'مشاهده جزئیات',
    product_cta_en: 'View details',
    consultation_url_fa: '/contact?department=ai-consulting',
    consultation_url_en: '/contact?department=ai-consulting',
    consultation_cta_fa: 'درخواست مشاوره',
    consultation_cta_en: 'Request consultation',
    icon_name: 'Building2',
    sort_order: 1,
    is_active: true,
    html_content: null,
    file_name: null,
    size_bytes: null,
    created_at: '',
    updated_at: '',
    ...overrides,
    has_html: overrides.has_html ?? Boolean(overrides.html_content),
  };
}

const SAMPLE_LIVE_SECTORS: LiveInteractionSector[] = [
  makeLiveSector(),
  makeLiveSector({
    id: 2,
    slug: 'industrial',
    label_fa: 'صنایع، کارخانجات و انرژی',
    label_en: 'Manufacturing & Industrial Plants',
    architecture_fa: 'معماری اختصاصی صنایع',
    icon_name: 'Factory',
    sort_order: 2,
  }),
  makeLiveSector({
    id: 3,
    slug: 'enterprise',
    label_fa: 'شرکت‌های بزرگ و هلدینگ‌ها',
    label_en: 'Enterprises & Holdings',
    icon_name: 'Cpu',
    sort_order: 3,
  }),
  makeLiveSector({
    id: 4,
    slug: 'infrastructure',
    label_fa: 'مراکز داده و امنیت شبکه',
    label_en: 'Data Centers & Network Ops',
    icon_name: 'Shield',
    sort_order: 4,
  }),
];

describe('V.I.R.A Pardazesh Hoomaan Front-End Suite', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('fa');
    useThemeStore.getState().setTheme('dark');
  });

  it('BannerCarousel renders charter-based overlay text + clickable wide image + 2 arrows', () => {
    const { container } = render(
      <MemoryRouter>
        <BannerCarousel banners={SAMPLE_BANNERS} />
      </MemoryRouter>
    );

    const img = screen.getByRole('img', { name: 'بنر اول ویرا پردازش هومان' });
    expect(img).toHaveAttribute('src', '/banners/banner-1.jpg');
    expect(
      screen.getByText(
        'طراحی و تولید نرم‌افزارهای سفارشی و سامانه‌های هوش مصنوعی سازمانی'
      )
    ).toBeInTheDocument();

    const link = img.closest('a');
    expect(link).toHaveAttribute('href', '/products');

    const buttons = container.querySelectorAll('button');
    expect(buttons.length).toBe(2);

    fireEvent.click(buttons[1]);
    expect(
      screen.getByText('طراحی و اجرای سیستم‌های کنترل و اتوماسیون صنعتی هوشمند')
    ).toBeInTheDocument();
  });

  it('Navbar & Footer render /logo-vira.png, hide admin button, omit شناسه ملی, and display updated phone & address', () => {
    const { container } = render(
      <MemoryRouter>
        <Navbar />
        <Footer />
      </MemoryRouter>
    );

    const logoImgs = container.querySelectorAll('img[src="/logo-vira.png"]');
    expect(logoImgs.length).toBe(2);
    expect(container.querySelector('.footer-quick-links')).toBeInTheDocument();
    expect(container.querySelector('.footer-meta')).toBeInTheDocument();

    // No link to /admin or /admin/login in public header/footer
    expect(container.querySelector('a[href*="/admin"]')).toBeNull();

    // Updated phone & address present, شناسه ملی removed
    expect(screen.getByText('0912 576 2296')).toBeInTheDocument();
    expect(
      screen.getByText(
        'همدان - ملایر - خیابان سعدی - کوچه مرتضی مهاجر - کوچه محبت - پلاک 4 - واحد 3'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(/شناسه ملی/)).toBeNull();
  });

  it('AboutPage includes the NoaDev hover showcase and renders همکاران with social links', async () => {
    useSiteStore.setState({
      teamMembers: [
        {
          id: 1,
          full_name_fa: 'شهرام امیری',
          full_name_en: 'Shahram Amiri',
          role_fa: 'مدیرعامل و هم‌بنیان‌گذار',
          role_en: 'CEO',
          bio_fa: 'راهبر استراتژی هوش مصنوعی سازمانی',
          bio_en: 'Enterprise AI Strategy Lead',
          avatar_url: '',
          linkedin_url: 'https://www.linkedin.com/company/vphlabs',
          instagram_url: 'https://www.instagram.com/vphlabs',
          sort_order: 1,
          is_active: true,
          created_at: '',
          updated_at: '',
        },
      ],
      services: [],
    });

    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>
    );

    expect(
      screen.getByText('اگر یک وبسایت مثل این نیاز داری روی کادر زیر کلیک کن!')
    ).toBeInTheDocument();
    const hqTitle = screen.getByRole('heading', {
      name: 'نشانی دفتر مرکزی و اقامتگاه قانونی شرکت',
    });
    expect(
      hqTitle.compareDocumentPosition(screen.getByText('معرفی ویژه'))
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    const noaShowcase = screen.getByRole('link', {
      name: 'باز کردن وبسایت NoaDev در زبانه جدید',
    });
    expect(noaShowcase).toHaveAttribute('href', 'https://noadev.ir/');
    expect(noaShowcase).toHaveAttribute('target', '_blank');
    const colleaguesBadge = screen.getByText('همکاران ما');
    expect(
      noaShowcase.compareDocumentPosition(colleaguesBadge)
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    const noaVideo = noaShowcase.querySelector('video') as HTMLVideoElement;
    expect(noaVideo).toHaveAttribute('src', '/noa-loader-alpha-v2.webm');
    expect(noaVideo.muted).toBe(true);
    const playVideo = vi.fn().mockResolvedValue(undefined);
    const pauseVideo = vi.fn();
    Object.defineProperty(noaVideo, 'play', { configurable: true, value: playVideo });
    Object.defineProperty(noaVideo, 'pause', { configurable: true, value: pauseVideo });

    fireEvent.pointerEnter(noaShowcase);
    await waitFor(() => expect(noaShowcase).toHaveClass('is-playing'));
    expect(playVideo).toHaveBeenCalledTimes(1);
    fireEvent.pointerLeave(noaShowcase);
    expect(pauseVideo).toHaveBeenCalledTimes(1);
    expect(noaShowcase).not.toHaveClass('is-playing');

    expect(screen.queryByText(/شناسه ملی/)).toBeNull();
    expect(screen.queryByText(/شماره مکانیزه/)).toBeNull();
    expect(screen.getByText('مدیرعامل و هم‌بنیان‌گذار')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /LinkedIn — شهرام امیری/i })
    ).toHaveAttribute('href', 'https://www.linkedin.com/company/vphlabs');
    expect(
      screen.getByRole('link', { name: /Instagram — شهرام امیری/i })
    ).toHaveAttribute('href', 'https://www.instagram.com/vphlabs');
  });

  it('AboutPage keeps the collaborators section visible below the showcase when no members exist', () => {
    useSiteStore.setState({ teamMembers: [], services: [], hasLoaded: true });

    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>
    );

    const noaShowcase = screen.getByRole('link', {
      name: 'باز کردن وبسایت NoaDev در زبانه جدید',
    });
    const colleaguesBadge = screen.getByText('همکاران ما');
    expect(
      noaShowcase.compareDocumentPosition(colleaguesBadge)
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(
      screen.getByText('اطلاعاتی از همکاران برای نمایش ثبت نشده است.')
    ).toBeInTheDocument();
  });

  it('ThemeStore switches between dark and light mode on documentElement', () => {
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    useThemeStore.getState().toggleTheme();
    expect(useThemeStore.getState().theme).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('i18n dynamically switches HTML dir between RTL (fa) and LTR (en)', async () => {
    expect(document.documentElement.dir).toBe('rtl');
    await i18n.changeLanguage('en');
    expect(document.documentElement.dir).toBe('ltr');
    await i18n.changeLanguage('fa');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('Zod contactFormSchema accepts Persian phone digits and rejects invalid email', () => {
    const valid = contactFormSchema.safeParse({
      full_name: 'شهرام امیری',
      organization: 'ویرا پردازش هومان',
      email: 'info@vphlabs.com',
      phone: '۰۹۱۲۵۷۶۲۲۹۶',
      department: 'ai-consulting',
      subject: 'درخواست مشاوره هوش مصنوعی',
      message: 'لطفاً زمان جلسه فنی را هماهنگ فرمایید.',
    });
    expect(valid.success).toBe(true);

    const invalid = contactFormSchema.safeParse({
      full_name: 'الف',
      email: 'not-an-email',
      phone: '123',
      department: 'ai-consulting',
      subject: 'ک',
      message: 'کوتاه',
    });
    expect(invalid.success).toBe(false);
  });

  it('RequireRole blocks non-admin users with 403 alert', () => {
    useAuthStore.setState({
      user: {
        id: 2,
        name: 'Viewer',
        email: 'viewer@vphlabs.com',
        role: 'viewer',
        is_active: true,
        created_at: '',
      },
      isInitialized: true,
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <RequireRole role="admin">
                <div>Secret Admin Panel</div>
              </RequireRole>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('alert')).toHaveTextContent('۴۰۳');
    expect(screen.queryByText('Secret Admin Panel')).toBeNull();
  });

  it('Mobile Navbar drawer opens, renders backdrop & CTA, and closes on backdrop click or Escape', () => {
    const { container } = render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    const toggleBtn = screen.getByRole('button', { name: 'باز کردن منوی موبایل' });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(container.querySelector('.mobile-drawer')).toBeNull();

    fireEvent.click(toggleBtn);
    const closeBtn = screen.getByRole('button', { name: 'بستن منوی موبایل' });
    expect(closeBtn).toHaveAttribute('aria-expanded', 'true');
    expect(container.querySelector('.mobile-drawer')).not.toBeNull();
    expect(container.querySelector('.mobile-drawer-backdrop')).not.toBeNull();

    // Backdrop dismisses mobile drawer
    fireEvent.click(container.querySelector('.mobile-drawer-backdrop')!);
    expect(container.querySelector('.mobile-drawer')).toBeNull();

    // Escape key dismisses mobile drawer
    fireEvent.click(screen.getByRole('button', { name: 'باز کردن منوی موبایل' }));
    expect(container.querySelector('.mobile-drawer')).not.toBeNull();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(container.querySelector('.mobile-drawer')).toBeNull();
  });

  it('BannerCarousel supports mobile touch swipe gestures', () => {
    const { container } = render(
      <MemoryRouter>
        <BannerCarousel banners={SAMPLE_BANNERS} />
      </MemoryRouter>
    );

    const frame = container.querySelector('.banner-carousel-wrapper')!;
    expect(
      screen.getByText(
        'طراحی و تولید نرم‌افزارهای سفارشی و سامانه‌های هوش مصنوعی سازمانی'
      )
    ).toBeInTheDocument();

    // Swipe horizontally on mobile touch screen
    fireEvent.touchStart(frame, {
      touches: [{ clientX: 280, clientY: 160 }],
    });
    fireEvent.touchEnd(frame, {
      changedTouches: [{ clientX: 120, clientY: 164 }],
    });

    expect(
      screen.getByText('طراحی و اجرای سیستم‌های کنترل و اتوماسیون صنعتی هوشمند')
    ).toBeInTheDocument();
  });

  it('AdminLayout renders mobile collapsible menu bar and toggles sidebar', () => {
    useAuthStore.setState({
      user: {
        id: 1,
        name: 'مدیر سیستم',
        email: 'VPHAdmin',
        role: 'admin',
        is_active: true,
        created_at: '',
      },
      isInitialized: true,
      isLoading: false,
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/admin/products']}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="products" element={<div>لیست محصولات</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    const sidebar = container.querySelector('.admin-sidebar')!;
    expect(sidebar.classList.contains('is-open')).toBe(false);

    const mobileToggle = screen.getByRole('button', {
      name: 'باز کردن منوی پنل مدیریت',
    });
    fireEvent.click(mobileToggle);
    expect(sidebar.classList.contains('is-open')).toBe(true);

    fireEvent.click(mobileToggle);
    expect(sidebar.classList.contains('is-open')).toBe(false);
  });

  it('AdminLoginPage toggles password visibility eye button for mobile verification', () => {
    useAuthStore.setState({
      user: null,
      isInitialized: true,
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={['/admin/login']}>
        <AdminLoginPage />
      </MemoryRouter>
    );

    const pwInput = document.getElementById('admin-password') as HTMLInputElement;
    expect(pwInput.type).toBe('password');

    const showBtn = screen.getByRole('button', { name: 'نمایش رمز عبور' });
    fireEvent.click(showBtn);
    expect(pwInput.type).toBe('text');

    const hideBtn = screen.getByRole('button', { name: 'پنهان کردن رمز عبور' });
    fireEvent.click(hideBtn);
    expect(pwInput.type).toBe('password');
  });

  it('Navbar displays «مقالات» (without جستارها) and «آموزش» tab, and BannerCarousel animates rotating titles', () => {
    const { container } = render(
      <MemoryRouter>
        <Navbar />
        <BannerCarousel banners={SAMPLE_BANNERS} />
      </MemoryRouter>
    );

    const navLinks = Array.from(container.querySelectorAll('.nav-links a')).map(
      (el) => el.textContent
    );
    expect(navLinks).toContain('مقالات');
    expect(navLinks).toContain('آموزش');
    expect(navLinks).not.toContain('مقالات و جستارها');

    // Animated rotating banner title class & directional transition
    const animatedTitle = container.querySelector('.banner-anim-title');
    expect(animatedTitle).not.toBeNull();
    const nextArrow = container.querySelector('.banner-arrow--next')!;
    fireEvent.click(nextArrow);
    expect(
      container.querySelector('.banner-slide-overlay--next .banner-anim-title')
    ).not.toBeNull();
  });

  it('AdminLiveInteractionPage accepts a greater-than-128-KiB HTML file dropped onto the upload box', async () => {
    const getSpy = vi.spyOn(apiClient, 'get');
    getSpy
      .mockResolvedValueOnce({ data: { data: [] } } as never)
      .mockResolvedValueOnce({ data: { data: [SAMPLE_LIVE_SECTORS[0]] } } as never)
      .mockResolvedValueOnce({ data: { data: null } } as never);

    try {
      render(<AdminLiveInteractionPage />);
      const dropzone = await screen.findByRole('region', {
        name: 'ناحیه کشیدن و رها کردن فایل HTML',
      });

      const largeFile = new File(
        ['<html><body>', 'x'.repeat(256 * 1024), '</body></html>'],
        'large-demo.html',
        { type: 'text/html' }
      );
      Object.defineProperty(largeFile, 'text', {
        value: () => Promise.resolve('<!doctype html><p>نمونه تعاملی</p>'),
      });

      fireEvent.drop(dropzone, {
        dataTransfer: { files: [largeFile], types: ['Files'], dropEffect: 'none' },
      });

      await waitFor(() => {
        expect(screen.getByText(/large-demo\.html/)).toBeInTheDocument();
      });
      expect(
        screen.getByRole('button', { name: 'ذخیره HTML همین حوزه' })
      ).toBeEnabled();
    } finally {
      getSpy.mockRestore();
    }
  });

  it('AdminLiveInteractionPage maps each sector HTML preview to its product page and shows the new placement', async () => {
    const getSpy = vi.spyOn(apiClient, 'get');
    const adminSectors = [
      makeLiveSector({
        html_content: '<p>government preview</p>',
        file_name: 'government.html',
        size_bytes: 25,
      }),
      makeLiveSector({
        id: 2,
        slug: 'industrial',
        label_fa: 'صنایع، کارخانجات و انرژی',
        label_en: 'Manufacturing & Industrial Plants',
        architecture_fa: 'معماری اختصاصی صنایع',
        recommended_slug: 'vira-autoguard-industrial',
        recommended_name_fa: 'ویرا اتوگارد',
        icon_name: 'Factory',
        sort_order: 2,
        html_content: '<p>industrial preview</p>',
        file_name: 'industrial.html',
        size_bytes: 24,
      }),
    ];
    getSpy
      .mockResolvedValueOnce({ data: { data: [] } } as never)
      .mockResolvedValueOnce({ data: { data: adminSectors } } as never)
      .mockResolvedValueOnce({ data: { data: null } } as never);

    try {
      render(<AdminLiveInteractionPage />);
      expect(await screen.findByLabelText('عنوان دکمه (فارسی)')).toHaveValue(
        'ادارات، سازمان‌ها و بانک‌ها'
      );
      expect(screen.getByLabelText('Architecture (English)')).toHaveValue(
        'Recommended government architecture'
      );
      expect(
        screen.getByText(/نمونه HTML در صفحه همان محصول، زیر معرفی و معماری راهکار نمایش داده می‌شود/)
      ).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'HTML نمونه تعاملی محصول' })).toBeInTheDocument();
      expect(screen.getByText('/products/vira-docmind#interactive-demo')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'مشاهده نمونه تعاملی' })).toBeEnabled();
      expect(
        screen.getByTitle('پیش‌نمایش نمونه تعاملی محصول ویرا داک‌مایند')
      ).toBeInTheDocument();

      fireEvent.click(
        screen.getByRole('button', { name: /صنایع، کارخانجات و انرژی/i })
      );
      expect(await screen.findByLabelText('عنوان دکمه (فارسی)')).toHaveValue(
        'صنایع، کارخانجات و انرژی'
      );
      expect(screen.getByText('/products/vira-autoguard-industrial#interactive-demo')).toBeInTheDocument();
      expect(
        screen.getByTitle('پیش‌نمایش نمونه تعاملی محصول ویرا اتوگارد')
      ).toBeInTheDocument();
      expect(screen.queryByTitle('پیش‌نمایش نمونه تعاملی محصول ویرا داک‌مایند')).toBeNull();
    } finally {
      getSpy.mockRestore();
    }
  });

  it('LiveSolutionMatcher restores its homepage selector without rendering any HTML sample', () => {
    useSiteStore.setState({
      liveInteraction: null,
      liveInteractionSectors: SAMPLE_LIVE_SECTORS,
    });
    const { container } = render(
      <MemoryRouter>
        <LiveSolutionMatcher />
      </MemoryRouter>
    );

    expect(screen.getByRole('tablist')).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(4);
    expect(screen.getByRole('tab', { name: /ادارات، سازمان‌ها و بانک‌ها/i })).toBeInTheDocument();
    expect(screen.getByText('معماری پیشنهادی بخش دولتی')).toBeInTheDocument();
    expect(container.querySelector('.matcher-panel iframe')).toBeNull();
    expect(screen.queryByRole('link', { name: /مشاهده نمونه تعاملی/i })).toBeNull();
  });

  it('LiveSolutionMatcher only links to a product anchor for a sector with HTML and never embeds homepage HTML', () => {
    const html = '<!doctype html><p>DocMind sample belongs on its product page</p>';
    const docmindSector = makeLiveSector({
      id: 5,
      slug: 'docmind',
      label_fa: 'ویرا داک‌مایند',
      label_en: 'VIRA DocMind',
      recommended_slug: 'vira-docmind',
      recommended_name_fa: 'ویرا داک‌مایند',
      recommended_name_en: 'VIRA DocMind',
      product_url: '/products/vira-docmind',
      has_html: true,
      html_content: html,
      file_name: 'vira-docmind-interactive-demo.html',
      size_bytes: html.length,
    });
    useSiteStore.setState({
      liveInteraction: {
        id: 1,
        file_name: 'legacy-global.html',
        html_content: '<p>legacy global HTML stays off the homepage</p>',
        size_bytes: 20,
        updated_at: '',
      },
      liveInteractionSectors: [docmindSector],
    });
    const getSpy = vi.spyOn(apiClient, 'get');

    try {
      const { container } = render(
        <MemoryRouter>
          <LiveSolutionMatcher />
        </MemoryRouter>
      );
      const frame = container.querySelector('iframe');
      expect(frame).toBeNull();
      expect(screen.queryByText(/legacy global HTML stays off the homepage/)).toBeNull();
      expect(screen.queryByText(/DocMind sample belongs on its product page/)).toBeNull();
      expect(getSpy).not.toHaveBeenCalled();

      const ctaLinks = Array.from(container.querySelectorAll('.cta-actions a'));
      expect(ctaLinks).toHaveLength(3);
      expect(ctaLinks[0]).toHaveAttribute('href', '/products/vira-docmind');
      expect(ctaLinks[1]).toHaveAttribute(
        'href',
        '/products/vira-docmind#interactive-demo'
      );
      expect(ctaLinks[1]).toHaveTextContent('مشاهده نمونه تعاملی');
      expect(ctaLinks[2]).toHaveAttribute(
        'href',
        '/contact?department=ai-consulting'
      );
    } finally {
      getSpy.mockRestore();
    }
  });

  it('LiveSolutionMatcher hides the sample CTA when HTML has no linked product slug', () => {
    useSiteStore.setState({
      liveInteraction: null,
      liveInteractionSectors: [
        makeLiveSector({ has_html: true, html_content: '<p>orphan sample</p>', recommended_slug: '' }),
      ],
    });

    render(
      <MemoryRouter>
        <LiveSolutionMatcher />
      </MemoryRouter>
    );

    expect(screen.queryByRole('link', { name: /مشاهده نمونه تعاملی/i })).toBeNull();
  });

  it('SandboxedHtmlFrame auto-sizes from its own iframe messages and clamps extreme heights', () => {
    render(
      <SandboxedHtmlFrame
        html="<p>sample</p>"
        title="Resizable sample"
        className="test-html-frame"
        initialHeight={300}
        maxHeight={800}
      />
    );

    const frame = screen.getByTitle('Resizable sample') as HTMLIFrameElement;
    expect(frame.getAttribute('sandbox')).toBe('allow-scripts');
    expect(frame.style.height).toBe('300px');

    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: 'vph-live-interaction:resize', height: 640 },
          source: frame.contentWindow,
        })
      );
    });
    expect(frame.style.height).toBe('640px');

    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: 'vph-live-interaction:resize', height: 9999 },
          source: frame.contentWindow,
        })
      );
    });
    expect(frame.style.height).toBe('800px');
  });

  it('SandboxedHtmlFrame applies the site theme before rendering and syncs theme changes in both directions', () => {
    render(
      <SandboxedHtmlFrame
        html={'<html><body><button id="theme-toggle">Toggle</button></body></html>'}
        title="Theme-synced sample"
        className="test-theme-frame"
      />
    );

    const frame = screen.getByTitle('Theme-synced sample') as HTMLIFrameElement;
    const postMessageSpy = vi
      .spyOn(frame.contentWindow!, 'postMessage')
      .mockImplementation(() => {});

    const initialSrcDoc = frame.getAttribute('srcdoc');
    expect(initialSrcDoc).toContain(
      'document.documentElement.dataset.theme = "dark"'
    );
    fireEvent.load(frame);
    expect(postMessageSpy).toHaveBeenCalledWith(
      { type: 'vph-live-interaction:theme', theme: 'dark' },
      '*'
    );

    act(() => useThemeStore.getState().setTheme('light'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(frame.getAttribute('srcdoc')).toBe(initialSrcDoc);
    expect(postMessageSpy).toHaveBeenCalledWith(
      { type: 'vph-live-interaction:theme', theme: 'light' },
      '*'
    );

    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: 'vph-live-interaction:theme-change', theme: 'dark' },
          source: frame.contentWindow,
        })
      );
    });
    expect(useThemeStore.getState().theme).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(frame.getAttribute('srcdoc')).toBe(initialSrcDoc);
  });

  it('TrainingPage toggles syllabus dropdown, activates Register upon selecting حضوری/آنلاین tag, and redirects to ContactPage with disabled submit until info is entered', () => {
    useSiteStore.setState({
      hasLoaded: true,
      courses: [
        {
          id: 10,
          title_fa: 'دوره جامع هوش مصنوعی کاربردی و مهندسی پرامپت',
          title_en: 'Applied Enterprise AI & Prompt Engineering',
          summary_fa: 'معرفی دوره عملیاتی ویژه سازمان‌ها',
          summary_en: 'Hands-on corporate AI program',
          duration: '۲۴ ساعت',
          level_fa: 'ویژه کارشناسان و مدیران',
          syllabus_fa: [
            'فصل اول: مبانی مدل‌های زبانی بزرگ',
            'فصل دوم: پیاده‌سازی دستیار هوشمند سازمانی',
          ],
          syllabus_en: ['Module 1: LLM Foundations'],
          is_in_person: true,
          is_online: true,
          is_active: true,
          sort_order: 1,
          created_at: '',
          updated_at: '',
        },
      ],
    });

    render(
      <MemoryRouter initialEntries={['/training']}>
        <Routes>
          <Route path="/training" element={<TrainingPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Routes>
      </MemoryRouter>
    );

    // 1. Syllabus is initially collapsed; clicking course title opens dropdown
    expect(
      screen.queryByText('فصل اول: مبانی مدل‌های زبانی بزرگ')
    ).toBeNull();
    fireEvent.click(
      screen.getByRole('button', {
        name: /دوره جامع هوش مصنوعی کاربردی و مهندسی پرامپت/i,
      })
    );
    expect(
      screen.getByText('فصل اول: مبانی مدل‌های زبانی بزرگ')
    ).toBeInTheDocument();

    // 2. Register button is initially disabled until حضوری or آنلاین tag is selected
    const registerBtn = screen.getByRole('button', { name: /ثبت‌نام در دوره/i });
    expect(registerBtn).toBeDisabled();

    // 3. Selecting آنلاین tag enables Register button
    const onlineTag = screen.getByRole('button', { name: 'آنلاین' });
    fireEvent.click(onlineTag);
    expect(onlineTag).toHaveAttribute('aria-pressed', 'true');
    expect(registerBtn).not.toBeDisabled();

    // 4. Clicking Register redirects to /contact with prefilled subject & message, while Submit remains disabled until user fills info
    fireEvent.click(registerBtn);

    const subjectInput = document.getElementById('subject') as HTMLInputElement;
    const messageInput = document.getElementById('message') as HTMLTextAreaElement;
    expect(subjectInput.value).toContain('آنلاین');
    expect(messageInput.value).toContain(
      'دوره جامع هوش مصنوعی کاربردی و مهندسی پرامپت'
    );

    const submitBtn = screen.getByRole('button', {
      name: /ارسال درخواست مشاوره/i,
    });
    expect(submitBtn).toBeDisabled();

    // 5. Entering full_name, email, and phone activates the Submit button
    fireEvent.change(document.getElementById('full_name')!, {
      target: { value: 'هومان امیری' },
    });
    fireEvent.change(document.getElementById('email')!, {
      target: { value: 'houman@vphlabs.com' },
    });
    fireEvent.change(document.getElementById('phone')!, {
      target: { value: '۰۹۱۲۵۷۶۲۲۹۶' },
    });

    expect(submitBtn).not.toBeDisabled();
  });
});
