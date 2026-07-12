<template>
  <div class="creator-card" v-if="!submitted">
    <!-- 黄色 Banner -->
    <div class="banner">
      <span class="banner-left">[ CHARACTER CREATION ]</span>
      <span class="banner-right">NIGHT CITY · 2077</span>
    </div>

    <!-- 第 1 页：开场白 + 基本信息 -->
    <div v-if="step === 1" class="page">
      <div class="story-section">
        <div class="sub-banner">
          <div class="wake-up">> WAKE UP, SAMURAI <</div>
          <div class="wake-sub">在霓虹与雨水之间，书写你的身份。</div>
        </div>
        <div class="story-text" v-html="开场预览"></div>
      </div>

      <div class="form-section">
        <div class="section-label">[1/4] 你是谁？</div>
        <div class="form-grid">
          <div class="form-row">
            <label>姓名</label>
            <input v-model="form.姓名" type="text" placeholder="V" class="input-field" />
          </div>
          <div class="form-row">
            <label>性别</label>
            <select v-model="form.性别" class="input-field">
              <option value="男">男</option>
              <option value="女">女</option>
              <option value="未指定">不透露</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <label>出身（决定背景/装备/关系网，不再决定战斗技能）</label>
          <select v-model="form.出身" class="input-field">
            <option v-for="o in 出身选项" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>
        <div class="form-row" v-if="form.出身 === '其他'">
          <label>自定义出身</label>
          <input v-model="form.自定义出身" type="text" placeholder="描述你的身份…" class="input-field" />
        </div>
        <div class="form-row">
          <label>背景故事（选填，AI 据此展开剧情）</label>
          <textarea v-model="form.背景简述" placeholder="你从哪里来？为什么来到夜之城？" class="input-field textarea" rows="2"></textarea>
        </div>
      </div>
    </div>

    <!-- 第 2 页：属性分配 -->
    <div v-if="step === 2" class="page">
      <div class="form-section">
        <div class="section-label">[2/4] 分配属性点</div>
        <div class="points-box" :class="{ over: pointsRemaining < 0 }">
          剩余: <span>{{ pointsRemaining }}</span> / {{ totalPoints }}
        </div>
        <div class="attr-list">
          <div v-for="attr in 五大属性" :key="attr" class="attr-row">
            <span class="attr-name">{{ attr }}</span>
            <button class="attr-btn" :disabled="form.属性[attr] <= 3" @click="form.属性[attr]--">−</button>
            <span class="attr-val">{{ form.属性[attr] }}</span>
            <button class="attr-btn" :disabled="pointsRemaining <= 0 || form.属性[attr] >= 10" @click="form.属性[attr]++">+</button>
            <div class="attr-bar"><div class="attr-fill" :style="{ width: ((form.属性[attr] - 3) / 7 * 100) + '%' }"></div></div>
          </div>
        </div>
        <div class="hint">每项基础值 3，上限 10。共 {{ totalPoints }} 点可自由分配。</div>
      </div>
    </div>

    <!-- 第 3 页：战斗风格 -->
    <div v-if="step === 3" class="page">
      <div class="form-section">
        <div class="section-label">[3/4] 选择战斗风格</div>
        <div class="style-hint">在夜之城，活下去靠的不是出身——是你按下扳机/摸出键盘/缩进阴影的方式。</div>
        <div class="style-grid">
          <div
            v-for="s in 战斗风格列表"
            :key="s.key"
            class="style-card"
            :class="{ active: form.战斗风格 === s.key }"
            @click="form.战斗风格 = s.key"
          >
            <div class="style-head">
              <span class="style-name">{{ s.name }}</span>
              <span class="style-en">{{ s.en }}</span>
            </div>
            <div class="style-desc">{{ s.desc }}</div>
            <div class="style-skills">
              <span v-for="(v, k) in s.skills" :key="k" class="skill-tag">{{ k }} +{{ v }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 第 4 页：装备预览（仅自定义出身） -->
    <div v-if="step === 4 && 是自定义出身" class="page">
      <div class="form-section">
        <div class="section-label">[4/{{ 总步数 }}] 初始装备生成</div>
        <div class="gen-hint">
          基于你的自定义身份「<b>{{ form.自定义出身 || '其他' }}</b>」与战斗风格「<b>{{ 当前战斗风格?.name }}</b>」，
          AI 会为你生成一套贴合背景的初始装备/义体/物品。
        </div>

        <!-- 加载中 -->
        <div v-if="装备生成.状态 === 'loading'" class="gen-loading">
          <i class="fa-solid fa-spinner fa-spin"></i>
          <span>正在为你打造装备…（这可能需要 5-15 秒）</span>
        </div>

        <!-- 错误 -->
        <div v-else-if="装备生成.状态 === 'error'" class="gen-error">
          <i class="fa-solid fa-triangle-exclamation"></i>
          生成失败：{{ 装备生成.错误信息 }}
          <button class="retry-btn" @click="生成装备包">重试</button>
        </div>

        <!-- 成功 -->
        <div v-else-if="装备生成.状态 === 'ok' && 装备生成.数据" class="gen-result">
          <!-- 装备 -->
          <div class="gen-block">
            <div class="gen-block-title">[装备栏]</div>
            <div class="gear-grid">
              <div v-for="(item, slot) in 装备生成.数据.装备栏" :key="slot" class="gear-card" :class="'rarity-' + (item.稀有度 || '普通')">
                <div class="gear-slot">{{ slot }}</div>
                <div class="gear-name">{{ item.名称 }}</div>
                <div class="gear-rarity">{{ item.稀有度 }}</div>
                <div class="gear-desc">{{ item.描述 }}</div>
              </div>
            </div>
          </div>
          <!-- 义体 -->
          <div class="gen-block" v-if="装备生成.数据.义体栏 && Object.keys(装备生成.数据.义体栏).length > 0">
            <div class="gen-block-title">[义体栏]</div>
            <div class="gear-grid">
              <div v-for="(item, slot) in 装备生成.数据.义体栏" :key="slot" class="gear-card cyber-card" :class="'rarity-' + (item.等级 || '普通')">
                <div class="gear-slot">{{ slot }}</div>
                <div class="gear-name">{{ item.名称 }}</div>
                <div class="gear-rarity">{{ item.等级 }}</div>
                <div class="gear-desc">{{ item.描述 }}</div>
              </div>
            </div>
          </div>
          <!-- 物品 -->
          <div class="gen-block" v-if="装备生成.数据.物品栏 && Object.keys(装备生成.数据.物品栏).length > 0">
            <div class="gen-block-title">[物品栏]</div>
            <div class="item-list">
              <div v-for="(item, name) in 装备生成.数据.物品栏" :key="name" class="item-row" :class="'rarity-' + (item.稀有度 || '普通')">
                <span class="item-name">{{ name }}</span>
                <span class="item-cat">[{{ item.分类 }}]</span>
                <span class="item-qty">x{{ item.数量 }}</span>
                <span class="item-desc">{{ item.描述 }}</span>
              </div>
            </div>
          </div>

          <!-- AI 生成的开场叙事预览 -->
          <div v-if="装备生成.数据?.开场叙事" class="gen-block opening-preview">
            <div class="gen-block-title">[开场叙事]</div>
            <p class="opening-text">{{ 装备生成.数据.开场叙事 }}</p>
          </div>

          <button class="retry-btn regenerate" @click="生成装备包">
            <i class="fa-solid fa-rotate"></i> 不满意？重新生成
          </button>
        </div>
      </div>
    </div>

    <!-- 第 N 页：确认 -->
    <div v-if="step === 总步数" class="page">
      <div class="form-section">
        <div class="section-label">[{{ 总步数 }}/{{ 总步数 }}] 确认档案</div>
        <div class="confirm-grid">
          <div class="confirm-item"><span class="cl">姓名</span><span class="cv">{{ form.姓名 || 'V' }}</span></div>
          <div class="confirm-item"><span class="cl">性别</span><span class="cv">{{ form.性别 }}</span></div>
          <div class="confirm-item"><span class="cl">出身</span><span class="cv">{{ displayOrigin }}</span></div>
        </div>
        <div class="confirm-grid two-col">
          <div class="confirm-item"><span class="cl">战斗风格</span><span class="cv">{{ 当前战斗风格?.name || '未选' }}</span></div>
          <div class="confirm-item">
            <span class="cl">技能加点</span>
            <span class="cv-skills">
              <span v-for="(v, k) in (当前战斗风格?.skills || {})" :key="k" class="skill-tag">{{ k }} +{{ v }}</span>
            </span>
          </div>
        </div>
        <div class="confirm-attrs">
          <div v-for="attr in 五大属性" :key="attr" class="ca-item">
            <span class="ca-name">{{ attr }}</span>
            <span class="ca-val">{{ form.属性[attr] }}</span>
          </div>
        </div>
        <div v-if="form.背景简述" class="confirm-bg">
          <span class="cl">背景</span>
          <p>{{ form.背景简述 }}</p>
        </div>
        <div v-if="是自定义出身 && 装备生成.状态 === 'ok'" class="confirm-bg">
          <span class="cl">已生成装备</span>
          <p style="font-size: 0.78rem;">
            装备 {{ Object.keys(装备生成.数据?.装备栏 || {}).length }} 件 ·
            义体 {{ Object.values(装备生成.数据?.义体栏 || {}).filter(v => v.名称 !== '空槽').length }} 件 ·
            物品 {{ Object.keys(装备生成.数据?.物品栏 || {}).length }} 件
          </p>
        </div>
      </div>
    </div>

    <!-- 导航 -->
    <div class="nav-row">
      <button v-if="step > 1" class="nav-btn prev" @click="step--"><i class="fa-solid fa-chevron-left"></i> 上一步</button>
      <div v-else class="spacer"></div>
      <button v-if="step < 总步数" class="nav-btn next" :disabled="!canGoNext" @click="goNext">下一步 <i class="fa-solid fa-chevron-right"></i></button>
      <button v-else class="nav-btn confirm" :disabled="!canConfirm" @click="submit"><i class="fa-solid fa-play"></i> 进入夜之城</button>
    </div>
  </div>

  <!-- 提交完成 -->
  <div class="creator-card done-card" v-else>
    <div class="banner">
      <span class="banner-left">[ DATALINK SYNCED ]</span>
      <span class="banner-right">NIGHT CITY · 2077</span>
    </div>
    <div class="done-msg">
      <i class="fa-solid fa-circle-check"></i> 档案已同步。欢迎来到夜之城，{{ form.姓名 || 'V' }}。
      <div class="done-sub">> 正在同步城市档案…</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { defineMvuDataStore } from '@util/mvu';
import { Schema } from '../../schema';

// ============================================================
// [诊断] 复用 index.ts 注入的 BOOT_ID
// ============================================================
const BOOT_ID: string = (window as any).__CHAR_CREATOR_BOOT_ID || '?';
const dlog = (...args: any[]) => {
  const ts = new Date().toISOString().slice(11, 23);
  // eslint-disable-next-line no-console
  console.log(`%c[角色创建·${BOOT_ID}·${ts}]`, 'color:#ff8c00;font-weight:bold', ...args);
};

const useDataStore = defineMvuDataStore(Schema, { type: 'message', message_id: getCurrentMessageId() });

const 五大属性 = ['肉体', '反应', '技术', '智力', '冷静'] as const;
const 出身选项 = ['街头之子', '流浪者', '公司人', 'NCPD警员', '荒坂职员', '康陶职员', '军用科技职员', '政府职员', '新美国特工', '中间人', '网络潜客', '雇佣兵', '其他'];
const totalPoints = 15;

// 战斗风格列表（与 initvar.yaml 中 风格_xxx anchor 一一对应；
// 与 脚本/出身选择器/index.ts 的 战斗风格识别表 关键词一一对应）
const 战斗风格列表 = [
  { key: '猛攻型', name: '猛攻型', en: 'SOLO', desc: '正面对枪、突进近身。简单粗暴、夜之城销量第一种活法。',
    skills: { 枪械: 4, 近战: 3, 运动: 1 } },
  { key: '狙击手', name: '狙击手', en: 'SNIPER', desc: '高处一发、风声里撤退。子弹比心跳更稳。',
    skills: { 狙击: 5, 潜行: 2, 冷血: 1 } },
  { key: '突击爆破', name: '突击爆破', en: 'HEAVY', desc: '霰弹开门、C4 解锁。能用爆破解决的事，都不是事。',
    skills: { 霰弹枪: 4, 工程学: 2, 制造: 2 } },
  { key: '网络潜客', name: '网络潜客', en: 'NETRUNNER', desc: '远程黑入、不见血的杀手。在数据流里掐断对方的神经。',
    skills: { 快速黑客: 5, 入侵: 3 } },
  { key: '技师', name: '技师', en: 'TECHIE', desc: '改装义体、定制武器、解锁电子门。手比枪更快。',
    skills: { 工程学: 3, 制造: 3, 入侵: 2 } },
  { key: '影武者', name: '影武者', en: 'STEALTH', desc: '静默渗透、背后一刀。最好的打架方式是对方不知道在打架。',
    skills: { 潜行: 4, 近战: 2, 入侵: 2 } },
  { key: '江湖人', name: '江湖人', en: 'STREETWISE', desc: '靠嘴和人脉吃饭。必要时也能下死手——但更喜欢谈成。',
    skills: { 街头智慧: 4, 快速黑客: 2, 冷血: 2 } },
  { key: '多面手', name: '多面手', en: 'GENERALIST', desc: '什么都会一点。在夜之城，平庸即生存。',
    skills: { 枪械: 1, 近战: 1, 工程学: 1, 入侵: 1, 潜行: 1, 街头智慧: 1, 运动: 1, 冷血: 1 } },
] as const;

const step = ref(1);
const submitted = ref(false);

const form = reactive({
  姓名: '',
  性别: '未指定' as string,
  出身: '街头之子' as string,
  自定义出身: '',
  战斗风格: '' as string, // 必选，留空时禁用"进入夜之城"按钮
  背景简述: '',
  属性: reactive({ 肉体: 3, 反应: 3, 技术: 3, 智力: 3, 冷静: 3 }),
});

// 开场预览——根据所选出身动态切换 story-section 内容
const 开场文本表: Record<string, string> = {
  '街头之子': '2077年9月14日，下午五点半，海伍德区。日落把维斯塔区的低矮公寓楼染成金橙色。楼下摊贩的烤肉烟飘进走廊。这里的每面墙都画着瓜达卢佩圣母。你的通讯器在裤兜里震了一下。海伍德的黄昏从来不缺消息。这片街区你比任何人都熟悉——而今天，你觉得该去某个新的方向看看。',
  '流浪者': '2077年9月14日，黄昏，恶地边缘。太阳沉到地平线以下，南加州的荒漠从金黄褪成铁灰。你的卡车引擎还热着，车斗里装着全部家当。夜之城的天际线在前方亮起来，像地平线上裂开的一道霓虹伤口。这座城里没有部落的篝火。但引擎还能跑两百公里——够你决定，是进城，还是掉头。',
  '公司人': '2077年9月14日，早上七点，市中心某栋高层公寓。闹钟响了。不是公司的——你的工牌昨天就注销了。窗外公司广场的环形建筑群被晨光切成锐利的几何形。十五年。入职培训那天发的咖啡杯还在桌上。今天没人等你的进度报告。你穿着睡衣站在窗前，第一次看清这座城市的天际线——没有公司玻璃挡着的那种。',
  'NCPD警员': '2077年9月14日，傍晚六点，夜之城某条街道。巡逻车的引擎盖还热着，电台里调度员的声音机械地重复：瓦特森区无异常，海伍德区待命，圣多明戈——算了，圣多明戈永远是待命。NCPD的预算刚被市议会再砍一刀。街角的全息广告在雨中闪烁。这座城市不需要更多警察。但它需要知道——今晚谁会扣上防弹衣，走上街头。',
  '荒坂职员': '2077年9月14日，中午十二点，荒坂塔第47层。全息投影屏幕上循环播放着下季度的安保预算。窗外的玻璃幕墙把会议室染成病态的紫色——荒坂企业色的精确色号。你的工牌还挂在脖子上。入职八年零三个月。午餐时间到了。但你今天不想吃那碗味噌拉面。你想知道如果把工牌摘下来放在桌上走出去——外面的空气是什么味道。',
  '康陶职员': '2077年9月14日，下午三点，康陶夜之城分部研发层。实验室的消毒灯管发出嗡嗡声。你面前的全息屏幕上滚动着四十二行代码——有人让你检查安全性。你发现一串不该存在的权限调用。你把异常标红。十分钟后回复来了：继续维护。不要深究。你把扫描报告存进加密硬盘。今天下班，你第一次没有跟同事说再见。',
  '军用科技职员': '2077年9月14日，下午四点，军用科技夜之城园区。隔着两道防爆玻璃，今天的演示是一款智能弹药——命中率比上一代高了四个百分点。市场部的标语是让每一发都值得。没人提一发子弹的成本够养活一个家庭整整一周。你摘下安全眼镜。你在这道玻璃后面坐了五年。今天你想知道——如果走到玻璃的另一边，看到的是什么。',
  '政府职员': '2077年9月14日，下午两点半，市政档案处地下室。这座地下堡垒的荧光灯管已经闪烁了十二年。今天新入库的卷宗里夹着一张拆迁通知——海伍德整栋公寓楼，回收改建，荒坂数据中心。但规划局下周二全体外出团建，根本没人能签字。有人在他们不知情的情况下替他们盖了章。外面来领结婚许可证的人还不知道自己那栋楼已经被卖掉了。',
  '新美国特工': '2077年9月14日，凌晨五点半，夜之城某处安全屋。加密频道在天亮前激活。消息只有三行。总统专机的航线被内鬼修改——偏离安全航线二十七度。刚好经过狗镇。你关掉屏幕，穿上外套。枪在床头柜上。窗外夜之城还在睡着。通讯器又亮了。这次是第二条消息——来自一个七年前被列为失踪的代号。',
  '中间人': '2077年9月14日，傍晚，夜之城某处。你的加密通讯器上有四条未读——不是因为忙，是因为你在挑。中间人这行有一条铁律：你的下一单生意决定了别人眼里的你。夜之城的齿轮在霓虹灯下转动。每一笔交易都有中间人。你站在齿轮和齿轮之间——这是你的位置。通讯器亮了第五条。',
  '网络潜客': '2077年9月14日，午夜，瓦特森区某地下公寓。三台显示器组成的数据城堡是这间房里唯一的光源。ICE在你面前像层层半透明的玻璃——每道墙都有它的材质、它的管理员账户。今晚的地图上有七个节点你可以潜入。其中一个正在往荒坂的数据中心发送加密心跳。你的扫描器刚抓到了第一层密钥。这可能是条大鱼。也可能是个陷阱。',
  '雇佣兵': '2077年9月14日，傍晚六点，夜之城某条后巷。你收起刚擦完的枪。霓虹在水洼里碎成三种颜色。今晚有三个中间人发了委托——一个要送货，一个要谈判，一个什么都没说只发了个地址。什么都没说的那个通常最贵。你的装备包靠在墙边，通讯器屏幕在黑暗中亮得像一颗小月亮。你的身体就是你的简历——你的义体、你的枪、你活过的次数。',
};
const 开场默认文本 = '<p>2077年9月14日，夜之城。</p><p>在一座七百万人口的城市里，有人从摩天楼的董事会往下看，有人在废墟里捡今天的晚饭。荒坂塔的红色霓虹刺穿酸雨云层，瓦特森区的全息广告落在水洼里碎成橙色光斑。军用科技的货运卡车碾过圣多明戈的弹壳。而帕西菲卡的废弃酒店里，夜游鬼正在生火。</p><p>这座城市不问你从哪里来。它问的是——<strong>你能活多久。</strong></p><p>新闻播报员的声音喋喋不休：NCPD预算再裁、荒坂新CEO发表声明、第六起赛博精神病事件。没人听。每个人都在忙自己的事——忙着活，忙着死，忙着把自己变成比昨天更好的什么东西。</p><p class="story-end">此刻的你，站在夜之城的某个角落。头顶是永不休眠的霓虹，脚下是被酸雨浸透的水泥。通讯器里有未读消息，口袋里有一把枪、几个欧元币、和一个故事的开头。</p><p>你接下来要做什么——<strong>是这座城市唯一在乎的事。</strong></p>';
const 开场预览 = computed(() => 开场文本表[form.出身] || 开场默认文本);

// AI 装备生成状态（仅自定义出身用）
type 装备包 = {
  装备栏: Record<string, { 名称: string; 稀有度: string; 描述: string; 状态: string }>;
  义体栏: Record<string, { 名称: string; 等级: string; 描述: string; 状态: string }>;
  物品栏: Record<string, { 分类: string; 稀有度: string; 描述: string; 数量: number }>;
  开场叙事?: string;
};
const 装备生成 = reactive<{
  状态: 'idle' | 'loading' | 'ok' | 'error';
  数据: 装备包 | null;
  错误信息: string;
}>({ 状态: 'idle', 数据: null, 错误信息: '' });

const pointsUsed = computed(() => Object.values(form.属性).reduce((s, v) => s + (v - 3), 0));
const pointsRemaining = computed(() => totalPoints - pointsUsed.value);
const displayOrigin = computed(() => form.出身 === '其他' ? (form.自定义出身 || '其他') : form.出身);
const 当前战斗风格 = computed(() => 战斗风格列表.find(s => s.key === form.战斗风格));
const 是自定义出身 = computed(() => form.出身 === '其他');

// 总步数：自定义出身 5 步（多一页装备预览），其他 4 步
const 总步数 = computed(() => 是自定义出身.value ? 5 : 4);

// 第几步可以"下一步"
const canGoNext = computed(() => {
  if (step.value === 3) return !!form.战斗风格;
  // 第 4 页（仅自定义）：装备生成中或失败时禁止前进
  if (step.value === 4 && 是自定义出身.value) return 装备生成.状态 === 'ok';
  return true;
});

const canConfirm = computed(() => {
  if (pointsRemaining.value !== 0) return false;
  if (!form.战斗风格) return false;
  if (是自定义出身.value && 装备生成.状态 !== 'ok') return false;
  return true;
});

function goNext() {
  step.value++;
  dlog('goNext → step=', step.value);
  // 进入装备预览页时若尚未生成，自动触发一次
  if (step.value === 4 && 是自定义出身.value && 装备生成.状态 === 'idle') {
    生成装备包();
  }
}

// [诊断] step 变化的所有源头都打印
watch(step, (n, o) => dlog('step changed', o, '→', n));
watch(() => 装备生成.状态, (n, o) => dlog('装备生成.状态', o, '→', n));
watch(() => form.出身, (n, o) => dlog('form.出身', o, '→', n));

// [诊断] Vue 实例生命周期
onMounted(() => dlog('Vue onMounted（App.vue）'));
onBeforeUnmount(() => dlog('Vue onBeforeUnmount（App.vue）'));
onUnmounted(() => dlog('Vue onUnmounted（App.vue）'));

// 调用 AI 生成装备/义体/物品
async function 生成装备包() {
  dlog('生成装备包 ▶ 开始，当前 step=', step.value);
  装备生成.状态 = 'loading';
  装备生成.错误信息 = '';

  const 槽位说明 = `
- 装备栏槽位（必填全部 8 个）：主武器, 副武器, 近战武器, 头部, 身体, 脚部, 饰品一, 饰品二
- 义体栏槽位（9 个，可留空槽）：操作系统, 神经系统, 骨骼, 循环系统, 免疫系统, 皮下组织, 手部, 手臂, 腿部
- 稀有度枚举（严格选用）：普通 / 非凡 / 稀有 / 史诗 / 传奇
- 物品分类（严格选用）：消耗品 / 弹药 / 任务物品 / 制造材料 / 黑客程序 / 衣物 / 杂物
`.trim();

  const 加点列表 = Object.entries(当前战斗风格.value?.skills || {})
    .map(([k, v]) => `${k}+${v}`)
    .join(', ');

  const prompt = `你是赛博朋克 2077 角色卡的装备生成器。根据玩家自定义角色背景，输出贴合身份与战斗风格的初始装备/义体/物品。

【角色档案】
- 姓名：${form.姓名 || 'V'}
- 性别：${form.性别}
- 自定义出身：${form.自定义出身 || '其他'}
- 战斗风格：${当前战斗风格.value?.name}（${当前战斗风格.value?.en}） — ${当前战斗风格.value?.desc}
- 技能加点：${加点列表}
- 背景：${form.背景简述 || '（玩家未填写，自由发挥）'}

【生成规则】
${槽位说明}

【约束】
1. 初始装备整体偏"刚起步的夜之城底层人物"，最高稀有度允许出现 1 件 "稀有"，多数为 "普通/非凡"，禁止 "史诗/传奇"。
2. 装备/义体的描述要体现身份特色（如"暴恐机动队"应有军用/暴乱镇压风味）。
3. 装备栏 8 个槽位必须全部填齐；用不上的槽（如不擅长近战时的近战武器）可填合理的空白件（如"无"），但稀有度仍需是"普通"。
4. 义体只生成 1-3 件契合战斗风格的，其余槽位省略不输出（脚本会补"空槽"）。
5. 物品 3-6 件，包含至少 1 件消耗品 + 1 件弹药（远程风格）/ 制造材料（技师）/ 黑客程序（网客）/ 任务物品（其他）。
6. 额外生成一个 "开场叙事" 字段（字符串），200-350字。以"2077年9月14日"开头，用第二人称"你"叙述角色此刻的处境——地点、时间、氛围、正在做的事。必须符合角色的背景身份。不是站在亚弗特生酒吧门口——而是这个角色在夜之城日常中的某个真实时刻。
7. 严格输出 JSON，不要任何解释、不要 markdown 代码块标记。

【输出格式示例】
{
  "装备栏": {
    "主武器": { "名称": "...", "稀有度": "普通", "描述": "...", "状态": "良好" },
    "副武器": { "名称": "...", "稀有度": "普通", "描述": "...", "状态": "良好" },
    "近战武器": { "名称": "...", "稀有度": "普通", "描述": "...", "状态": "良好" },
    "头部": { "名称": "...", "稀有度": "普通", "描述": "...", "状态": "良好" },
    "身体": { "名称": "...", "稀有度": "普通", "描述": "...", "状态": "良好" },
    "脚部": { "名称": "...", "稀有度": "普通", "描述": "...", "状态": "良好" },
    "饰品一": { "名称": "...", "稀有度": "普通", "描述": "...", "状态": "良好" },
    "饰品二": { "名称": "...", "稀有度": "普通", "描述": "...", "状态": "良好" }
  },
  "义体栏": {
    "骨骼": { "名称": "...", "等级": "非凡", "描述": "...", "状态": "已激活" }
  },
  "物品栏": {
    "止血针": { "分类": "消耗品", "稀有度": "普通", "描述": "...", "数量": 3 }
  },
  "开场叙事": "2077年9月14日，..."
}`;

  try {
    dlog('生成装备包 ▶ 调用 generateRaw 之前');

    // ★ 关键修复 1：跳到顶层 window 调用 generateRaw
    //   这样 await 的 Promise 绑定在 top window，即使 iframe 被销毁重建，
    //   Promise 也不会随 iframe 卸载而中断（参考创世回廊3 的实现方案）
    let targetWindow: any = window;
    try {
      if (window.parent && window.parent !== window && (window.parent as any).TavernHelper) {
        targetWindow = window.parent;
        dlog('生成装备包 ▶ 已切换到顶层 window 调用 TavernHelper.generateRaw');
      }
    } catch (e) {
      dlog('生成装备包 ▶ 访问 window.parent 失败，回退使用本 iframe 的 generateRaw', e);
    }

    // ★ 关键修复 2：完全清空 overrides + ordered_prompts 仅 user_input + max_chat_history:0
    //   不带世界书/聊天历史/人物描述等任何上下文，
    //   触发 SillyTavern 内部事件链路最少，避免引发 msg0 重渲染导致 iframe 重建
    const requestParams: any = {
      user_input: prompt,
      should_stream: false,
      ordered_prompts: ['user_input'],
      max_chat_history: 0,
      overrides: {
        world_info_before: '',
        persona_description: '',
        char_description: '',
        char_personality: '',
        scenario: '',
        world_info_after: '',
        dialogue_examples: '',
        chat_history: {
          with_depth_entries: false,
          author_note: '',
          prompts: [],
        },
      },
    };

    const result = targetWindow.TavernHelper?.generateRaw
      ? await targetWindow.TavernHelper.generateRaw(requestParams)
      : await generateRaw(requestParams);
    dlog('生成装备包 ▶ generateRaw 已返回，长度=', typeof result === 'string' ? result.length : '非字符串', '当前 step=', step.value);
    const text = typeof result === 'string' ? result : '';
    console.info('[DEBUG] generateRaw 返回前500字符:', text.substring(0, 500), '| 总长度:', text.length);
    const parsed = 解析装备JSON(text);
    if (!parsed) {
      console.warn('[DEBUG] 解析失败，原始内容:', text);
      throw new Error('AI 返回内容无法解析为 JSON');
    }
    校验并补全(parsed);
    装备生成.数据 = parsed;
    装备生成.状态 = 'ok';
    dlog('生成装备包 ▶ 解析+校验完成，状态=ok，当前 step=', step.value);
  } catch (e: any) {
    console.error('[角色创建] 装备生成失败', e);
    dlog('生成装备包 ▶ 异常', e?.message || e);
    装备生成.错误信息 = e?.message || String(e);
    装备生成.状态 = 'error';
  }
}

/** 从 AI 响应中尽量提取 JSON 对象 */
function 解析装备JSON(text: string): 装备包 | null {
  if (!text) return null;
  // 去除可能的 markdown 包裹
  let cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*$/g, '').trim();
  // 提取第一个 { ... } 块（用括号计数找到真正的 JSON 结尾，排除后面可能跟着的 <Memory> 等 XML）
  const start = cleaned.indexOf('{');
  if (start < 0) return null;
  let depth = 0;
  let end = -1;
  for (let i = start; i < cleaned.length; i++) {
    if (cleaned[i] === '{') depth++;
    else if (cleaned[i] === '}') { depth--; if (depth === 0) { end = i; break; } }
  }
  if (end < 0) return null;
  let jsonStr = cleaned.slice(start, end + 1);

  // 尝试 1：直接 JSON.parse
  try {
    return JSON.parse(jsonStr);
  } catch {}

  // 尝试 2：AI 可能返回了 YAML 风格的 JSON（键未加引号），补全引号再试
  // 匹配行首或逗号后的无引号键名（中英文、数字、下划线），后跟冒号
  try {
    const fixed = jsonStr.replace(
      /(^|[{,])\s*([a-zA-Z_一-龥][a-zA-Z0-9_一-龥]*)\s*:/gm,
      '$1"$2":',
    );
    return JSON.parse(fixed);
  } catch {}

  // 尝试 3：用 YAML 解析（ST 环境有 YAML 全局变量）
  try {
    if (typeof YAML !== 'undefined') {
      return YAML.parse(jsonStr) as 装备包;
    }
  } catch {}

  return null;
}

/** 兜底校验：补齐缺失槽位 / 修正非法稀有度 */
function 校验并补全(pkg: 装备包) {
  const 装备槽 = ['主武器', '副武器', '近战武器', '头部', '身体', '脚部', '饰品一', '饰品二'];
  const 义体槽 = ['操作系统', '神经系统', '骨骼', '循环系统', '免疫系统', '皮下组织', '手部', '手臂', '腿部'];
  const 装备稀有度集 = ['普通', '非凡', '稀有', '史诗', '传奇'];
  const 物品分类集 = ['消耗品', '弹药', '任务物品', '制造材料', '黑客程序', '衣物', '杂物'];

  pkg.装备栏 = pkg.装备栏 || {};
  pkg.义体栏 = pkg.义体栏 || {};
  pkg.物品栏 = pkg.物品栏 || {};

  for (const slot of 装备槽) {
    const item = pkg.装备栏[slot];
    if (!item || !item.名称) {
      pkg.装备栏[slot] = { 名称: slot.includes('武器') ? '空手' : '无', 稀有度: '普通', 描述: '未装备', 状态: '空置' };
    } else {
      if (!装备稀有度集.includes(item.稀有度)) item.稀有度 = '普通';
      item.描述 = item.描述 || '';
      item.状态 = item.状态 || '良好';
    }
  }

  // 义体仅做合法性修正，未填的不主动补（让脚本侧用空槽兜底）
  for (const slot of 义体槽) {
    const item = pkg.义体栏[slot];
    if (item && item.名称) {
      if (!装备稀有度集.includes(item.等级)) item.等级 = '普通';
      item.描述 = item.描述 || '';
      item.状态 = item.状态 || '已激活';
    } else {
      delete pkg.义体栏[slot];
    }
  }

  // 物品
  for (const name of Object.keys(pkg.物品栏)) {
    const it = pkg.物品栏[name];
    if (!it) { delete pkg.物品栏[name]; continue; }
    if (!物品分类集.includes(it.分类)) it.分类 = '杂物';
    if (!装备稀有度集.includes(it.稀有度)) it.稀有度 = '普通';
    it.描述 = it.描述 || '';
    const n = Number(it.数量);
    it.数量 = isNaN(n) || n <= 0 ? 1 : Math.round(n);
  }
}

async function submit() {
  // 1. 写入变量（技能由出身选择器脚本根据"战斗风格"覆盖，这里只写身份/属性）
  const store = useDataStore();
  const d = store.data;
  d.主角.姓名 = form.姓名 || 'V';
  d.主角.性别 = form.性别;
  d.主角.出身 = (form.出身 === '其他' ? (form.自定义出身 || '其他') : form.出身) as any;
  d.主角.背景简述 = form.背景简述;
  // 同步存储到 chat 变量，供出身选择器可靠读取（避免消息解析）
  try {
    const cv = getVariables({ type: 'chat' });
    _.set(cv, '角色创建_出身', d.主角.出身);
    replaceVariables(cv, { type: 'chat' });
  } catch (e) { /* ignore */ }
  for (const attr of 五大属性) {
    d.主角.属性[attr] = form.属性[attr];
  }

  // 1.5 若是自定义出身且 AI 已生成装备包，直接写入 msg0 stat_data
  //    （出身选择器稍后会覆写 msg0，但混入此处写入的装备）
  if (是自定义出身.value && 装备生成.状态 === 'ok' && 装备生成.数据) {
    try {
      if (装备生成.数据.装备栏) d.主角.装备栏 = _.cloneDeep(装备生成.数据.装备栏);
      if (装备生成.数据.义体栏) {
        for (const [k, v] of Object.entries(装备生成.数据.义体栏)) {
          if (v?.名称 && v.名称 !== '空槽') d.主角.义体栏[k] = _.cloneDeep(v);
        }
      }
      if (装备生成.数据.物品栏) d.物品栏 = { ...d.物品栏, ..._.cloneDeep(装备生成.数据.物品栏) };
      console.log('[角色创建] 自定义装备已直接写入变量');
    } catch (e) {
      console.warn('[角色创建] 写入装备到变量失败', e);
    }
  }

  // 2. 自动发送一条玩家消息触发 AI 第一轮叙述

  // 2. 自动发送一条玩家消息触发 AI 第一轮叙述
  // 酒馆助手把这些函数注入到 iframe 自身的 window，所以直接调用即可
  try {
    const 是自定义 = form.出身 === '其他';
    const 出身展示 = 是自定义 ? `${form.自定义出身 || '其他'}（自定义出身）` : form.出身;
    const 风格展示 = form.战斗风格 || '未指定';
    const 背景部分 = form.背景简述 ? `\n背景：${form.背景简述}` : '';
    // 开场叙事：自定义出身用 AI 生成的，预定义出身用硬编码表，确保 AI 第一眼看到
    const 叙事文本 = 是自定义
      ? (装备生成.数据?.开场叙事 || '2077年9月14日，夜之城。霓虹与雨水之间，一个新故事即将开始。')
      : (开场文本表[form.出身] || '').replace(/<[^>]+>/g, '');

    const userMsg = [
      `（角色档案已同步）`,
      `姓名：${form.姓名 || 'V'}　性别：${form.性别}　出身：${出身展示}　战斗风格：${风格展示}`,
      `属性：肉体${form.属性.肉体} / 反应${form.属性.反应} / 技术${form.属性.技术} / 智力${form.属性.智力} / 冷静${form.属性.冷静}${背景部分}`,
      ``,
      `【开场叙事】`,
      叙事文本,
      ``,
    ].join('\n');

    console.log('[角色创建] 准备发送消息并触发 AI 回复…');

    // 自定义出身：把 AI 生成的开场叙事存入 chat 变量，供出身选择器读取
    if (是自定义 && 装备生成.数据?.开场叙事) {
      try {
        const chatVars = getVariables({ type: 'chat' });
        _.set(chatVars, '角色创建_自定义开场', 装备生成.数据.开场叙事);
        replaceVariables(chatVars, { type: 'chat' });
        console.log('[角色创建] 已存储自定义开场叙事');
      } catch (e) {
        console.warn('[角色创建] 存储自定义开场叙事失败', e);
      }
    }

    await createChatMessages([{ role: 'user', message: userMsg }]);
    console.log('[角色创建] 消息已写入聊天，调用 /trigger…');
    submitted.value = true;
    await triggerSlash('/trigger');
    console.log('[角色创建] /trigger 调用完成');
  } catch (e) {
    console.error('[角色创建] 发送消息或触发 AI 失败:', e);
    submitted.value = true; // 即使 trigger 失败也切到完成态，避免卡住
  }
}
</script>

<style lang="scss" scoped>
.creator-card {
  width: 100%;
  background: var(--c-bg);
  border: 2px solid var(--c-primary);
  font-family: var(--font-cyber);
  color: var(--c-text);
  font-size: 15px;
  line-height: 1.6;
}

.banner {
  background: var(--c-primary);
  padding: 10px 20px;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.banner-left { font-family: 'Orbitron', var(--font-cyber); font-size: 0.9rem; font-weight: 700; color: #000; letter-spacing: 4px; }
.banner-right { font-family: var(--font-mono); font-size: 0.7rem; color: rgba(0,0,0,0.5); letter-spacing: 3px; }

.page { padding: 0; }

/* 开场白 */
.sub-banner { background: var(--c-surface); border-bottom: 1px dashed var(--c-primary); padding: 14px 20px; text-align: center; }
.wake-up { font-family: var(--font-mono); font-size: 1rem; font-weight: 700; color: var(--c-primary); letter-spacing: 3px; }
.wake-sub { font-size: 0.85rem; color: var(--c-text-dim); margin-top: 2px; }

.story-text {
  padding: 16px 20px;
  font-size: 0.92rem;
  color: var(--c-text);
  line-height: 1.7;

  p { margin-bottom: 10px; }
  em { color: var(--c-primary); font-style: normal; }
  strong { color: var(--c-text-bright); }
  .highlight { color: var(--c-primary); font-size: 1rem; }
  .dialogue { color: var(--c-cyan); }
  .story-end { border-top: 1px solid var(--c-border); padding-top: 10px; margin-top: 14px; }
}

/* 表单 */
.form-section { padding: 16px 20px; }
.section-label {
  font-size: 0.9rem; font-weight: 700; color: #ff3333; margin-bottom: 12px; letter-spacing: 1px;
  font-family: var(--font-cyber);
}

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.form-row {
  margin-bottom: 10px;
  label { display: block; font-size: 0.75rem; color: var(--c-text-dim); margin-bottom: 3px; font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 1px; }
}

.input-field {
  width: 100%; padding: 8px 12px; background: var(--c-surface); border: 1px solid var(--c-border);
  color: var(--c-text); font-family: var(--font-cyber); font-size: 0.95rem; outline: none; transition: border-color 0.2s;
  &:focus { border-color: var(--c-primary); }
  &::placeholder { color: var(--c-text-dim); }
  option { background: var(--c-surface); color: var(--c-text); }
}
.textarea { resize: vertical; min-height: 50px; }

/* 属性 */
.points-box {
  text-align: center; font-family: var(--font-mono); font-size: 0.9rem; margin-bottom: 12px;
  padding: 8px; border: 1px solid var(--c-border); background: var(--c-surface);
  span { color: var(--c-primary); font-weight: 700; font-size: 1.1rem; }
  &.over span { color: var(--c-red); }
}

.attr-list { display: flex; flex-direction: column; gap: 8px; }
.attr-row { display: flex; align-items: center; gap: 8px; }
.attr-name { width: 48px; font-weight: 600; font-size: 0.9rem; text-align: right; flex-shrink: 0; }
.attr-btn {
  width: 30px; height: 30px; border: 1px solid var(--c-primary); background: transparent;
  color: var(--c-primary); font-family: var(--font-mono); font-size: 1rem; font-weight: 700; cursor: pointer;
  &:hover:not(:disabled) { background: var(--c-primary); color: #000; }
  &:disabled { opacity: 0.3; cursor: not-allowed; border-color: var(--c-border); color: var(--c-text-dim); }
}
.attr-val { width: 28px; text-align: center; font-family: var(--font-mono); font-size: 1.1rem; font-weight: 700; color: var(--c-primary); }
.attr-bar { flex: 1; height: 8px; background: var(--c-surface); border: 1px solid var(--c-border); overflow: hidden; }
.attr-fill { height: 100%; background: var(--c-primary); transition: width 0.2s; }
.hint { margin-top: 8px; font-size: 0.72rem; color: var(--c-text-dim); font-family: var(--font-mono); text-align: center; }

/* 确认 */
.confirm-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 12px; }
.confirm-grid.two-col { grid-template-columns: 1fr 2fr; }
.confirm-item { background: var(--c-surface); border: 1px solid var(--c-border); padding: 10px; }
.cl { display: block; font-size: 0.65rem; color: var(--c-text-dim); font-family: var(--font-mono); text-transform: uppercase; margin-bottom: 2px; }
.cv { font-size: 1rem; font-weight: 600; color: var(--c-primary); }
.cv-skills { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; }
.confirm-attrs { display: flex; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
.ca-item { background: var(--c-surface); border: 1px solid var(--c-border); padding: 8px 14px; text-align: center; flex: 1; min-width: 70px; }
.ca-name { display: block; font-size: 0.65rem; color: var(--c-text-dim); text-transform: uppercase; font-family: var(--font-mono); }
.ca-val { font-size: 1.3rem; font-weight: 700; color: var(--c-primary); font-family: var(--font-mono); }
.confirm-bg { background: var(--c-surface); border: 1px solid var(--c-border); padding: 10px; p { font-size: 0.85rem; margin-top: 4px; } }

/* 战斗风格 */
.style-hint {
  font-size: 0.78rem; color: var(--c-text-dim); font-family: var(--font-mono);
  margin-bottom: 12px; padding: 6px 10px; border-left: 2px solid var(--c-primary); background: var(--c-surface);
}
.style-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.style-card {
  background: var(--c-surface); border: 1px solid var(--c-border); padding: 10px 12px; cursor: pointer;
  transition: all 0.15s;
  &:hover { border-color: var(--c-primary); }
  &.active {
    border-color: var(--c-primary); background: rgba(255, 222, 0, 0.08);
    box-shadow: 0 0 8px rgba(255, 222, 0, 0.25);
  }
}
.style-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 6px; }
.style-name { font-size: 1rem; font-weight: 700; color: var(--c-primary); }
.style-en { font-family: var(--font-mono); font-size: 0.7rem; color: var(--c-text-dim); letter-spacing: 2px; }
.style-desc { font-size: 0.78rem; color: var(--c-text); line-height: 1.5; margin-bottom: 8px; min-height: 2.4em; }
.style-skills { display: flex; flex-wrap: wrap; gap: 4px; }
.skill-tag {
  font-family: var(--font-mono); font-size: 0.7rem; color: var(--c-cyan);
  background: rgba(0, 255, 255, 0.08); border: 1px solid rgba(0, 255, 255, 0.3);
  padding: 1px 6px; border-radius: 2px;
}

/* 装备生成预览 */
.gen-hint {
  font-size: 0.8rem; color: var(--c-text); font-family: var(--font-cyber);
  margin-bottom: 14px; padding: 8px 12px; border-left: 2px solid var(--c-cyan);
  background: rgba(0, 255, 255, 0.05);
  b { color: var(--c-primary); }
}
.gen-loading {
  display: flex; align-items: center; justify-content: center; gap: 12px;
  padding: 40px 20px; font-family: var(--font-mono); font-size: 0.95rem;
  color: var(--c-primary); border: 1px dashed var(--c-primary); background: var(--c-surface);
  i { font-size: 1.6rem; }
}
.gen-error {
  padding: 16px; border: 1px solid var(--c-red); background: rgba(255, 50, 50, 0.08);
  font-family: var(--font-mono); font-size: 0.85rem; color: var(--c-red);
  i { margin-right: 6px; }
}
.gen-result { display: flex; flex-direction: column; gap: 14px; }
.gen-block-title {
  font-family: var(--font-mono); font-size: 0.78rem; color: var(--c-primary);
  letter-spacing: 2px; margin-bottom: 6px;
}
.gear-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
.gear-card {
  background: var(--c-surface); border: 1px solid var(--c-border);
  padding: 8px 10px; font-size: 0.78rem; line-height: 1.45; position: relative;
  &.cyber-card { border-left: 2px solid var(--c-cyan); }
  &.rarity-非凡 { border-color: #4eb3ff; }
  &.rarity-稀有 { border-color: #4ee0a3; }
  &.rarity-史诗 { border-color: #c87bff; }
  &.rarity-传奇 { border-color: var(--c-primary); box-shadow: 0 0 6px rgba(255, 222, 0, 0.3); }
}
.gear-slot {
  position: absolute; top: 4px; right: 8px;
  font-family: var(--font-mono); font-size: 0.65rem; color: var(--c-text-dim); letter-spacing: 1px;
}
.gear-name { font-weight: 700; color: var(--c-primary); margin-bottom: 2px; padding-right: 50px; }
.gear-rarity {
  display: inline-block; font-family: var(--font-mono); font-size: 0.65rem;
  padding: 0 4px; margin-bottom: 4px; color: var(--c-text-dim); border: 1px solid var(--c-border);
}
.gear-desc { color: var(--c-text); opacity: 0.85; }

.item-list { display: flex; flex-direction: column; gap: 4px; }
.item-row {
  background: var(--c-surface); border: 1px solid var(--c-border); padding: 6px 10px;
  display: flex; align-items: center; gap: 8px; font-size: 0.78rem;
  .item-name { font-weight: 700; color: var(--c-primary); }
  .item-cat { font-family: var(--font-mono); font-size: 0.7rem; color: var(--c-cyan); }
  .item-qty { font-family: var(--font-mono); color: var(--c-text-dim); }
  .item-desc { flex: 1; color: var(--c-text); opacity: 0.85; }
}
.retry-btn {
  align-self: flex-start; padding: 6px 14px; margin-top: 4px;
  background: transparent; border: 1px solid var(--c-primary); color: var(--c-primary);
  font-family: var(--font-cyber); font-size: 0.8rem; cursor: pointer; letter-spacing: 1px;
  &:hover { background: var(--c-primary); color: #000; }
  i { margin-right: 4px; }
}
.regenerate { margin-top: 6px; }

/* 导航 */
.nav-row { display: flex; justify-content: space-between; padding: 14px 20px; border-top: 1px solid var(--c-border); }
.spacer { flex: 1; }
.nav-btn {
  padding: 10px 24px; font-family: var(--font-cyber); font-size: 0.9rem; font-weight: 700;
  cursor: pointer; letter-spacing: 1px; text-transform: uppercase; border: none;
  i { margin: 0 4px; }
  &.prev { background: transparent; border: 1px solid var(--c-border); color: var(--c-text-dim); &:hover { border-color: var(--c-text); color: var(--c-text); } }
  &.next { background: var(--c-primary); color: #000; &:hover:not(:disabled) { background: #fff; } &:disabled { opacity: 0.4; cursor: not-allowed; } }
  &.confirm { background: var(--c-primary); color: #000; font-size: 1rem; padding: 10px 32px; &:hover { background: #fff; } &:disabled { opacity: 0.4; cursor: not-allowed; } }
}

/* 完成 */
.done-card .done-msg {
  padding: 20px; text-align: center; font-size: 1.1rem; color: var(--c-green);
  i { margin-right: 6px; }
  .done-sub {
    margin-top: 10px; font-family: var(--font-mono); font-size: 0.85rem;
    color: var(--c-primary); letter-spacing: 1px;
    animation: blink 1.4s ease-in-out infinite;
  }
}
@keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
</style>
