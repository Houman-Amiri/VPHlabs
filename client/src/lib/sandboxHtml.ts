const LIVE_INTERACTION_CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'";

const CSP_META = `<meta http-equiv="Content-Security-Policy" content="${LIVE_INTERACTION_CSP}">`;

/**
 * Adds a restrictive CSP to user-uploaded HTML before it is rendered in an
 * iframe with sandbox="allow-scripts" and without allow-same-origin.
 */
export function createSandboxedHtmlDocument(html: string): string {
  const source = html.trim();
  if (!source) return '';

  if (/<head\b[^>]*>/i.test(source)) {
    return source.replace(/<head\b([^>]*)>/i, `<head$1>${CSP_META}`);
  }

  if (/<html\b[^>]*>/i.test(source)) {
    return source.replace(/<html\b([^>]*)>/i, `<html$1><head>${CSP_META}</head>`);
  }

  return `<!doctype html><html><head>${CSP_META}</head><body>${source}</body></html>`;
}
