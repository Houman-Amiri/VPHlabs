import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(scriptDir, '..');
const repositoryDir = path.resolve(clientDir, '..');
const distDir = path.join(clientDir, 'dist');
const publicDir = path.join(clientDir, 'public');

function extractSeedValue(source, name, openingCharacter) {
  const marker = `const ${name} =`;
  const declarationStart = source.indexOf(marker);
  if (declarationStart < 0) throw new Error(`Seed declaration not found: ${name}`);
  const start = source.indexOf(openingCharacter, declarationStart + marker.length);
  if (start < 0) throw new Error(`Seed declaration has no value: ${name}`);

  const closingCharacter = openingCharacter === '[' ? ']' : '}';
  let depth = 0;
  let quote = '';
  let escaped = false;

  for (let index = start; index < source.length; index += 1) {
    const character = source[index];
    if (quote) {
      if (escaped) escaped = false;
      else if (character.charCodeAt(0) === 92) escaped = true;
      else if (character === quote) quote = '';
      continue;
    }
    if (character === "'" || character === '"' || character === '`') {
      quote = character;
      continue;
    }
    if (character === openingCharacter) depth += 1;
    else if (character === closingCharacter) {
      depth -= 1;
      if (depth === 0) {
        const expression = source.slice(start, index + 1);
        return runInNewContext(`(${expression})`, {}, { timeout: 1000 });
      }
    }
  }
  throw new Error(`Could not find the end of seed declaration: ${name}`);
}

function addRecordMetadata(rows) {
  return rows.map((row, index) => {
    const timestamp = row.published_at
      || new Date(Date.UTC(2026, 9, 27 - index)).toISOString();
    return {
      id: index + 1,
      ...row,
      created_at: row.created_at || timestamp,
      updated_at: row.updated_at || timestamp,
    };
  });
}

async function createOfflinePreviewData() {
  const seedFile = path.join(repositoryDir, 'server/src/seeds/seed.js');
  const seedSource = readFileSync(seedFile, 'utf8');
  const seedArrays = [
    'INITIAL_BANNERS',
    'INITIAL_TEAM_MEMBERS',
    'INITIAL_SERVICES',
    'INITIAL_PRODUCTS',
    'INITIAL_COURSES',
    'INITIAL_ARTICLES',
    'INITIAL_SITE_CONTENTS',
    'INITIAL_LIVE_INTERACTION_SECTORS',
  ];
  const seedData = Object.fromEntries(seedArrays.map((name) => [
    name,
    extractSeedValue(seedSource, name, '['),
  ]));
  const contentEntries = seedData.INITIAL_SITE_CONTENTS.map((entry) => [entry.content_key, {
    fa: entry.value_fa || '',
    en: entry.value_en || '',
    section: entry.section,
    label_fa: entry.label_fa,
  }]);
  const demoFiles = {
    docmind: 'vira-docmind-interactive-demo.html',
    industrial: 'vira-autoguard-industrial-interactive-demo.html',
    enterprise: 'vira-corpinsight-bi-interactive-demo.html',
    infrastructure: 'vira-coreops-llm-gateway-interactive-demo.html',
  };
  const sectors = [
    ...seedData.INITIAL_LIVE_INTERACTION_SECTORS,
    extractSeedValue(seedSource, 'DOCMIND_LIVE_INTERACTION_SECTOR', '{'),
  ];
  const liveInteractionSectors = await Promise.all(sectors.map(async (sector, index) => {
    const fileName = demoFiles[sector.slug] || null;
    const htmlContent = fileName
      ? (await readFile(path.join(repositoryDir, 'server/src/seeds/demos', fileName), 'utf8')).trim()
      : null;
    const timestamp = new Date(Date.UTC(2026, 9, 27 - index)).toISOString();
    return {
      id: index + 1,
      ...sector,
      has_html: Boolean(htmlContent),
      html_content: htmlContent,
      file_name: fileName,
      size_bytes: htmlContent ? Buffer.byteLength(htmlContent, 'utf8') : null,
      created_at: timestamp,
      updated_at: timestamp,
    };
  }));

  return {
    contents: Object.fromEntries(contentEntries),
    banners: addRecordMetadata(seedData.INITIAL_BANNERS),
    services: addRecordMetadata(seedData.INITIAL_SERVICES)
      .map((service) => ({ ...service, is_active: true })),
    teamMembers: addRecordMetadata(seedData.INITIAL_TEAM_MEMBERS),
    courses: addRecordMetadata(seedData.INITIAL_COURSES),
    liveInteractionSectors,
    liveInteraction: null,
    products: addRecordMetadata(seedData.INITIAL_PRODUCTS),
    articles: addRecordMetadata(seedData.INITIAL_ARTICLES),
  };
}

const offlinePreviewData = await createOfflinePreviewData();

execFileSync('npm', ['run', 'build'], {
  cwd: clientDir,
  stdio: 'inherit',
  env: { ...process.env, VITE_OFFLINE_PREVIEW: 'true' },
});

const mimeTypes = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

async function collectPublicAssets(directory, prefix = '') {
  const result = {};
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      Object.assign(result, await collectPublicAssets(entryPath, relativePath));
      continue;
    }

    const content = await readFile(entryPath);
    const mimeType = mimeTypes[path.extname(entry.name).toLowerCase()] || 'application/octet-stream';
    result[relativePath] = `data:${mimeType};base64,${content.toString('base64')}`;
  }
  return result;
}

function resolveBuiltAsset(url) {
  const cleanUrl = decodeURIComponent(url.split('?')[0]).replace(/^\.\//, '');
  const absolutePath = path.resolve(distDir, cleanUrl);
  if (!absolutePath.startsWith(`${distDir}${path.sep}`)) {
    throw new Error(`Unexpected build asset path: ${url}`);
  }
  return absolutePath;
}

let html = await readFile(path.join(distDir, 'index.html'), 'utf8');
const assetMap = await collectPublicAssets(publicDir);

for (const originalPath of ['./favicon.png', '/favicon.png']) {
  html = html.replaceAll(`href="${originalPath}"`, `href="${assetMap['favicon.png']}"`);
}
for (const originalPath of ['./banners/banner-1.jpg', '/banners/banner-1.jpg']) {
  html = html.replaceAll(
    `content="${originalPath}"`,
    `content="${assetMap['banners/banner-1.jpg']}"`
  );
}

const assetManifest = JSON.stringify(assetMap).replace(/</g, '\\u003c');
const offlineDataManifest = JSON.stringify(offlinePreviewData).replace(/</g, '\\u003c');
const headClose = html.indexOf('</head>');
if (headClose < 0) throw new Error('Could not find the document head in the Vite output.');
const embeddedManifests = `<script id="vph-offline-assets" type="application/json">${assetManifest}</script>\n  <script id="vph-offline-data" type="application/json">${offlineDataManifest}</script>\n  `;
html = `${html.slice(0, headClose)}${embeddedManifests}${html.slice(headClose)}`;

const stylesheetTags = [...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)];
for (const [tag] of stylesheetTags) {
  const href = tag.match(/\bhref=["']([^"']+)["']/i)?.[1];
  if (!href) throw new Error(`Could not find stylesheet URL in: ${tag}`);
  const css = await readFile(resolveBuiltAsset(href), 'utf8');
  const safeCss = css.replace(/<\/style/gi, '<\\/style');
  html = html.replace(tag, () => `<style>${safeCss}</style>`);
}

const scriptTags = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi)];
if (scriptTags.length !== 1) {
  throw new Error(`Expected one bundled script, found ${scriptTags.length}.`);
}
let appScript = '';
for (const [tag, src] of scriptTags) {
  const script = await readFile(resolveBuiltAsset(src), 'utf8');
  appScript = script.replace(/<\/script/gi, '<\\/script');
  html = html.replace(tag, '');
}

html = html.replace(/<link\b[^>]*rel=["']modulepreload["'][^>]*>/gi, '');
const rootElement = '<div id="root"></div>';
if (!html.includes(rootElement)) throw new Error('Could not find the React root element in the Vite output.');
html = html.replace(rootElement, (root) => `${root}\n<script>${appScript}</script>`);

await writeFile(path.join(distDir, 'index.html'), html);
for (const entry of await readdir(distDir, { withFileTypes: true })) {
  if (entry.name !== 'index.html') {
    await rm(path.join(distDir, entry.name), { recursive: true, force: true });
  }
}

const finalSize = (await readFile(path.join(distDir, 'index.html'))).byteLength;
console.log(`Self-contained offline preview created: ${path.join(distDir, 'index.html')} (${(finalSize / 1024 / 1024).toFixed(2)} MiB)`);
