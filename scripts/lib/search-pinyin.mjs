import {pinyin} from 'pinyin-pro';

// 构建期离线拼音索引：首字母串与全拼串拼成连续小写字母数字，
// 运行时无需引入拼音库；搜索面板打开后按需加载紧凑 JSON。
export const SEARCH_PINYIN_VERSION=1;

function compact(value) {
  return value.replace(/[^a-z0-9]/g, '');
}

export function pinyinKeysForText(text) {
  const source = String(text ?? '').trim();
  if (!source) return {initials: '', full: ''};
  const initials = compact(pinyin(source, {pattern: 'first', toneType: 'none', type: 'array'}).join('').toLowerCase());
  const full = compact(pinyin(source, {toneType: 'none', type: 'array'}).join('').toLowerCase());
  return {initials, full};
}

export function buildSearchPinyinIndex(assets) {
  const entries = [];
  for (const asset of [...assets].sort((a,b)=>a.id.localeCompare(b.id,'en'))) {
    const parts = [asset.title, asset.subtitle ?? '', ...(asset.tags || [])];
    const initials = [];
    const full = [];
    for (const part of parts) {
      const keys = pinyinKeysForText(part);
      if (keys.initials) initials.push(keys.initials);
      if (keys.full) full.push(keys.full);
    }
    const entry = [asset.id, compact(initials.join('')), compact(full.join(''))];
    if (entry[1] || entry[2]) entries.push(entry);
  }
  return {version: SEARCH_PINYIN_VERSION, entries};
}
