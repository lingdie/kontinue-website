import { repository } from './catalog.mjs';
import { icon, logo, escape, highlighted, copyButton } from './render.mjs';

function sidebar({ lang, page, ui, edition }) {
  const { groups, bySlug, pageUrl } = edition;
  const nav = groups.map((group, i) => {
    const links = group.pages.map(([slug]) => {
      const item = bySlug.get(slug);
      return `<a href="${pageUrl(lang, slug)}" ${slug === page.slug ? 'aria-current="page"' : ''}>${icon(item.icon)}<span>${item[lang]}</span></a>`;
    }).join('');
    return `<details open class="nav-group" data-group="${i}"><summary>${group[lang]}${icon('chevron-down')}</summary><div>${links}</div></details>`;
  }).join('');
  return `<aside class="sidebar" id="sidebar"><div class="workspace"><a class="brand" href="${pageUrl(lang)}">${logo}<b>Kontinue</b></a><span class="workspace-tag">Docs</span><button class="drawer-close icon-button" aria-label="${ui.close}" data-close-menu>${icon('x')}</button></div>
    <button type="button" class="search-open" data-search>${icon('search')}<span>${ui.search}</span><kbd data-shortcut>⌘ K</kbd></button>
    <nav aria-label="${ui.nav}">${nav}</nav><div class="side-foot"><button class="appearance" data-theme aria-label="${ui.theme}" title="${ui.theme}"><span class="light-label">${icon('sun')}${ui.light}</span><span class="dark-label">${icon('moon')}${ui.dark}</span>${icon('chevrons-up-down')}</button></div></aside>`;
}
function versionPicker({ lang, edition, versions, page }) {
  const label = lang === 'zh' ? '文档版本' : 'Doc version';
  const options = versions.map(target => {
    const hasPage = target.bySlug.has(page.slug);
    const slug = hasPage ? page.slug : '';
    const sections = target.documents[lang][slug]?.sections.map(section => section.id) ?? ['example', 'explore'];
    const current = target.id === edition.id;
    let detail = target.id === 'dev' ? (lang === 'zh' ? '随开发更新' : 'Working documentation')
      : (lang === 'zh' ? '固定快照' : 'Frozen snapshot');
    if (!hasPage) detail += lang === 'zh' ? ' · 前往该版首页' : ' · opens version home';
    return `<a href="${target.pageUrl(lang, slug)}" data-select-version="${target.id}" data-anchors="${hasPage ? sections.join(' ') : ''}" ${current ? 'aria-current="true"' : ''}><span><b>${target.id}</b><small>${detail}</small></span>${current ? icon('check') : ''}</a>`;
  }).join('');
  return `<details class="version" data-popover><summary aria-label="${label} · ${edition.id}" title="${label}">${icon('layers-2')}<span>${edition.id}</span>${icon('chevron-down')}</summary><div class="locale-pop version-pop"><p>${label}</p>${options}</div></details>`;
}

function header(context) {
  const { lang, page, ui, edition } = context;
  const { pageUrl } = edition;
  const languages = [['zh', '简体中文'], ['en', 'English']].map(([code, name]) =>
    `<a data-locale="${code}" lang="${code}" href="${pageUrl(code, page.slug)}" ${lang === code ? 'aria-current="true"' : ''}>${name}${code === lang ? icon('check') : ''}</a>`).join('');
  return `<header class="topbar"><button class="mobile-menu icon-button" aria-label="${ui.menu}" aria-controls="sidebar" aria-expanded="false" data-menu>${icon('panel-left-open')}</button>
    <nav class="crumb" aria-label="${lang === 'zh' ? '面包屑导航' : 'Breadcrumb'}"><a href="${pageUrl(lang)}">${icon('book-open')} ${ui.docs}</a><i>/</i><span>${page[lang]}</span></nav>
    <div class="tools"><button class="mobile-search icon-button" data-search aria-label="${ui.search}">${icon('search')}</button>
    ${versionPicker(context)}
    <details class="locale" data-popover><summary aria-label="${ui.language}">${icon('globe')}<span>${lang === 'zh' ? '简体中文' : 'English'}</span>${icon('chevron-down')}</summary><div class="locale-pop">${languages}</div></details>
    <span class="tool-divider"></span><a class="repo-link" href="${repository}" rel="noreferrer" target="_blank" aria-label="GitHub">${githubIcon}<span>GitHub</span></a></div></header>`;
}
const githubIcon = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.54v-2.1c-3.08.67-3.73-1.3-3.73-1.3-.5-1.29-1.23-1.63-1.23-1.63-1.01-.69.08-.68.08-.68 1.12.08 1.7 1.14 1.7 1.14 1 1.7 2.6 1.21 3.24.92.1-.72.39-1.21.7-1.49-2.46-.28-5.05-1.23-5.05-5.49 0-1.21.43-2.2 1.14-2.98-.11-.28-.49-1.41.11-2.94 0 0 .93-.3 3.05 1.14a10.56 10.56 0 0 1 5.55 0c2.12-1.44 3.05-1.14 3.05-1.14.6 1.53.22 2.66.11 2.94.71.78 1.14 1.77 1.14 2.98 0 4.27-2.6 5.2-5.08 5.48.4.35.76 1.03.76 2.08v3.07c0 .3.2.65.76.54A11.1 11.1 0 0 0 12 .9Z"/></svg>';

function example({ lang, ui, edition }) {
  const { snippets, pageUrl } = edition;
  const entries = [['python', 'Python', 'hello.py'], ['typescript', 'TypeScript', 'hello.mts']];
  const setupUrl = ui.exampleSetupPage ? pageUrl(lang, ui.exampleSetupPage) + '#python' : pageUrl(lang, 'quickstart') + '#connect';
  const tabs = entries.map(([key, name], i) => `<button type="button" role="tab" id="tab-${key}" aria-controls="panel-${key}" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-tab="${key}">${name}</button>`).join('');
  const panels = entries.map(([key, , filename], i) => `<div role="tabpanel" tabindex="0" id="panel-${key}" aria-labelledby="tab-${key}" data-file="${filename}" ${i ? 'hidden' : ''}><pre><code>${highlighted(snippets[key][1], key)}</code></pre></div>`).join('');
  return `<section class="example-section" id="example"><div class="section-heading"><h2>${ui.example}</h2><a href="${setupUrl}"${ui.exampleSetupPage ? ' data-sdk-setup' : ''}>${ui.setup}${icon('book-open')}</a></div><p>${ui.prerequisite}</p>
    <div class="example-code"><div class="code-bar"><div role="tablist" aria-label="${ui.exampleLang}">${tabs}</div><div class="code-tools"><span data-filename>hello.py</span>${copyButton(lang)}</div></div>${panels}</div></section>`;
}
function home(context) {
  const { lang, ui, edition } = context;
  const { pageUrl } = edition;
  const cards = ui.cards.map(([slug, symbol, color, title, detail]) =>
    `<a class="topic" href="${pageUrl(lang, slug)}"><span class="tile-icon ${color}">${icon(symbol)}</span><h3>${title}</h3><p>${detail}</p></a>`).join('');
  return `<main id="main" class="home content-wrap" tabindex="-1"><section class="cover"><div class="cover-text"><div class="eyebrow">${icon('notebook-text')}${ui.handbook}</div><h1>${ui.title}</h1><p>${ui.intro}</p>
    <div class="cover-actions"><a class="btn primary" href="${pageUrl(lang, ui.startPage ?? 'quickstart')}">${icon('zap')}${ui.start}</a><a class="btn secondary" href="${pageUrl(lang, ui.designPage ?? 'architecture')}">${icon('workflow')}${ui.design}</a></div></div>
    <div class="cover-art"><img src="/assets/sandbox.webp" width="700" height="561" alt="" fetchpriority="high"></div></section>
    <section class="explore" id="explore"><h2>${ui.explore}</h2><div class="topics">${cards}</div></section>${example(context)}</main>`;
}
function article({ lang, ui, page, doc, edition }) {
  const { pages, pageUrl } = edition;
  const index = pages.indexOf(page);
  const pager = [[pages[index - 1], ui.previous], [pages[index + 1], ui.next]].filter(([p]) => p).map(([p, dir]) =>
    `<a href="${pageUrl(lang, p.slug)}"><small>${dir}</small><b>${p[lang]}</b></a>`).join('');
  const toc = doc.sections.map(s => `<a href="#${s.id}">${escape(s.title)}</a>`).join('');
  return `<main id="main" class="article-layout content-wrap" tabindex="-1"><article><div class="article-kicker">${icon(page.icon)} ${page.group[lang]}</div><h1>${page[lang]}</h1><p class="lead">${doc.lead}</p>
    <details class="mobile-outline"><summary>${ui.outline}${icon('chevron-down')}</summary><nav>${toc}</nav></details>
    ${doc.sections.map(s => `<section id="${s.id}"><h2><a href="#${s.id}">${escape(s.title)}</a></h2>${s.html}</section>`).join('')}
    <nav class="pager" aria-label="${ui.nav}">${pager}</nav></article>
    <aside class="outline"><b>${icon('list')}${ui.outline}</b><nav>${toc}</nav></aside></main>`;
}
function searchDialog({ ui }) {
  return `<dialog class="search-dialog" aria-label="${ui.search}"><div class="search-field">${icon('search')}<input type="search" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="matches" autocomplete="off" spellcheck="false" placeholder="${ui.searchPrompt}" aria-label="${ui.search}"><button class="esc" aria-label="${ui.close}" data-dismiss>Esc</button></div><p data-result-label>${ui.typical}</p><div role="listbox" aria-label="${ui.results}" id="matches"></div><div class="search-help"><span><kbd>↑</kbd><kbd>↓</kbd> ${ui.keyboard}</span><span><kbd>↵</kbd> ${ui.open}</span></div></dialog>`;
}
export function renderPage(context) {
  const { lang, page, doc, ui, edition } = context;
  const { pageUrl } = edition;
  const title = page.slug ? page[lang] + ' · ' + ui.title : ui.title;
  return `<!doctype html><html lang="${lang === 'zh' ? 'zh-CN' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title + " · " + edition.id)}</title><meta name="description" content="${escape(doc?.description ?? ui.intro)}"><link rel="icon" href="/assets/favicon.svg">
    <link rel="alternate" hreflang="zh-CN" href="${pageUrl('zh', page.slug)}"><link rel="alternate" hreflang="en" href="${pageUrl('en', page.slug)}"><script src="/assets/preference.js"></script><link rel="stylesheet" href="/assets/theme.css"><link rel="stylesheet" href="/assets/style.css"><script defer src="/assets/client.js"></script></head>
    <body data-lang="${lang}" data-version="${edition.id}"><a href="#main" class="skip-link">${ui.skip}</a>${sidebar(context)}<div class="scrim" data-close-menu hidden></div><div class="surface">${header(context)}${page.slug ? article(context) : home(context)}
    <footer class="page-footer">Kontinue <span>/</span> ${ui.footer}</footer></div>${searchDialog(context)}<div class="toast" role="status"></div></body></html>`;
}
