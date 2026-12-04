// Ilograph creates these controls and tooltips when a perspective changes.
// Localize UI labels only. Technical names and descriptions come from the model.
const controlsZh = new Map(Object.entries({
  'Start Walkthrough': '开始逐步导览', 'Next': '下一步', 'Back': '上一步', 'Close': '关闭',
  'Rename': '重命名', 'Go to definition': '转到定义', 'Minimize': '折叠', 'Restore': '展开',
  'Make fullscreen': '全屏显示', 'Fullscreen': '全屏', 'Exit fullscreen': '退出全屏',
  'De-select': '取消选择', 'Select': '选择', 'Pin': '固定', 'Unpin': '取消固定', 'None': '无',
  'More options': '更多选项', 'Overview': '概览', 'New perspective': '新建视图',
  'Find resource by name': '按名称搜索资源', 'No results': '未找到匹配的资源',
  'Toggle notes': '显示或隐藏说明', 'Notes': '说明', 'Detail': '详细程度', 'Details': '详细信息',
  'Perspective notes': '视图说明', 'Resource notes': '资源说明', 'Other perspectives': '其他视图',
  'Ilograph Interactive Diagrams': 'Ilograph 交互图',
}));
const attributesZh = ['aria-label', 'title', 'tip', 'placeholder'];
const chromeZh = '#walkthroughStart, #walkthroughControls, #toolTip, #infoTip, #findWidget, #actionPanel, #annotations > div:has(> a[href="https://www.ilograph.com/"])';
function translateLabels(el) {
  for (const key of attributesZh) {
    const translation = controlsZh.get(el.getAttribute(key));
    if (translation) el.setAttribute(key, translation);
  }
}
function unwrapChineseLabel(el) {
  // The viewer hyphenates Chinese as if it were a long English word.
  const full = el.getAttribute('aria-label') || '';
  if (!/\p{Script=Han}-(?=\p{Script=Han})/u.test(full)) return;
  if (/\p{Script=Han}-$/u.test(el.textContent)) el.textContent = el.textContent.slice(0, -1);
  el.setAttribute('aria-label', full.replace(/(\p{Script=Han})-(?=\p{Script=Han})/gu, '$1'));
}
function translateText(node) {
  const text = node.textContent.trim();
  if (node.parentElement?.closest('#annotations > div:has(> a[href="https://www.ilograph.com/"])')) {
    if (text === 'Created') node.textContent = '制作方 ';
    else if (text.startsWith('by ')) node.textContent = text.slice(3);
    else if (text === 'with') node.textContent = ' · ';
    return;
  }
  const translation = controlsZh.get(text);
  if (translation) node.textContent = translation;
}
function localizeUi(root) {
  if (root.nodeType === Node.TEXT_NODE) {
    if (root.parentElement?.matches('textPath')) unwrapChineseLabel(root.parentElement);
    if (root.parentElement?.closest(chromeZh)) translateText(root);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  if (root.matches('textPath')) unwrapChineseLabel(root);
  for (const label of root.querySelectorAll('textPath')) unwrapChineseLabel(label);
  translateLabels(root);
  for (const el of root.querySelectorAll('[aria-label], [title], [tip], [placeholder]')) translateLabels(el);
  const regions = root.closest(chromeZh) ? [root] : root.querySelectorAll(chromeZh);
  for (const region of regions) {
    const walker = document.createTreeWalker(region, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) translateText(walker.currentNode);
  }
}
localizeUi(document.body);
new MutationObserver(records => {
  for (const record of records) {
    if (record.type === 'attributes') {
      translateLabels(record.target);
      if (record.target.matches('textPath')) unwrapChineseLabel(record.target);
    }
    else if (record.type === 'characterData') localizeUi(record.target);
    else record.addedNodes.forEach(localizeUi);
  }
}).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributesZh });
