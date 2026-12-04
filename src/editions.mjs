import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { groups } from './catalog.mjs';
import { copy } from './labels.mjs';
import { snippets } from './snippets.mjs';
import { diagrams } from './diagrams.mjs';
import { parseDocument } from './render.mjs';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const languages = ['en', 'zh'];
export const validTag = /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[a-z][a-z0-9-]*(?:\.(?:0|[1-9]\d*))?)?$/;
export async function workingContent() {
  const content = { zh: {}, en: {} };
  const models = {};
  const slugs = groups.flatMap(group => group.pages.map(([slug]) => slug)).filter(Boolean);
  for (const lang of languages) {
    models[lang] = await readFile(join(root, 'content', lang, 'request.yaml'), 'utf8');
    for (const slug of slugs) {
      content[lang][slug] = await readFile(join(root, 'content', lang, slug + '.md'), 'utf8');
    }
  }
  return { groups, copy, snippets, content, models, landingRevision: '521ea20' };
}

function edition(id, source) {
  const pages = source.groups.flatMap(group => group.pages.map(([slug, icon, zh, en]) => ({ slug, icon, zh, en, group })));
  const pageUrl = (lang, slug = '') => '/' + [lang, id, slug].filter(Boolean).join('/') + '/';
  const documents = { zh: {}, en: {} };
  for (const { slug } of pages.filter(page => page.slug)) {
    const anchors = [];
    for (const lang of languages) {
      const path = pageUrl(lang, slug);
      const figures = slug === 'architecture' && source.models ? diagrams(source.models[lang], lang, source.landingRevision) : {};
      const doc = parseDocument(lang, source.content[lang][slug], source.snippets, path, figures);
      const ids = doc.sections.map(section => section.id);
      if (new Set(ids).size !== ids.length) throw Error('Duplicate anchor in ' + path);
      anchors.push(ids.join());
      documents[lang][slug] = doc;
    }
    if (anchors[0] !== anchors[1]) throw Error('Translation anchors differ for ' + id + '/' + slug);
  }
  return { id, pages, landingRevision: source.landingRevision, models: source.models, groups: source.groups, bySlug: new Map(pages.map(p => [p.slug, p])), pageUrl, documents, copy: source.copy, snippets: source.snippets };
}

export async function loadEditions() {
  const versions = [edition('dev', await workingContent())];
  const dir = join(root, 'versions');
  const files = (await readdir(dir)).filter(name => name.endsWith('.json')).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  for (const file of files) {
    const id = file.slice(0, -5);
    if (!validTag.test(id)) throw Error('Invalid version filename: ' + file);
    versions.push(edition(id, JSON.parse(await readFile(join(dir, file), 'utf8'))));
  }
  return versions;
}
