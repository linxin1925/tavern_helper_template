<template>
  <div class="equip-panel">
    <!-- 武器 -->
    <div class="section-title"><i class="fa-solid fa-crosshairs"></i> 武器</div>
    <div class="equip-grid">
      <div
        v-for="slot in weaponSlots"
        :key="slot"
        class="equip-card"
        :class="{ empty: isEmptySlot(store.data.主角.装备栏[slot]), [rarityClass(store.data.主角.装备栏[slot].稀有度)]: true }"
      >
        <div class="slot-label">{{ slot }}</div>
        <div class="equip-name">{{ store.data.主角.装备栏[slot].名称 }}</div>
        <div v-if="!isEmptySlot(store.data.主角.装备栏[slot])" class="equip-meta">
          <span :class="'rarity-' + rarityClass(store.data.主角.装备栏[slot].稀有度)">{{ store.data.主角.装备栏[slot].稀有度 }}</span>
          <span>{{ store.data.主角.装备栏[slot].状态 }}</span>
        </div>
        <button
          v-if="!isEmptySlot(store.data.主角.装备栏[slot])"
          class="unequip-btn"
          @click="unequip(slot)"
        >
          <i class="fa-solid fa-circle-minus"></i> 脱下
        </button>
      </div>
    </div>

    <!-- 护甲/配件 -->
    <div class="section-title"><i class="fa-solid fa-shirt"></i> 防具与配件</div>
    <div class="equip-grid">
      <div
        v-for="slot in armorSlots"
        :key="slot"
        class="equip-card"
        :class="{ empty: isEmptySlot(store.data.主角.装备栏[slot]), [rarityClass(store.data.主角.装备栏[slot].稀有度)]: true }"
      >
        <div class="slot-label">{{ slot }}</div>
        <div class="equip-name">{{ store.data.主角.装备栏[slot].名称 }}</div>
        <div v-if="!isEmptySlot(store.data.主角.装备栏[slot])" class="equip-meta">
          <span :class="'rarity-' + rarityClass(store.data.主角.装备栏[slot].稀有度)">{{ store.data.主角.装备栏[slot].稀有度 }}</span>
        </div>
        <button
          v-if="!isEmptySlot(store.data.主角.装备栏[slot])"
          class="unequip-btn"
          @click="unequip(slot)"
        >
          <i class="fa-solid fa-circle-minus"></i> 脱下
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDataStore } from '../store';

const store = useDataStore();

const weaponSlots = ['主武器', '副武器', '近战武器'] as const;
const armorSlots = ['头部', '身体', '脚部', '饰品一', '饰品二'] as const;
type EquipSlot = (typeof weaponSlots)[number] | (typeof armorSlots)[number];

// 武器槽脱下后的占位名称
const weaponEmpty: Record<string, string> = { 主武器: '空手', 副武器: '空手', 近战武器: '空手' };

function isEmptySlot(item: { 名称: string }): boolean {
  return item.名称 === '空手' || item.名称 === '无' || item.名称 === '未装备';
}

function rarityClass(rarity: string): string {
  const map: Record<string, string> = {
    普通: 'common', 非凡: 'uncommon', 稀有: 'rare', 史诗: 'epic', 传奇: 'legendary',
  };
  return map[rarity] || 'common';
}

/** 脱下装备 → 放回物品栏，槽位恢复占位 */
function unequip(slot: EquipSlot) {
  const item = store.data.主角.装备栏[slot];
  if (isEmptySlot(item)) return;

  const { 名称, 稀有度, 描述 } = item;

  // 放回物品栏（已有则数量 +1，否则新增）
  const inv = store.data.物品栏 as Record<string, any>;
  if (inv[名称]) {
    inv[名称].数量 = (inv[名称].数量 || 1) + 1;
  } else {
    inv[名称] = { 分类: '衣物', 稀有度, 描述, 数量: 1 };
  }

  // 槽位恢复占位
  const emptyName = weaponEmpty[slot] ?? '无';
  store.data.主角.装备栏[slot] = { 名称: emptyName, 稀有度: '普通', 描述: '未装备', 状态: '空置' };
}
</script>

<style lang="scss" scoped>
.equip-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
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

.equip-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: 6px;
}

.equip-card {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  padding: 8px;
  transition: border-color 0.2s;
  display: flex;
  flex-direction: column;
  gap: 2px;

  &:hover { border-color: var(--c-primary); }
  &.empty { opacity: 0.45; }

  &.uncommon { border-left: 2px solid var(--c-rarity-uncommon); }
  &.rare { border-left: 2px solid var(--c-rarity-rare); }
  &.epic { border-left: 2px solid var(--c-rarity-epic); }
  &.legendary { border-left: 2px solid var(--c-rarity-legendary); }
}

.slot-label {
  font-family: var(--font-cyber);
  font-size: 0.6rem;
  color: var(--c-text-dim);
  text-transform: uppercase;
}

.equip-name {
  font-family: var(--font-cyber);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--c-text);
}

.equip-meta {
  display: flex;
  gap: 8px;
  margin-top: 1px;
  font-size: 0.65rem;
  font-family: var(--font-mono);
  color: var(--c-text-dim);
}

.unequip-btn {
  margin-top: 4px;
  padding: 2px 6px;
  background: transparent;
  border: 1px solid rgba(252, 238, 10, 0.3);
  color: var(--c-text-dim);
  font-family: var(--font-cyber);
  font-size: 0.6rem;
  cursor: pointer;
  transition: all 0.2s;
  align-self: flex-start;

  i { margin-right: 3px; font-size: 0.55rem; }

  &:hover {
    border-color: #e74c3c;
    color: #e74c3c;
  }
}

.rarity-uncommon { color: var(--c-rarity-uncommon); }
.rarity-rare { color: var(--c-rarity-rare); }
.rarity-epic { color: var(--c-rarity-epic); }
.rarity-legendary { color: var(--c-rarity-legendary); }
</style>
