#!/usr/bin/env node
// 历史标签迁移（Phase 1 标签治理）：
// 按 catalog/tag-migrations.json 归并 catalog/assets/*.json 的 tags——
// 重命名到受控词表、删除机器组标签（__DROP__）、把技术标签迁入 technologies（@tech）。
// 词表外且无映射的标签属于硬错误（validate 同样拦截），防止静默丢弃。
// 可重复执行：已是词表内词的标签原样保留。执行后需运行 npm run catalog:sync。
// 用法：node scripts/migrate-tags.mjs [--dry-run]
import { ENTRY_DIR, ROOT } from './lib/catalog.mjs';
import { replaceCatalogManifests, withCatalogWriteLock } from './lib/catalog-write.mjs';
import { readMetadataDirectory } from './lib/metadata-source.mjs';
import { migrateEntryTags, TAG_MIGRATIONS, TAG_VOCABULARY_WORDS, unknownTags } from './lib/tag-taxonomy.mjs';

const dryRun = process.argv.includes('--dry-run');
const sameArray = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const strings = values => Array.isArray(values) && values.every(v => typeof v === 'string' && v.trim());

async function migrate() {
  const { entries, errors } = await readMetadataDirectory(ROOT, 'catalog/assets');
  const changes = [];
  const stats = { dropped: 0, renamed: 0, movedToTech: 0 };
  for (const { entry, fileName, path } of entries) {
    if (!strings(entry?.tags) || !strings(entry.technologies)) {
      errors.push(path + ': tags 和 technologies 必须为字符串数组');
      continue;
    }
    const bad = unknownTags(entry.tags);
    if (bad.length) {
      errors.push(path + ': 未知标签 ' + bad.join('、'));
      continue;
    }
    const { tags, technologies } = migrateEntryTags(entry.tags, entry.technologies);
    if (!technologies.length || tags.some(tag => !TAG_VOCABULARY_WORDS.has(tag))) {
      errors.push(path + ': 映射结果含未登记标签或缺少技术栈');
      continue;
    }
    for (const tag of entry.tags) {
      const mapped = TAG_MIGRATIONS[tag];
      if (mapped === undefined || mapped === tag) continue;
      if (mapped === '__DROP__') stats.dropped++;
      else if (String(mapped).startsWith('@tech')) stats.movedToTech++;
      else stats.renamed++;
    }
    if (sameArray(tags, entry.tags) && sameArray(technologies, entry.technologies)) continue;
    changes.push({ name: fileName, contents: JSON.stringify({ ...entry, tags, technologies }, null, 2) + '\n' });
  }

  // 先完成全量预检，再复用目录的暂存与回滚逻辑，避免迁移报错却已改写一部分资产。
  if (errors.length) throw Error('迁移中止，未写入任何资产：\n - ' + errors.join('\n - '));
  if (!dryRun && changes.length) await replaceCatalogManifests(ENTRY_DIR, changes);
  console.log((dryRun ? '[dry-run] ' : '') + `已处理 ${entries.length} 个资产：${changes.length} 个${dryRun ? '待更新' : '已更新'}，重命名 ${stats.renamed} 次，删除机器标签 ${stats.dropped} 个，迁入技术标签 ${stats.movedToTech} 个。`);
}

try {
  if (dryRun) await migrate();
  else await withCatalogWriteLock(ROOT, migrate);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
