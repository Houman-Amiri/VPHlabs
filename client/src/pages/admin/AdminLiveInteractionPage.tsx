import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent as ReactDragEvent } from 'react';
import { Code2, RotateCcw, Save, ShieldCheck, Upload } from 'lucide-react';
import apiClient from '../../lib/axios';
import { useSiteStore } from '../../store/useSiteStore';
import { useToastStore } from '../../store/useToastStore';
import { LoadingState } from '../../components/common/UiStates';
import { SeoHead } from '../../components/common/SeoHead';
import { SandboxedHtmlFrame } from '../../components/common/SandboxedHtmlFrame';
import type {
  ApiSuccessResponse,
  LiveInteractionDemo,
  SiteContentItem,
} from '../../types';

const MATCHER_TEXT_KEYS = [
  'home.matcher_badge',
  'home.matcher_title',
  'home.matcher_subtitle',
] as const;

type MatcherTextField = 'value_fa' | 'value_en';

function formatFileSize(bytes: number) {
  const toFaNumber = (value: number) =>
    value.toLocaleString('fa-IR', { maximumFractionDigits: 1 });
  if (bytes < 1024) return `${toFaNumber(bytes)} بایت`;
  if (bytes < 1024 * 1024) return `${toFaNumber(bytes / 1024)} کیلوبایت`;
  return `${toFaNumber(bytes / (1024 * 1024))} مگابایت`;
}

export function AdminLiveInteractionPage() {
  const addToast = useToastStore((s) => s.addToast);
  const fetchBootstrap = useSiteStore((s) => s.fetchBootstrap);
  const [homeTexts, setHomeTexts] = useState<SiteContentItem[]>([]);
  const [currentDemo, setCurrentDemo] = useState<LiveInteractionDemo | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedHtml, setSelectedHtml] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [savingTexts, setSavingTexts] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);

  async function loadSettings() {
    setLoading(true);
    try {
      const [textsRes, demoRes] = await Promise.all([
        apiClient.get<ApiSuccessResponse<SiteContentItem[]>>('/content?section=home'),
        apiClient.get<ApiSuccessResponse<LiveInteractionDemo | null>>(
          '/content/live-interaction'
        ),
      ]);
      setHomeTexts(
        textsRes.data.data.filter((item) =>
          MATCHER_TEXT_KEYS.includes(item.content_key as (typeof MATCHER_TEXT_KEYS)[number])
        )
      );
      setCurrentDemo(demoRes.data.data);
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'خطا در دریافت تنظیمات تعامل زنده',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  const previewHtml = useMemo(
    () => selectedHtml || currentDemo?.html_content || '',
    [selectedHtml, currentDemo]
  );

  function getTextItem(key: string) {
    return homeTexts.find((item) => item.content_key === key);
  }

  function updateText(key: string, field: MatcherTextField, value: string) {
    setHomeTexts((previous) =>
      previous.map((item) =>
        item.content_key === key ? { ...item, [field]: value } : item
      )
    );
  }

  async function handleSaveTexts() {
    const managedItems = homeTexts.filter((item) =>
      MATCHER_TEXT_KEYS.includes(item.content_key as (typeof MATCHER_TEXT_KEYS)[number])
    );
    if (managedItems.length !== MATCHER_TEXT_KEYS.length) {
      addToast('اطلاعات تیترهای این بخش در پایگاه داده پیدا نشد.', 'error');
      return;
    }

    setSavingTexts(true);
    try {
      await apiClient.put('/content/bulk', {
        items: managedItems.map((item) => ({
          content_key: item.content_key,
          section: item.section,
          label_fa: item.label_fa,
          value_fa: item.value_fa,
          value_en: item.value_en,
        })),
      });
      await fetchBootstrap(true);
      addToast('عنوان‌ها و توضیحات بخش تعامل زنده ذخیره شد.', 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'خطا در ذخیره متن‌های بخش',
        'error'
      );
    } finally {
      setSavingTexts(false);
    }
  }

  async function processSelectedFile(file: File) {
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!['html', 'htm'].includes(extension || '')) {
      addToast('فقط فایل با پسوند .html یا .htm را انتخاب کنید.', 'error');
      return;
    }
    if (file.size === 0) {
      addToast('فایل HTML خالی است.', 'error');
      return;
    }

    try {
      const html = await file.text();
      if (!html.trim()) {
        addToast('محتوای فایل HTML خالی است.', 'error');
        return;
      }
      setSelectedHtml(html);
      setSelectedFile(file);
    } catch {
      addToast('خواندن فایل HTML ممکن نشد.', 'error');
    }
  }

  function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) void processSelectedFile(file);
  }

  function handleDragOver(event: ReactDragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    setIsDragOver(true);
  }

  function handleDragLeave(event: ReactDragEvent<HTMLDivElement>) {
    event.preventDefault();
    const nextTarget = event.relatedTarget;
    if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) return;
    setIsDragOver(false);
  }

  function handleDrop(event: ReactDragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragOver(false);
    const files = event.dataTransfer.files;
    if (files.length > 1) {
      addToast('هر بار فقط یک فایل HTML انتخاب یا رها کنید.', 'error');
      return;
    }
    const file = files[0];
    if (file) void processSelectedFile(file);
    else addToast('فایل HTML را در کادر رها کنید.', 'info');
  }

  async function handleUpload() {
    if (!selectedFile) {
      addToast('ابتدا یک فایل HTML انتخاب کنید.', 'info');
      return;
    }

    const formData = new FormData();
    formData.append('html', selectedFile);
    setUploading(true);
    try {
      const res = await apiClient.post<ApiSuccessResponse<LiveInteractionDemo>>(
        '/content/live-interaction',
        formData
      );
      setCurrentDemo(res.data.data);
      setSelectedFile(null);
      setSelectedHtml('');
      await fetchBootstrap(true);
      addToast('نمونه HTML ذخیره شد و در صفحه اصلی نمایش داده می‌شود.', 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'خطا در بارگذاری نمونه HTML',
        'error'
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleRemoveDemo() {
    if (!currentDemo) return;

    setRemoving(true);
    try {
      await apiClient.delete('/content/live-interaction');
      setCurrentDemo(null);
      setSelectedFile(null);
      setSelectedHtml('');
      await fetchBootstrap(true);
      addToast('نمونه HTML حذف شد؛ نمایش پیش‌فرض دوباره فعال است.', 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'خطا در حذف نمونه HTML',
        'error'
      );
    } finally {
      setRemoving(false);
    }
  }

  if (loading) return <LoadingState />;

  return (
    <div>
      <SeoHead title="مدیریت تعامل زنده سازمانی | ویرا پردازش هومان" />
      <div className="admin-page-header">
        <div>
          <h1 style={{ margin: '0 0 0.3rem', fontSize: 'clamp(1.2rem, 2.4vw, 1.45rem)' }}>
            مدیریت تعامل زنده سازمانی
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            تیترهای بخش صفحه اصلی را ویرایش کنید یا یک نمونه HTML کوچک برای نمایش تعاملی بارگذاری کنید.
          </p>
        </div>
      </div>

      <div className="live-interaction-admin-grid">
        <section className="card">
          <div className="admin-card-heading">
            <div className="admin-card-heading-icon"><Code2 size={18} /></div>
            <div>
              <h2>عنوان‌ها و توضیحات بخش</h2>
              <p>متن فارسی و انگلیسی «تعامل زنده سازمانی» در صفحه اصلی</p>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="matcher-badge-fa">برچسب (فارسی)</label>
            <input
              id="matcher-badge-fa"
              className="form-input"
              value={getTextItem('home.matcher_badge')?.value_fa || ''}
              onChange={(event) => updateText('home.matcher_badge', 'value_fa', event.target.value)}
            />
            <label className="form-label" htmlFor="matcher-badge-en">Badge (English)</label>
            <input
              id="matcher-badge-en"
              className="form-input"
              dir="ltr"
              value={getTextItem('home.matcher_badge')?.value_en || ''}
              onChange={(event) => updateText('home.matcher_badge', 'value_en', event.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="matcher-title-fa">عنوان (فارسی)</label>
            <input
              id="matcher-title-fa"
              className="form-input"
              value={getTextItem('home.matcher_title')?.value_fa || ''}
              onChange={(event) => updateText('home.matcher_title', 'value_fa', event.target.value)}
            />
            <label className="form-label" htmlFor="matcher-title-en">Title (English)</label>
            <input
              id="matcher-title-en"
              className="form-input"
              dir="ltr"
              value={getTextItem('home.matcher_title')?.value_en || ''}
              onChange={(event) => updateText('home.matcher_title', 'value_en', event.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="matcher-subtitle-fa">توضیحات (فارسی)</label>
            <textarea
              id="matcher-subtitle-fa"
              rows={3}
              className="form-textarea"
              value={getTextItem('home.matcher_subtitle')?.value_fa || ''}
              onChange={(event) => updateText('home.matcher_subtitle', 'value_fa', event.target.value)}
            />
            <label className="form-label" htmlFor="matcher-subtitle-en">Description (English)</label>
            <textarea
              id="matcher-subtitle-en"
              rows={3}
              className="form-textarea"
              dir="ltr"
              value={getTextItem('home.matcher_subtitle')?.value_en || ''}
              onChange={(event) => updateText('home.matcher_subtitle', 'value_en', event.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={savingTexts}
            onClick={handleSaveTexts}
          >
            <Save size={16} />
            <span>{savingTexts ? 'در حال ذخیره...' : 'ذخیره عنوان‌ها و توضیحات'}</span>
          </button>
        </section>

        <section className="card">
          <div className="admin-card-heading">
            <div className="admin-card-heading-icon"><Upload size={18} /></div>
            <div>
              <h2>نمونه HTML تعاملی</h2>
              <p>بارگذاری فایل HTML بدون سقف حجمی ثابت؛ نمونه در قاب ایزوله نمایش داده می‌شود.</p>
            </div>
          </div>

          <div className="live-interaction-status">
            <span className="live-interaction-status-dot" />
            <span>
              {currentDemo
                ? `نمونه فعال: ${currentDemo.file_name} (${formatFileSize(currentDemo.size_bytes)})`
                : 'نمونه‌ای بارگذاری نشده؛ تعامل‌گر پیش‌فرض صفحه اصلی فعال است.'}
            </span>
          </div>

          <div className="live-interaction-upload-box">
            <div
              className={`live-interaction-dropzone${isDragOver ? ' is-dragging' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              role="region"
              aria-label="ناحیه کشیدن و رها کردن فایل HTML"
            >
              <Upload size={25} aria-hidden="true" />
              <strong>{isDragOver ? 'فایل را اینجا رها کنید' : 'فایل HTML را اینجا بکشید و رها کنید'}</strong>
              <span>یا از دکمه زیر برای انتخاب فایل از دستگاه استفاده کنید</span>
              <button
                type="button"
                className="btn btn-secondary live-interaction-file-label"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || removing}
              >
                انتخاب فایل HTML
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".html,.htm,text/html"
                onChange={handleFileSelect}
                disabled={uploading || removing}
                style={{ display: 'none' }}
              />
              {selectedFile && (
                <span className="live-interaction-selected-file">
                  {selectedFile.name} — {formatFileSize(selectedFile.size)}
                </span>
              )}
            </div>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
              سقف حجمی ثابتی در برنامه اعمال نمی‌شود؛ محدودیت زیرساخت سرور ممکن است برقرار باشد. منابع HTTPS/HTTP پشتیبانی می‌شوند؛ مسیرهای نسبی باید در خود HTML تعبیه شوند یا به نشانی کامل تبدیل شوند.
            </p>
            <div className="live-interaction-admin-actions">
              <button
                type="button"
                className="btn btn-primary"
                disabled={!selectedFile || uploading || removing}
                onClick={handleUpload}
              >
                <Upload size={16} />
                <span>{uploading ? 'در حال بارگذاری...' : 'بارگذاری و اعمال در سایت'}</span>
              </button>
              {currentDemo && (
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={uploading || removing}
                  onClick={handleRemoveDemo}
                >
                  <RotateCcw size={16} />
                  <span>{removing ? 'در حال بازگردانی...' : 'حذف نمونه و بازگشت به پیش‌فرض'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="live-interaction-security-note">
            <ShieldCheck size={17} />
            <span>HTML فقط در iframe محدودشده اجرا می‌شود؛ دسترسی به کوکی‌ها و صفحه اصلی ندارد.</span>
          </div>

          {previewHtml ? (
            <div className="live-interaction-admin-preview">
              <div className="live-interaction-preview-heading">
                <strong>پیش‌نمایش {selectedFile ? 'فایل انتخاب‌شده' : 'نمونه فعال'}</strong>
                {selectedFile && <span>{formatFileSize(selectedFile.size)}</span>}
                {!selectedFile && currentDemo && <span>{formatFileSize(currentDemo.size_bytes)}</span>}
              </div>
              <SandboxedHtmlFrame
                className="live-interaction-admin-frame"
                title="پیش‌نمایش نمونه HTML تعامل زنده"
                html={previewHtml}
                initialHeight={300}
                maxHeight={1000}
                loading="eager"
              />
            </div>
          ) : (
            <div className="live-interaction-default-note">
              <Code2 size={18} />
              <span>در صفحه اصلی، تعامل‌گر پیش‌فرض شامل انتخاب حوزه سازمانی و پیشنهاد راهکار نمایش داده می‌شود.</span>
            </div>
          )}

        </section>
      </div>
    </div>
  );
}
