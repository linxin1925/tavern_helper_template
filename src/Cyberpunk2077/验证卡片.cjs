/**
 * 卡片验证脚本 —— 生成卡前自动检查，避免低级错误
 * 用法: node 验证卡片.cjs
 */
const fs = require('fs');
const path = require('path');

const bundlePath = path.join(__dirname, '_bundle.json');
if (!fs.existsSync(bundlePath)) {
  console.error('❌ _bundle.json 不存在');
  process.exit(1);
}

const b = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
let errors = 0;

// 1. 检查所有世界书条目的 enabled 字段
const entries = b.data.character_book.entries;
const badEnabled = entries.filter(e => e.enabled === undefined && e.disabled !== undefined);
if (badEnabled.length) {
  console.error(`❌ ${badEnabled.length} 条条目用了 'disabled' 而非 'enabled':`);
  badEnabled.forEach(e => console.error(`   - ${e.comment}`));
  errors++;
}

// 2. 检查 localhost 残留
const json = JSON.stringify(b);
if (json.includes('localhost')) {
  const matches = json.match(/localhost[^"'\s]+/g) || [];
  console.error(`❌ ${matches.length} 处 localhost 残留`);
  errors++;
}

// 3. 检查内联脚本是否有效
const scripts = b.data.extensions.tavern_helper.scripts;
for (const s of scripts) {
  if (s.content && s.content.length < 50) {
    console.warn(`⚠ 脚本 ${s.name} 内容过短 (${s.content.length} 字符) —— 可能是 CDN URL`);
  }
  if (s.content && s.content.includes('localhost')) {
    console.error(`❌ 脚本 ${s.name} 包含 localhost`);
    errors++;
  }
}

// 4. 检查禁用条目是否合理
const disabled = entries.filter(e => e.enabled === false);
const unexpectedDisabled = disabled.filter(e => !e.comment.includes('===') && !e.comment.includes('initvar'));
if (unexpectedDisabled.length) {
  console.warn(`⚠ 意外禁用的条目:`);
  unexpectedDisabled.forEach(e => console.warn(`   - ${e.comment}`));
}

// 5. 检查 schema 中的 z.record 是否有 .prefault
const schemaPath = path.join(__dirname, 'schema.ts');
const schema = fs.readFileSync(schemaPath, 'utf8');
// 找所有 z.record(z.string(), ...) 定义，只看该行是否跟了 .prefault({
const lines = schema.split('\n');
const missingPrefault = [];
for (const line of lines) {
  if (/z\.record\(z\.string\(/.test(line) && !line.includes('.prefault(') && !line.trim().startsWith('//') && !line.trim().startsWith('*')) {
    missingPrefault.push(line.trim().slice(0, 80));
  }
}
if (missingPrefault.length) {
  console.error(`❌ ${missingPrefault.length} 个 z.record(z.string()) 缺少 .prefault({})`);
  errors++;
}

// 6. 检查第一条消息是否可渲染
if (!b.data.first_mes || b.data.first_mes.length < 10) {
  console.error('❌ 第一条消息为空');
  errors++;
}

// 结果
if (errors === 0) {
  console.log(`✅ 验证通过 — ${entries.length} 条目, ${scripts.length} 脚本, ${disabled.length} 禁用`);
} else {
  console.error(`\n❌ ${errors} 个错误`);
  process.exit(1);
}
