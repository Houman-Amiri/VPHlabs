import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  BriefcaseBusiness,
  Cpu,
  Database,
  Factory,
  Landmark,
  Layers,
  Network,
  Settings,
  Shield,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { trackEvent } from '../../lib/analytics';
import apiClient from '../../lib/axios';
import { SandboxedHtmlFrame } from '../common/SandboxedHtmlFrame';
import { useSiteStore } from '../../store/useSiteStore';
import type { ApiSuccessResponse, LiveInteractionSector } from '../../types';

const SECTOR_ICONS = {
  Building2,
  Factory,
  Cpu,
  Shield,
  Landmark,
  Network,
  Database,
  BriefcaseBusiness,
  Layers,
  Settings,
};

function getFallbackProductUrl(sector: LiveInteractionSector) {
  return sector.recommended_slug
    ? `/products/${sector.recommended_slug}`
    : '/products';
}

function getConsultationUrl(sector: LiveInteractionSector, isFa: boolean) {
  const savedUrl = isFa
    ? sector.consultation_url_fa
    : sector.consultation_url_en;
  if (savedUrl) return savedUrl;

  const productName = isFa
    ? sector.recommended_name_fa || sector.label_fa
    : sector.recommended_name_en || sector.label_en;
  const subject = isFa
    ? `مشاوره استقرار ${productName}`
    : `Consultation: ${productName}`;
  return `/contact?department=ai-consulting&subject=${encodeURIComponent(subject)}`;
}

export function LiveSolutionMatcher() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const isFa = lang.startsWith('fa');
  const getText = useSiteStore((s) => s.getText);
  const sectors = useSiteStore((s) => s.liveInteractionSectors);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const activeSectors = sectors.filter((sector) => sector.is_active);
  const active =
    activeSectors.find((sector) => sector.id === selectedId) || activeSectors[0];
  const [sectorHtmlById, setSectorHtmlById] = useState<Record<number, string>>({});
  const [loadingHtmlId, setLoadingHtmlId] = useState<number | null>(null);
  const [htmlErrors, setHtmlErrors] = useState<Record<number, string>>({});
  const [htmlRetryCount, setHtmlRetryCount] = useState(0);
  const activeHtml = active
    ? active.html_content || sectorHtmlById[active.id] || ''
    : '';

  useEffect(() => {
    if (
      !active ||
      !active.has_html ||
      active.html_content ||
      sectorHtmlById[active.id] !== undefined
    ) {
      return;
    }

    const activeSectorId = active.id;
    let cancelled = false;
    setLoadingHtmlId(activeSectorId);
    setHtmlErrors((previous) => ({ ...previous, [activeSectorId]: '' }));

    apiClient
      .get<ApiSuccessResponse<{ html_content: string }>>(
        `/content/live-interaction/sectors/${activeSectorId}/html`,
        { timeout: 0 }
      )
      .then((response) => {
        if (!cancelled) {
          setSectorHtmlById((previous) => ({
            ...previous,
            [activeSectorId]: response.data.data.html_content,
          }));
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setHtmlErrors((previous) => ({
            ...previous,
            [activeSectorId]:
              error instanceof Error ? error.message : 'دریافت پیش‌نمایش HTML ناموفق بود.',
          }));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingHtmlId(null);
      });

    return () => {
      cancelled = true;
    };
  }, [
    active?.id,
    active?.has_html,
    active?.html_content,
    sectorHtmlById,
    htmlRetryCount,
  ]);

  const matcherBadge = getText('home.matcher_badge', lang, t('home.matcherBadge'));
  const matcherTitle = getText('home.matcher_title', lang, t('home.matcherTitle'));
  const matcherSubtitle = getText(
    'home.matcher_subtitle',
    lang,
    t('home.matcherSubtitle')
  );

  return (
    <div className="card section-card">
      <div style={{ marginBottom: '1.35rem' }}>
        <span className="badge" style={{ marginBottom: '0.75rem' }}>
          <span className="pulse-dot" />
          <span>{matcherBadge}</span>
        </span>
        <h2 style={{ margin: '0.25rem 0 0.5rem', fontSize: 'clamp(1.22rem, 2.5vw, 1.5rem)' }}>
          {matcherTitle}
        </h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
          {matcherSubtitle}
        </p>
      </div>

      {activeSectors.length > 0 ? (
        <>
          <div role="tablist" aria-label={matcherTitle} className="matcher-tabs">
            {activeSectors.map((sector) => {
              const Icon = SECTOR_ICONS[sector.icon_name as keyof typeof SECTOR_ICONS] || Building2;
              const isSelected = sector.id === active?.id;
              return (
                <button
                  key={sector.id}
                  id={`solution-matcher-tab-${sector.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`solution-matcher-panel-${sector.id}`}
                  className="matcher-tab-btn"
                  onClick={() => {
                    setSelectedId(sector.id);
                    trackEvent('solution_matcher_select', { sector: sector.slug });
                  }}
                  style={{
                    background: isSelected ? 'var(--bg-subtle)' : 'var(--bg-elevated)',
                    color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)',
                    border: `1px solid ${
                      isSelected ? 'var(--border-strong)' : 'var(--border-subtle)'
                    }`,
                  }}
                >
                  <Icon size={19} aria-hidden="true" />
                  <span>{isFa ? sector.label_fa : sector.label_en || sector.label_fa}</span>
                </button>
              );
            })}
          </div>

          {active && (
            <div
              role="tabpanel"
              id={`solution-matcher-panel-${active.id}`}
              aria-labelledby={`solution-matcher-tab-${active.id}`}
              className="matcher-panel"
            >
              {activeHtml.trim() && (
                <div className="live-interaction-embed live-interaction-sector-embed">
                  <SandboxedHtmlFrame
                    className="live-interaction-embed-frame"
                    title={
                      isFa
                        ? `پیش‌نمایش تعاملی ${active.label_fa}`
                        : `${active.label_en || active.label_fa} interactive preview`
                    }
                    html={activeHtml}
                    initialHeight={360}
                    maxHeight={1400}
                  />
                </div>
              )}
              {active.has_html && !activeHtml && (
                <div className="live-interaction-html-status" role="status">
                  {loadingHtmlId === active.id ? (
                    isFa ? 'در حال دریافت پیش‌نمایش تعاملی...' : 'Loading interactive preview...'
                  ) : htmlErrors[active.id] ? (
                    <>
                      <span>{htmlErrors[active.id]}</span>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setHtmlRetryCount((count) => count + 1)}
                      >
                        {isFa ? 'تلاش دوباره' : 'Retry'}
                      </button>
                    </>
                  ) : (
                    isFa ? 'پیش‌نمایش در دسترس نیست.' : 'Preview is unavailable.'
                  )}
                </div>
              )}

              <div className="grid-2 matcher-sector-content" style={{ alignItems: 'center' }}>
                <div>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: 'var(--accent-primary)',
                      marginBottom: '0.4rem',
                    }}
                  >
                    {isFa ? 'معماری پیشنهادی ویرا پردازش هومان' : 'Recommended VPH Architecture'}
                  </div>
                  <p style={{ margin: '0 0 1rem', fontSize: '0.98rem', fontWeight: 500 }}>
                    {isFa
                      ? active.architecture_fa
                      : active.architecture_en || active.architecture_fa}
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                      fontSize: '0.88rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <div>
                      <strong style={{ color: 'var(--accent-emerald)' }}>
                        {isFa ? 'دستاورد کلیدی:' : 'Expected Impact:'}
                      </strong>{' '}
                      {isFa ? active.impact_fa : active.impact_en || active.impact_fa}
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {isFa ? 'الگوی استقرار:' : 'Deployment Model:'}
                      </strong>{' '}
                      {isFa
                        ? active.deployment_fa
                        : active.deployment_en || active.deployment_fa}
                    </div>
                  </div>
                </div>

                <div className="matcher-product-card">
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {isFa ? 'محصول پیشنهادی مرتبط' : 'Recommended Flagship Product'}
                  </div>
                  <div style={{ fontSize: '1.06rem', fontWeight: 700 }}>
                    {isFa
                      ? active.recommended_name_fa || active.recommended_name_en
                      : active.recommended_name_en || active.recommended_name_fa}
                  </div>
                  <div className="cta-actions">
                    <Link to={active.product_url || getFallbackProductUrl(active)} className="btn btn-primary">
                      <span>
                        {(isFa ? active.product_cta_fa : active.product_cta_en) ||
                          t('products.viewDetails')}
                      </span>
                      {isFa ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
                    </Link>
                    <Link
                      to={getConsultationUrl(active, isFa)}
                      className="btn btn-secondary"
                    >
                      {(isFa ? active.consultation_cta_fa : active.consultation_cta_en) ||
                        t('home.requestConsult')}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="live-interaction-default-note" role="status">
          {isFa
            ? 'در حال حاضر حوزه فعالی برای نمایش تعریف نشده است.'
            : 'No active sectors are currently configured for display.'}
        </div>
      )}
    </div>
  );
}
