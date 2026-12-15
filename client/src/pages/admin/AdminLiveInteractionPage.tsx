import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent as ReactDragEvent } from 'react';
import {
  Building2,
  Code2,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import apiClient from '../../lib/axios';
import { useSiteStore } from '../../store/useSiteStore';
import { useToastStore } from '../../store/useToastStore';
import { LoadingState } from '../../components/common/UiStates';
import { SeoHead } from '../../components/common/SeoHead';
import { SandboxedHtmlFrame } from '../../components/common/SandboxedHtmlFrame';
import type {
  ApiSuccessResponse,
  LiveInteractionDemoMetadata,
  LiveInteractionSector,
  SiteContentItem,
} from '../../types';

const MATCHER_TEXT_KEYS = [
  'home.matcher_badge',
  'home.matcher_title',
  'home.matcher_subtitle',
] as const;

const ICON_OPTIONS = [
  ['Building2', 'ساختمان'],
  ['Factory', 'کارخانه'],
  ['Cpu', 'پردازنده'],
  ['Shield', 'امنیت'],
  ['Landmark', 'سازمان'],
  ['Network', 'شبکه'],
  ['Database', 'پایگاه داده'],
  ['BriefcaseBusiness', 'کسب‌وکار'],
  ['Layers', 'لایه‌ها'],
  ['Settings', 'تنظیمات'],
] as const;

type MatcherTextField = 'value_fa' | 'value_en';
type EditableSector = Omit<
  LiveInteractionSector,
  'id' | 'has_html' | 'html_content' | 'file_name' | 'size_bytes' | 'created_at' | 'updated_at'
>;

function emptySector(sortOrder: number): EditableSector {
  return {
    slug: `sector-${sortOrder}`,
    label_fa: '',
    label_en: '',
    architecture_fa: '',
    architecture_en: '',
    impact_fa: '',
    impact_en: '',
    deployment_fa: '',
    deployment_en: '',
    recommended_slug: '',
    recommended_name_fa: '',
    recommended_name_en: '',
    product_url: '',
    product_cta_fa: '',
    product_cta_en: '',
    consultation_url_fa: '',
    consultation_url_en: '',
    consultation_cta_fa: '',
    consultation_cta_en: '',
    icon_name: 'Building2',
    sort_order: sortOrder,
    is_active: true,
  };
}

function editableSector(sector: LiveInteractionSector): EditableSector {
  return {
    slug: sector.slug,
    label_fa: sector.label_fa,
    label_en: sector.label_en,
    architecture_fa: sector.architecture_fa,
    architecture_en: sector.architecture_en,
    impact_fa: sector.impact_fa,
    impact_en: sector.impact_en,
    deployment_fa: sector.deployment_fa,
    deployment_en: sector.deployment_en,
    recommended_slug: sector.recommended_slug,
    recommended_name_fa: sector.recommended_name_fa,
    recommended_name_en: sector.recommended_name_en,
    product_url: sector.product_url,
    product_cta_fa: sector.product_cta_fa,
    product_cta_en: sector.product_cta_en,
    consultation_url_fa: sector.consultation_url_fa,
    consultation_url_en: sector.consultation_url_en,
    consultation_cta_fa: sector.consultation_cta_fa,
    consultation_cta_en: sector.consultation_cta_en,
    icon_name: sector.icon_name,
    sort_order: sector.sort_order,
    is_active: sector.is_active,
  };
}

function formatFileSize(bytes: number) {
  const toFaNumber = (value: number) =>
    value.toLocaleString('fa-IR', { maximumFractionDigits: 1 });
  if (bytes < 1024) return `${toFaNumber(bytes)} بایت`;
  if (bytes < 1024 * 1024) return `${toFaNumber(bytes / 1024)} کیلوبایت`;
  return `${toFaNumber(bytes / (1024 * 1024))} مگابایت`;
}

function TextField({
  id,
  label,
  value,
  onChange,
  dir,
  required = false,
  type = 'text',
  min,
}: {
  id: string;
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  dir?: 'ltr' | 'rtl';
  required?: boolean;
  type?: 'text' | 'number';
  min?: number;
}) {
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>{label}</label>
      <input
        id={id}
        className="form-input"
        type={type}
        dir={dir}
        min={min}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function TextAreaField({
  id,
  label,
  value,
  onChange,
  dir,
  rows = 3,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  dir?: 'ltr' | 'rtl';
  rows?: number;
}) {
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>{label}</label>
      <textarea
        id={id}
        rows={rows}
        className="form-textarea"
        dir={dir}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function NativeSectorPreview({
  sector,
  canViewInteractiveSample,
}: {
  sector: EditableSector;
  canViewInteractiveSample: boolean;
}) {
  return (
    <div className="live-sector-native-preview" dir="rtl">
      <div className="live-sector-native-heading">
        <span>{sector.label_fa || 'عنوان فارسی حوزه'}</span>
        <small dir="ltr">{sector.label_en || 'Sector title in English'}</small>
      </div>
      <div className="live-sector-native-architecture">
        <strong>معماری پیشنهادی</strong>
        <p>{sector.architecture_fa || 'توضیح معماری پیشنهادی در این بخش نمایش داده می‌شود.'}</p>
      </div>
      <div className="live-sector-native-facts">
        <div>
          <strong>دستاورد کلیدی</strong>
          <span>{sector.impact_fa || 'دستاورد این حوزه'}</span>
        </div>
        <div>
          <strong>الگوی استقرار</strong>
          <span>{sector.deployment_fa || 'الگوی استقرار راهکار'}</span>
        </div>
      </div>
      <div className="live-sector-native-product">
        <small>محصول پیشنهادی مرتبط</small>
        <strong>{sector.recommended_name_fa || sector.recommended_name_en || 'نام محصول پیشنهادی'}</strong>
        <div className="cta-actions">
          <button type="button" className="btn btn-primary" disabled>
            {sector.product_cta_fa || 'مشاهده جزئیات'}
          </button>
          <button type="button" className="btn btn-secondary" disabled={!canViewInteractiveSample}>
            {canViewInteractiveSample
              ? 'مشاهده نمونه تعاملی'
              : sector.recommended_slug && sector.is_active
                ? 'نمونه تعاملی پس از بارگذاری HTML'
                : 'برای نمایش، حوزه فعال و slug محصول لازم است'}
          </button>
          <button type="button" className="btn btn-secondary" disabled>
            {sector.consultation_cta_fa || 'درخواست مشاوره'}
          </button>
        </div>
        <span className="live-sector-preview-path" dir="ltr">
          {sector.product_url || (sector.recommended_slug ? `/products/${sector.recommended_slug}` : '/products')}
        </span>
      </div>
    </div>
  );
}

export function AdminLiveInteractionPage() {
  const addToast = useToastStore((s) => s.addToast);
  const fetchBootstrap = useSiteStore((s) => s.fetchBootstrap);
  const [homeTexts, setHomeTexts] = useState<SiteContentItem[]>([]);
  const [sectors, setSectors] = useState<LiveInteractionSector[]>([]);
  const [legacyDemo, setLegacyDemo] = useState<LiveInteractionDemoMetadata | null>(null);
  const [sectorHtmlById, setSectorHtmlById] = useState<
    Record<number, { html_content: string; file_name: string; size_bytes: number }>
  >({});
  const [loadingHtmlId, setLoadingHtmlId] = useState<number | null>(null);
  const [htmlPreviewErrors, setHtmlPreviewErrors] = useState<Record<number, string>>({});
  const [htmlPreviewRetry, setHtmlPreviewRetry] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<EditableSector>(emptySector(1));
  const [isNewSector, setIsNewSector] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<Record<string, File | null>>({});
  const [pendingHtml, setPendingHtml] = useState<Record<string, string>>({});
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [savingTexts, setSavingTexts] = useState(false);
  const [savingSector, setSavingSector] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removingHtml, setRemovingHtml] = useState(false);
  const [removingSector, setRemovingSector] = useState(false);
  const [removingLegacy, setRemovingLegacy] = useState(false);

  const selectedSector = sectors.find((sector) => sector.id === selectedId) || null;
  const selectedSectorHtml = selectedSector
    ? sectorHtmlById[selectedSector.id]
    : undefined;
  const storedHtml =
    selectedSectorHtml?.html_content || selectedSector?.html_content || '';
  const selectedHasHtml = Boolean(selectedSector?.has_html || storedHtml);
  const sectorKey = selectedSector ? String(selectedSector.id) : 'new';
  const selectedFile = pendingFiles[sectorKey] || null;
  const previewHtml = pendingHtml[sectorKey] || storedHtml;

  async function loadSettings() {
    setLoading(true);
    try {
      const [textsRes, sectorsRes, legacyRes] = await Promise.all([
        apiClient.get<ApiSuccessResponse<SiteContentItem[]>>('/content?section=home'),
        apiClient.get<ApiSuccessResponse<LiveInteractionSector[]>>(
          '/content/live-interaction/sectors/admin'
        ),
        apiClient.get<ApiSuccessResponse<LiveInteractionDemoMetadata | null>>(
          '/content/live-interaction/metadata'
        ),
      ]);
      setHomeTexts(
        textsRes.data.data.filter((item) =>
          MATCHER_TEXT_KEYS.includes(item.content_key as (typeof MATCHER_TEXT_KEYS)[number])
        )
      );
      const loadedSectors = sectorsRes.data.data;
      setSectors(loadedSectors);
      setLegacyDemo(legacyRes.data.data);
      const firstSector = loadedSectors[0];
      if (firstSector) {
        setSelectedId(firstSector.id);
        setDraft(editableSector(firstSector));
        setIsNewSector(false);
      } else {
        setSelectedId(null);
        setDraft(emptySector(1));
        setIsNewSector(true);
      }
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
    void loadSettings();
  }, []);

  useEffect(() => {
    if (!selectedSector?.has_html || storedHtml) return;

    const sectorId = selectedSector.id;
    let cancelled = false;
    setLoadingHtmlId(sectorId);
    setHtmlPreviewErrors((previous) => ({ ...previous, [sectorId]: '' }));

    apiClient
      .get<ApiSuccessResponse<{ html_content: string; file_name: string; size_bytes: number }>>(
        `/content/live-interaction/sectors/admin/${sectorId}/html`,
        { timeout: 0 }
      )
      .then((response) => {
        if (cancelled) return;
        setSectorHtmlById((previous) => ({
          ...previous,
          [sectorId]: response.data.data,
        }));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setHtmlPreviewErrors((previous) => ({
          ...previous,
          [sectorId]:
            err instanceof Error ? err.message : 'دریافت HTML این حوزه ناموفق بود.',
        }));
      })
      .finally(() => {
        if (!cancelled) setLoadingHtmlId(null);
      });

    return () => {
      cancelled = true;
    };
  }, [
    selectedSector?.id,
    selectedSector?.has_html,
    storedHtml,
    htmlPreviewRetry,
  ]);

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

  function updateDraft<K extends keyof EditableSector>(key: K, value: EditableSector[K]) {
    setDraft((previous) => ({ ...previous, [key]: value }));
  }

  function selectSector(sector: LiveInteractionSector) {
    setSelectedId(sector.id);
    setDraft(editableSector(sector));
    setIsNewSector(false);
    setIsDragOver(false);
  }

  function startNewSector() {
    const nextOrder = sectors.reduce(
      (maximum, sector) => Math.max(maximum, sector.sort_order),
      0
    ) + 1;
    setSelectedId(null);
    setDraft(emptySector(nextOrder));
    setIsNewSector(true);
    setIsDragOver(false);
  }

  async function handleSaveSector() {
    setSavingSector(true);
    try {
      const response = isNewSector
        ? await apiClient.post<ApiSuccessResponse<LiveInteractionSector>>(
            '/content/live-interaction/sectors',
            draft
          )
        : selectedSector
          ? await apiClient.put<ApiSuccessResponse<LiveInteractionSector>>(
              `/content/live-interaction/sectors/${selectedSector.id}`,
              draft
            )
          : null;
      if (!response) {
        addToast('ابتدا یک حوزه را انتخاب یا ایجاد کنید.', 'info');
        return;
      }

      const saved = response.data.data;
      setSectors((previous) => {
        const withoutSaved = previous.filter((sector) => sector.id !== saved.id);
        return [...withoutSaved, saved].sort(
          (first, second) => first.sort_order - second.sort_order || first.id - second.id
        );
      });
      setSelectedId(saved.id);
      setDraft(editableSector(saved));
      setIsNewSector(false);
      await fetchBootstrap(true);
      addToast(isNewSector ? 'حوزه سازمانی جدید ایجاد شد.' : 'اطلاعات این حوزه ذخیره شد.', 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'خطا در ذخیره اطلاعات حوزه',
        'error'
      );
    } finally {
      setSavingSector(false);
    }
  }

  async function processSelectedFile(file: File) {
    if (!selectedSector) {
      addToast('ابتدا اطلاعات حوزه جدید را ذخیره کنید؛ سپس HTML آن را بارگذاری کنید.', 'info');
      return;
    }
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
      const key = String(selectedSector.id);
      setPendingHtml((previous) => ({ ...previous, [key]: html }));
      setPendingFiles((previous) => ({ ...previous, [key]: file }));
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
      addToast('هر بار فقط یک فایل HTML برای همین حوزه انتخاب یا رها کنید.', 'error');
      return;
    }
    const file = files[0];
    if (file) void processSelectedFile(file);
    else addToast('فایل HTML را در کادر این حوزه رها کنید.', 'info');
  }

  async function handleUploadHtml() {
    if (!selectedSector || !selectedFile) {
      addToast('ابتدا یک فایل HTML برای این حوزه انتخاب کنید.', 'info');
      return;
    }

    const formData = new FormData();
    formData.append('html', selectedFile);
    setUploading(true);
    try {
      const response = await apiClient.post<ApiSuccessResponse<LiveInteractionSector>>(
        `/content/live-interaction/sectors/${selectedSector.id}/html`,
        formData,
        { timeout: 0 }
      );
      const updated = response.data.data;
      setSectors((previous) => previous.map((sector) => sector.id === updated.id ? updated : sector));
      if (updated.html_content) {
        setSectorHtmlById((previous) => ({
          ...previous,
          [updated.id]: {
            html_content: updated.html_content!,
            file_name: updated.file_name || selectedFile.name,
            size_bytes: updated.size_bytes || selectedFile.size,
          },
        }));
      }
      setDraft(editableSector(updated));
      setPendingFiles((previous) => ({ ...previous, [String(updated.id)]: null }));
      setPendingHtml((previous) => ({ ...previous, [String(updated.id)]: '' }));
      await fetchBootstrap(true);
      addToast(`نمونه HTML فقط برای «${updated.label_fa}» ذخیره شد.`, 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'خطا در بارگذاری نمونه HTML این حوزه',
        'error'
      );
    } finally {
      setUploading(false);
    }
  }

  function discardPendingHtml() {
    if (!selectedSector) return;
    const key = String(selectedSector.id);
    setPendingFiles((previous) => ({ ...previous, [key]: null }));
    setPendingHtml((previous) => ({ ...previous, [key]: '' }));
  }

  async function handleRemoveHtml() {
    if (!selectedSector || !selectedHasHtml) return;
    setRemovingHtml(true);
    try {
      const response = await apiClient.delete<ApiSuccessResponse<LiveInteractionSector>>(
        `/content/live-interaction/sectors/${selectedSector.id}/html`
      );
      const updated = response.data.data;
      setSectors((previous) => previous.map((sector) => sector.id === updated.id ? updated : sector));
      setSectorHtmlById((previous) => {
        const next = { ...previous };
        delete next[updated.id];
        return next;
      });
      setDraft(editableSector(updated));
      discardPendingHtml();
      await fetchBootstrap(true);
      addToast(`نمونه HTML حوزه «${updated.label_fa}» حذف شد.`, 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'خطا در حذف نمونه HTML حوزه',
        'error'
      );
    } finally {
      setRemovingHtml(false);
    }
  }

  async function handleRemoveSector() {
    if (!selectedSector) return;
    const confirmed = window.confirm(
      `حوزه «${selectedSector.label_fa}» و اتصال نمونه تعاملی آن به محصول حذف شود؟`
    );
    if (!confirmed) return;

    setRemovingSector(true);
    try {
      await apiClient.delete(`/content/live-interaction/sectors/${selectedSector.id}`);
      const remaining = sectors.filter((sector) => sector.id !== selectedSector.id);
      setSectors(remaining);
      setPendingFiles((previous) => {
        const next = { ...previous };
        delete next[String(selectedSector.id)];
        return next;
      });
      setPendingHtml((previous) => {
        const next = { ...previous };
        delete next[String(selectedSector.id)];
        return next;
      });
      if (remaining[0]) selectSector(remaining[0]);
      else {
        setSelectedId(null);
        setDraft(emptySector(1));
        setIsNewSector(true);
      }
      await fetchBootstrap(true);
      addToast('حوزه و اتصال نمونه تعاملی آن حذف شد.', 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'خطا در حذف حوزه',
        'error'
      );
    } finally {
      setRemovingSector(false);
    }
  }

  async function handleRemoveLegacyDemo() {
    if (!legacyDemo) return;
    setRemovingLegacy(true);
    try {
      await apiClient.delete('/content/live-interaction');
      setLegacyDemo(null);
      addToast('نمونه سراسری قدیمی پاک شد؛ حوزه‌های مستقل تغییری نکردند.', 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'پاک‌کردن نمونه قدیمی ممکن نشد.',
        'error'
      );
    } finally {
      setRemovingLegacy(false);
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
            عنوان‌های matcher، حوزه و محصول مرتبط را مدیریت کنید؛ نمونه HTML در صفحه همان محصول، زیر معرفی و معماری راهکار نمایش داده می‌شود.
          </p>
        </div>
      </div>

      {legacyDemo && (
        <div className="live-interaction-legacy-note" role="status">
          <div>
            <strong>نمونه سراسری قدیمی غیرفعال است</strong>
            <p>
              فایل «{legacyDemo.file_name}» دیگر جایگزین تعامل‌گر چندحوزه‌ای نمی‌شود. برای نمایش نمونه، آن را به حوزه مربوطه بارگذاری کنید یا این نسخه قدیمی را پاک کنید.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-danger"
            disabled={removingLegacy}
            onClick={handleRemoveLegacyDemo}
          >
            <Trash2 size={16} />
            <span>{removingLegacy ? 'در حال پاک‌کردن...' : 'پاک‌کردن نمونه قدیمی'}</span>
          </button>
        </div>
      )}

      <section className="card live-interaction-common-card">
        <div className="admin-card-heading">
          <div className="admin-card-heading-icon"><Code2 size={18} /></div>
          <div>
            <h2>عنوان‌ها و توضیحات کلی بخش</h2>
            <p>متن فارسی و انگلیسی بالای تعامل‌گر در صفحه اصلی</p>
          </div>
        </div>
        <div className="live-sector-form-grid">
          <TextField
            id="matcher-badge-fa"
            label="برچسب بخش (فارسی)"
            value={getTextItem('home.matcher_badge')?.value_fa || ''}
            onChange={(value) => updateText('home.matcher_badge', 'value_fa', value)}
          />
          <TextField
            id="matcher-badge-en"
            label="Badge (English)"
            dir="ltr"
            value={getTextItem('home.matcher_badge')?.value_en || ''}
            onChange={(value) => updateText('home.matcher_badge', 'value_en', value)}
          />
          <TextField
            id="matcher-title-fa"
            label="عنوان (فارسی)"
            value={getTextItem('home.matcher_title')?.value_fa || ''}
            onChange={(value) => updateText('home.matcher_title', 'value_fa', value)}
          />
          <TextField
            id="matcher-title-en"
            label="Title (English)"
            dir="ltr"
            value={getTextItem('home.matcher_title')?.value_en || ''}
            onChange={(value) => updateText('home.matcher_title', 'value_en', value)}
          />
          <TextAreaField
            id="matcher-subtitle-fa"
            label="توضیحات (فارسی)"
            rows={2}
            value={getTextItem('home.matcher_subtitle')?.value_fa || ''}
            onChange={(value) => updateText('home.matcher_subtitle', 'value_fa', value)}
          />
          <TextAreaField
            id="matcher-subtitle-en"
            label="Description (English)"
            dir="ltr"
            rows={2}
            value={getTextItem('home.matcher_subtitle')?.value_en || ''}
            onChange={(value) => updateText('home.matcher_subtitle', 'value_en', value)}
          />
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={savingTexts}
          onClick={handleSaveTexts}
        >
          <Save size={16} />
          <span>{savingTexts ? 'در حال ذخیره...' : 'ذخیره عنوان‌ها و توضیحات کلی'}</span>
        </button>
      </section>

      <div className="live-interaction-admin-layout">
        <aside className="card live-sector-list-card">
          <div className="live-sector-list-heading">
            <div>
              <h2>حوزه‌ها و دکمه‌ها</h2>
              <p>{sectors.length} حوزه ثبت‌شده</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={startNewSector}>
              <Plus size={16} />
              <span>حوزه جدید</span>
            </button>
          </div>

          <div className="live-sector-list" role="list" aria-label="فهرست حوزه‌های تعامل زنده">
            {sectors.map((sector) => {
              const isSelected = !isNewSector && selectedId === sector.id;
              return (
                <div key={sector.id} role="listitem">
                  <button
                    type="button"
                    className={`live-sector-list-item${isSelected ? ' is-selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => selectSector(sector)}
                  >
                    <Building2 size={18} aria-hidden="true" />
                    <span className="live-sector-list-copy">
                      <strong>{sector.label_fa}</strong>
                      <small>{sector.slug}</small>
                    </span>
                    <span className={`live-sector-state${sector.is_active ? ' is-active' : ''}`}>
                      {sector.is_active ? 'فعال' : 'غیرفعال'}
                    </span>
                  </button>
                </div>
              );
            })}
            {sectors.length === 0 && (
              <p className="live-sector-empty">هنوز حوزه‌ای ثبت نشده است؛ یک حوزه جدید بسازید.</p>
            )}
          </div>
        </aside>

        <section className="card live-sector-editor">
          <div className="admin-card-heading">
            <div className="admin-card-heading-icon"><Building2 size={18} /></div>
            <div>
              <h2>{isNewSector ? 'ایجاد حوزه سازمانی جدید' : draft.label_fa || 'ویرایش حوزه سازمانی'}</h2>
              <p>
                {isNewSector
                  ? 'محتوا و پیوندهای فارسی و انگلیسی را وارد کنید؛ سپس حوزه را ذخیره کنید.'
                  : 'این اطلاعات فقط روی دکمه و محتوای همین حوزه اثر می‌گذارد.'}
              </p>
            </div>
          </div>

          <div className="live-sector-editor-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={savingSector || removingSector}
              onClick={handleSaveSector}
            >
              <Save size={16} />
              <span>{savingSector ? 'در حال ذخیره...' : isNewSector ? 'ایجاد حوزه' : 'ذخیره این حوزه'}</span>
            </button>
            {!isNewSector && selectedSector && (
              <button
                type="button"
                className="btn btn-danger"
                disabled={savingSector || removingSector}
                onClick={handleRemoveSector}
              >
                <Trash2 size={16} />
                <span>{removingSector ? 'در حال حذف...' : 'حذف حوزه'}</span>
              </button>
            )}
          </div>

          <div className="live-sector-form-section">
            <h3>شناسه و عنوان دکمه</h3>
            <div className="live-sector-form-grid live-sector-form-grid-3">
              <TextField
                id="sector-slug"
                label="شناسه لاتین (slug)"
                dir="ltr"
                required
                value={draft.slug}
                onChange={(value) => updateDraft('slug', value)}
              />
              <TextField
                id="sector-label-fa"
                label="عنوان دکمه (فارسی)"
                required
                value={draft.label_fa}
                onChange={(value) => updateDraft('label_fa', value)}
              />
              <TextField
                id="sector-label-en"
                label="Button label (English)"
                dir="ltr"
                value={draft.label_en}
                onChange={(value) => updateDraft('label_en', value)}
              />
              <div className="form-group">
                <label className="form-label" htmlFor="sector-icon">آیکون دکمه</label>
                <select
                  id="sector-icon"
                  className="form-input"
                  value={draft.icon_name}
                  onChange={(event) => updateDraft('icon_name', event.target.value)}
                >
                  {ICON_OPTIONS.map(([name, label]) => (
                    <option key={name} value={name}>{label} ({name})</option>
                  ))}
                </select>
              </div>
              <TextField
                id="sector-order"
                label="ترتیب نمایش"
                type="number"
                min={0}
                value={draft.sort_order}
                onChange={(value) => updateDraft('sort_order', Number(value))}
              />
              <label className="live-sector-active-toggle" htmlFor="sector-active">
                <input
                  id="sector-active"
                  type="checkbox"
                  checked={draft.is_active}
                  onChange={(event) => updateDraft('is_active', event.target.checked)}
                />
                <span>نمایش این حوزه در سایت فعال باشد</span>
              </label>
            </div>
          </div>

          <div className="live-sector-form-section">
            <h3>معماری پیشنهادی</h3>
            <div className="live-sector-form-grid">
              <TextAreaField
                id="sector-architecture-fa"
                label="توضیح معماری (فارسی)"
                rows={4}
                value={draft.architecture_fa}
                onChange={(value) => updateDraft('architecture_fa', value)}
              />
              <TextAreaField
                id="sector-architecture-en"
                label="Architecture (English)"
                dir="ltr"
                rows={4}
                value={draft.architecture_en}
                onChange={(value) => updateDraft('architecture_en', value)}
              />
              <TextAreaField
                id="sector-impact-fa"
                label="دستاورد کلیدی (فارسی)"
                value={draft.impact_fa}
                onChange={(value) => updateDraft('impact_fa', value)}
              />
              <TextAreaField
                id="sector-impact-en"
                label="Expected impact (English)"
                dir="ltr"
                value={draft.impact_en}
                onChange={(value) => updateDraft('impact_en', value)}
              />
              <TextAreaField
                id="sector-deployment-fa"
                label="الگوی استقرار (فارسی)"
                value={draft.deployment_fa}
                onChange={(value) => updateDraft('deployment_fa', value)}
              />
              <TextAreaField
                id="sector-deployment-en"
                label="Deployment model (English)"
                dir="ltr"
                value={draft.deployment_en}
                onChange={(value) => updateDraft('deployment_en', value)}
              />
            </div>
          </div>

          <div className="live-sector-form-section">
            <h3>محصول و CTA مرتبط</h3>
            <div className="live-sector-form-grid">
              <TextField
                id="sector-product-slug"
                label="شناسه محصول مرتبط (slug؛ باید با محصول یکسان باشد)"
                dir="ltr"
                value={draft.recommended_slug}
                onChange={(value) => updateDraft('recommended_slug', value)}
              />
              <TextField
                id="sector-product-name-fa"
                label="نام محصول پیشنهادی (فارسی)"
                value={draft.recommended_name_fa}
                onChange={(value) => updateDraft('recommended_name_fa', value)}
              />
              <TextField
                id="sector-product-name-en"
                label="Recommended product name (English)"
                dir="ltr"
                value={draft.recommended_name_en}
                onChange={(value) => updateDraft('recommended_name_en', value)}
              />
              <TextField
                id="sector-product-url"
                label="پیوند محصول (مسیر داخلی با /)"
                dir="ltr"
                value={draft.product_url}
                onChange={(value) => updateDraft('product_url', value)}
              />
              <TextField
                id="sector-product-cta-fa"
                label="متن دکمه محصول (فارسی)"
                value={draft.product_cta_fa}
                onChange={(value) => updateDraft('product_cta_fa', value)}
              />
              <TextField
                id="sector-product-cta-en"
                label="Product button text (English)"
                dir="ltr"
                value={draft.product_cta_en}
                onChange={(value) => updateDraft('product_cta_en', value)}
              />
              <TextField
                id="sector-consult-url-fa"
                label="پیوند CTA مشاوره (فارسی، مسیر داخلی با /)"
                dir="ltr"
                value={draft.consultation_url_fa}
                onChange={(value) => updateDraft('consultation_url_fa', value)}
              />
              <TextField
                id="sector-consult-url-en"
                label="Consultation CTA link (English, internal path starting /)"
                dir="ltr"
                value={draft.consultation_url_en}
                onChange={(value) => updateDraft('consultation_url_en', value)}
              />
              <TextField
                id="sector-consult-cta-fa"
                label="متن CTA مشاوره (فارسی)"
                value={draft.consultation_cta_fa}
                onChange={(value) => updateDraft('consultation_cta_fa', value)}
              />
              <TextField
                id="sector-consult-cta-en"
                label="Consultation CTA text (English)"
                dir="ltr"
                value={draft.consultation_cta_en}
                onChange={(value) => updateDraft('consultation_cta_en', value)}
              />
            </div>
            <p className="live-sector-field-hint">
              برای اتصال HTML، شناسه محصول باید دقیقاً با slug محصول در «محصولات هوشمند» برابر باشد. فایل HTML زیر کارت «معرفی و معماری راهکار» در صفحه محصول قرار می‌گیرد و دکمهٔ نمونهٔ تعاملی فقط برای حوزه فعال و دارای HTML نمایش داده می‌شود. لینک‌های سفارشی فقط مسیر داخلی می‌پذیرند؛ CTA مشاوره در صورت خالی‌بودن به فرم تماس هدایت می‌شود.
            </p>
          </div>

          <div className="live-sector-form-section">
            <div className="admin-card-heading live-sector-preview-heading-main">
              <div className="admin-card-heading-icon"><Upload size={18} /></div>
              <div>
                <h3>HTML نمونه تعاملی محصول</h3>
                <p>این فایل به محصول مرتبط با slug بالا وصل می‌شود و در صفحهٔ همان محصول، زیر کارت معرفی و معماری راهکار نمایش داده خواهد شد.</p>
              </div>
            </div>

            <div className="live-interaction-upload-box">
              {selectedSector ? (
                <>
                  <div className="live-interaction-status">
                    <span className="live-interaction-status-dot" />
                    <span>
                      {selectedHasHtml
                        ? `نمونه فعال این حوزه: ${selectedSectorHtml?.file_name || selectedSector.file_name} (${formatFileSize(selectedSectorHtml?.size_bytes || selectedSector.size_bytes || 0)})`
                        : 'برای این حوزه هنوز HTML جداگانه‌ای بارگذاری نشده است.'}
                    </span>
                  </div>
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
                    <span>این فایل فقط برای «{selectedSector.label_fa}» اعمال می‌شود.</span>
                    <button
                      type="button"
                      className="btn btn-secondary live-interaction-file-label"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading || removingHtml}
                    >
                      انتخاب فایل HTML
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".html,.htm,text/html"
                      onChange={handleFileSelect}
                      disabled={uploading || removingHtml}
                      style={{ display: 'none' }}
                    />
                    {selectedFile && (
                      <span className="live-interaction-selected-file">
                        فایل انتخاب‌شده: {selectedFile.name} — {formatFileSize(selectedFile.size)}
                      </span>
                    )}
                  </div>
                  <p className="live-sector-field-hint">
                    سقف حجمی ثابتی در برنامه اعمال نمی‌شود؛ محدودیت زیرساخت سرور ممکن است برقرار باشد. در سایت عمومی، HTML فقط هنگام نمایش صفحه محصول مرتبط دریافت می‌شود. کدهای inline اجرا می‌شوند و منابع خارجی را با نشانی کامل HTTPS ارجاع دهید. فایل‌های همراه باید داخل HTML تعبیه شوند؛ مسیر نسبیِ فایل‌های بارگذاری‌نشده در دسترس نیست. localStorage و sessionStorage هر پیش‌نمایش موقت و فقط در حافظه هستند و با بارگذاری مجدد پاک می‌شوند. تم روز/شب دموی پیش‌فرض DocMind با سایت همگام است؛ برای HTML سفارشی، پیام‌های vph-live-interaction:theme و vph-live-interaction:theme-change را مدیریت کنید.
                  </p>
                  <div className="live-interaction-admin-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!selectedFile || uploading || removingHtml}
                      onClick={handleUploadHtml}
                    >
                      <Upload size={16} />
                      <span>{uploading ? 'در حال بارگذاری...' : 'ذخیره HTML همین حوزه'}</span>
                    </button>
                    {selectedFile && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={uploading || removingHtml}
                        onClick={discardPendingHtml}
                      >
                        <RotateCcw size={16} />
                        <span>لغو فایل انتخاب‌شده</span>
                      </button>
                    )}
                    {selectedHasHtml && (
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={uploading || removingHtml}
                        onClick={handleRemoveHtml}
                      >
                        <Trash2 size={16} />
                        <span>{removingHtml ? 'در حال حذف...' : 'حذف HTML همین حوزه'}</span>
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="live-interaction-default-note">
                  <Code2 size={18} />
                  <span>برای افزودن پیش‌نمایش HTML، ابتدا حوزه جدید را ذخیره کنید.</span>
                </div>
              )}
            </div>

            <div className="live-interaction-security-note">
              <ShieldCheck size={17} />
              <span>هر پیش‌نمایش در iframe مستقل با sandbox محدودشده اجرا می‌شود و به کوکی‌ها یا صفحه اصلی دسترسی ندارد.</span>
            </div>

            <div className="live-interaction-admin-preview">
              <div className="live-interaction-preview-heading">
                <strong>پیش‌نمایش حوزه: {draft.label_fa || 'حوزه جدید'}</strong>
                <span>دکمه نمونه در matcher؛ HTML در صفحه محصول مرتبط</span>
              </div>
              <NativeSectorPreview
                sector={draft}
                canViewInteractiveSample={
                  (selectedHasHtml || Boolean(selectedFile) || Boolean(pendingHtml[sectorKey])) &&
                  draft.is_active &&
                  Boolean(draft.recommended_slug.trim())
                }
              />
            </div>

            {selectedSector && selectedHasHtml && !previewHtml && (
              <div className="live-interaction-html-status" role="status">
                {loadingHtmlId === selectedSector.id ? (
                  'در حال دریافت HTML این حوزه...'
                ) : htmlPreviewErrors[selectedSector.id] ? (
                  <>
                    <span>{htmlPreviewErrors[selectedSector.id]}</span>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setHtmlPreviewRetry((count) => count + 1)}
                    >
                      تلاش دوباره
                    </button>
                  </>
                ) : (
                  'HTML این حوزه در دسترس نیست.'
                )}
              </div>
            )}

            {previewHtml && selectedSector && (
              <div className="live-interaction-admin-preview" key={`sector-preview-${selectedSector.id}`}>
                <div className="live-interaction-preview-heading">
                  <strong>
                    پیش‌نمایش HTML صفحه محصول: {selectedSector.label_fa}
                    {selectedFile ? ' (فایل انتخاب‌شده)' : ''}
                  </strong>
                  <span>
                    {selectedSector.recommended_slug
                      ? `/products/${selectedSector.recommended_slug}#interactive-demo`
                      : selectedFile
                        ? formatFileSize(selectedFile.size)
                        : formatFileSize(selectedSector.size_bytes || 0)}
                  </span>
                </div>
                <SandboxedHtmlFrame
                  className="live-interaction-admin-frame"
                  title={`پیش‌نمایش نمونه تعاملی محصول ${selectedSector.recommended_name_fa || selectedSector.label_fa}`}
                  html={previewHtml}
                  initialHeight={300}
                  maxHeight={1000}
                  loading="eager"
                />
              </div>
            )}
          </div>

          <div className="live-sector-editor-actions live-sector-editor-actions-bottom">
            <button
              type="button"
              className="btn btn-primary"
              disabled={savingSector || removingSector}
              onClick={handleSaveSector}
            >
              <Save size={16} />
              <span>{savingSector ? 'در حال ذخیره...' : isNewSector ? 'ایجاد حوزه' : 'ذخیره این حوزه'}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
