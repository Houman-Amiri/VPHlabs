import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';
import { describe, expect, it } from 'vitest';

const demoDirectory = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../server/src/seeds/demos'
);

function loadDemo(fileName: string) {
  const html = readFileSync(resolve(demoDirectory, fileName), 'utf8');
  const errors: string[] = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (error) => errors.push(error.message));
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'https://interactive-demo.test/',
    virtualConsole,
  });

  return { dom, errors };
}

describe('self-contained product demo HTML', () => {
  it.each([
    'vira-docmind-interactive-demo.html',
    'vira-autoguard-industrial-interactive-demo.html',
    'vira-corpinsight-bi-interactive-demo.html',
    'vira-coreops-llm-gateway-interactive-demo.html',
  ])('provides mobile viewport, skip navigation, and accessibility safeguards in %s', (fileName) => {
    const html = readFileSync(resolve(demoDirectory, fileName), 'utf8');
    const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true });
    const { document } = dom.window;
    const styles = document.querySelector('style')?.textContent || '';
    const skipLink = document.querySelector<HTMLAnchorElement>('[class$="-skip-link"]');

    expect(document.querySelector<HTMLMetaElement>('meta[name="viewport"]')?.content).toContain('viewport-fit=cover');
    expect(skipLink?.getAttribute('href')).toBe('#demo-main');
    expect(document.querySelector('main#demo-main')?.getAttribute('tabindex')).toBe('-1');
    expect(styles).toContain('touch-action: manipulation');
    expect(styles).toContain('env(safe-area-inset-top)');
    expect(styles).toContain('env(safe-area-inset-bottom)');
    expect(styles).toContain('@media (prefers-reduced-motion: reduce)');
    expect(styles).toContain('@media (orientation: landscape) and (max-height: 500px)');
    expect(styles).toMatch(/@media\s*\(max-width:\s*\d+px\)/);

    dom.window.close();
  });

  it('simulates AutoGuard asset trends and human review', () => {
    const { dom, errors } = loadDemo(
      'vira-autoguard-industrial-interactive-demo.html'
    );
    const { document } = dom.window;

    expect(document.querySelectorAll('.ag-asset')).toHaveLength(3);
    document.querySelector<HTMLButtonElement>('#simulate-btn')?.click();
    expect(document.querySelector('#simulation-result')?.textContent).toContain(
      'بازه ساختگی'
    );
    document.querySelector<HTMLButtonElement>('#review-btn')?.click();
    expect(document.querySelector('#simulation-result')?.textContent).toContain(
      'بازبینی نمایشی'
    );
    document.querySelector<HTMLButtonElement>('#language-toggle')?.click();
    expect(document.documentElement.lang).toBe('en');
    expect(document.querySelector<HTMLButtonElement>('#language-toggle')?.getAttribute('aria-label')).toBe('Change language');
    expect(document.querySelector<HTMLSelectElement>('#signal-select')?.getAttribute('aria-label')).toBe('Select signal');
    expect(document.querySelector('.ag-safety')?.textContent).toContain(
      'failure cause or type'
    );
    expect(errors).toEqual([]);
    dom.window.close();
  });

  it('maps CorpInsight sample questions to fictional BI scenarios', () => {
    const { dom, errors } = loadDemo(
      'vira-corpinsight-bi-interactive-demo.html'
    );
    const { document } = dom.window;

    expect(document.querySelectorAll('#table-body tr')).toHaveLength(12);
    document
      .querySelector<HTMLButtonElement>(
        '[data-query-fa="عملکرد بودجه واحدها را مقایسه کن"]'
      )
      ?.click();
    expect(document.querySelector('#result-title')?.textContent).toContain(
      'بودجه'
    );
    expect(document.querySelectorAll('#table-body tr')).toHaveLength(4);
    expect(document.querySelector('#table-body td')?.getAttribute('data-label')).toBe('واحد');
    document.querySelector<HTMLButtonElement>('#language-toggle')?.click();
    expect(document.documentElement.lang).toBe('en');
    expect(document.querySelector('#table-body td')?.getAttribute('data-label')).toBe('Department');
    expect(document.querySelector<HTMLSelectElement>('#period-filter')?.getAttribute('aria-label')).toBe('Select period');
    expect(document.querySelector('#freshness-label')?.textContent).toContain(
      'Sample refresh'
    );
    expect(errors).toEqual([]);
    dom.window.close();
  });

  it('shows CoreOps PII masking, blocking, and fictional quota checks locally', () => {
    const { dom, errors } = loadDemo(
      'vira-coreops-llm-gateway-interactive-demo.html'
    );
    const { document, Event } = dom.window;
    const submit = () =>
      document
        .querySelector<HTMLFormElement>('#request-form')
        ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    submit();
    expect(document.querySelector('#simulation-result')?.textContent).toContain(
      'داده حساس ماسک شد'
    );
    expect(document.querySelector('#metadata-preview')?.textContent).toContain(
      '"network_request": false'
    );
    expect(document.querySelector('#metadata-preview')?.textContent).not.toContain(
      'demo.user@example.invalid'
    );

    document.querySelector<HTMLSelectElement>('#pii-policy')!.value = 'block';
    submit();
    expect(document.querySelector<HTMLElement>('#simulation-result')?.dataset.kind).toBe(
      'blocked'
    );

    document.querySelector<HTMLInputElement>('#quota-limit')!.value = '20';
    document.querySelector<HTMLTextAreaElement>('#prompt-input')!.value =
      'fictional plain request';
    submit();
    expect(document.querySelector<HTMLElement>('#simulation-result')?.dataset.kind).toBe(
      'blocked'
    );
    document.querySelector<HTMLButtonElement>('#language-toggle')?.click();
    expect(document.documentElement.lang).toBe('en');
    expect(document.querySelector<HTMLTextAreaElement>('#prompt-input')?.getAttribute('aria-label')).toBe('Sample request text');
    expect(document.querySelector<HTMLElement>('.co-meter')?.getAttribute('role')).toBe('progressbar');
    expect(document.querySelector<HTMLElement>('.co-meter')?.getAttribute('aria-valuenow')).toBe('20');
    expect(errors).toEqual([]);
    dom.window.close();
  });
});
