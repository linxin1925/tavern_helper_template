/**
 * 部署模式切换脚本
 *
 * 在开发模式 (localhost:9876) 与生产模式 (jsdelivr CDN) 之间切换。
 *
 * 用法:
 *   node 部署切换.mjs development   # 切回本地开发
 *   node 部署切换.mjs production    # 切到 CDN 发布
 *
 * 切换范围:
 *   - _bundle.json (first_mes / regex / script imports)
 *   - 脚本/状态栏加载/index.ts (STATUS_BAR_URL)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ---- 加载配置 ----
const configPath = path.join(__dirname, '部署配置.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

const targetMode = process.argv[2];
if (!['development', 'production'].includes(targetMode)) {
  console.error('用法: node 部署切换.mjs development|production');
  process.exit(1);
}

const modeConfig = config[targetMode];
const baseUrl = modeConfig.baseUrl;

// ---- 验证生产配置 ----
if (targetMode === 'production') {
  if (modeConfig.githubUser === '你的GitHub用户名') {
    console.error('❌ 请先在 部署配置.json 中填入你的 GitHub 用户名！');
    process.exit(1);
  }
}

// ---- 更新 deploy.ts (所有 TypeScript 源文件的 URL 统一入口) ----
const deployTsPath = path.join(__dirname, 'deploy.ts');
const deployTsContent = `/**
 * 部署 URL 配置
 *
 * 由 部署切换.mjs 自动维护，不要手动修改此文件。
 * 运行 \`node 部署切换.mjs development|production\` 切换模式。
 *
 * 当前模式: ${targetMode}
 */
export const BASE_URL = '${baseUrl}';\n`;

fs.writeFileSync(deployTsPath, deployTsContent, 'utf-8');
console.log(`  ✓ deploy.ts → BASE_URL = '${baseUrl}'`);

// ---- 更新 _bundle.json ----
// 使用双向匹配：无论当前是 dev 还是 prod URL，统一替换为目标 baseUrl
const bundlePath = path.join(__dirname, '_bundle.json');
const bundleFiles = [
  {
    path: bundlePath,
    replacements: [
      // first_mes: 角色创建界面
      {
        from: /https?:\/\/[^"'\s]+\/Cyberpunk2077\/界面\/角色创建\/index\.html/g,
        to: `${baseUrl}/${config.paths['界面/角色创建']}`,
      },
      // regex: 状态栏界面
      {
        from: /https?:\/\/[^"'\s]+\/Cyberpunk2077\/界面\/状态栏\/index\.html/g,
        to: `${baseUrl}/${config.paths['界面/状态栏']}`,
      },
      // script: MVU (兼容旧名称 变量结构)
      {
        from: /https?:\/\/[^"'\s]+\/Cyberpunk2077\/脚本\/(?:MVU|变量结构)\/index\.js/g,
        to: `${baseUrl}/${config.paths['脚本/MVU']}`,
      },
      // script: 出身选择器
      {
        from: /https?:\/\/[^"'\s]+\/Cyberpunk2077\/脚本\/出身选择器\/index\.js/g,
        to: `${baseUrl}/${config.paths['脚本/出身选择器']}`,
      },
      // script: 状态栏加载
      {
        from: /https?:\/\/[^"'\s]+\/Cyberpunk2077\/脚本\/状态栏加载\/index\.js(\?v=\d+)?/g,
        to: `${baseUrl}/${config.paths['脚本/状态栏加载']}`,
      },
    ],
  },
];

// ---- 执行替换 ----
let changedCount = 1; // deploy.ts (always updated)

for (const file of bundleFiles) {
  if (!fs.existsSync(file.path)) {
    console.warn(`⚠ 跳过不存在的文件: ${file.path}`);
    continue;
  }

  let content = fs.readFileSync(file.path, 'utf-8');
  let fileChanged = false;

  for (const { from, to } of file.replacements) {
    const newContent = content.replace(from, to);
    if (newContent !== content) {
      fileChanged = true;
      changedCount++;
      content = newContent;
      console.log(`  ✓ ${path.relative(__dirname, file.path)}: ${from.source.slice(0, 60)}... → ${to.slice(0, 60)}...`);
    }
  }

  if (fileChanged) {
    fs.writeFileSync(file.path, content, 'utf-8');
  }
}

// ---- 更新配置 mode ----
config.mode = targetMode;
fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf-8');

// ---- 结果 ----
console.log(`\n✅ 已切换到 ${targetMode} 模式 (${changedCount} 处替换)`);
console.log(`   baseUrl: ${baseUrl}`);

if (targetMode === 'production') {
  console.log('\n📋 发布前检查清单:');
  console.log('   1. git push 到 GitHub（确保 dist/ 目录已提交）');
  console.log('   2. 等待 jsdelivr CDN 刷新（约 12h，或手动 purge）');
  console.log('   3. 运行 gen_card.py 生成最终角色卡 PNG');
  console.log('   4. 在生产环境导入测试');
}
