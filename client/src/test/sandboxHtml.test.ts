import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { createSandboxedHtmlDocument } from '../lib/sandboxHtml';

const DOCMIND_DEMO_HTML = readFileSync(
  resolve(process.cwd(), '../server/src/seeds/demos/vira-docmind-interactive-demo.html'),
  'utf8'
);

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

  it('applies the parent theme before the embedded document styles are parsed', () => {
    const preparedHtml = createSandboxedHtmlDocument(
      '<!doctype html><html data-theme="dark"><head><style>body { color: red; }</style></head><body></body></html>',
      'light'
    );
    expect(preparedHtml.indexOf('dataset.theme = "light"')).toBeLessThan(
      preparedHtml.indexOf('<style>')
    );

    const dom = new JSDOM(preparedHtml, {
      url: 'about:srcdoc',
      runScripts: 'dangerously',
      pretendToBeVisual: true,
    });
    try {
      expect(dom.window.document.documentElement.dataset.theme).toBe('light');
    } finally {
      dom.window.close();
    }
  });
});

describe('DocMind demo font and theme synchronization', () => {
  it('uses the embedded Vazirmatn font and responds to both parent and local theme changes', () => {
    expect(DOCMIND_DEMO_HTML).toContain('font-family: "Vazirmatn Local"');
    expect(DOCMIND_DEMO_HTML).toContain(
      'font-family: "Vazirmatn Local", sans-serif;'
    );
    expect(DOCMIND_DEMO_HTML).toContain(
      'html[lang="en"] body { font-family: "Vazirmatn Local", sans-serif; }'
    );
    expect(DOCMIND_DEMO_HTML).toContain(
      'html[lang="fa"] body { font-family: "Vazirmatn Local", sans-serif; }'
    );
    expect(DOCMIND_DEMO_HTML).toContain(
      'Vazirmatn Variable 5.3.1, embedded from @fontsource-variable (OFL-1.1)'
    );
    const embeddedFontFaces = [
      ...DOCMIND_DEMO_HTML.matchAll(/@font-face\s*\{([^}]+)\}/g),
    ];
    expect(embeddedFontFaces).toHaveLength(3);
    for (const [, fontFace] of embeddedFontFaces) {
      expect(fontFace).toContain('font-family: "Vazirmatn Local";');
      expect(fontFace).toContain('font-weight: 100 900;');
      expect(fontFace).toContain('src: url(data:font/woff2;base64,');
    }
    expect(DOCMIND_DEMO_HTML).not.toMatch(
      /font-family:[^;}]*(?:Tahoma|Arial|Segoe UI)/
    );
    expect(DOCMIND_DEMO_HTML).not.toContain('VIRA DocMind AI');
    expect(DOCMIND_DEMO_HTML).not.toContain('DocMind</span> AI');
    expect(DOCMIND_DEMO_HTML).not.toContain('Inter Local');
    expect(DOCMIND_DEMO_HTML).toContain(':root[data-theme="dark"]');

    const sandboxedHtml = createSandboxedHtmlDocument(DOCMIND_DEMO_HTML, 'light');
    expect(sandboxedHtml).toContain('font-src https: http: data: blob:');
    expect(sandboxedHtml).toContain('src: url(data:font/woff2;base64,');
    expect(sandboxedHtml).toContain(
      'font-family: "Vazirmatn Local", sans-serif;'
    );

    const parentMessages: unknown[] = [];
    const dom = new JSDOM(DOCMIND_DEMO_HTML, {
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      beforeParse(window) {
        const parentWindow = window.parent as unknown as {
          postMessage: (message: unknown, targetOrigin: string) => void;
        };
        parentWindow.postMessage = (message) => parentMessages.push(message);
      },
    });

    try {
      expect(DOCMIND_DEMO_HTML).toContain('viewport-fit=cover');
      const root = dom.window.document.documentElement;
      const themeButton = dom.window.document.querySelector<HTMLButtonElement>('#theme-toggle');
      expect(themeButton).not.toBeNull();
      expect(root.dataset.theme).toBe('dark');

      dom.window.dispatchEvent(
        new dom.window.MessageEvent('message', {
          data: { type: 'vph-live-interaction:theme', theme: 'light' },
          source: dom.window as unknown as WindowProxy,
        })
      );
      expect(root.dataset.theme).toBe('light');
      expect(themeButton?.getAttribute('aria-label')).toBe('تغییر به حالت تیره');
      expect(parentMessages).toEqual([]);

      themeButton?.click();
      expect(root.dataset.theme).toBe('dark');
      expect(parentMessages).toEqual([
        { type: 'vph-live-interaction:theme-change', theme: 'dark' },
      ]);

      themeButton?.click();
      expect(root.dataset.theme).toBe('light');
      expect(parentMessages).toEqual([
        { type: 'vph-live-interaction:theme-change', theme: 'dark' },
        { type: 'vph-live-interaction:theme-change', theme: 'light' },
      ]);
    } finally {
      dom.window.close();
    }
  });
});

describe('DocMind keyboard and source dialog accessibility', () => {
  it('supports RTL tab navigation and keeps keyboard focus inside the source dialog', () => {
    const dom = new JSDOM(DOCMIND_DEMO_HTML, {
      runScripts: 'dangerously',
      pretendToBeVisual: true,
    });
    const { document, KeyboardEvent } = dom.window;

    try {
      const chatTab = document.querySelector<HTMLButtonElement>('#tab-chat')!;
      const libraryTab = document.querySelector<HTMLButtonElement>('#tab-library')!;
      const flowTab = document.querySelector<HTMLButtonElement>('#tab-flow')!;
      chatTab.focus();
      chatTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
      expect(libraryTab.getAttribute('aria-selected')).toBe('true');
      expect(document.activeElement).toBe(libraryTab);
      libraryTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
      expect(flowTab.getAttribute('aria-selected')).toBe('true');
      expect(flowTab.tabIndex).toBe(0);
      flowTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
      expect(chatTab.getAttribute('aria-selected')).toBe('true');

      const citation = document.querySelector<HTMLButtonElement>('#transcript .dm-citation')!;
      citation.focus();
      citation.click();
      const modal = document.querySelector<HTMLElement>('#source-modal')!;
      const closeButton = document.querySelector<HTMLButtonElement>('#modal-close')!;
      expect(modal.hidden).toBe(false);
      expect(closeButton.getAttribute('aria-label')).toBe('بستن');
      expect(document.activeElement).toBe(closeButton);

      const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      document.dispatchEvent(tabEvent);
      expect(tabEvent.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(closeButton);

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      expect(modal.hidden).toBe(true);
      expect(document.activeElement).toBe(citation);
    } finally {
      dom.window.close();
    }
  });
});
