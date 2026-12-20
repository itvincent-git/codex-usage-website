import { readFile, stat } from 'node:fs/promises';

const root = new URL('../dist/', import.meta.url);
const base = 'https://codex-usage.itvincent.net';
const languages = ['en', 'zh', 'zh-tw', 'ja', 'ko', 'de'];
const locales = { en: 'en', zh: 'zh-CN', 'zh-tw': 'zh-TW', ja: 'ja', ko: 'ko', de: 'de' };
const features = ['usage-tracking', 'quota-monitoring', 'cost-analysis', 'session-analysis', 'account-management'];
const guides = ['getting-started', 'dashboard', 'quota', 'accounts', 'projects-and-models', 'sessions', 'resets', 'export', 'privacy', 'windows-wsl', 'advanced-settings', 'troubleshooting'];
const sections = ['', 'download', ...features, 'docs', ...guides.map((slug) => `docs/${slug}`)];
const downloadAssets = ['codex-usage-desktop-windows-x64-setup.exe', 'codex-usage-desktop-macos-arm64.dmg', 'codex-usage-desktop-macos-x64.dmg'];
const pathFor = (lang, section = '') => `${lang === 'en' ? '/' : `/${lang}/`}${section ? `${section}/` : ''}`;
const read = (path) => readFile(new URL(path, root), 'utf8');
const errors = [];
const htmlByPath = new Map();

for (const lang of languages) {
  for (const section of sections) {
    const path = pathFor(lang, section);
    const html = await read(`${path.slice(1)}index.html`);
    htmlByPath.set(path, html);
    const canonical = `${base}${path}`;
    const locale = locales[lang];
    if (!html.includes(`<html lang="${locale}"`)) errors.push(`document language: ${path}`);
    if (!html.includes(`property="og:locale" content="${locale.replace('-', '_')}"`)) errors.push(`social locale: ${path}`);
    if (!html.includes(`"inLanguage":"${locale}"`)) errors.push(`structured data language: ${path}`);
    if (!html.includes(`<link rel="canonical" href="${canonical}"`)) errors.push(`canonical: ${path}`);
    for (const alternative of languages) {
      const href = `${base}${pathFor(alternative, section)}`;
      const code = locales[alternative];
      if (!html.includes(`hreflang="${code}" href="${href}"`)) errors.push(`hreflang ${code}: ${path}`);
    }
    if (!html.includes('property="og:image"')) errors.push(`social image: ${path}`);
    if (!html.includes('application/ld+json')) errors.push(`structured data: ${path}`);
    if (section.startsWith('docs/')) {
      const prose = html.split('<div class="prose">')[1]?.split('class="text-link')[0];
      if (!prose) errors.push(`missing guide content: ${path}`);
      for (const match of (prose ?? '').matchAll(/href="(\/[^"#?]*)"/g)) {
        const targetLang = languages.find((code) => code !== 'en' && match[1].startsWith(pathFor(code))) ?? 'en';
        if (targetLang !== lang) errors.push(`guide link leaves locale ${path} → ${match[1]}`);
      }
    }
  }
}

for (const [path, html] of htmlByPath) {
  for (const match of html.matchAll(/\b(?:href|src|poster)="([^"]+)"/g)) {
    const href = match[1].replaceAll('&amp;', '&');
    if ((!href.startsWith('/') && !href.startsWith('#')) || href.startsWith('//')) continue;
    const { pathname: target, hash } = new URL(href, base + path);
    if (target.endsWith('/')) {
      if (!htmlByPath.has(target) && target !== '/404/') errors.push(`broken page link ${path} → ${target}`);
      if (hash && !htmlByPath.get(target)?.includes(` id="${decodeURIComponent(hash.slice(1))}"`)) {
        errors.push(`missing anchor ${path} → ${href}`);
      }
    } else {
      try { await stat(new URL(target.slice(1), root)); }
      catch { errors.push(`missing asset ${path} → ${target}`); }
    }
  }
}

const sitemapIndex = await read('sitemap-index.xml');
const sitemap = await read('sitemap-0.xml');
if (!sitemapIndex.includes('sitemap-0.xml')) errors.push('sitemap index');
for (const path of htmlByPath.keys()) if (!sitemap.includes(`${base}${path}`)) errors.push(`sitemap: ${path}`);
const robots = await read('robots.txt');
if (!robots.includes(`${base}/sitemap-index.xml`)) errors.push('robots sitemap');
for (const lang of languages) {
  const downloadPage = htmlByPath.get(pathFor(lang, 'download'));
  for (const asset of downloadAssets) {
    if (!downloadPage.includes(`href="https://github.com/itvincent-git/codex-usage-desktop/releases/latest/download/${asset}"`)) errors.push(`download: ${lang} ${asset}`);
  }
  const home = htmlByPath.get(pathFor(lang));
  if (!home.includes(`href="${pathFor(lang, 'download')}" data-primary-download`)) errors.push(`no-JS download: ${lang}`);
  const video = home.match(/<video\b[^>]*>/)?.[0] ?? '';
  if (!video.includes('src="/videos/codex-usage-30s-en.mp4"') || !video.includes('poster="/videos/') || !video.includes('preload="none"') ||
      !video.includes(' controls') || !video.includes(' playsinline')) errors.push(`inline intro: ${lang}`);
  if (!home.includes('workflow-step') || !home.includes('visual-note')) errors.push(`product journey or sample-data note: ${lang}`);
}
for (const privateAsset of ['images/dashboard.jpg', 'images/menubar.jpg', 'images/project-usage-detail.jpg', 'images/session-detail.jpg']) {
  try { await stat(new URL(privateAsset, root)); errors.push(`old personal screenshot still published: ${privateAsset}`); }
  catch { /* Removed assets must remain absent from the published output. */ }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Verified ${htmlByPath.size} localized pages, internal assets, metadata, sitemap, and downloads.`);
}
