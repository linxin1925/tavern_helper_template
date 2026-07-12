/**
 * 赛博朋克 2077 · 夜之城漫游 — MVU 框架初始化
 *
 * 替代外部 MagVarUpdate CDN，使用酒馆内置 MVU 框架：
 *  1. 注册 Zod schema（registerVariableSchema）
 *  2. 等待 Mvu 就绪
 */

import { Schema } from '../../schema';

$(async () => {
  await waitGlobalInitialized('Mvu');
  registerVariableSchema(Schema, { type: 'message' });
  console.info('[Cyberpunk2077 MVU] Schema registered');
});
