const offlineAssetMap = (() => {
  if (import.meta.env.VITE_OFFLINE_PREVIEW !== 'true' || typeof document === 'undefined') {
    return {} as Record<string, string>;
  }

  try {
    const assetManifest = document.getElementById('vph-offline-assets');
    return JSON.parse(assetManifest?.textContent || '{}') as Record<string, string>;
  } catch {
    return {} as Record<string, string>;
  }
})();

/** Resolve public files to embedded data URLs in the self-contained preview build. */
export function offlineAssetUrl(path: string | null | undefined): string {
  if (!path || import.meta.env.VITE_OFFLINE_PREVIEW !== 'true') return path || '';
  if (/^(?:data:|blob:|https?:|mailto:|tel:)/i.test(path)) return path;

  const key = path.replace(/^(?:\.\/|\/)+/, '');
  return offlineAssetMap[key] || path;
}
