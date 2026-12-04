import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { languages, loadEditions, root } from './editions.mjs';
import { logo } from './render.mjs';
import { renderPage } from './views.mjs';
import { repairTranslatedExport } from './ilograph.mjs';

export const out = join(root, 'dist');
async function writePage(route, html) {
  const dir = join(out, route);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), html);
}

// Unversioned bookmarks follow dev. The entry page also restores a visitor's
// last explicit language and version choice. Explicit edition URLs always win.
function alias(lang, target, ids, entry = false) {
  const fallback = lang === 'zh' ? '打开文档' : 'Open documentation';
  return `<!doctype html><html lang="${lang}" data-target="${target}" data-versions="${ids.join(' ')}" ${entry ? 'data-entry' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Kontinue Docs</title><script src="/assets/redirect.js"></script><noscript><meta http-equiv="refresh" content="0;url=${target}"></noscript></head><body><a href="${target}">${fallback}</a></body></html>`;
}
export async function build() {
  const versions = await loadEditions();
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await cp(join(root, 'assets'), join(out, 'assets'), { recursive: true });
  await writeFile(join(out, 'assets/favicon.svg'), logo.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
  const fontDir = join(out, 'assets/fonts');
  await mkdir(fontDir, { recursive: true });
  for (const [pkg, file, name] of [
    ['@fontsource-variable/inter', 'inter-latin-wght-normal.woff2', 'inter'],
    ['@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff2', 'plex-mono'],
  ]) {
    const folder = join(root, 'node_modules', pkg);
    await cp(join(folder, 'files', file), join(fontDir, name + '.woff2'));
    await cp(join(folder, 'LICENSE'), join(fontDir, name + '-LICENSE.txt'));
  }
  for (const revision of new Set(versions.map(v => v.landingRevision).filter(Boolean))) {
    if (!/^[a-f0-9]{7,40}$/.test(revision)) throw Error('Invalid landing diagram revision');
    const folder = join(out, 'assets/ilograph', revision);
    await mkdir(folder, { recursive: true });
    for (const lang of languages) {
      const file = lang === 'en' ? 'ilograph.html' : 'ilograph.zh.html';
      const raw = await readFile(join(root, 'vendor/kontinue-landing', revision, file), 'utf8');
      const source = lang === 'zh' ? repairTranslatedExport(raw) : raw;
      const localeScript = lang === 'zh' ? '<script defer src="/assets/ilograph-zh.js"></script>' : '';
      const head = '<link rel="stylesheet" href="/assets/theme.css"><link rel="stylesheet" href="/assets/ilograph.css">' +
        '<script src="/assets/preference.js"></script><script defer src="/assets/ilograph.js"></script>' + localeScript;
      const html = source.replace('<html>', `<html lang="${lang === 'zh' ? 'zh-CN' : lang}">`).replace('</head>', head + '</head>');
      await writeFile(join(folder, lang + '.html'), html);
    }
  }
  const ids = versions.map(version => version.id);
  let count = 0;
  for (const edition of versions) {
    for (const lang of languages) {
      const ui = edition.copy[lang], search = [];
      for (const page of edition.pages) {
        const url = edition.pageUrl(lang, page.slug);
        const doc = edition.documents[lang][page.slug];
        search.push({ title: page[lang], section: '', text: doc?.description ?? ui.intro, url });
        for (const section of doc?.sections ?? []) {
          search.push({ title: page[lang], section: section.title, text: section.text, url: url + '#' + section.id });
        }
        await writePage(url, renderPage({ lang, page, doc, ui, edition, versions }));
        if (edition.models && page.slug === 'architecture') {
          await writeFile(join(out, url, 'request.yaml'), edition.models[lang]);
        }
        count++;
        if (edition.id === 'dev') {
          await writePage(join(lang, page.slug), alias(lang, url, ids));
        }
      }
      await writeFile(join(out, edition.pageUrl(lang), 'search.json'), JSON.stringify(search));
    }
  }
  await writePage('/', alias('zh', '/zh/dev/', ids, true));
  console.log('Built ' + count + ' documentation pages (' + ids.join(', ') + ')');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await build();
