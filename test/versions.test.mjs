import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { build, out } from '../src/build.mjs';
import { loadEditions, languages } from '../src/editions.mjs';
import { spawnSync } from 'node:child_process';

await build();
const editions = await loadEditions();
const origin = 'https://docs.local';

test('versioned pages and search results point to existing pages and section anchors', async () => {
  const documents = new Map();
  const targets = [];
  for (const edition of editions) {
    for (const lang of languages) {
      const base = edition.pageUrl(lang);
      for (const page of edition.pages) {
        const route = edition.pageUrl(lang, page.slug);
        const html = await readFile(join(out, route, 'index.html'), 'utf8');
        documents.set(route, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1])));
        for (const [, href] of html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
          const url = new URL(href, origin + route);
          if (url.origin === origin) targets.push([route, url]);
        }
      }
      const search = JSON.parse(await readFile(join(out, base, 'search.json'), 'utf8'));
      for (const item of search) {
        assert.ok(item.url.startsWith(base), 'Search result leaves its language or version');
        targets.push([base, new URL(item.url, origin)]);
      }
    }
  }
  for (const [source, target] of targets) {
    if (target.pathname.endsWith('/request.yaml') || target.pathname.startsWith('/assets/ilograph/')) {
      await access(join(out, target.pathname));
      continue;
    }
    const ids = documents.get(target.pathname);
    assert.ok(ids, source + ' links to missing ' + target.pathname);
    if (target.hash) assert.ok(ids.has(target.hash.slice(1)), source + ' links to missing ' + target.href);
  }
});

test('the first documentation snapshot cannot be replaced by its creation command', async () => {
  const file = new URL('../versions/v0.1.0-dev.1.json', import.meta.url);
  const before = await readFile(file, 'utf8');
  const result = spawnSync(process.execPath, ['src/snapshot.mjs', 'v0.1.0-dev.1'], {
    cwd: new URL('../', import.meta.url), encoding: 'utf8',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /already exists/);
  assert.equal(await readFile(file, 'utf8'), before);
});

test('translated architecture diagrams retain every call, source reference and rendered message', async () => {
  const { parse } = await import('yaml');
  function connections(raw) {
    const model = parse(raw);
    const flow = model.perspectives.find(view => view.sequence).sequence;
    const topology = model.perspectives.find(view => view.relations);
    return {
      start: flow.start,
      steps: flow.steps.map(({ to, toAndBack, color, description }) => [to, toAndBack, color, description.split('##### ')[1].trim()]),
      edges: topology.relations.map(({ from, to }) => [from, to]),
      walkthrough: topology.walkthrough.map(({ select, highlight }) => [select, highlight]),
    };
  }
  for (const edition of editions.filter(item => item.models)) {
    const reference = connections(edition.models.en);
    assert.deepEqual(connections(edition.models.zh), reference);
    for (const lang of languages) {
      const html = await readFile(join(out, edition.pageUrl(lang, 'architecture'), 'index.html'), 'utf8');
      if (edition.landingRevision) {
        const url = '/assets/ilograph/' + edition.landingRevision + '/' + lang + '.html';
        assert.ok(html.includes('src="' + url + '#'));
        assert.ok(html.includes('href="' + url + '#'));
        assert.equal([...html.matchAll(/<iframe /g)].length, 1);
        assert.equal([...html.matchAll(/<li><strong>/g)].length, reference.steps.length);
        const viewer = await readFile(join(out, url), 'utf8');
        assert.ok(viewer.includes('id="perspectiveTray"'));
        assert.ok(viewer.includes('src="/assets/ilograph.js"'));
        continue;
      }
      assert.equal([...html.matchAll(/<g class="message"/g)].length, reference.steps.length);
      assert.equal([...html.matchAll(/class="edge" data-from=/g)].length, reference.edges.length);
      const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
      assert.equal(new Set(ids).size, ids.length, 'inline diagrams must have distinct IDs');
      for (const [, marker] of html.matchAll(/marker-end="url\(#([^)]+)\)"/g)) assert.ok(ids.includes(marker));
      assert.doesNotMatch(html, /fonts\.googleapis\.com/);
    }
  }
});

test('localized Ilograph exports preserve resource membership, relations and nested call order', async () => {
  const { readExport } = await import('../src/ilograph.mjs');
  const revisions = new Set(editions.map(edition => edition.landingRevision).filter(Boolean));
  for (const revision of revisions) {
    const dir = join(out, 'assets/ilograph', revision);
    const [en, zh] = await Promise.all(['en', 'zh'].map(async lang => readExport(await readFile(join(dir, lang + '.html'), 'utf8'))));
    const names = new Map();
    function pairResources(left, right) {
      assert.equal(right.length, left.length);
      left.forEach((a, i) => {
        const b = right[i];
        assert.equal(b.icon, a.icon);
        names.set(a.id, b.id);
        pairResources(a.children, b.children);
      });
    }
    function checkSteps(a, b) {
      assert.equal(b.steps.length, a.steps.length);
      assert.equal(b.start, names.get(a.start));
      a.steps.forEach((step, i) => {
        const other = b.steps[i];
        assert.equal(other.to, names.get(step.to));
        assert.equal(other.toAndBack, names.get(step.toAndBack));
        assert.equal(!!other.subSequence, !!step.subSequence);
        if (step.subSequence) checkSteps(step.subSequence, other.subSequence);
      });
    }
    pairResources(en.resources, zh.resources);
    assert.equal(zh.perspectives.length, en.perspectives.length);
    en.perspectives.forEach((view, i) => {
      const local = zh.perspectives[i];
      assert.equal(local.relations.length, view.relations.length);
      view.relations.forEach((relation, j) => {
        for (const key of ['from', 'to', 'via']) {
          assert.deepEqual(local.relations[j][key], relation[key]?.map(id => {
            assert.ok(names.has(id), 'Unknown English resource ' + id);
            return names.get(id);
          }), view.name + ' ' + key);
        }
      });
      if (view.sequence) checkSteps(view.sequence, local.sequence);
    });
  }
});
