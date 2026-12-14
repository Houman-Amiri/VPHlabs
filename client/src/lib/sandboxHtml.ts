const LIVE_INTERACTION_CSP =
  "default-src https: http: data: blob:; script-src 'unsafe-inline' 'unsafe-eval' https: http: data: blob:; style-src 'unsafe-inline' https: http: data: blob:; img-src https: http: data: blob:; font-src https: http: data: blob:; media-src https: http: data: blob:; connect-src https: http: ws: wss: data: blob:; frame-src https: http: data: blob:; worker-src https: http: data: blob:; object-src 'none'; form-action 'none'; base-uri 'none'";

const CSP_META = `<meta http-equiv="Content-Security-Policy" content="${LIVE_INTERACTION_CSP}">`;

const HEIGHT_REPORTER = `<script>
(() => {
  const reportHeight = () => {
    const bodyHeight = document.body ? document.body.scrollHeight : 0;
    const documentHeight = document.documentElement ? document.documentElement.scrollHeight : 0;
    const height = Math.ceil(Math.max(bodyHeight, documentHeight, 180));
    window.parent.postMessage({ type: 'vph-live-interaction:resize', height }, '*');
  };
  const scheduleReport = () => window.requestAnimationFrame(reportHeight);
  window.addEventListener('load', reportHeight);
  window.addEventListener('resize', scheduleReport);
  window.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'vph-live-interaction:measure') scheduleReport();
  });
  if ('ResizeObserver' in window) {
    new ResizeObserver(scheduleReport).observe(document.documentElement);
  }
  new MutationObserver(scheduleReport).observe(document.documentElement, {
    attributes: true,
    childList: true,
    characterData: true,
    subtree: true,
  });
  scheduleReport();
})();
</script>`;

/**
 * Prepares uploaded HTML for an isolated iframe. Inline and HTTPS/HTTP resources
 * are supported; the iframe sandbox keeps the document on an opaque origin.
 */
export function createSandboxedHtmlDocument(html: string): string {
  const source = html
    .trim()
    .replace(
      /<meta\b[^>]*http-equiv\s*=\s*(['"])content-security-policy\1[^>]*>/gi,
      ''
    );
  if (!source) return '';

  const sandboxHead = `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${CSP_META}${HEIGHT_REPORTER}`;
  if (/<head\b[^>]*>/i.test(source)) {
    return source.replace(/<head\b([^>]*)>/i, `<head$1>${sandboxHead}`);
  }

  if (/<html\b[^>]*>/i.test(source)) {
    return source.replace(/<html\b([^>]*)>/i, `<html$1><head>${sandboxHead}</head>`);
  }

  return `<!doctype html><html><head>${sandboxHead}</head><body>${source}</body></html>`;
}
