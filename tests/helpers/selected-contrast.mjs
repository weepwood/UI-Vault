import {Window} from 'happy-dom';
import {contrastRatio, relativeLuminance} from '../../scripts/lib/contrast.mjs';

export function createWindow(prefersColorScheme) {
  return new Window({settings: {
    device: {prefersColorScheme},
    enableJavaScriptEvaluation: false, disableJavaScriptFileLoading: true,
    enableCSSFileLoading: false, enableImageFileLoading: false
  }});
}

// 交给 CSSOM 处理选择器、层叠、媒体查询和变量。把要读的声明保存在测试专用属性中，
// 以免 happy-dom 丢弃 light-dark() 等值，或把未解析的 var() 当作透明/继承。
function probeStyles(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media\(/gi, '@media (')
    .replace(/(^|[;{])\s*(color|background(?:-color|-image)?)\s*:/gi, (_, start, key) => {
      const name = key.toLowerCase();
      if (name === 'color') return start + '--audit-ink:value ';
      if (name === 'background-image') return start + '--audit-image:value ';
      return start + (name === 'background' ? '--audit-image:none;' : '') + '--audit-bg:value ';
    });
}

function mount(window, html, theme) {
  const {document} = window;
  const source = html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const css = [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
  const style = document.createElement('style');
  style.textContent = '*{--audit-ink:auto;--audit-bg:transparent;--audit-image:none}\n' + probeStyles(css);
  document.head.replaceChildren(style);
  const body = document.createElement('body');
  document.body.replaceWith(body);
  for (const element of [document.documentElement, body]) {
    const tag = source.match(new RegExp('<' + element.localName + '\\b([^>]*)>', 'i'))?.[1] ?? '';
    for (const attr of element.getAttributeNames()) element.removeAttribute(attr);
    for (const [, key, value] of tag.matchAll(/([\w-]+)\s*=\s*["']([^"']*)["']/g)) {
      if (!key.startsWith('on')) element.setAttribute(key, value);
    }
  }
  const markup = source.replace(/<(style|iframe|object)\b[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<(?:link|base|meta|embed)\b[^>]*>/gi, '');
  body.innerHTML = markup.match(/<body\b[^>]*>([\s\S]*?)(?:<\/body>|$)/i)?.[1] ?? markup;
  // 有些演示用手动主题开关，并不读取 prefers-color-scheme。
  for (const [, target] of css.matchAll(/(:root|html|body|\.[\w-]+)\[data-theme=["']?(?:light|dark)["']?\]/gi)) {
    for (const element of document.querySelectorAll(target)) element.dataset.theme = theme;
  }
  if (css.includes('html.dark')) document.documentElement.classList.toggle('dark', theme === 'dark');
  return style.sheet.cssRules;
}

// 持续选中态，不包括 :active 瞬时按下、悬停、焦点、否定或 false 分支。
const state = /\[(?:(?:aria-(?:pressed|selected|checked|current)|data-(?:active|selected|checked|pressed|current|on|state))\s*(?:=\s*["']?(?:true|page|step|date|time|location|selected|checked|active|on|pressed)["']?)?\s*)\]|\.(?:is-)?(?:selected|active|current|chosen|checked|pressed|picked|on|sel|cur|now|inrange|endpoint)(?![\w-])|:has\((?:input)?:checked\)|:checked\b/i;
const attributes = ['aria-pressed', 'aria-selected', 'aria-checked', 'aria-current', 'data-selected', 'data-checked', 'data-active', 'data-pressed', 'data-current', 'data-on'];

// 同一选中控件的子选择器归到一起，再分别测实际有文字的子节点。
function selectionRules(window, rules, targets) {
  for (const rule of rules) {
    if (rule.media && !window.matchMedia(rule.conditionText).matches) continue;
    if (rule.cssRules) selectionRules(window, rule.cssRules, targets);
    if (!rule.selectorText) continue;
    for (const raw of rule.selectorText.split(',')) {
      const selector = raw.trim().replace(/:not\([^)]*\)/g, '').replace(/\s*=\s*["']?([\w-]+)["']?\s*\]/g, '="$1"]');
      const requiredTheme = selector.match(/\[data-theme="(light|dark)"\]/)?.[1];
      if (requiredTheme && !window.matchMedia('(prefers-color-scheme: ' + requiredTheme + ')').matches) continue;
      const match = state.exec(selector);
      if (!match || selector.includes(':has(#') || /:(?:hover|focus|active)\b/.test(selector)) continue;
      const prefix = selector.slice(0, match.index);
      const tail = selector.slice(match.index + match[0].length).split(/[\s>+:~]/)[0];
      const subject = prefix + match[0] + tail;
      const base = prefix + (/^$|[\s>+~]$/.test(prefix) && !tail ? '*' : '') + tail;
      const sibling = selector.slice(subject.length).match(/^\s*\+\s*([.\w-]+)/)?.[1];
      const key = sibling ? subject + ' + ' + sibling : subject;
      targets.set(key, {base, marker: match[0], subject, sibling});
    }
  }
}

function addAttributeTargets(document, targets) {
  const cssRules = [...targets.values()];
  for (const name of attributes) {
    for (const node of document.querySelectorAll('[' + name + ']')) {
      if (cssRules.some(({base, marker}) => marker.startsWith('[' + name) && node.matches(base))) continue;
      const value = name === 'aria-current' && !['false', null, ''].includes(node.getAttribute(name)) ? node.getAttribute(name) : 'true';
      const escape = document.defaultView.CSS.escape;
      const base = node.id ? '#' + escape(node.id) : node.localName + [...node.classList].map(c => '.' + escape(c)).join('');
      const marker = '[' + name + '="' + value + '"]';
      const key = base + marker;
      if (!targets.has(key)) targets.set(key, {base, marker, elements: []});
      targets.get(key).elements.push(node);
    }
  }
}

function activate(element, marker) {
  const attr = marker.match(/^\[([\w-]+)(?:="([^"]+)")?\]$/);
  if (attr) {
    const old = element.getAttribute(attr[1]);
    element.setAttribute(attr[1], attr[2] ?? 'true');
    return () => old === null ? element.removeAttribute(attr[1]) : element.setAttribute(attr[1], old);
  }
  if (marker.startsWith('.')) {
    const name = marker.slice(1);
    const original = element.classList.contains(name);
    element.classList.add(name);
    return () => element.classList.toggle(name, original);
  }
  const input = marker === ':checked' ? element : element.querySelector('input');
  if (!input) return () => {};
  const original = input.hasAttribute('checked');
  input.setAttribute('checked', '');
  return () => input.toggleAttribute('checked', original);
}

function color(value, theme) {
  let text = value.trim().toLowerCase();
  const pair = /^light-dark\(([^,]+),(.+)\)$/.exec(text);
  if (pair) text = pair[theme === 'dark' ? 2 : 1].trim();
  if (text === 'transparent' || text === 'none') return [0, 0, 0, 0];
  if (text === 'white') text = '#fff';
  if (text === 'black') text = '#000';
  if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.test(text)) {
    const hex = text.length < 6 ? text.slice(1).replace(/./g, '$&$&') : text.slice(1);
    const [r, g, b, a = 255] = hex.match(/../g).map(c => parseInt(c, 16));
    return [r, g, b, a / 255];
  }
  // 无彩色 OKLCH 的三个线性 sRGB 通道均为 L 的三次方。
  const gray = /^oklch\(([\d.]+)% 0 0\)$/.exec(text);
  if (gray && Number(gray[1]) <= 100) {
    const channel = (Number(gray[1]) / 100) ** 3;
    const srgb = 255 * (channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055);
    return [srgb, srgb, srgb, 1];
  }
  const hsl = /^hsl\(([\d.]+)[,\s]+([\d.]+)%[,\s]+([\d.]+)%\)$/.exec(text);
  if (hsl) {
    const [, h, s, l] = hsl.map(Number);
    if (!Number.isFinite(h) || !(s <= 100 && l <= 100)) return null;
    const light = l / 100;
    const a = s / 100 * Math.min(light, 1 - light);
    const channels = [0, 8, 4].map(n => {
      const k = (n + h / 30) % 12;
      return 255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    });
    return [...channels, 1];
  }
  const mix = /^color-mix\(in srgb,\s*(.+)\s+([\d.]+)%,\s*(transparent|#[a-f0-9]+)\)$/.exec(text);
  if (mix) {
    const base = color(mix[1], theme);
    const other = color(mix[3], theme);
    const weight = Number(mix[2]) / 100;
    if (base && other && weight >= 0 && weight <= 1) {
      if (!other[3]) return [...base.slice(0, 3), base[3] * weight];
      if (base[3] === 1) return over([...base.slice(0, 3), weight], other);
    }
  }
  const rgb = /^rgba?\(([^)]+)\)$/.exec(text);
  if (rgb) {
    const parts = rgb[1].trim().split(/[\s,/]+/).map((s, i) =>
      s.endsWith('%') ? Number(s.slice(0, -1)) / 100 * (i < 3 ? 255 : 1) : Number(s));
    if (parts.length === 3) parts.push(1);
    if (parts.length === 4 && parts.every((n, i) => n >= 0 && n <= (i < 3 ? 255 : 1))) return parts;
  }
  return null;
}

function over(top, bottom) {
  const alpha = top[3] + bottom[3] * (1 - top[3]);
  if (!alpha) return top;
  const result = [0, 1, 2].map(i => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / alpha);
  return [...result, alpha];
}

function hex(channels) {
  return '#' + channels.slice(0, 3).map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
}

// 仅对夹具标记的单层渐变取各色标。已核对文字比所有底色都深或都浅，
// 相邻色标各通道同向变化。任意图片、多重渐变或其他语法仍须人工复核。
function gradientStops(bg, theme) {
  const match = /^(?:linear|radial)-gradient\((?:(?:90deg|180deg|circle(?: at 35% 30%)?),)?(.+)\)(?: 0 0\/26px 26px)?(?:,(#[\da-f]+))?$/i.exec(bg);
  if (!match) return null;
  const base = color(match[2] ?? 'transparent', theme);
  const stops = match[1].split(',').map(stop => color(stop.trim().replace(/\s+[\d.]+(?:%|px)$/, ''), theme));
  if (!base || stops.length < 2 || stops.some(stop => !stop)) return null;
  return stops.map(stop => over(stop, base));
}

function opacityOf(value) {
  // happy-dom 保留逐词渐显里已代入进度的 calc()，只接受这一种线性式。
  const linear = /^calc\(([\d.]+) \+ ([\d.]+) \* ([\d.]+)\)$/.exec(value);
  return linear ? Number(linear[1]) + Number(linear[2]) * Number(linear[3]) : Number(value || 1);
}

function measure(element, window, theme) {
  const layers = [];
  let ink;
  for (let node = element; node; node = node.parentElement) {
    const style = window.getComputedStyle(node);
    const read = name => style.getPropertyValue('--audit-' + name).replace(/^value\s*/, '').trim();
    const opacity = opacityOf(style.opacity);
    if (!(opacity >= 0 && opacity <= 1)) return {reason: '透明度无法解析 ' + style.opacity};
    if (opacity === 0 || style.visibility === 'hidden') return null;
    if (node.dataset.auditSvg) {
      ink = color(style.fill, theme);
      if (!ink) return {reason: 'SVG 文字填充无法解析 ' + style.fill};
    }
    if (!ink && !/^(?:auto|inherit|unset|currentcolor)$/i.test(read('ink'))) {
      ink = color(read('ink'), theme);
      if (!ink) return {reason: '文字颜色无法解析 ' + (read('ink') || 'var()')};
    }
    layers.push({opacity, bg: read('bg'), image: read('image'), reason: node.dataset.auditReason, sample: node.dataset.auditSample});
    if (node.dataset.auditLayer) {
      const layer = window.document.querySelector(node.dataset.auditLayer);
      if (!layer) return {reason: '缺少独立选中底层 ' + node.dataset.auditLayer};
      const backing = window.getComputedStyle(layer);
      layers.push({opacity: 1, bg: backing.getPropertyValue('--audit-bg').replace(/^value\s*/, ''), image: 'none'});
    }
  }
  if (!ink) return {reason: '未声明可继承的文字颜色'};
  // 分别合成有字和无字的像素。子树的 opacity 在本层背景合成后才生效。
  let samples = [{ink, paper: [0, 0, 0, 0]}];
  for (const {opacity, bg, image, reason, sample} of layers) {
    if (reason) return {reason};
    if (samples.some(pair => pair.paper[3] < 1)) {
      let colors;
      if (sample === 'bounds') {
        // 玻璃折射可产生任意像素，衬底需在纯黑和纯白两个极端上都可读。
        colors = [[0, 0, 0, 1], [255, 255, 255, 1]];
      } else if (image !== 'none' || /gradient\(|url\(/.test(bg)) {
        if (image === 'none' && sample === 'gradient') colors = gradientStops(bg, theme);
        if (!colors) return {reason: '图片或渐变底色'};
      } else {
        const layer = color(bg, theme);
        if (!layer) return {reason: '背景无法解析 ' + (bg || 'var()')};
        colors = [layer];
      }
      samples = samples.flatMap(pair => colors.map(layer => ({
        ink: over(pair.ink, layer), paper: over(pair.paper, layer)
      })));
    }
    for (const pair of samples) {
      pair.ink[3] *= opacity;
      pair.paper[3] *= opacity;
    }
  }
  if (samples.some(pair => pair.paper[3] < 1)) return {reason: '透明背景未找到不透明底色'};
  const pairs = samples.map(pair => {
    const fg = hex(pair.ink), bg = hex(pair.paper);
    return {fg, bg, ratio: contrastRatio(fg, bg)};
  });
  // 端点间若发生明暗反转，可能有中间色与文字等亮，不能凭端点宣告通过。
  if (pairs.length > 1 && new Set(pairs.map(p => relativeLuminance(p.fg) > relativeLuminance(p.bg))).size > 1) {
    return {reason: '背景亮度跨过文字亮度'};
  }
  return pairs.sort((a, b) => a.ratio - b.ratio)[0];
}

function textNodes(element) {
  return [element, ...element.querySelectorAll('*')].filter(node =>
    !node.closest('svg,canvas,template,script,style,.sr-only,.sr') &&
    ((node.localName === 'input' && node.value && !['radio', 'checkbox'].includes(node.type)) ||
      [...node.childNodes].some(child => child.nodeType === 3 && /[\p{L}\p{N}]/u.test(child.textContent))));
}

export function auditDemo(window, html, theme, prepare = () => {}) {
  const {document} = window;
  const rules = mount(window, html, theme);
  const targets = new Map();
  selectionRules(window, rules, targets);
  // 同一控件若另有根主题覆盖，仍由 CSSOM 应用覆盖，但每个主题只统计一次。
  for (const selector of targets.keys()) {
    const generic = selector.replace(/^(?:html|body|:root)\[data-theme="(?:dark|light)"\]\s+/, '');
    if (generic !== selector && targets.has(generic)) targets.delete(selector);
  }
  prepare(document, targets, html);
  addAttributeTargets(document, targets);
  for (const element of document.querySelectorAll('[style]')) {
    element.setAttribute('style', probeStyles(element.getAttribute('style')));
  }

  const results = new Map();
  for (const [selector, {base, marker, elements, subject = selector, sibling}] of targets) {
    const nodes = elements ?? [...document.querySelectorAll(base)];
    const attr = marker.match(/^\[([\w-]+)/)?.[1];
    const exact = nodes.filter(node => attr ? node.hasAttribute(attr) : marker.startsWith('.') && node.matches(subject));
    let matched = false, visible = false;
    // 只有状态标记而无其他定位条件时，不能把它套在所有元素上。
    const scoped = exact.length || base.endsWith('*') ? exact : nodes;
    for (const element of scoped) {
      if (element.matches(':disabled,[aria-disabled="true"]') && !element.matches(subject)) continue;
      const reset = activate(element, marker);
      const target = sibling ? element.nextElementSibling : element;
      if (target?.matches(selector)) {
        matched = true;
        const svgText = [...target.querySelectorAll('text')].filter(node => node.closest('svg'));
        if (svgText.some(node => !node.dataset.auditSvg)) {
          results.set(selector, {selector, reason: 'SVG 文字使用 fill 与绘图底层'});
          visible = true;
        }
        for (const node of [...textNodes(target), ...svgText.filter(node => node.dataset.auditSvg)]) {
          const pair = measure(node, window, theme);
          if (!pair) continue;
          visible = true;
          const label = node === target ? '' : ' ' + node.localName + (node.classList.length ? '.' + node.classList[0] : '');
          const row = {selector: selector + label, ...pair};
          results.set(JSON.stringify(row), row);
        }
      }
      reset();
    }
    if (!visible) results.set(selector, matched ? {selector, graphic: true} : {selector, reason: '静态结构未命中'});
  }
  return [...results.values()];
}
