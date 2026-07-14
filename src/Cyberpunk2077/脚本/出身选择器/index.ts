/**
 * 出身选择器
 *
 * 监听玩家发送第一条回复（楼 1），识别选择的出身关键词与战斗风格，
 * 从 initvar.yaml 的 _anchors 里提取对应存档/技能包，覆写第 0 楼的 MVU 变量。
 *
 * 通过 stat_data.$flag.出身已选定 防重入。
 *
 * 数据流：
 *   出身 anchor → 装备/义体/物品/关系/钱包/任务/属性默认值
 *   战斗风格 anchor → 技能加点（覆盖出身 anchor 自带的 *基础技能）
 */
import yaml from 'yaml';
import initvar_yaml_text from '../../世界书/变量/initvar.yaml?raw';

// ============================================================
// 出身关键词识别表
// 按优先级排序：长串关键词在前，避免"军用科技职员"匹配到"职员"
// ============================================================
const 出身识别表: Array<{ 关键词: RegExp; anchor: string; 显示名: string }> = [
  { 关键词: /军用科技/, anchor: '存档_军用科技职员', 显示名: '军用科技职员' },
  { 关键词: /新美国|新美利坚|联邦特工/, anchor: '存档_新美国特工', 显示名: '新美国特工' },
  { 关键词: /NCPD|警员|警察/i, anchor: '存档_NCPD警员', 显示名: 'NCPD警员' },
  { 关键词: /荒坂.*职员|荒坂塔/, anchor: '存档_荒坂职员', 显示名: '荒坂职员' },
  { 关键词: /康陶/, anchor: '存档_康陶职员', 显示名: '康陶职员' },
  { 关键词: /政府|市议会|档案处/, anchor: '存档_政府职员', 显示名: '政府职员' },
  { 关键词: /网络潜客|网络黑客|网客/, anchor: '存档_网络潜客', 显示名: '网络潜客' },
  { 关键词: /中间人|固定器|fixer/i, anchor: '存档_中间人', 显示名: '中间人' },
  { 关键词: /雇佣兵/, anchor: '存档_雇佣兵', 显示名: '雇佣兵' },
  { 关键词: /街头之子|瓦伦提诺|海伍德地盘/, anchor: '存档_街头之子', 显示名: '街头之子' },
  { 关键词: /流浪者|巴丹山|鹰之巢|部落/, anchor: '存档_流浪者', 显示名: '流浪者' },
  { 关键词: /公司人|前荒坂员工|被荒坂炒/, anchor: '存档_公司人', 显示名: '公司人' },
];

// 自定义出身（兜底）
const 自定义识别 = /自定义|其他/;

// ============================================================
// 战斗风格识别表（与 initvar.yaml 中 风格_xxx anchor 一一对应）
// 角色创建界面提交时会在玩家消息中明确写出"战斗风格：xxx"
// ============================================================
const 战斗风格识别表: Array<{ 关键词: RegExp; anchor: string; 显示名: string }> = [
  { 关键词: /猛攻型|Solo|solo/, anchor: '风格_猛攻型', 显示名: '猛攻型' },
  { 关键词: /狙击手|Sniper|sniper/, anchor: '风格_狙击手', 显示名: '狙击手' },
  { 关键词: /突击爆破|Heavy|heavy/, anchor: '风格_突击爆破', 显示名: '突击爆破' },
  { 关键词: /网络潜客|Netrunner|netrunner/, anchor: '风格_网络潜客', 显示名: '网络潜客' },
  { 关键词: /技师|Techie|techie/, anchor: '风格_技师', 显示名: '技师' },
  { 关键词: /影武者|Stealth|stealth/, anchor: '风格_影武者', 显示名: '影武者' },
  { 关键词: /江湖人|Streetwise|streetwise/, anchor: '风格_江湖人', 显示名: '江湖人' },
  { 关键词: /多面手|Generalist|generalist/, anchor: '风格_多面手', 显示名: '多面手' },
];

// ============================================================
// 开场叙事表（硬编码，避免 yaml.parse merge 副作用）
// ============================================================
const 开场叙事表: Record<string, string> = {
  '街头之子': '2077年9月14日，下午五点半，海伍德区。\n\n日落把维斯塔区的低矮公寓楼染成金橙色。楼下摊贩的烤肉烟飘进走廊，对街的小孩用西班牙语唱着一首你从小就会的童谣。这里的每面墙都画着瓜达卢佩圣母——她的眼睛看着所有人，包括那些不该被看见的人。\n\n你的通讯器在裤兜里震了一下。海伍德的黄昏从来不缺消息：有人找活干，有人找人干活，有人欠了钱，有人被人欠。你在这片街区长大的时间比你能记住的还要长。你知道每条巷子的尽头通向哪里。而今天——你觉得该去某个新的方向看看。',
  '流浪者': '2077年9月14日，黄昏，恶地边缘。\n\n太阳沉到地平线以下，南加州的荒漠从金黄褪成铁灰。你的卡车引擎还热着，车斗里装着全部家当——工具箱、太阳能面板、一张部落的全家福。夜之城的天际线在前方亮起来，像地平线上裂开的一道霓虹伤口。\n\n你从驾驶室望出去。这座城里没有部落的篝火、没有族长每天早上分配任务的广播、没有你觉得理所当然的一切。但引擎还能跑两百公里，油箱是满的。够你决定——是进城，还是掉头。',
  '公司人': '2077年9月14日，早上七点，市中心某栋高层公寓。\n\n闹钟响了。不是公司的——你的工牌昨天就注销了。窗外公司广场的环形建筑群被晨光切成锐利的几何形，玻璃幕墙反射着永远不会熄灭的霓虹广告。十五年。入职培训那天发的咖啡杯还在桌上，杯底的裂痕是第三年摔的——那次你加班到凌晨修一个安保漏洞，荒坂的股价第二天涨了三个点。\n\n今天没人等你的进度报告。没人发会议邀请。你穿着睡衣站在窗前，第一次看清这座城市的天际线——没有公司玻璃挡着的那种。',
  'NCPD警员': '2077年9月14日，傍晚六点，夜之城某条街道。\n\n巡逻车的引擎盖还热着，咖啡杯架上的咖啡已经凉了。电台里调度员的声音机械地重复：瓦特森区无异常，海伍德区待命，圣多明戈——算了，圣多明戈永远是"待命"。NCPD的预算刚被市议会再砍一刀，你防弹背心里的陶瓷板已经过了标定日期两年。\n\n街角的全息广告在雨中闪烁。一个孩子从你身边跑过去，手里攥着一把不知道从哪捡来的弹壳。这座城市不需要更多警察。但它需要知道——今晚谁会扣上防弹衣，走上街头。',
  '荒坂职员': '2077年9月14日，中午十二点，荒坂塔第47层。\n\n全息投影屏幕上循环播放着下季度的安保预算。每一个数字都大得可以养活一整个贫民区。窗外的玻璃幕墙把会议室染成一种病态的紫色——那是荒坂企业色的精确色号。\n\n你的工牌还挂在脖子上。入职八年零三个月。午餐时间到了——所有人涌向第30层的员工食堂。但你今天不想吃那碗味噌拉面。你想知道如果把工牌摘下来放在桌上走出去——外面的空气是什么味道。',
  '康陶职员': '2077年9月14日，下午三点，康陶夜之城分部研发层。\n\n实验室的消毒灯管发出持续的嗡嗡声。你面前的全息屏幕上滚动着四十二行代码——有人让你检查安全性。你的眼睛停在几行红色的日志输出上。你往上追溯，发现一串不该存在的权限调用。像有人在这堆代码里放了一串钥匙，每个都不应该能打开对应的锁。\n\n你把异常标红，附上一份安全评估。十分钟后回复来了：继续维护。不要深究。你把扫描报告存进加密硬盘。窗外的霓虹招牌亮起来了——康陶的蓝色标志在对面的玻璃幕墙上闪烁。今天下班，你第一次没有跟同事说再见。',
  '军用科技职员': '2077年9月14日，下午四点，军用科技夜之城园区。\n\n你的工位在武器测试场北侧。隔着两道防爆玻璃，今天的演示是一款智能弹药——子弹发射后可以在空中改变弹道，追踪十二个目标，命中率比上一代高了四个百分点。市场部给它的标语是"让每一发都值得"。\n\n没人提一发子弹的成本够养活圣多明戈的一个家庭整整一周。你摘下安全眼镜。测试场里的硝烟还没散，玻璃上留着冲击波的微裂纹。你在这道玻璃后面坐了五年。今天你想知道——如果走到玻璃的另一边，看到的是什么。',
  '政府职员': '2077年9月14日，下午两点半，市政档案处地下室。\n\n这座地下堡垒的荧光灯管已经闪烁了十二年——跟你在这里的工龄完全一致。你管档案，档案管这座城市：结婚登记、出生证明、公司注册、NCPD的每一次拘留记录。每个章都有编号，每份文件都有归档日期。\n\n今天新入库的卷宗里夹着一张拆迁通知——海伍德整栋公寓楼，回收改建，荒坂数据中心。公章是市规划局的，归档日期是下周二。但你查了日程——规划局下周二全体外出团建，根本没人能签字。有人在他们不知情的情况下替他们盖了章。你把原件扫描进硬盘。外面有人在按铃——下一个来办事的人是来领结婚许可证的。他还不知道自己那栋楼已经被卖掉了。',
  '新美国特工': '2077年9月14日，凌晨五点半，夜之城某处安全屋。\n\n加密频道在天亮前激活。消息只有三行。Myers总统专机的航线文件在起飞前被修改。偏离预设安全航线二十七度——刚好经过狗镇的防空识别区。不是导航错误。是内鬼。\n\n你关掉屏幕，穿上外套。枪在床头柜上——五发，加膛里一发。窗外安全屋外面的夜之城还在睡着。天还没亮。而在这个时间醒来的只有两种人：值夜班的，和即将惹麻烦的。通讯器又亮了。这次是第二条消息——来自一个七年前被列为"失踪"的代号。',
  '中间人': '2077年9月14日，傍晚，夜之城某处。\n\n你的加密通讯器上有四条未读——不是因为忙，是因为你在挑。"送货"太简单，"催债"太脏，"护卫"给价太低。中间人这行有一条铁律：你的下一单生意决定了别人眼里的你。\n\n夜之城的齿轮在霓虹灯下转动。有人需要东西从A点运到B点，有人需要B点的人不再存在。每一笔交易都有中间人。每一笔佣金都是这座城市的血液。你站在齿轮和齿轮之间——这是你的位置。\n\n通讯器亮了第五条。这次会是哪一边的业务——合法的那边，还是能让你付下月房租的那边？',
  '网络潜客': '2077年9月14日，午夜，瓦特森区某地下公寓。\n\n三台显示器组成的数据城堡是这间房里唯一的光源。你的手指在键盘上翻飞，ICE在你面前像层层半透明的玻璃——每道墙都有它的材质、它的管理员账户、它的超时阈值。你以前破过比这坚固得多的防御。\n\n窗外警笛呼啸，由远及近，又由近及远。你不关心——外面的霓虹只是光的污染，你在追的数字才是真的。今晚的地图上有七个节点你可以潜入。其中一个——一家注册在开曼群岛的皮包公司——正在往荒坂的数据中心发送加密心跳。你的扫描器刚抓到了第一层加密的密钥。这可能是条大鱼。也可能是个陷阱。区别在于你接下来打开的端口。',
  '雇佣兵': '2077年9月14日，傍晚六点，夜之城某条后巷。\n\n你收起刚擦完的枪。霓虹在水洼里碎成三种颜色——品红、青蓝、虎爪帮的金。今晚有三个中间人发了委托：一个要送货，一个要"谈判"，一个什么都没说只发了个地址。什么都没说的那个通常最贵——也最危险。\n\n你的装备包靠在墙边，通讯器屏幕在黑暗中亮得像一颗小月亮。在这座城里，你的身体就是你的简历——你的义体、你的枪、你的疤痕、你活过的次数。今晚你已经准备好接一份新的委托。至于从谁那里接——那是接下来的选择。',
  '其他': '2077年9月14日，傍晚六点整。\n\n夜之城。荒坂塔的霓虹刺穿云端。瓦特森的街角摊贩点亮红灯笼。海伍德的低底盘汽车在街区巡航，低音炮震得橱窗发颤。圣多明戈的冷却塔在天际线上如沉默的哨兵。帕西菲卡废弃酒店的破窗里亮着非法接出的橙色灯光。\n\n七百万人口——公司精英、街头雇佣兵、流浪者、网络潜客、中间人、警察、帮派、无名之辈。每个人都有故事。每个人都在找下一个活儿、下一个机会、下一个活下去的理由。\n\n你的故事，从今晚开始。去哪，做什么，跟谁站在一起——这座城市不会替你选。但它会记住你选的每一条路。',
};

// ============================================================
// 主流程
// ============================================================

/** 从 initvar.yaml 文本里加载所有 anchor */
function 加载anchor表(): Record<string, any> {
  const data = yaml.parse(initvar_yaml_text, { merge: true });
  return _.get(data, '_anchors', {});
}

/** 从 chat 变量中读取出身（App.vue 在发送消息前写入 _角色创建_出身） */
function 读取已设定的出身(): string | null {
  try {
    const cv = getVariables({ type: 'chat' });
    return _.get(cv, '角色创建_出身') || null;
  } catch (e) {
    return null;
  }
}

/** 根据出身名匹配 initvar 锚点（不在表格中→自定义） */
function 识别出身(): { anchor: string; 显示名: string } | null {
  const 出身名 = 读取已设定的出身();
  if (!出身名) return null;

  // 匹配预定义出身关键词 → 用对应锚点
  for (const { 关键词, anchor } of 出身识别表) {
    if (关键词.test(出身名)) {
      return { anchor, 显示名: 出身名 };
    }
  }
  // 不匹配任何预定义 → 自定义出身
  return { anchor: '存档_其他', 显示名: 出身名 };
}

/** 识别玩家选择的战斗风格（在所有行中找含"战斗风格："的行） */
function 识别战斗风格(玩家输入: string): { anchor: string; 显示名: string } | null {
  const 行 = 玩家输入.split('\n').find(l => /战斗风格[:：]/.test(l));
  if (!行) return null;
  for (const { 关键词, anchor, 显示名 } of 战斗风格识别表) {
    if (关键词.test(行)) {
      return { anchor, 显示名 };
    }
  }
  return null;
}

/** 把存档数据覆写到第 0 楼，并修复所有已存在的后续楼层 */
async function 覆写出身(出身anchor: string, 风格anchor: string | null, 显示名: string): Promise<void> {
  const anchor表 = 加载anchor表();
  const 存档 = anchor表[出身anchor];
  if (!存档) {
    console.error(`[出身选择器] 找不到存档: ${出身anchor}`);
    return;
  }
  // 战斗风格技能包（如果识别到则覆盖，否则用出身自带的 *基础技能）
  const 风格技能 = 风格anchor ? anchor表[风格anchor] : null;
  if (风格anchor && !风格技能) {
    console.warn(`[出身选择器] 找不到战斗风格 anchor: ${风格anchor}，将沿用出身默认技能`);
  }

  // 自定义出身专用：若角色创建界面已经通过 AI 生成了装备包，从 chat 变量读取并合并
  // 数据格式见 src/Cyberpunk2077/界面/角色创建/App.vue 中 submit() 的写入逻辑
  let 自定义装备包: any = null;
  if (出身anchor === '存档_其他') {
    try {
      const chat_vars = getVariables({ type: 'chat' });
      自定义装备包 = _.get(chat_vars, '角色创建_自定义装备包');
      if (自定义装备包) {
        console.info('[出身选择器] 检测到自定义装备包，将合并到存档', 自定义装备包);
      }
    } catch (e) {
      console.warn('[出身选择器] 读取 chat 变量失败', e);
    }
  }

  // 1. 覆写 msg0 的 stat_data
  const mvu_data = Mvu.getMvuData({ type: 'message', message_id: 0 });
  const 新stat = _.cloneDeep(存档);
  // 应用战斗风格技能包（覆盖整个技能对象，因为基础技能是 12 项全 0 的模板）
  if (风格技能) {
    _.set(新stat, '主角.技能', _.cloneDeep(风格技能));
  }
  // 应用自定义装备包（仅自定义出身，且玩家在创建页生成成功）
  console.info('[出身选择器] 自定义装备包 keys:', 自定义装备包 ? Object.keys(自定义装备包) : 'null');
  if (自定义装备包) {
    console.info('[出身选择器] 装备包.装备栏 slots:', 自定义装备包.装备栏 ? Object.keys(自定义装备包.装备栏) : 'undefined');
    console.info('[出身选择器] 装备包.义体栏 slots:', 自定义装备包.义体栏 ? Object.keys(自定义装备包.义体栏) : 'undefined');
    if (_.isPlainObject(自定义装备包.装备栏)) {
      _.set(新stat, '主角.装备栏', _.cloneDeep(自定义装备包.装备栏));
      console.info('[出身选择器] 装备栏已设置');
    }
    if (_.isPlainObject(自定义装备包.义体栏) && !_.isEmpty(自定义装备包.义体栏)) {
      // 把生成的义体合并到空义体栏模板上（保留未填槽位为"空槽"）
      const 合成义体 = _.cloneDeep(_.get(存档, '主角.义体栏', {}));
      _.assign(合成义体, _.cloneDeep(自定义装备包.义体栏));
      _.set(新stat, '主角.义体栏', 合成义体);
    }
    if (_.isPlainObject(自定义装备包.物品栏) && !_.isEmpty(自定义装备包.物品栏)) {
      // 与存档物品 merge（生成的优先，但保留模板中已有的"止血针"等基础物品）
      const 合成物品 = { ..._.cloneDeep(_.get(存档, '物品栏', {})), ..._.cloneDeep(自定义装备包.物品栏) };
      _.set(新stat, '物品栏', 合成物品);
    }
  }
  _.set(mvu_data, 'stat_data', 新stat);
  // 将实际出身名写入变量（覆盖存档锚点中的默认值）
  _.set(mvu_data, 'stat_data.主角.出身', 显示名);
  _.set(mvu_data, 'stat_data.$flag.出身已选定', true);
  await Mvu.replaceMvuData(mvu_data, { type: 'message', message_id: 0 });

  // 2. 更新 msg0 消息文本中的 <initvar> YAML，
  //    确保 MVU 未来重新计算时能从消息文本解析到正确的初始值
  const msg0 = getChatMessages(0)[0];
  if (msg0) {
    const 完整存档 = _.cloneDeep(新stat);
    const initvar_yaml = yaml.stringify(完整存档, { indent: 2 });
    let new_message = msg0.message.replace(
      /<initvar>\s*```yaml\n[\s\S]*?```\s*<\/initvar>/,
      `<initvar>\n\`\`\`yaml\n${initvar_yaml}\`\`\`\n</initvar>`,
    );

    // 替换开场叙事（根据出身名查找对应开场文本）
    // 自定义出身优先从 chat 变量读取 AI 生成的开场，没有则用"其他"兜底
    const 开幕名 = 显示名;
    let 开幕文本 = 开场叙事表[开幕名] || '';
    if (!开幕文本 && 出身anchor === '存档_其他') {
      开幕文本 = 开场叙事表['其他'] || '';
      // 尝试读取 AI 生成的自定义开场
      try {
        const chat_vars = getVariables({ type: 'chat' });
        const AI开场 = _.get(chat_vars, '角色创建_自定义开场');
        if (AI开场 && typeof AI开场 === 'string') {
          开幕文本 = AI开场;
          console.info('[出身选择器] 使用 AI 生成的自定义开场叙事');
        }
      } catch (e) { /* ignore */ }
    }
    if (开幕文本) {
      new_message = new_message.replace(
        /<opening>[\s\S]*?<\/opening>/,
        '<opening>\n' + 开幕文本 + '\n</opening>',
      );
      console.info('[出身选择器] 已替换开场叙事: ' + 开幕名);
    }

    if (new_message !== msg0.message) {
      await setChatMessages([{ message_id: 0, message: new_message }], { refresh: 'none' });
      console.info('[出身选择器] 已更新 msg0 消息文本');
    }
  }

  // 3. 修复所有已存在的后续楼层：将出身存档中的装备/义体/物品/技能等
  //    merge 到它们的 stat_data 中（因为这些楼层可能在覆写前就已计算完毕）
  //    注意：使用合成后的 新stat 作为源，这样自定义装备包能正确传播
  const 源装备 = _.get(新stat, '主角.装备栏');
  const 源义体 = _.get(新stat, '主角.义体栏');
  const 源物品 = _.get(新stat, '物品栏');
  const latest_id = getLastMessageId();
  for (let i = 1; i <= latest_id; i++) {
    const floor_data = Mvu.getMvuData({ type: 'message', message_id: i });
    if (!floor_data?.stat_data) continue;

    // 仅当装备栏仍是默认空值时才覆写（避免覆盖 AI 已做的合法修改）
    const cur_equip = _.get(floor_data, 'stat_data.主角.装备栏');
    const is_default_equip = cur_equip && _.get(cur_equip, '主武器.名称') === '空手' && _.get(cur_equip, '头部.名称') === '无' && _.get(cur_equip, '身体.名称') === '无';

    if (is_default_equip && 源装备) {
      _.set(floor_data, 'stat_data.主角.装备栏', _.cloneDeep(源装备));
    }

    // 义体栏同理
    const cur_cyberware = _.get(floor_data, 'stat_data.主角.义体栏');
    const is_default_cyberware = cur_cyberware && _.every(cur_cyberware, slot => slot.名称 === '空槽');
    if (is_default_cyberware && 源义体) {
      _.set(floor_data, 'stat_data.主角.义体栏', _.cloneDeep(源义体));
    }

    // 技能：如果后续楼层技能全 0 则用战斗风格 / 出身存档继承（保留已有的 delta）
    const cur_skills = _.get(floor_data, 'stat_data.主角.技能');
    const is_default_skills = cur_skills && _.every(cur_skills, v => v === 0);
    if (is_default_skills) {
      const 源技能2 = 风格技能 || 存档.主角?.技能;
      if (源技能2) _.set(floor_data, 'stat_data.主角.技能', _.cloneDeep(源技能2));
    }

    // 物品栏：将存档物品 merge 进去（不覆盖已有物品）
    if (源物品 && _.isPlainObject(源物品)) {
      const cur_items = _.get(floor_data, 'stat_data.物品栏') || {};
      _.set(floor_data, 'stat_data.物品栏', { ..._.cloneDeep(源物品), ...cur_items });
    }

    // 关系网：将存档关系 merge 进去（不覆盖已有关系）
    if (存档.关系网 && _.isPlainObject(存档.关系网)) {
      const cur_relations = _.get(floor_data, 'stat_data.关系网') || {};
      _.set(floor_data, 'stat_data.关系网', { ..._.cloneDeep(存档.关系网), ...cur_relations });
    }

    // 钱包：如果是默认值则使用存档值
    const cur_wallet = _.get(floor_data, 'stat_data.钱包');
    if (cur_wallet && cur_wallet.欧元币 === 500 && cur_wallet.街头声望 === 0 && 存档.钱包) {
      _.set(floor_data, 'stat_data.钱包', _.cloneDeep(存档.钱包));
    }

    await Mvu.replaceMvuData(floor_data, { type: 'message', message_id: i });
  }

  // 4. 用完即清：避免装备包残留到下次新建会话时被错误复用
  //    同时写入跨刷新持久标记：出身选择_已完成。chat 变量随 chat 文件持久化，
  //    不受 MVU InitVar 重置 msg0 stat_data 的影响，是"本次聊天已完成出身选择"的可靠信号。
  try {
    const chat_vars = getVariables({ type: 'chat' });
    if (自定义装备包) _.unset(chat_vars, '角色创建_自定义装备包');
    _.set(chat_vars, '出身选择_已完成', true);
    replaceVariables(chat_vars, { type: 'chat' });
    console.info('[出身选择器] 已写入 chat 变量 出身选择_已完成=true（跨刷新持久）');
  } catch (e) {
    console.warn('[出身选择器] 写入 chat 变量失败', e);
  }

  console.info(`[出身选择器] 已覆写出身 ${出身anchor}${风格anchor ? ' + 战斗风格 ' + 风格anchor : ''}${自定义装备包 ? ' + 自定义装备包' : ''}，并修复了 ${latest_id} 个后续楼层`);
}

/** 主入口：玩家发送消息后处理 */
async function 处理玩家消息(message_id: number): Promise<void> {
  if (message_id < 1) return;

  // 已选定则跳过（双保险：chat 变量持久标记 + msg0 $flag 运行时标记）
  // chat 变量是跨刷新持久的，刷新页面/重开旧聊天都不会丢，不受 MVU InitVar 重置影响
  try {
    const chat_vars = getVariables({ type: 'chat' });
    if (_.get(chat_vars, '出身选择_已完成') === true) {
      解绑所有监听();
      return;
    }
  } catch (e) { /* ignore */ }
  const old_data = Mvu.getMvuData({ type: 'message', message_id: 0 });
  if (_.get(old_data, 'stat_data.$flag.出身已选定') === true) {
    console.info('[出身选择器] 出身已选定，跳过');
    return;
  }

  // 取出玩家发送的内容
  const messages = getChatMessages(message_id, { role: 'user' });
  if (messages.length === 0) {
    return;
  }
  const 玩家输入 = messages[0].message ?? '';

  // 识别出身：直接从 msg0 变量读取（App.vue 已在发送前写入）
  const 出身结果 = 识别出身();
  if (!出身结果) {
    console.warn('[出身选择器] 无法读取已设定的出身');
    return;
  }

  // 识别战斗风格（可选，找不到不报错）
  const 风格结果 = 识别战斗风格(玩家输入);
  if (!风格结果) {
    console.info('[出身选择器] 未识别到战斗风格关键词，将沿用出身默认基础技能');
  }

  // 覆写
  await 覆写出身(出身结果.anchor, 风格结果?.anchor ?? null, 出身结果.显示名);
  const 提示文 = 风格结果
    ? `出身已设定为「${出身结果.显示名}」，战斗风格「${风格结果.显示名}」`
    : `出身已设定为「${出身结果.显示名}」`;
  toastr.success(提示文, '出身选择器', { timeOut: 4000 });

  // 应用成功后立即解绑所有事件监听，脚本从此不介入后续 AI 回复
  // （避免 msg0 $flag 被 MVU 框架内部机制重置后，脚本二次触发覆盖历史楼层为默认值）
  解绑所有监听();
}

// ============================================================
// 解绑监听（具名回调，保存引用以便应用完出身后解绑）
// ============================================================
let msg_sent_handler: ((id: number) => void) | null = null;
let var_update_handler: ((vars: any) => void) | null = null;

function 解绑所有监听(): void {
  try {
    if (msg_sent_handler) {
      eventRemoveListener(tavern_events.MESSAGE_SENT, msg_sent_handler);
      msg_sent_handler = null;
    }
    if (var_update_handler) {
      eventRemoveListener(Mvu.events.VARIABLE_UPDATE_ENDED, var_update_handler);
      var_update_handler = null;
    }
    console.info('[出身选择器] 已解绑所有事件监听，脚本进入休眠');
  } catch (e) {
    console.warn('[出身选择器] 解绑监听失败', e);
  }
}

// ============================================================
// 加载脚本
// ============================================================
$(async () => {
  await waitGlobalInitialized('Mvu');

  // 加载时先查 chat 变量的持久标记：旧聊天/刷新场景下已完成 -> 直接休眠不绑监听
  // chat 变量随 chat 文件持久化，不受 MVU InitVar 重置影响
  try {
    const chat_vars = getVariables({ type: 'chat' });
    if (_.get(chat_vars, '出身选择_已完成') === true) {
      console.info('[出身选择器] chat 变量显示出身选择已完成，脚本不绑监听直接休眠');
      return;
    }
  } catch (e) { /* ignore, 走后续流程 */ }

  msg_sent_handler = message_id => {
    errorCatched(处理玩家消息)(message_id).catch(err => console.error('[出身选择器]', err));
  };
  eventOn(tavern_events.MESSAGE_SENT, msg_sent_handler);

  // 后置保护：在每次变量更新结束后，如果出身已选定但装备仍为默认空值，
  // 则从 msg0 的 stat_data 继承装备（防止 race condition 导致 AI 楼层丢失装备）
  var_update_handler = variables => {
    const msg0_data = Mvu.getMvuData({ type: 'message', message_id: 0 });
    if (_.get(msg0_data, 'stat_data.$flag.出身已选定') !== true) return;

    const cur_equip = _.get(variables, 'stat_data.主角.装备栏');
    if (!cur_equip) return;

    // 如果当前楼层装备是默认空值，从 msg0 继承
    const is_default = _.get(cur_equip, '主武器.名称') === '空手' && _.get(cur_equip, '头部.名称') === '无' && _.get(cur_equip, '身体.名称') === '无';
    if (is_default) {
      const src_equip = _.get(msg0_data, 'stat_data.主角.装备栏');
      if (src_equip) {
        _.set(variables, 'stat_data.主角.装备栏', _.cloneDeep(src_equip));
      }
    }

    // 义体栏同理
    const cur_cyber = _.get(variables, 'stat_data.主角.义体栏');
    if (cur_cyber && _.every(cur_cyber, slot => slot.名称 === '空槽')) {
      const src_cyber = _.get(msg0_data, 'stat_data.主角.义体栏');
      if (src_cyber && !_.every(src_cyber, slot => slot.名称 === '空槽')) {
        _.set(variables, 'stat_data.主角.义体栏', _.cloneDeep(src_cyber));
      }
    }

    // 物品栏：将 msg0 的初始物品 merge 进去
    const src_items = _.get(msg0_data, 'stat_data.物品栏');
    if (src_items && _.isPlainObject(src_items) && !_.isEmpty(src_items)) {
      const cur_items = _.get(variables, 'stat_data.物品栏') || {};
      // 只补充缺失的初始物品，不覆盖已有的
      const merged = { ..._.cloneDeep(src_items), ...cur_items };
      _.set(variables, 'stat_data.物品栏', merged);
    }

    // 技能：如果全为 0 则从 msg0 继承（msg0 已包含战斗风格的加点）
    const cur_skills = _.get(variables, 'stat_data.主角.技能');
    if (cur_skills && _.every(cur_skills, v => v === 0)) {
      const src_skills = _.get(msg0_data, 'stat_data.主角.技能');
      if (src_skills && !_.every(src_skills, v => v === 0)) {
        _.set(variables, 'stat_data.主角.技能', _.cloneDeep(src_skills));
      }
    }

    // 关系网：merge msg0 的初始关系
    const src_relations = _.get(msg0_data, 'stat_data.关系网');
    if (src_relations && _.isPlainObject(src_relations) && !_.isEmpty(src_relations)) {
      const cur_relations = _.get(variables, 'stat_data.关系网') || {};
      const merged = { ..._.cloneDeep(src_relations), ...cur_relations };
      _.set(variables, 'stat_data.关系网', merged);
    }
  };
  eventOn(Mvu.events.VARIABLE_UPDATE_ENDED, var_update_handler);

  // 兜底：msg0 $flag 也在（切开场白等未走完 applyOrigin 但已有标记的场景）-> 也解绑
  try {
    const m0 = Mvu.getMvuData({ type: 'message', message_id: 0 });
    if (_.get(m0, 'stat_data.$flag.出身已选定') === true) {
      解绑所有监听();
      console.info('[出身选择器] msg0 $flag 显示出身已选定，脚本直接进入休眠');
      return;
    }
  } catch (e) { /* ignore */ }

  console.info('[出身选择器] 已加载（新聊天，等待玩家选择出身）');
});
