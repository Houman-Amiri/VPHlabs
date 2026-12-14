import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { createSandboxedHtmlDocument } from '../lib/sandboxHtml';

describe('createSandboxedHtmlDocument', () => {
  it('keeps an opaque sandbox usable for Vite apps that read localStorage at startup', () => {
    const moduleCode = `
      const theme = localStorage.getItem('smart-theme') || 'light';
      document.getElementById('root').textContent = 'mounted:' + theme;
      localStorage.setItem('smart-theme', theme);
    `;
    const uploadedHtml = `<!doctype html>
      <html><head><script type="module">${moduleCode}</script></head>
      <body><div id="root"></div></body></html>`;
    const preparedHtml = createSandboxedHtmlDocument(uploadedHtml);
    const moduleScript = preparedHtml.match(
      /<script\s+type="module"[^>]*>([\s\S]*?)<\/script>/i
    );

    expect(moduleScript).not.toBeNull();
    expect(preparedHtml.indexOf('installStorage(\'localStorage\')')).toBeLessThan(
      preparedHtml.indexOf(moduleScript![0])
    );

    // jsdom does not execute JavaScript modules. Keep the iframe's opaque
    // origin, run the injected classic bootstrap, then execute the self-contained
    // inline module after parsing as browsers do for module scripts.
    const documentHtml = preparedHtml.replace(moduleScript![0], '');
    const dom = new JSDOM(documentHtml, {
      url: 'about:srcdoc',
      runScripts: 'dangerously',
      pretendToBeVisual: true,
    });

    try {
      expect(dom.window.location.origin).toBe('null');
      expect(dom.window.localStorage).toBeDefined();
      dom.window.eval(moduleScript![1]);
      expect(dom.window.document.getElementById('root')?.textContent).toBe(
        'mounted:light'
      );
      expect(dom.window.localStorage.getItem('smart-theme')).toBe('light');
    } finally {
      dom.window.close();
    }
  });
});
