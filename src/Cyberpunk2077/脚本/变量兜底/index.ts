/**
 * 变量兜底脚本
 *
 * 在 MVU 解析完 AI 输出后，对变量做最终一致性约束：
 *
 *  1. 修复 AI 在中文字段名里加的 '-'（如"络-络" -> "络络"）
 *  2. 强制保证义体栏 9 槽位、装备栏 8 槽位、属性 5 项、技能 12 项均存在
 *  3. 数值字段夹回合法范围（生命值/护甲/耐力/精神压力/义体综合症倾向 0-100；属性 3-20；技能 0-20；街头声望 0-50；荣誉值 -100~100；欧元币 >= 0）
 *  4. 物品栏自动剔除数量 <= 0 的条目
 *  5. 通缉等级 / 出身 / 装备稀有度 等枚举字段做兜底（非法值改为合法值）
 *
 * 配合 schema.ts 的 transform/_.clamp 形成多层保险。
 */

import {
  五大属性,
  十二技能,
  义体槽位,
  装备槽位,
  稀有度 as 稀有度合法,
  通缉等级 as 通缉等级合法,
  任务类型 as 任务类型合法,
} from '../../constants';

const 默认空义体 = { 名称: '空槽', 等级: '普通', 描述: '未安装', 状态: '空置' };
const 默认空武器 = { 名称: '空手', 稀有度: '普通', 描述: '未装备', 状态: '空置' };
const 默认空防具 = { 名称: '无', 稀有度: '普通', 描述: '未装备', 状态: '空置' };

/** 将 path 处的数值夹到 [min, max]，若不是数字则用 fallback */
function 夹数值(variables: Mvu.MvuData, path: string, min: number, max: number, fallback: number): void {
  const v = _.get(variables, path);
  if (typeof v !== 'number' || Number.isNaN(v)) {
    _.set(variables, path, fallback);
  } else {
    _.set(variables, path, _.clamp(Math.round(v), min, max));
  }
}

/**
 * AI 写 JSONPatch 时常把中文间隔号 `·` 误识别为路径分隔符 `/`，
 * 然后做 RFC 6901 转义为 `~1`，导致同一对象出现"双胞胎"键。
 * 此函数：
 *   1. 把所有键名里的 `~1` / `~0` / `/` 还原成 `·`
 *   2. 如果还原后出现重名，用 mergeFn 合并两份数据
 */
function 还原并合并键名<T>(
  obj: Record<string, T>,
  mergeFn: (旧: T, 新: T) => T,
): { 合并后: Record<string, T>; 重命名记录: Array<[string, string]> } {
  const 还原名 = (name: string): string =>
    name.replace(/~1/g, '·').replace(/~0/g, '~').replace(/\//g, '·');
  const 合并后: Record<string, T> = {};
  const 重命名记录: Array<[string, string]> = [];
  for (const [name, data] of Object.entries(obj)) {
    const 新名 = 还原名(name);
    if (新名 !== name) 重命名记录.push([name, 新名]);
    if (合并后[新名]) {
      合并后[新名] = mergeFn(合并后[新名], data);
    } else {
      合并后[新名] = data;
    }
  }
  return { 合并后, 重命名记录 };
}

// ============================================================
// 1. 修复中文字段名里的 '-'
// ============================================================
$(async () => {
  await waitGlobalInitialized('Mvu');

  eventOn(Mvu.events.COMMAND_PARSED, (_variables, commands) => {
    commands.forEach(command => {
      // 只修 path 字段（args[0]）
      const path = command.args[0];
      if (typeof path !== 'string') return;
      let fixed = path;
      // 1.1 中文之间插入的 '-' 一律去掉
      if (/[\u4e00-\u9fa5]-[\u4e00-\u9fa5]/.test(fixed)) {
        fixed = fixed.replace(/([\u4e00-\u9fa5])-([\u4e00-\u9fa5])/g, '$1$2');
      }
      // 1.2 RFC 6901 误转义还原：AI 把中文间隔号 `·` 当成 `/` 然后转义成 `~1`
      //     例：/关系网/德克斯特~1德肖恩 → /关系网/德克斯特·德肖恩
      //     仅对"中文之间的 ~1"做还原，避免误伤合法的 ~1（虽然这种情况几乎不存在）
      if (/[\u4e00-\u9fa5]~1[\u4e00-\u9fa5]/.test(fixed)) {
        fixed = fixed.replace(/([\u4e00-\u9fa5])~1([\u4e00-\u9fa5])/g, '$1·$2');
      }
      if (fixed !== path) {
        console.info(`[变量兜底] patch path 修复: ${path} → ${fixed}`);
        command.args[0] = fixed;
      }
    });

    // ---- 拦截 record 对象的 insert/remove ----
    // MVU 框架对 z.record() 类型拒绝 insert/remove 操作
    // 在此手动应用并移除 command，绕过框架校验
    const recordPatterns = [
      /^\/世界\/近期事务\/[^/]+$/,
      /^\/主角\/状态\/状态效果\/[^/]+$/,
      /^\/物品栏\/[^/]+$/,
      /^\/任务列表\/[^/]+$/,
      /^\/关系网\/[^/]+$/,
      /^\/同伴列表\/[^/]+$/,
    ];
    for (let i = commands.length - 1; i >= 0; i--) {
      const cmd = commands[i];
      const path = cmd.args?.[0];
      if (typeof path !== 'string') continue;
      if (!recordPatterns.some(p => p.test(path))) continue;

      const stat = _.get(variables, 'stat_data');
      if (!stat) continue;
      const lodashPath = path.slice(1); // remove leading '/'

      const isInsert = cmd.args.length >= 2 && _.get(stat, lodashPath) === undefined;
      const isRemove = cmd.args.length === 1 && _.get(stat, lodashPath) !== undefined;

      if (isInsert) {
        _.set(stat, lodashPath, cmd.args[1]);
        commands.splice(i, 1);
        console.info(`[变量兜底] record insert（绕过框架）: ${path}`);
      } else if (isRemove) {
        _.unset(stat, lodashPath);
        commands.splice(i, 1);
        console.info(`[变量兜底] record remove（绕过框架）: ${path}`);
      }
    }
  });

  // ============================================================
  // 2-5. 主兜底逻辑
  // ============================================================
  eventOn(Mvu.events.VARIABLE_UPDATE_ENDED, (variables) => {
    const stat = _.get(variables, 'stat_data');
    if (!stat) return;

    // 获取上一个 assistant 楼层的变量作为"旧值"参考
    // 不能用 latest_id - 1（可能是 user 楼层，stat_data 已被覆写）
    // 需要往回找最近的、有 stat_data 且属性值不同于 schema 默认值的楼层
    const latest_id = getLastMessageId();
    let prev_stat: Record<string, any> | null = null;
    const chat = getChatMessages(`0-${latest_id}`);
    // 倒序查找：跳过当前楼，找到最近一个有完整 stat_data 的 assistant 楼
    for (let i = chat.length - 2; i >= 0; i--) {
      if (chat[i].role === 'assistant') {
        const m = Mvu.getMvuData({ type: 'message', message_id: chat[i].message_id });
        if (m?.stat_data?.主角?.属性) {
          prev_stat = m.stat_data;
          break;
        }
      }
    }
    // 如果没找到 assistant 楼，用楼 0（第一条消息）
    if (!prev_stat && latest_id > 0) {
      const m0 = Mvu.getMvuData({ type: 'message', message_id: 0 });
      prev_stat = m0?.stat_data ?? null;
    }

    // 2.1 属性兜底（5 项必存在 + 3-20 范围 + 单次变动 ±1）
    五大属性.forEach(key => {
      夹数值(variables, `stat_data.主角.属性.${key}`, 3, 20, 3);
      // 变动幅度限制：与上一楼对比，单次最多 ±1
      const old_val = _.get(prev_stat, `主角.属性.${key}`);
      const new_val = _.get(variables, `stat_data.主角.属性.${key}`);
      if (typeof old_val === 'number' && typeof new_val === 'number') {
        _.set(variables, `stat_data.主角.属性.${key}`, _.clamp(new_val, old_val - 1, old_val + 1));
      }
    });

    // 2.2 技能兜底（12 项必存在 + 0-20 范围 + 单次变动 ±2）
    十二技能.forEach(key => {
      夹数值(variables, `stat_data.主角.技能.${key}`, 0, 20, 0);
      // 变动幅度限制：与上一楼对比，单次最多 ±2
      const old_val = _.get(prev_stat, `主角.技能.${key}`);
      const new_val = _.get(variables, `stat_data.主角.技能.${key}`);
      if (typeof old_val === 'number' && typeof new_val === 'number') {
        _.set(variables, `stat_data.主角.技能.${key}`, _.clamp(new_val, old_val - 2, old_val + 2));
      }
    });

    // 2.3 状态条兜底
    夹数值(variables, 'stat_data.主角.状态.生命值', 0, 100, 100);
    夹数值(variables, 'stat_data.主角.状态.护甲值', 0, 100, 0);
    夹数值(variables, 'stat_data.主角.状态.耐力值', 0, 100, 100);
    夹数值(variables, 'stat_data.主角.状态.精神压力', 0, 100, 0);
    夹数值(variables, 'stat_data.主角.状态.义体综合症倾向', 0, 100, 0);

    // 2.4 通缉等级枚举校验
    const 通缉 = _.get(variables, 'stat_data.主角.状态.通缉等级');
    if (!通缉等级合法.includes(通缉)) {
      _.set(variables, 'stat_data.主角.状态.通缉等级', '无');
    }

    // 2.5 状态效果必须是对象
    if (!_.isPlainObject(_.get(variables, 'stat_data.主角.状态.状态效果'))) {
      _.set(variables, 'stat_data.主角.状态.状态效果', {});
    }

    // 2.6 义体栏 9 槽位补全
    义体槽位.forEach(slot => {
      const path = `stat_data.主角.义体栏.${slot}`;
      const cur = _.get(variables, path);
      if (!_.isPlainObject(cur)) {
        _.set(variables, path, { ...默认空义体 });
      } else {
        // 稀有度兜底
        if (!稀有度合法.includes(cur.等级)) cur.等级 = '普通';
      }
    });

    // 2.7 装备栏 8 槽位补全（武器位用空手默认，防具位用无默认）
    const 武器位集合 = new Set(['主武器', '副武器', '近战武器']);
    装备槽位.forEach(slot => {
      const path = `stat_data.主角.装备栏.${slot}`;
      const cur = _.get(variables, path);
      const 默认值 = 武器位集合.has(slot) ? 默认空武器 : 默认空防具;
      if (!_.isPlainObject(cur)) {
        _.set(variables, path, { ...默认值 });
      } else {
        if (!稀有度合法.includes(cur.稀有度)) cur.稀有度 = '普通';
      }
    });

    // 3. 钱包兜底
    const 欧元币 = _.get(variables, 'stat_data.钱包.欧元币');
    if (typeof 欧元币 !== 'number' || Number.isNaN(欧元币)) {
      _.set(variables, 'stat_data.钱包.欧元币', 0);
    } else {
      _.set(variables, 'stat_data.钱包.欧元币', Math.max(0, Math.round(欧元币)));
    }
    夹数值(variables, 'stat_data.钱包.街头声望', 0, 50, 0);
    夹数值(variables, 'stat_data.钱包.荣誉值', -100, 100, 0);

    // 3.1 街头声望变动幅度限制：单次最多 ±3
    const old_声望 = _.get(prev_stat, '钱包.街头声望');
    const new_声望 = _.get(variables, 'stat_data.钱包.街头声望');
    if (typeof old_声望 === 'number' && typeof new_声望 === 'number') {
      _.set(variables, 'stat_data.钱包.街头声望', _.clamp(new_声望, old_声望 - 3, old_声望 + 3));
    }

    // 4. 物品栏：剔除数量 <= 0 的条目
    const 物品栏 = _.get(variables, 'stat_data.物品栏');
    if (_.isPlainObject(物品栏)) {
      _.set(variables, 'stat_data.物品栏', _.pickBy(物品栏, item => _.get(item, '数量', 0) > 0));
    }

    // 5. 关系网：关系值范围 + RFC 6901 转义还原 + 同名 NPC 合并
    const 关系网 = _.get(variables, 'stat_data.关系网');
    if (_.isPlainObject(关系网)) {
      // 5.1 关系值范围
      _.forEach(关系网, (npc, name) => {
        if (!_.isPlainObject(npc)) return;
        const v = npc.关系值;
        if (typeof v !== 'number' || Number.isNaN(v)) {
          npc.关系值 = 0;
        } else {
          npc.关系值 = _.clamp(Math.round(v), -100, 100);
        }
        _.set(variables, `stat_data.关系网.${name}`, npc);
      });

      // 5.2 RFC 6901 转义还原 + 同名合并
      // AI 写 patch 时常把中文间隔号 `·` 误识别为 `/` 并做 RFC 6901 转义为 `~1`
      // 例如 "德克斯特·德肖恩" 被 AI 写成 "德克斯特~1德肖恩"，导致同一 NPC 出现两条
      const 还原结果 = 还原并合并键名(关系网, (旧, 新) => ({
        阵营: 新.阵营 || 旧.阵营 || '中立',
        关系值: 新.关系值 ?? 旧.关系值 ?? 0,
        身份: 新.身份 || 旧.身份 || '',
        描述: 新.描述 || 旧.描述 || '',
        ..._.omit(新, ['阵营', '关系值', '身份', '描述']),
      }));
      if (还原结果.重命名记录.length > 0) {
        _.set(variables, 'stat_data.关系网', 还原结果.合并后);
        console.info('[变量兜底] 关系网名称还原（RFC 6901 转义修正）', 还原结果.重命名记录);
      }
    }

    // 5.3 物品栏：同样应用 RFC 6901 转义还原 + 同名合并
    const 物品栏RFC = _.get(variables, 'stat_data.物品栏');
    if (_.isPlainObject(物品栏RFC)) {
      const 还原结果 = 还原并合并键名(物品栏RFC, (旧, 新) => ({
        ...旧,
        ...新,
        // 数量取较大值（AI 可能在错的 key 上加过若干）
        数量: Math.max(_.toInteger(旧?.数量), _.toInteger(新?.数量)),
      }));
      if (还原结果.重命名记录.length > 0) {
        _.set(variables, 'stat_data.物品栏', 还原结果.合并后);
        console.info('[变量兜底] 物品栏名称还原（RFC 6901 转义修正）', 还原结果.重命名记录);
      }
    }

    // 5.4 同伴列表：同样应用 RFC 6901 转义还原 + 同名合并
    const 同伴列表RFC = _.get(variables, 'stat_data.同伴列表');
    if (_.isPlainObject(同伴列表RFC)) {
      const 还原结果 = 还原并合并键名(同伴列表RFC, (旧, 新) => ({ ...旧, ...新 }));
      if (还原结果.重命名记录.length > 0) {
        _.set(variables, 'stat_data.同伴列表', 还原结果.合并后);
        console.info('[变量兜底] 同伴列表名称还原（RFC 6901 转义修正）', 还原结果.重命名记录);
      }
    }

    // 6. 任务列表清理：剔除无效/占位任务条目
    //    应对 AI 把叙事编号（MQ / SQ / MQ.Ⅰ 等）当任务名 insert 进来导致状态栏出现空卡片的问题
    const 任务列表 = _.get(variables, 'stat_data.任务列表');
    if (_.isPlainObject(任务列表)) {
      const 叙事编号正则 = /^[A-Z]{1,4}([.·_-][\dA-ZⅠ-Ⅻ]+)*$/;
      const cleaned = _.pickBy(任务列表, (data, name) => {
        // 6.1 任务名必须非空
        if (!name || !name.trim()) return false;
        // 6.2 value 必须是对象
        if (!_.isPlainObject(data)) return false;
        const 说明 = String(data.说明 || '').trim();
        const 目标 = String(data.目标 || '').trim();
        const 奖励 = String(data.奖励 || '').trim();
        // 6.3 三个核心字段全空 → 占位垃圾，丢弃
        if (!说明 && !目标 && !奖励) return false;
        // 6.4 任务名是叙事编号，且没有任何实质内容 → 丢弃
        if (叙事编号正则.test(name.trim()) && !说明 && !目标) return false;
        // 6.5 任务类型合法化（非法值改为"支线"）
        if (!任务类型合法.includes(data.类型)) data.类型 = '支线';
        return true;
      });
      // 只在有变化时才写回，避免无意义的反应式触发
      if (_.size(cleaned) !== _.size(任务列表)) {
        _.set(variables, 'stat_data.任务列表', cleaned);
        const 被剔除 = _.difference(_.keys(任务列表), _.keys(cleaned));
        console.info('[变量兜底] 任务列表清理：剔除无效条目', 被剔除);
      }
    }

    // 7. 任务状态推断：根据正文叙事修正 AI 漏写/写反的任务状态
    //    A. 强信号：<progress>.事件 里出现 "完成主线_XXX" / "完成支线_XXX" / "完成委托_XXX"
    //       → 对应任务必须为"已完成"（即使 AI 写的是"进行中"也强制改）
    //    B. 强信号反向：被标"已完成"的任务，如果当前楼<progress>.主线任务进度 里还在描述它的目标
    //       且没有对应的"完成主线_XXX"声明 → 修回"进行中"（应对 AI 把状态写反的情况）
    //    C. 弱信号：进行中且最近 3 楼叙事完全未提到 → 推断为已完成（兜底，仅多主线时触发）
    try {
      const 任务列表After = _.get(variables, 'stat_data.任务列表');
      if (_.isPlainObject(任务列表After)) {
        const latest_id_7 = getLastMessageId();
        const chat_7 = getChatMessages(`0-${latest_id_7}`);

        // 找最新楼 assistant 的 progress 段
        let latestProgress = '';
        let latestCE = '';
        for (let i = chat_7.length - 1; i >= 0; i--) {
          if (chat_7[i].role !== 'assistant') continue;
          const text = chat_7[i].message || '';
          latestProgress = text.match(/<progress>([\s\S]*?)<\/progress>/)?.[1] || '';
          latestCE = text.match(/<current_event>([\s\S]*?)<\/current_event>/)?.[1] || '';
          break;
        }
        const 事件行 = latestProgress.match(/事件[:：]\s*([^\n]+)/)?.[1] || '';
        const 主线进度行 = latestProgress.match(/主线任务进度[:：]\s*([^\n]+)/)?.[1] || '';
        const 当前主线行 = latestCE.match(/当前主线任务[:：]\s*([^\n]+)/)?.[1] || '';

        // ========== 规则 A：强完成信号 ==========
        // 匹配 "完成主线_xxx" / "完成支线_xxx" / "完成委托_xxx" / "完成任务_xxx"
        // 注意：只接受这种明确的"完成 + 类型 + 任务名"句式，避免误判"完成度/未完成"等修饰词
        const 完成声明 = new Set<string>();
        const completeRe = /完成(?:主线|支线|委托|任务)[_\s·:：]*([^\s,，、。；;]+)/g;
        let mm;
        while ((mm = completeRe.exec(事件行)) !== null) {
          // 还要去掉末尾的"_用时X分钟" / "_xxx" 等附加描述
          const raw = mm[1].trim();
          // 只取首个 _ 之前的内容（应对"_与德肖恩会面_用时5分钟"）
          const claim = raw.split(/[_\s]/)[0] || raw;
          完成声明.add(claim);
          完成声明.add(raw); // 同时保留完整版
        }
        // 用任务名关键词匹配完成声明（用规则 B 的关键词提取，避免标点/动词差异）
        const _标点正则A = /[『』""''【】《》（）()\[\]\s·_\-:：。，、；;,.！？!?]/g;
        const _动词前缀A = /^(?:取回|偷取|找回|找出|调查|见面|会面|前往|追查|护送|清剿|猎杀|刺杀|营救|保护|获取|收集|破解|入侵|渗透|消灭|击败|完成|开始)/;
        const _提取关键词A = (s: string): string[] => {
          const cleaned = s.replace(_标点正则A, '').replace(_动词前缀A, '');
          return cleaned.match(/[\u4e00-\u9fa5]{2,}/g) || [];
        };
        for (const [name, data] of Object.entries(任务列表After) as [string, any][]) {
          if (data.状态 !== '进行中') continue;
          const nameKeys = _提取关键词A(name);
          let matchedClaim: string | null = null;
          for (const 声明 of 完成声明) {
            const claimClean = 声明.replace(_标点正则A, '');
            // 关键词命中 OR 全名子串命中
            if (nameKeys.some(k => claimClean.includes(k)) || 声明.includes(name) || name.includes(声明)) {
              matchedClaim = 声明; break;
            }
          }
          if (matchedClaim) {
            _.set(variables, `stat_data.任务列表.${name}.状态`, '已完成');
            console.info(`[变量兜底] 任务状态修正：${name} 进行中 → 已完成（progress.事件 含"${matchedClaim}"完成声明）`);
          }
        }

        // ========== 规则 B：强反向信号 ==========
        // 任务被标"已完成"，但仍然出现在 <current_event>.当前主线任务 或 <progress>.主线任务进度 里
        // 且没有对应的完成声明 → 修回"进行中"
        // 任务名匹配策略：剥离标点和常见动词后取最长中文片段做关键词，到目标文本里查
        const 标点正则 = /[『』""''【】《》（）()\[\]\s·_\-:：。，、；;,.！？!?]/g;
        const 常见动词前缀 = /^(?:取回|偷取|找回|找出|调查|见面|会面|前往|追查|护送|清剿|猎杀|刺杀|营救|保护|获取|收集|破解|入侵|渗透|消灭|击败|完成|开始)/;
        const 提取关键词 = (s: string): string[] => {
          const cleaned = s.replace(标点正则, '').replace(常见动词前缀, '');
          // 提取所有连续中文片段（≥2 字）
          const matches = cleaned.match(/[\u4e00-\u9fa5]{2,}/g) || [];
          return matches;
        };
        const 文本含关键词 = (text: string, keywords: string[]): boolean => {
          const cleaned = text.replace(标点正则, '');
          return keywords.some(k => cleaned.includes(k));
        };
        for (const [name, data] of Object.entries(任务列表After) as [string, any][]) {
          if (data.状态 !== '已完成') continue;
          const keywords = 提取关键词(name);
          if (keywords.length === 0) continue;
          const inCurrent = 文本含关键词(当前主线行, keywords);
          const inProgress = 文本含关键词(主线进度行, keywords);
          // 不在当前主线、不在主线进度里 → 跳过（保持已完成）
          if (!inCurrent && !inProgress) continue;
          // 已经有明确完成声明 → 跳过（AI 这一楼真的把它完成了）
          let hasCompleteClaim = false;
          for (const 声明 of 完成声明) {
            if (文本含关键词(声明, keywords) || keywords.some(k => 声明.includes(k))) {
              hasCompleteClaim = true; break;
            }
          }
          if (hasCompleteClaim) continue;
          // 否则视为状态写反 → 修回进行中
          _.set(variables, `stat_data.任务列表.${name}.状态`, '进行中');
          console.info(`[变量兜底] 任务状态修正：${name} 已完成 → 进行中（关键词${JSON.stringify(keywords)}出现在主线进度，无完成声明）`);
        }

        // ========== 规则 C：弱信号兜底（仅当多于 1 条进行中主线时触发） ==========
        const 进行中主线After = _.pickBy(任务列表After, (data: any) =>
          data?.状态 === '进行中' && data?.类型 === '主线'
        );
        if (_.size(进行中主线After) > 1) {
          const 叙事提及 = new Set<string>();
          let assistantCount = 0;
          for (let i = chat_7.length - 1; i >= 0 && assistantCount < 3; i--) {
            if (chat_7[i].role !== 'assistant') continue;
            assistantCount++;
            const text = chat_7[i].message || '';
            const ce = text.match(/<current_event>([\s\S]*?)<\/current_event>/);
            const pg = text.match(/<progress>([\s\S]*?)<\/progress>/);
            const blob = (ce?.[1] || '') + '\n' + (pg?.[1] || '');
            for (const name of _.keys(任务列表After)) {
              if (blob.includes(name)) 叙事提及.add(name);
            }
          }
          for (const [name] of Object.entries(进行中主线After)) {
            if (当前主线行.includes(name)) continue;
            if (!叙事提及.has(name)) {
              _.set(variables, `stat_data.任务列表.${name}.状态`, '已完成');
              console.info(`[变量兜底] 任务完成推断：${name} 进行中 → 已完成（最近3楼叙事未提及）`);
            }
          }
        }

        // ========== 规则 D：终态任务清理（对齐创世回廊"完成即移除"设计） ==========
        // 状态为 已完成 / 已失败 / 已放弃 的任务直接从 stat_data 移除
        //   - 避免发送给 AI 的 prompt 被历史任务污染
        //   - 节省 token 预算
        //   - 玩家想看完成历史可从 progress.事件 / 聊天记录里查
        const 终态 = new Set(['已完成', '已失败', '已放弃']);
        const 任务列表Final = _.get(variables, 'stat_data.任务列表');
        if (_.isPlainObject(任务列表Final)) {
          const 移除列表: string[] = [];
          for (const [name, data] of Object.entries(任务列表Final) as [string, any][]) {
            if (终态.has(data?.状态)) 移除列表.push(name);
          }
          if (移除列表.length > 0) {
            for (const name of 移除列表) {
              _.unset(variables, `stat_data.任务列表.${name}`);
            }
            console.info(`[变量兜底] 终态任务移除（已完成/已失败/已放弃）`, 移除列表);
          }
        }
      }
    } catch (e) {
      console.warn('[变量兜底] 任务状态推断异常', e);
    }
  });

  console.info('[变量兜底] 已加载');
});
