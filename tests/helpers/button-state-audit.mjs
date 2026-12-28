// 与单文件选中态检查共用入口。只统计文件有无按钮伪类，不推断每个按钮都有反馈。
// 这些按钮由脚本拼接类名或动态创建，已核对真实节点。仍须命中对应的 CSS 选择器。
const dynamicClasses = {
  'clipboard-lab': 'copy-btn', 'command-palette': 'item', 'hex-minesweeper-lab': 'hex',
  'inline-edit-lab': 'edit-btn', 'logo-loop-lab': 'logo', 'minesweeper-lab': 'cell',
  'multi-step-form-lab': 'step-btn', 'palette-context-lab': 'role-row', 'personal-training-lab': 'slot',
  'pet-boarding-lab': 'night', 'rhythm-tap-lab': 'hitbtn', 'undo-history-lab': 'shape',
  'animated-alert-banner': 'x', 'animated-tooltip-people': 'person', 'avatar-group-motion': 'avatar',
  'bouncy-accordion': 'head', 'calendar-heatmap': 'cell', 'endfield-nav-tab': 'tab-btn',
  'file-tree': 'row', 'loaders-collection': 'copy', 'sortable-drag-list': 'grip'
};

function buttonTargets(name, html) {
  const targets = new Set(['button']);
  if (dynamicClasses[name]) targets.add('.' + dynamicClasses[name]);
  for (const [tag] of html.matchAll(/<button\b[^>]*>|<\w+\b[^>]*\srole=["'](?:button|switch)["'][^>]*>/gi)) {
    for (const [, key, value] of tag.matchAll(/\s(id|class|role)=["']([^"']+)["']/gi)) {
      if (key === 'class') {
        for (const token of value.split(/\s+/)) targets.add('.' + token);
      } else targets.add(key === 'id' ? '#' + value : '[role=' + value + ']');
    }
  }
  return targets;
}

export function buttonStateGaps(entries) {
  const hover = new Set(), active = new Set();
  let total = 0;
  for (const [file, {name, html}] of entries) {
    if (!/<button\b|createElement\(["']button/i.test(html)) continue;
    total++;
    const targets = buttonTargets(name, html);
    const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    // 只取选择器，跳过 @media (forced-colors:active) 等条件。把状态归给伪类前的主体。
    const selectors = css.split('}').flatMap(part => part.split('{').slice(0, -1))
      .filter(rule => !rule.trim().startsWith('@')).flatMap(rule => rule.split(','));
    const states = new Set();
    for (const selector of selectors) {
      const rule = selector.replace(/:not\([^)]*\)|:enabled|:disabled|:focus-visible/g, '');
      for (const match of rule.matchAll(/:(hover|active)\b/g)) {
        const subject = rule.slice(0, match.index).split(/[\s>+~]/).at(-1);
        const tokens = subject.match(/^button\b|[.#][\w-]+|\[role=[\w-]+\]/g) ?? [];
        if (tokens.some(token => targets.has(token))) states.add(match[1]);
      }
    }
    if (!states.has('hover')) hover.add(file);
    if (!states.has('active')) active.add(file);
  }
  return {total, hover, active, either: new Set([...hover, ...active])};
}
