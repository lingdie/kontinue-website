import { readFileSync } from 'node:fs';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js/lib/core';
import python from 'highlight.js/lib/languages/python';
import typescript from 'highlight.js/lib/languages/typescript';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';

for (const [key, language] of Object.entries({ python, typescript, bash, json })) {
  hljs.registerLanguage(key, language);
}
const markdown = new MarkdownIt({ html: false, linkify: false });
export const escape = markdown.utils.escapeHtml;
const iconCache = new Map();
export function icon(name) {
  if (!iconCache.has(name)) {
    const path = new URL('../node_modules/lucide-static/icons/' + name + '.svg', import.meta.url);
    const svg = readFileSync(path, 'utf8').replace(/^[\s\S]*?<svg/, '<svg aria-hidden="true" focusable="false"');
    iconCache.set(name, svg);
  }
  return iconCache.get(name);
}

export const logo = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="10" fill="#262623"/><path d="M10 10h5.5v20H10zm7.3 10 9-10h5.9L23 20l9.6 10H26z" fill="#fff8e8"/><path d="m24 9 5-3 4 3-5 3z" fill="#edab7d"/></svg>';
const languageNames = { python: 'Python', typescript: 'TypeScript', bash: 'Shell', json: 'JSON' };
export function highlighted(code, language) {
  return hljs.getLanguage(language) ? hljs.highlight(code, { language }).value : escape(code);
}
export function copyButton(lang) {
  const label = lang === 'zh' ? '复制代码' : 'Copy code';
  return '<button type="button" class="copy" data-copy title="' + label + '" aria-label="' + label + '">' + icon('copy') + '</button>';
}
markdown.renderer.rules.fence = (tokens, index, _opts, env) => {
  const token = tokens[index];
  const language = token.info.trim();
  if (language === 'diagram') {
    const key = token.content.trim();
    if (!env.figures?.[key]) throw Error('Unknown diagram ' + key);
    return env.figures[key];
  }
  return '<div class="code-block"><div class="code-bar"><span>' + (languageNames[language] || escape(language)) + '</span>' +
    copyButton(env.lang) + '</div><pre tabindex="0"><code>' + highlighted(token.content.trimEnd(), language) + '</code></pre></div>\n';
};
markdown.renderer.rules.table_open = () => '<div class="table-scroll" tabindex="0"><table>';
markdown.renderer.rules.table_close = () => '</table></div>';

// Explicit anchors keep translated sections, search results and incoming links aligned.
export function parseDocument(lang, source, snippets, path, figures) {
  const lines = source.trim().split(/^## /m);
  const lead = lines.shift().trim();
  const sections = lines.map(part => {
    const match = part.match(/^([^\n]+) \{#([\w-]+)\}\n+([\s\S]*)$/);
    if (!match) throw new Error('Missing heading anchor in ' + path);
    const [, title, id, body] = match;
    const expanded = body.replace(/^\{\{(\w+)\}\}$/gm, (_, name) => {
      if (!snippets[name]) throw new Error('Unknown snippet ' + name);
      const [language, code] = snippets[name];
      return ['```' + language, code, '```'].join('\n');
    });
    return { title, id, html: markdown.render(expanded, { lang, figures }), text: expanded.replace(/[`#|*]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim() };
  });
  return { lead: markdown.renderInline(lead), description: lead.replace(/[`*]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'), sections };
}
