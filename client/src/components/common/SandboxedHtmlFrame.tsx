import { useEffect, useMemo, useRef, useState } from 'react';
import { createSandboxedHtmlDocument } from '../../lib/sandboxHtml';
import { useThemeStore } from '../../store/useThemeStore';

interface SandboxedHtmlFrameProps {
  html: string;
  title: string;
  className: string;
  initialHeight?: number;
  maxHeight?: number;
  loading?: 'eager' | 'lazy';
}

const RESIZE_MESSAGE_TYPE = 'vph-live-interaction:resize';
const MEASURE_MESSAGE_TYPE = 'vph-live-interaction:measure';
const THEME_MESSAGE_TYPE = 'vph-live-interaction:theme';
const THEME_CHANGE_MESSAGE_TYPE = 'vph-live-interaction:theme-change';

export function SandboxedHtmlFrame({
  html,
  title,
  className,
  initialHeight = 360,
  maxHeight = 1200,
  loading = 'lazy',
}: SandboxedHtmlFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const [height, setHeight] = useState(initialHeight);
  const srcDoc = useMemo(() => createSandboxedHtmlDocument(html, theme), [html]);

  useEffect(() => {
    setHeight(initialHeight);

    function handleMessage(event: MessageEvent) {
      if (event.source !== frameRef.current?.contentWindow) return;
      if (!event.data || typeof event.data !== 'object') return;

      if (event.data.type === RESIZE_MESSAGE_TYPE) {
        const nextHeight = Number(event.data.height);
        if (!Number.isFinite(nextHeight)) return;
        setHeight(Math.min(maxHeight, Math.max(180, Math.ceil(nextHeight))));
        return;
      }

      if (
        event.data.type === THEME_CHANGE_MESSAGE_TYPE &&
        (event.data.theme === 'dark' || event.data.theme === 'light')
      ) {
        setTheme(event.data.theme);
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [html, initialHeight, maxHeight, setTheme]);

  useEffect(() => {
    frameRef.current?.contentWindow?.postMessage(
      { type: THEME_MESSAGE_TYPE, theme },
      '*'
    );
  }, [html, theme]);

  function requestContentMeasurement() {
    frameRef.current?.contentWindow?.postMessage(
      { type: THEME_MESSAGE_TYPE, theme },
      '*'
    );
    frameRef.current?.contentWindow?.postMessage(
      { type: MEASURE_MESSAGE_TYPE },
      '*'
    );
  }

  return (
    <iframe
      ref={frameRef}
      className={className}
      title={title}
      srcDoc={srcDoc}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      loading={loading}
      onLoad={requestContentMeasurement}
      style={{ height: `${height}px` }}
    />
  );
}
