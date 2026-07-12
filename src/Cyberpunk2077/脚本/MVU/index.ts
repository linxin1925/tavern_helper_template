/**
 * 赛博朋克 2077 · 夜之城漫游 — MVU 框架初始化
 *
 * 替代外部 MagVarUpdate CDN，使用酒馆内置 MVU 框架：
 *  1. 注册 Zod schema（registerVariableSchema）
 *  2. 等待 Mvu 就绪
 */

import 'https://testingcf.jsdelivr.net/gh/MagicalAstrogy/MagVarUpdate/artifact/bundle.js';
import { registerMvuSchema } from 'https://testingcf.jsdelivr.net/gh/StageDog/tavern_resource/dist/util/mvu_zod.js';
import { Schema } from '../../schema';

$(() => {
  registerMvuSchema(Schema);
  console.info('[Cyberpunk2077] Schema registered via registerMvuSchema');
});
