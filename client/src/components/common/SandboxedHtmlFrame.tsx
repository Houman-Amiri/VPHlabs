import { useEffect, useRef, useState } from 'react';
import { createSandboxedHtmlDocument } from '../../lib/sandboxHtml';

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

export function SandboxedHtmlFrame({
  html,
  title,
  className,
  initialHeight = 360,
  maxHeight = 1200,
  loading = 'lazy',
}: SandboxedHtmlFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(initialHeight);

  useEffect(() => {
    setHeight(initialHeight);

    function handleMessage(event: MessageEvent) {
      if (event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type !== RESIZE_MESSAGE_TYPE) return;

      const nextHeight = Number(event.data.height);
      if (!Number.isFinite(nextHeight)) return;
      setHeight(Math.min(maxHeight, Math.max(180, Math.ceil(nextHeight))));
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [html, initialHeight, maxHeight]);

  function requestContentMeasurement() {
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
      srcDoc={createSandboxedHtmlDocument(html)}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      loading={loading}
      onLoad={requestContentMeasurement}
      style={{ height: `${height}px` }}
    />
  );
}
