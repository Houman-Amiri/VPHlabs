import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { RotateCw } from 'lucide-react';
import apiClient from '../../lib/axios';
import { SandboxedHtmlFrame } from '../common/SandboxedHtmlFrame';
import type { ApiSuccessResponse, LiveInteractionSector } from '../../types';

interface ProductInteractiveDemoProps {
  sector: LiveInteractionSector;
  productName: string;
}

export function ProductInteractiveDemo({
  sector,
  productName,
}: ProductInteractiveDemoProps) {
  const { i18n } = useTranslation();
  const isFa = i18n.language.startsWith('fa');
  const { hash } = useLocation();
  const sectionRef = useRef<HTMLElement>(null);
  const [html, setHtml] = useState(sector.html_content || '');
  const [loading, setLoading] = useState(!sector.html_content);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const previewHtml = sector.html_content || html;
  const interactiveProductName = isFa
    ? sector.recommended_name_fa || sector.recommended_name_en || productName
    : sector.recommended_name_en || sector.recommended_name_fa || productName;

  useEffect(() => {
    if (hash !== '#interactive-demo') return;
    const frame = window.requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [hash, sector.id]);

  useEffect(() => {
    if (!sector.has_html || sector.html_content) {
      setHtml(sector.html_content || '');
      setLoading(false);
      setError('');
      return;
    }

    let cancelled = false;
    setHtml('');
    setLoading(true);
    setError('');

    apiClient
      .get<ApiSuccessResponse<{ html_content: string }>>(
        `/content/live-interaction/sectors/${sector.id}/html`,
        { timeout: 0 }
      )
      .then((response) => {
        if (cancelled) return;
        const nextHtml = response.data.data.html_content || '';
        setHtml(nextHtml);
        if (!nextHtml.trim()) {
          setError(isFa ? 'محتوای نمونه تعاملی خالی است.' : 'The interactive sample is empty.');
        }
      })
      .catch((requestError: unknown) => {
        if (cancelled) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : isFa
              ? 'دریافت نمونه تعاملی ناموفق بود.'
              : 'Could not load the interactive sample.'
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sector.id, sector.has_html, sector.html_content, retryCount, isFa]);

  return (
    <section
      ref={sectionRef}
      id="interactive-demo"
      className="card product-interactive-demo"
      aria-labelledby="interactive-demo-title"
    >
      <div className="product-interactive-demo-heading">
        <div>
          <span className="badge">{isFa ? 'نمونه تعاملی محصول' : 'Interactive product sample'}</span>
          <h2 id="interactive-demo-title">
            {isFa
              ? `نمونه تعاملی ${interactiveProductName}`
              : `${interactiveProductName} interactive sample`}
          </h2>
          <p>
            {isFa
              ? 'برای آشنایی با مسیر کار و کنترل‌های نمایشی، بخش‌های مختلف نمونه را امتحان کنید.'
              : 'Explore the sample workflow and illustrative controls to get a feel for the concept.'}
          </p>
        </div>
      </div>

      {previewHtml.trim() ? (
        <div className="live-interaction-embed product-interactive-demo-frame">
          <SandboxedHtmlFrame
            className="live-interaction-embed-frame"
            title={
              isFa
                ? `نمونه تعاملی ${sector.label_fa}`
                : `${sector.label_en || sector.label_fa} interactive sample`
            }
            html={previewHtml}
            initialHeight={640}
            maxHeight={3000}
            loading="eager"
          />
        </div>
      ) : (
        <div className="live-interaction-html-status product-interactive-demo-status" role="status">
          {loading ? (
            isFa ? 'در حال بارگذاری نمونه تعاملی...' : 'Loading the interactive sample...'
          ) : error ? (
            <>
              <span>{error}</span>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setRetryCount((count) => count + 1)}
              >
                <RotateCw size={15} aria-hidden="true" />
                <span>{isFa ? 'تلاش دوباره' : 'Retry'}</span>
              </button>
            </>
          ) : (
            isFa ? 'نمونه تعاملی در دسترس نیست.' : 'The interactive sample is unavailable.'
          )}
        </div>
      )}
    </section>
  );
}
