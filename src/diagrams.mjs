import { renderMermaidSVG } from 'beautiful-mermaid';
import { parse } from 'yaml';
import { icon } from './render.mjs';

const xml = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Inline several library-rendered figures without sharing marker IDs or loading remote fonts.
function render(source, id, label) {
  const svg = renderMermaidSVG(source, {
    bg: 'var(--diagram-paper)', fg: 'var(--ink)', line: 'var(--diagram-line)',
    muted: 'var(--text)', surface: 'var(--diagram-card)', border: 'var(--diagram-border)',
    transparent: true, padding: 18, nodeSpacing: 22, layerSpacing: 30,
  });
  return svg.replace('<svg ', `<svg class="mermaid-figure" role="img" aria-label="${xml(label)}" `)
    .replace(/style="/, 'style="--figure-width:' + Number(svg.match(/<svg[^>]+ width="([\d.]+)"/)[1]) * 1.14 + 'px;')
    .replace(/@import[^\n]+\n/, '')
    .replace(/  text \{[^}]+\}/, '.mermaid-figure text { font-family: var(--sans); }')
    .replace(/  svg \{/, '.mermaid-figure {')
    .replace(/id="([^"]+)"(?= markerWidth)/g, `id="${id}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${id}-$1)`);
}

function topology(edges, name, workerGroup) {
  const ids = new Set(edges.flatMap(edge => [edge.from, edge.to]));
  const lines = ['flowchart LR'];
  function declare(id) {
    const label = JSON.stringify(name(id));
    return ['db', 'redis', 's3'].includes(id) ? `${id}[(${label})]` : `${id}(${label})`;
  }
  if (workerGroup) {
    const carrier = workerGroup.children.find(node => node.id === 'carrier');
    lines.push(`subgraph node["${workerGroup.name}"]`, declare('worker'),
      `subgraph carrier["${carrier.name}"]`, declare('guest'), 'end', 'end');
    ids.delete('worker');
    ids.delete('guest');
  }
  for (const id of ids) lines.push(declare(id));
  for (const edge of edges) lines.push(`${edge.from} -->|${edge.label}| ${edge.to}`);
  return lines.join('\n');
}

function sequence(steps, name) {
  const actors = new Set(steps.flatMap(step => [step.from, step.to]));
  const lines = ['sequenceDiagram'];
  for (const id of actors) lines.push(`participant ${id} as ${name(id)}`);
  for (const step of steps) lines.push(`${step.from}${step.returning ? '-->>' : '->>'}${step.to}: ${step.label}`);
  return lines.join('\n');
}

export function diagrams(raw, lang, landingRevision) {
  const zh = lang === 'zh';
  const model = parse(raw);
  const relationView = model.perspectives.find(view => view.relations);
  const flow = model.perspectives.find(view => view.sequence);
  const leaves = [];
  function flatten(resources) {
    for (const node of resources) {
      if (!/^[a-z][a-z0-9_]*$/.test(node.id)) throw Error('Invalid diagram resource ID');
      if (node.children) flatten(node.children);
      else leaves.push(node);
    }
  }
  flatten(model.resources);
  const nodes = new Map(leaves.map(node => [node.id, node]));
  const name = id => {
    if (!nodes.has(id)) throw Error('Unresolved diagram resource ' + id);
    return nodes.get(id).name;
  };
  for (const edge of relationView.relations) { name(edge.from); name(edge.to); }
  let caller = flow.sequence.start;
  const steps = flow.sequence.steps.map((step, i) => {
    const from = caller, to = step.to ?? step.toAndBack;
    const guide = relationView.walkthrough[i];
    if (guide.highlight !== to || guide.select.split(',').map(s => s.trim()).join() !== [from, to].join()) {
      throw Error('Walkthrough disagrees with sequence at step ' + (i + 1));
    }
    if (step.to) caller = step.to;
    name(from); name(to);
    return { from, to, label: step.label, text: guide.text.trim(), source: step.description.split('##### ')[1]?.trim(), returning: step.color === 'gray' };
  });
  if (landingRevision) {
    const perspective = zh ? '运行时拓扑' : 'Runtime Topology';
    // Ilograph's share links encode perspective names twice.
    const url = `/assets/ilograph/${landingRevision}/${lang}.html#${encodeURIComponent(encodeURIComponent(perspective))}`;
    const title = zh ? '架构交互图' : 'Interactive architecture';
    const open = zh ? '在新标签页中打开' : 'Open in new tab';
    const notes = steps.map(step => `<li><strong>${xml(step.label)}</strong><p>${xml(step.text)}</p><code>${xml(step.source)}</code></li>`).join('');
    return {
      topology: `<figure class="landing-map"><figcaption><strong>${title}</strong><a class="viewer-open" href="${url}" target="_blank" rel="noopener">${open}${icon('external-link')}</a></figcaption><iframe data-landing-viewer title="${title} · Ilograph" src="${url}" loading="lazy" allowfullscreen></iframe></figure>`,
      sequence: `<details class="request-sources"><summary>${zh ? '查看请求步骤与源码位置' : 'Request steps and source references'}</summary><ol>${notes}</ol><a href="request.yaml" download="kontinue-${lang}.yaml">${zh ? '下载请求模型' : 'Download the request model'}</a></details>`,
    };
  }
  const mapViews = [
    { key: 'allocate', title: zh ? '分配实例' : 'Allocate an instance', by: 'api' },
    { key: 'restore', title: zh ? '恢复沙箱进程' : 'Restore sandbox processes', by: 'worker' },
    { key: 'execute', title: zh ? '执行命令' : 'Run a command', by: 'gateway' },
  ];
  const mapButtons = mapViews.map(({ key, title }, i) =>
    `<button type="button" data-map-view="${key}" aria-pressed="${i === 0}" aria-controls="view-${key}">${title}</button>`).join('');
  const mapPanels = mapViews.map(({ key, title, by }, i) => {
    const edges = relationView.relations.filter(edge => edge.from === by || (edge.from === 'client' && edge.to === by));
    const figure = render(topology(edges, name, by === 'worker' && model.resources.find(node => node.id === 'node')), key, title);
    return `<div class="graph-scroll" id="view-${key}" data-map-panel="${key}" data-primary-node="${by}" tabindex="0" ${i ? 'hidden' : ''}>${figure}</div>`;
  }).join('');
  const mapOptions = leaves.map(node => `<option value="${node.id}">${xml(node.name)}</option>`).join('');
  const mapDetails = leaves.map((node, index) => {
    const inbound = relationView.relations.filter(edge => edge.to === node.id).map(edge => name(edge.from));
    const outbound = relationView.relations.filter(edge => edge.from === node.id).map(edge => name(edge.to));
    const list = [inbound.length && (zh ? '调用方' : 'Called by') + ' · ' + inbound.join(', '), outbound.length && (zh ? '调用目标' : 'Calls') + ' · ' + outbound.join(', ')].filter(Boolean);
    return `<div data-node-detail="${node.id}" ${index ? 'hidden' : ''}><p>${xml(node.description)}</p><small>${xml(list.join('　/　'))}</small></div>`;
  }).join('');
  // Phase boundaries correspond to the concrete handoffs in the request model.
  const phases = [
    { first: 0, title: zh ? '分配实例' : 'Allocate an instance' },
    { first: steps.findIndex(s => s.to === 'worker'), title: zh ? '恢复沙箱进程' : 'Restore sandbox processes' },
    { first: steps.findIndex((s, i) => i && steps[i - 1].from === 'worker' && s.from === 'api' && s.to === 'db'), title: zh ? '发布路由' : 'Publish the route' },
    { first: steps.findIndex(s => s.to === 'gateway'), title: zh ? '执行命令' : 'Run a command' },
  ];
  for (let i = 1; i < phases.length; i++) {
    if (phases[i].first <= phases[i - 1].first) throw Error('Missing trace phase: ' + phases[i].title);
  }
  const choices = [], panels = [];
  phases.forEach(({ first, title }, i) => {
    const range = steps.slice(first, phases[i + 1]?.first ?? steps.length);
    choices.push(`<optgroup label="${title}">${range.map((s, n) => `<option value="${first + n}">${first + n + 1} / ${steps.length} · ${xml(s.label)}</option>`).join('')}</optgroup>`);
    const figure = render(sequence(range, name), 'phase-' + i, title);
    panels.push(`<div data-phase="${first}" ${i ? 'hidden' : ''}><div class="phase-heading">${title}<span>${first + 1}–${first + range.length}</span></div><div class="graph-scroll" tabindex="0">${figure}</div></div>`);
  });
  const stepNotes = steps.map((step, i) => `<div data-note="${i}" ${i ? 'hidden' : ''}><b>${xml(name(step.from))} → ${xml(name(step.to))}</b><p>${xml(step.text)}</p><small>${xml(step.source)}</small></div>`).join('');
  const sourceLink = `<a class="model-link" href="request.yaml" download="kontinue-${lang}.yaml">${zh ? '下载 Ilograph 源文件' : 'Download the Ilograph source'}</a>`;
  return {
    topology: `<figure class="system-map arch-figure"><figcaption>${zh ? '组件调用关系' : 'Component relationships'}</figcaption><div class="map-switch" role="group" aria-label="${zh ? '请求路径' : 'Request path'}">${mapButtons}</div>${mapPanels}<div class="diagram-inspector"><label>${zh ? '查看组件' : 'Inspect component'} <select data-map-select>${mapOptions}</select></label><div aria-live="polite">${mapDetails}</div>${sourceLink}</div></figure>`,
    sequence: `<figure class="request-sequence arch-figure"><figcaption>${xml(flow.name)}</figcaption>${panels.join('')}<div class="diagram-toolbar"><button type="button" data-prev disabled>${zh ? '上一步' : 'Previous'}</button><select data-step aria-label="${zh ? '请求步骤' : 'Request step'}">${choices.join('')}</select><button type="button" data-next>${zh ? '下一步' : 'Next'}</button></div><div class="step-note" aria-live="polite">${stepNotes}</div><details class="flow-text"><summary>${zh ? '阅读完整调用过程' : 'Read the complete sequence'}</summary><ol>${steps.map(step => '<li><b>' + xml(step.label) + '</b> · ' + xml(step.text) + '</li>').join('')}</ol></details></figure>`,
  };
}
