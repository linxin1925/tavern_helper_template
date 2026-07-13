/**
 * 《赛博朋克 2077 · 夜之城漫游》角色卡变量结构
 *
 * 设计原则（对齐 .augment/rules/mvu角色卡.md 规则）：
 *  - 所有数值使用 z.coerce.number()
 *  - 所有约束使用 z.transform + _.clamp（而非 .min/.max）
 *  - 所有 z.object 与其字段均 .prefault
 *  - 固定键使用 z.record(z.enum([...]), ...)
 *  - 动态键（物品/技能等）使用 z.record(z.string(), ...)
 *  - 固定键对象禁用 z.passthrough / z.strict
 *  - 动态键对象（物品/任务/关系等）须显式标记为可扩展
 *  - 衍生字段以 `$` 前缀标识（如 $综合症等级）
 */

import {
  五大属性,
  十二技能,
  义体槽位,
  装备槽位,
  物品分类,
  稀有度,
  通缉等级,
  出身,
} from './constants';

// ============================================================
// 通用小工具
// ============================================================

/** 夹 0-100 的数值，用于百分比类字段 */
const 百分比 = z.coerce
  .number()
  .prefault(0)
  .transform(v => _.clamp(Math.round(v), 0, 100));

/** 夹 3-20 的数值，用于属性字段（《2077》原版范围） */
const 属性值 = z.coerce
  .number()
  .prefault(3)
  .transform(v => _.clamp(Math.round(v), 3, 20));

/** 夹 0-20 的数值，用于技能熟练度 */
const 技能值 = z.coerce
  .number()
  .prefault(0)
  .transform(v => _.clamp(Math.round(v), 0, 20));

// ============================================================ 
// 子 Schema
// ============================================================

/** 世界状态 */
const 世界 = z
  .object({
    当前时间: z.string().prefault('2077年9月14日 18:00'),
    当前地点: z.string().prefault('夜之城·瓦特森区'),
    天气: z.string().prefault('霓虹微雨'),
    近期事务: z.record(z.string().describe('事务名'), z.string().describe('事务描述')).prefault({}),
  })
  .prefault({});

/** 钱包 */
const 钱包 = z
  .object({
    欧元币: z.coerce.number().prefault(500).transform(v => Math.max(0, Math.round(v))),
    街头声望: z.coerce
      .number()
      .prefault(0)
      .transform(v => _.clamp(Math.round(v), 0, 50)),
    荣誉值: z.coerce
      .number()
      .prefault(0)
      .transform(v => _.clamp(Math.round(v), -100, 100)),
  })
  .prefault({});

/** 主角实时状态 */
const 主角状态 = z
  .object({
    生命值: 百分比.prefault(100),
    护甲值: 百分比.prefault(0),
    耐力值: 百分比.prefault(100),
    精神压力: 百分比.prefault(0),
    义体综合症倾向: 百分比.prefault(0),
    通缉等级: z.enum(通缉等级).prefault('无'),
    当前姿态: z.string().prefault('放松'),
    状态效果: z
      .record(z.string().describe('状态名'), z.string().describe('状态描述'))
      .prefault({}),
  })
  .prefault({})
  .transform(data => {
    // 衍生字段：综合症等级（面向前端显示）
    const $综合症等级 =
      data.义体综合症倾向 < 20
        ? '稳定'
        : data.义体综合症倾向 < 50
          ? '轻微不适'
          : data.义体综合症倾向 < 80
            ? '幻觉频发'
            : '濒临狂暴';
    const $狂暴警告 = data.义体综合症倾向 >= 80;
    return { ...data, $综合症等级, $狂暴警告 };
  });

/** 主角属性面板（5 大属性） */
const 主角属性 = z
  .record(z.enum(五大属性), 属性值)
  .prefault({
    肉体: 3,
    反应: 3,
    技术: 3,
    智力: 3,
    冷静: 3,
  });

/** 主角技能面板（12 项） */
const 主角技能 = z
  .record(z.enum(十二技能), 技能值)
  .prefault({
    近战: 0,
    枪械: 0,
    狙击: 0,
    霰弹枪: 0,
    工程学: 0,
    制造: 0,
    快速黑客: 0,
    入侵: 0,
    运动: 0,
    潜行: 0,
    冷血: 0,
    街头智慧: 0,
  });

/** 单件义体 */
const 义体条目 = z
  .object({
    名称: z.string().prefault('未知义体'),
    等级: z.enum(稀有度).prefault('普通'),
    描述: z.string().prefault(''),
    状态: z.string().prefault('正常'),
  })
  .prefault({});

/** 义体栏（9 个固定槽位） */
const 义体栏 = z.record(z.enum(义体槽位), 义体条目).prefault({
  操作系统: { 名称: '空槽', 等级: '普通', 描述: '未安装', 状态: '空置' },
  神经系统: { 名称: '空槽', 等级: '普通', 描述: '未安装', 状态: '空置' },
  骨骼: { 名称: '空槽', 等级: '普通', 描述: '未安装', 状态: '空置' },
  循环系统: { 名称: '空槽', 等级: '普通', 描述: '未安装', 状态: '空置' },
  免疫系统: { 名称: '空槽', 等级: '普通', 描述: '未安装', 状态: '空置' },
  皮下组织: { 名称: '空槽', 等级: '普通', 描述: '未安装', 状态: '空置' },
  手部: { 名称: '空槽', 等级: '普通', 描述: '未安装', 状态: '空置' },
  手臂: { 名称: '空槽', 等级: '普通', 描述: '未安装', 状态: '空置' },
  腿部: { 名称: '空槽', 等级: '普通', 描述: '未安装', 状态: '空置' },
});

/** 单件装备 */
const 装备条目 = z
  .object({
    名称: z.string().prefault('无'),
    稀有度: z.enum(稀有度).prefault('普通'),
    描述: z.string().prefault(''),
    状态: z.string().prefault('良好'),
  })
  .prefault({});

/** 装备栏（8 个固定槽位） */
const 装备栏 = z.record(z.enum(装备槽位), 装备条目).prefault({
  主武器: { 名称: '空手', 稀有度: '普通', 描述: '未装备', 状态: '空置' },
  副武器: { 名称: '空手', 稀有度: '普通', 描述: '未装备', 状态: '空置' },
  近战武器: { 名称: '空手', 稀有度: '普通', 描述: '未装备', 状态: '空置' },
  头部: { 名称: '无', 稀有度: '普通', 描述: '未装备', 状态: '空置' },
  身体: { 名称: '无', 稀有度: '普通', 描述: '未装备', 状态: '空置' },
  脚部: { 名称: '无', 稀有度: '普通', 描述: '未装备', 状态: '空置' },
  饰品一: { 名称: '无', 稀有度: '普通', 描述: '未装备', 状态: '空置' },
  饰品二: { 名称: '无', 稀有度: '普通', 描述: '未装备', 状态: '空置' },
});

/** 单件物品 */
const 物品条目 = z
  .object({
    分类: z.enum(物品分类).prefault('杂物'),
    稀有度: z.enum(稀有度).prefault('普通'),
    描述: z.string().prefault(''),
    数量: z.coerce.number().prefault(1).transform(v => Math.round(v)),
  })
  .prefault({});

/** 物品栏（动态键，数量 <= 0 自动移除） */
const 物品栏 = z
  .record(z.string().describe('物品名'), 物品条目)
  .prefault({})
  .transform(data => _.pickBy(data, ({ 数量 }) => 数量 > 0));

/** NPC 关系条目 */
const 关系条目 = z
  .object({
    阵营: z.string().prefault('中立'),
    关系值: z.coerce
      .number()
      .prefault(0)
      .transform(v => _.clamp(Math.round(v), -100, 100)),
    身份: z.string().prefault(''),
    描述: z.string().prefault(''),
  })
  .prefault({});

/** 关系网（动态键，NPC 名 -> 关系条目） */
const 关系网 = z.record(z.string().describe('NPC名'), 关系条目).prefault({});

/** 任务条目 */
const 任务条目 = z
  .object({
    类型: z.enum(['主线', '支线', '中间人委托', '流浪委托', '每日', '临时']).prefault('支线'),
    说明: z.string().prefault(''),
    目标: z.string().prefault(''),
    奖励: z.string().prefault(''),
    失败后果: z.string().prefault(''),
    状态: z.enum(['进行中', '已完成', '已失败', '已放弃']).prefault('进行中'),
    _time: z.coerce.number().prefault(() => Date.now()),
  })
  .prefault({});

/** 任务列表（动态键，任务名 -> 任务条目） */
const 任务列表 = z.record(z.string().describe('任务名'), 任务条目).prefault({});

/** 主角 */
const 主角 = z
  .object({
    姓名: z.string().prefault('V'),
    性别: z.string().prefault('未指定'),
    出身: z.string().prefault('街头之子'),
    背景简述: z.string().prefault(''),
    属性: 主角属性,
    技能: 主角技能,
    状态: 主角状态,
    义体栏: 义体栏,
    装备栏: 装备栏,
  })
  .prefault({});

/** 同伴状态 */
const 同伴状态 = z
  .object({
    生命值: 百分比.prefault(100),
    护甲值: 百分比.prefault(0),
    当前姿态: z.string().prefault('跟随'),
    状态效果: z
      .record(z.string().describe('状态名'), z.string().describe('状态描述'))
      .prefault({}),
  })
  .prefault({});

/** 单个同伴 */
const 同伴条目 = z
  .object({
    身份: z.string().prefault(''),
    阵营: z.string().prefault('中立'),
    描述: z.string().prefault(''),
    状态: 同伴状态,
    装备栏: 装备栏,
    义体栏: 义体栏,
  })
  .prefault({});

/** 同伴列表（动态键，同伴名 -> 同伴条目） */
const 同伴列表 = z.record(z.string().describe('同伴名'), 同伴条目).prefault({});

/** 单个房产 */
const 房产条目 = z
  .object({
    地址: z.string().prefault(''),
    描述: z.string().prefault(''),
    状态: z.string().prefault('良好'),
    价值: z.coerce.number().prefault(0).transform(v => Math.max(0, Math.round(v))),
  })
  .prefault({});

/** 房产列表（动态键，房产名 -> 房产条目） */
const 房产 = z.record(z.string().describe('房产名'), 房产条目).prefault({});

/** 单个载具 */
const 载具条目 = z
  .object({
    类型: z.string().prefault('轿车'),
    稀有度: z.enum(稀有度).prefault('普通'),
    描述: z.string().prefault(''),
    状态: z.string().prefault('良好'),
    价值: z.coerce.number().prefault(0).transform(v => Math.max(0, Math.round(v))),
  })
  .prefault({});

/** 载具列表（动态键，载具名 -> 载具条目） */
const 载具 = z.record(z.string().describe('载具名'), 载具条目).prefault({});

// ============================================================
// 顶层 Schema
// ============================================================

export const Schema = z
  .object({
    世界: 世界,
    主角: 主角,
    钱包: 钱包,
    物品栏: 物品栏,
    关系网: 关系网,
    任务列表: 任务列表,
    同伴列表: 同伴列表,
    房产: 房产,
    载具: 载具,
  })
  .prefault({});

export type Schema = z.output<typeof Schema>;
