<template>
  <div class="inv-panel">
    <div class="section-title"><i class="fa-solid fa-box-open"></i> 物品栏</div>

    <div v-if="!_.isEmpty(store.data.物品栏)">
      <div v-for="cat in categories" :key="cat" class="category-group">
        <div
          v-if="itemsByCategory[cat]?.length"
          class="cat-header"
          @click="toggleCat(cat)"
        >
          <i :class="expandedCats.has(cat) ? 'fa-solid fa-chevron-down' : 'fa-solid fa-chevron-right'" class="cat-arrow"></i>
          <span>{{ cat }}</span>
          <span class="cat-count">{{ itemsByCategory[cat].length }}</span>
        </div>
        <div v-if="expandedCats.has(cat)" class="items-list">
          <div
            v-for="item in itemsByCategory[cat]"
            :key="item.name"
            class="item-row"
            :class="rarityClass(item.data.稀有度)"
          >
            <div class="item-main">
              <span class="item-name">{{ item.name }}</span>
              <span class="item-qty">x{{ item.data.数量 }}</span>
              <span :class="'rarity-text rarity-' + rarityClass(item.data.稀有度)">{{ item.data.稀有度 }}</span>
            </div>
            <!-- 装备按钮：仅衣物分类显示 -->
            <button
              v-if="item.data.分类 === '衣物'"
              class="equip-btn"
              @click="openEquipPicker(item.name)"
            >
              <i class="fa-solid fa-circle-plus"></i> 装备
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-else class="empty-state">
      <i class="fa-solid fa-cube"></i> 背包空空如也
    </div>

    <!-- 槽位选择弹出层 -->
    <Teleport to="body">
      <div v-if="pickingItem" class="slot-picker-overlay" @click.self="closePicker">
        <div class="slot-picker">
          <div class="picker-title">选择装备槽位</div>
          <div class="picker-item-name">{{ pickingItem }}</div>
          <div class="picker-slots">
            <button
              v-for="slot in allowedSlots"
              :key="slot"
              class="picker-slot-btn"
              :class="{ occupied: !isEmptySlot(store.data.主角.装备栏[slot]) }"
              @click="equipToSlot(slot)"
            >
              <span class="slot-name">{{ slot }}</span>
              <span class="slot-current">{{ store.data.主角.装备栏[slot].名称 }}</span>
            </button>
          </div>
          <button class="picker-cancel" @click="closePicker">取消</button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import _ from 'lodash';
import { useDataStore } from '../store';

const store = useDataStore();

const categories = ['消耗品', '弹药', '任务物品', '制造材料', '黑客程序', '衣物', '杂物'] as const;
const weaponSlots = ['主武器', '副武器', '近战武器'] as const;
const armorSlots = ['头部', '身体', '脚部', '饰品一', '饰品二'] as const;
const allSlots = [...weaponSlots, ...armorSlots] as const;
type EquipSlot = (typeof allSlots)[number];

// 根据物品名称推断允许装备的槽位
function inferAllowedSlots(itemName: string): EquipSlot[] {
  const name = itemName.toLowerCase();
  // 头部
  if (/头盔|面罩|护目镜|帽|兜帽|发带|眼镜|遮目器|面具|护面/.test(name)) return ['头部'];
  // 脚部
  if (/靴|鞋|护腿|脚|腿甲/.test(name)) return ['脚部'];
  // 饰品（戒指、项链、徽章、通行证、芯片类配件）
  if (/戒指|项链|吊坠|挂件|徽章|通行证|护身符|臂章|手环|手镯|耳环/.test(name)) return ['饰品一', '饰品二'];
  // 近战武器
  if (/刀|剑|匕首|斧|锤|棍|棒|拳套|指虎|切割|刃|爪/.test(name)) return ['近战武器'];
  // 枪械类 → 主武器或副武器
  if (/步枪|冲锋枪|霰弹枪|狙击|机枪|重型/.test(name)) return ['主武器'];
  if (/手枪|左轮|泰瑟|短枪/.test(name)) return ['主武器', '副武器'];
  // 身体（夹克、背心、外套、制服、防弹、套装等衣物兜底）
  if (/夹克|外套|背心|衬衫|西装|皮衣|制服|防弹|盔甲|护甲|上衣|连身|风衣|大衣/.test(name)) return ['身体'];
  // 兜底：衣物分类默认给防具槽（不含武器槽）
  return ['头部', '身体', '脚部', '饰品一', '饰品二'];
}

const expandedCats = ref(new Set<string>(['消耗品', '任务物品', '衣物']));
const pickingItem = ref<string | null>(null);
const allowedSlots = computed<EquipSlot[]>(() =>
  pickingItem.value ? inferAllowedSlots(pickingItem.value) : [],
);

function toggleCat(cat: string) {
  if (expandedCats.value.has(cat)) {
    expandedCats.value.delete(cat);
  } else {
    expandedCats.value.add(cat);
  }
}

const itemsByCategory = computed(() => {
  const result: Record<string, { name: string; data: any }[]> = {};
  for (const cat of categories) {
    result[cat] = [];
  }
  for (const [name, data] of Object.entries(store.data.物品栏)) {
    const cat = (data as any).分类 || '杂物';
    if (!result[cat]) result[cat] = [];
    result[cat].push({ name, data });
  }
  return result;
});

function rarityClass(rarity: string): string {
  const map: Record<string, string> = {
    普通: 'common', 非凡: 'uncommon', 稀有: 'rare', 史诗: 'epic', 传奇: 'legendary',
  };
  return map[rarity] || 'common';
}

function isEmptySlot(item: { 名称: string }): boolean {
  return item.名称 === '空手' || item.名称 === '无' || item.名称 === '未装备';
}

function openEquipPicker(itemName: string) {
  pickingItem.value = itemName;
}

function closePicker() {
  pickingItem.value = null;
}

// 武器槽脱下后的占位名称
const weaponEmpty: Record<string, string> = { 主武器: '空手', 副武器: '空手', 近战武器: '空手' };

/** 将物品装备到指定槽位 */
function equipToSlot(slot: EquipSlot) {
  const itemName = pickingItem.value;
  if (!itemName) return;

  const invItem = (store.data.物品栏 as Record<string, any>)[itemName];
  if (!invItem) return;

  // 如果槽位已有装备，先脱下放回物品栏
  const currentEquip = store.data.主角.装备栏[slot];
  if (!isEmptySlot(currentEquip)) {
    const inv = store.data.物品栏 as Record<string, any>;
    if (inv[currentEquip.名称]) {
      inv[currentEquip.名称].数量 = (inv[currentEquip.名称].数量 || 1) + 1;
    } else {
      inv[currentEquip.名称] = {
        分类: '衣物',
        稀有度: currentEquip.稀有度,
        描述: currentEquip.描述,
        数量: 1,
      };
    }
  }

  // 装备到槽位
  store.data.主角.装备栏[slot] = {
    名称: itemName,
    稀有度: invItem.稀有度 || '普通',
    描述: invItem.描述 || '',
    状态: '良好',
  };

  // 从物品栏减少数量
  invItem.数量 -= 1;
  if (invItem.数量 <= 0) {
    delete (store.data.物品栏 as Record<string, any>)[itemName];
  }

  closePicker();
}
</script>

<style lang="scss" scoped>
.inv-panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.section-title {
  font-family: var(--font-cyber);
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--c-primary);
  text-transform: uppercase;
  letter-spacing: 1px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--c-border);

  i { margin-right: 4px; font-size: 0.7rem; }
}

.category-group {
  margin-bottom: 2px;
}

.cat-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px;
  background: rgba(30, 41, 59, 0.5);
  cursor: pointer;
  font-family: var(--font-cyber);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--c-text);
  transition: background 0.2s;

  &:hover { background: rgba(252, 238, 10, 0.05); }
}

.cat-arrow {
  font-size: 0.6rem;
  color: var(--c-text-dim);
  width: 10px;
}

.cat-count {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 0.65rem;
  color: var(--c-text-dim);
}

.items-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  animation: fadeIn 0.2s;
}

.item-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 4px 8px 4px 20px;
  background: var(--c-surface);
  border-left: 2px solid var(--c-border);

  &.uncommon { border-left-color: var(--c-rarity-uncommon); }
  &.rare { border-left-color: var(--c-rarity-rare); }
  &.epic { border-left-color: var(--c-rarity-epic); }
  &.legendary { border-left-color: var(--c-rarity-legendary); }
}

.item-main {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
  transition: transform 0.15s;

  &:hover { transform: translateX(3px); }
}

.item-name {
  flex: 1;
  font-family: var(--font-cyber);
  color: var(--c-text);
}

.item-qty {
  font-family: var(--font-mono);
  color: var(--c-text-dim);
  font-size: 0.65rem;
}

.rarity-text {
  font-family: var(--font-mono);
  font-size: 0.6rem;
}

.equip-btn {
  align-self: flex-start;
  padding: 2px 7px;
  background: transparent;
  border: 1px solid rgba(252, 238, 10, 0.3);
  color: var(--c-text-dim);
  font-family: var(--font-cyber);
  font-size: 0.6rem;
  cursor: pointer;
  transition: all 0.2s;

  i { margin-right: 3px; font-size: 0.55rem; }

  &:hover {
    border-color: var(--c-primary);
    color: var(--c-primary);
  }
}

/* 槽位选择弹层 —— Teleport to body，不受 scoped 限制 */
.rarity-uncommon { color: var(--c-rarity-uncommon); }
.rarity-rare { color: var(--c-rarity-rare); }
.rarity-epic { color: var(--c-rarity-epic); }
.rarity-legendary { color: var(--c-rarity-legendary); }

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>

<!-- 弹层样式不能 scoped，用全局块写 -->
<style lang="scss">
.slot-picker-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.slot-picker {
  background: #0a0e16;
  border: 1px solid #fcee0a;
  padding: 16px;
  min-width: 220px;
  max-width: 300px;
  box-shadow: 0 0 20px rgba(252, 238, 10, 0.2);
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px));
}

.picker-title {
  font-family: 'Rajdhani', 'Microsoft YaHei', sans-serif;
  font-size: 0.75rem;
  font-weight: 700;
  color: #fcee0a;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 4px;
}

.picker-item-name {
  font-family: 'Rajdhani', 'Microsoft YaHei', sans-serif;
  font-size: 0.9rem;
  font-weight: 700;
  color: #fff;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px dashed rgba(252, 238, 10, 0.3);
}

.picker-slots {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 10px;
}

.picker-slot-btn {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 5px 8px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(252, 238, 10, 0.2);
  color: #d3d8e0;
  font-family: 'JetBrains Mono', 'Consolas', monospace;
  font-size: 0.7rem;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s;

  &:hover {
    border-color: #fcee0a;
    background: rgba(252, 238, 10, 0.06);
    color: #fcee0a;
  }

  &.occupied {
    border-color: rgba(231, 76, 60, 0.4);
    .slot-current { color: #e74c3c; }
  }

  .slot-name {
    color: inherit;
    flex-shrink: 0;
  }

  .slot-current {
    font-size: 0.62rem;
    color: rgba(211, 216, 224, 0.5);
    text-overflow: ellipsis;
    overflow: hidden;
    white-space: nowrap;
  }
}

.picker-cancel {
  width: 100%;
  padding: 5px;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: rgba(211, 216, 224, 0.5);
  font-family: 'Rajdhani', 'Microsoft YaHei', sans-serif;
  font-size: 0.7rem;
  cursor: pointer;
  transition: all 0.15s;
  text-transform: uppercase;

  &:hover {
    border-color: rgba(255, 255, 255, 0.4);
    color: #d3d8e0;
  }
}
</style>
