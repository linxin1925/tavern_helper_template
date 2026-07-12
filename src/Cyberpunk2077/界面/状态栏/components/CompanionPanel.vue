<template>
  <div class="companion-panel">
    <!-- 无同伴 -->
    <div v-if="companionNames.length === 0" class="empty-state">
      <i class="fa-solid fa-user-slash"></i>
      <span>当前没有同伴</span>
    </div>

    <template v-else>
      <!-- 同伴选择列表 -->
      <div class="companion-list">
        <button
          v-for="name in companionNames"
          :key="name"
          class="companion-btn"
          :class="{ active: selected === name }"
          @click="selectCompanion(name)"
        >
          <span class="companion-name">{{ name }}</span>
          <span class="companion-faction">{{ store.data.同伴列表[name].阵营 }}</span>
          <span class="companion-hp">
            <i class="fa-solid fa-heart"></i>
            {{ store.data.同伴列表[name].状态.生命值 }}%
          </span>
        </button>
      </div>

      <!-- 同伴详情 -->
      <template v-if="selected && companion">
        <!-- 基本信息 -->
        <div class="section-title"><i class="fa-solid fa-id-card"></i> 基本信息</div>
        <div class="info-grid">
          <div class="info-row">
            <span class="info-label">身份</span>
            <span class="info-value">{{ companion.身份 || '—' }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">阵营</span>
            <span class="info-value">{{ companion.阵营 }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">姿态</span>
            <span class="info-value">{{ companion.状态.当前姿态 }}</span>
          </div>
        </div>
        <div v-if="companion.描述" class="companion-desc">{{ companion.描述 }}</div>

        <!-- 状态条 -->
        <div class="section-title"><i class="fa-solid fa-heart-pulse"></i> 状态</div>
        <div class="vital-row">
          <span class="vital-label"><i class="fa-solid fa-heart"></i> HP</span>
          <div class="vital-track">
            <div class="vital-fill hp" :style="{ width: companion.状态.生命值 + '%' }"></div>
          </div>
          <span class="vital-num">{{ companion.状态.生命值 }}</span>
        </div>
        <div class="vital-row">
          <span class="vital-label"><i class="fa-solid fa-shield"></i> 甲</span>
          <div class="vital-track">
            <div class="vital-fill armor" :style="{ width: companion.状态.护甲值 + '%' }"></div>
          </div>
          <span class="vital-num">{{ companion.状态.护甲值 }}</span>
        </div>
        <div v-if="Object.keys(companion.状态.状态效果).length" class="status-effects">
          <span
            v-for="(desc, name) in companion.状态.状态效果"
            :key="name"
            class="effect-tag"
            :title="desc"
          >{{ name }}</span>
        </div>

        <!-- 子标签：装备 / 义体 -->
        <div class="sub-tabs">
          <button
            class="sub-tab"
            :class="{ active: subTab === 'equip' }"
            @click="subTab = 'equip'"
          >
            <i class="fa-solid fa-shield-halved"></i> 装备
          </button>
          <button
            class="sub-tab"
            :class="{ active: subTab === 'cyber' }"
            @click="subTab = 'cyber'"
          >
            <i class="fa-solid fa-microchip"></i> 义体
          </button>
        </div>

        <!-- 装备子面板 -->
        <div v-if="subTab === 'equip'">
          <div class="equip-section-label">武器</div>
          <div class="equip-grid">
            <div
              v-for="slot in weaponSlots"
              :key="slot"
              class="equip-card"
              :class="{ empty: isEmptyEquip(companion.装备栏[slot]), [rarityClass(companion.装备栏[slot].稀有度)]: true }"
            >
              <div class="slot-label">{{ slot }}</div>
              <div class="equip-name">{{ companion.装备栏[slot].名称 }}</div>
              <div v-if="!isEmptyEquip(companion.装备栏[slot])" class="equip-meta">
                <span :class="'rarity-' + rarityClass(companion.装备栏[slot].稀有度)">{{ companion.装备栏[slot].稀有度 }}</span>
                <span>{{ companion.装备栏[slot].状态 }}</span>
              </div>
            </div>
          </div>
          <div class="equip-section-label">防具与配件</div>
          <div class="equip-grid">
            <div
              v-for="slot in armorSlots"
              :key="slot"
              class="equip-card"
              :class="{ empty: isEmptyEquip(companion.装备栏[slot]), [rarityClass(companion.装备栏[slot].稀有度)]: true }"
            >
              <div class="slot-label">{{ slot }}</div>
              <div class="equip-name">{{ companion.装备栏[slot].名称 }}</div>
              <div v-if="!isEmptyEquip(companion.装备栏[slot])" class="equip-meta">
                <span :class="'rarity-' + rarityClass(companion.装备栏[slot].稀有度)">{{ companion.装备栏[slot].稀有度 }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 义体子面板 -->
        <div v-if="subTab === 'cyber'" class="slot-grid">
          <div
            v-for="(item, slot) in companion.义体栏"
            :key="slot"
            class="cyber-slot"
            :class="{ empty: item.名称 === '空槽', [rarityClass(item.等级)]: true }"
            @click="toggleCyber(slot as string)"
          >
            <div class="slot-header">
              <span class="slot-icon">{{ cyberIcon(slot as string) }}</span>
              <span class="slot-name">{{ slot }}</span>
            </div>
            <div class="item-name">{{ item.名称 }}</div>
            <div v-if="expandedCyber === slot && item.名称 !== '空槽'" class="item-detail">
              <div class="detail-row"><span>等级</span><span :class="'rarity-' + rarityClass(item.等级)">{{ item.等级 }}</span></div>
              <div class="detail-row"><span>状态</span><span>{{ item.状态 }}</span></div>
              <div v-if="item.描述" class="item-desc">{{ item.描述 }}</div>
            </div>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useDataStore } from '../store';

const store = useDataStore();

const companionNames = computed(() => Object.keys(store.data.同伴列表));
const selected = ref<string | null>(null);
const subTab = ref<'equip' | 'cyber'>('equip');
const expandedCyber = ref<string | null>(null);

const companion = computed(() =>
  selected.value ? store.data.同伴列表[selected.value] : null,
);

function selectCompanion(name: string) {
  if (selected.value === name) {
    selected.value = null;
  } else {
    selected.value = name;
    subTab.value = 'equip';
    expandedCyber.value = null;
  }
}

function toggleCyber(slot: string) {
  expandedCyber.value = expandedCyber.value === slot ? null : slot;
}

const weaponSlots = ['主武器', '副武器', '近战武器'] as const;
const armorSlots = ['头部', '身体', '脚部', '饰品一', '饰品二'] as const;

function isEmptyEquip(item: { 名称: string }): boolean {
  return item.名称 === '空手' || item.名称 === '无' || item.名称 === '未装备';
}

function rarityClass(rarity: string): string {
  const map: Record<string, string> = {
    普通: 'common', 非凡: 'uncommon', 稀有: 'rare', 史诗: 'epic', 传奇: 'legendary',
  };
  return map[rarity] || 'common';
}

function cyberIcon(slot: string): string {
  const icons: Record<string, string> = {
    操作系统: '🧠', 神经系统: '⚡', 骨骼: '🦴', 循环系统: '❤️',
    免疫系统: '🛡️', 皮下组织: '🔬', 手部: '✋', 手臂: '💪', 腿部: '🦿',
  };
  return icons[slot] || '⚙️';
}

// 当同伴列表变化时，若当前选中的同伴不再存在则清空
watch(companionNames, names => {
  if (selected.value && !names.includes(selected.value)) {
    selected.value = null;
  }
});
</script>

<style lang="scss" scoped>
.companion-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 32px 0;
  color: var(--c-text-dim);
  font-family: var(--font-cyber);
  font-size: 0.8rem;

  i { font-size: 1.4rem; opacity: 0.5; }
}

/* 同伴选择列表 */
.companion-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.companion-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  color: var(--c-text);
  font-family: var(--font-cyber);
  font-size: 0.8rem;
  cursor: pointer;
  text-align: left;
  transition: all 0.2s;

  &:hover { border-color: var(--c-primary); background: rgba(252, 238, 10, 0.04); }
  &.active { border-color: var(--c-primary); background: rgba(252, 238, 10, 0.08); color: var(--c-primary); }
}

.companion-name { flex: 1; font-weight: 700; }

.companion-faction {
  font-size: 0.65rem;
  color: var(--c-text-dim);
  flex-shrink: 0;
}

.companion-hp {
  font-size: 0.7rem;
  font-family: var(--font-mono);
  color: #e74c3c;
  flex-shrink: 0;

  i { margin-right: 2px; font-size: 0.6rem; }
}

/* 基本信息 */
.section-title {
  font-family: var(--font-cyber);
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--c-primary);
  text-transform: uppercase;
  letter-spacing: 1px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--c-border);
  margin-top: 4px;

  i { margin-right: 4px; font-size: 0.7rem; }
}

.info-grid {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
  font-family: var(--font-mono);
}

.info-label { color: var(--c-text-dim); }
.info-value { color: var(--c-text); }

.companion-desc {
  font-size: 0.68rem;
  color: var(--c-text-dim);
  font-style: italic;
  padding: 4px 0;
  border-top: 1px dashed var(--c-border);
}

/* 状态条 */
.vital-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.vital-label {
  width: 28px;
  font-size: 0.65rem;
  font-family: var(--font-cyber);
  color: var(--c-text-dim);
  flex-shrink: 0;

  i { margin-right: 2px; }
}

.vital-track {
  flex: 1;
  height: 6px;
  background: var(--c-border);
  overflow: hidden;
}

.vital-fill {
  height: 100%;
  transition: width 0.4s ease;
  &.hp { background: linear-gradient(90deg, #c0392b, #e74c3c); }
  &.armor { background: linear-gradient(90deg, #2980b9, #3498db); }
}

.vital-num {
  width: 26px;
  font-size: 0.65rem;
  font-family: var(--font-mono);
  color: var(--c-text);
  text-align: right;
  flex-shrink: 0;
}

.status-effects {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 4px;
}

.effect-tag {
  padding: 1px 6px;
  background: rgba(252, 238, 10, 0.1);
  border: 1px solid var(--c-primary);
  font-size: 0.62rem;
  font-family: var(--font-cyber);
  color: var(--c-primary);
  cursor: default;
}

/* 子标签 */
.sub-tabs {
  display: flex;
  gap: 0;
  border-bottom: 1px solid var(--c-border);
  margin-top: 4px;
}

.sub-tab {
  flex: 1;
  padding: 5px 0;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  color: var(--c-text-dim);
  font-family: var(--font-cyber);
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  text-transform: uppercase;

  i { margin-right: 4px; font-size: 0.65rem; }

  &:hover { color: var(--c-primary); }
  &.active { color: var(--c-primary); border-bottom-color: var(--c-primary); }
}

/* 装备子面板 */
.equip-section-label {
  font-family: var(--font-cyber);
  font-size: 0.68rem;
  color: var(--c-text-dim);
  text-transform: uppercase;
  letter-spacing: 1px;
  margin: 6px 0 4px;
}

.equip-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 5px;
  margin-bottom: 4px;
}

.equip-card {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  padding: 6px;
  transition: border-color 0.2s;

  &:hover { border-color: var(--c-primary); }
  &.empty { opacity: 0.45; }
  &.uncommon { border-left: 2px solid var(--c-rarity-uncommon); }
  &.rare { border-left: 2px solid var(--c-rarity-rare); }
  &.epic { border-left: 2px solid var(--c-rarity-epic); }
  &.legendary { border-left: 2px solid var(--c-rarity-legendary); }
}

.slot-label {
  font-family: var(--font-cyber);
  font-size: 0.58rem;
  color: var(--c-text-dim);
  text-transform: uppercase;
  margin-bottom: 2px;
}

.equip-name {
  font-family: var(--font-cyber);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--c-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.equip-meta {
  display: flex;
  gap: 6px;
  margin-top: 2px;
  font-size: 0.6rem;
  font-family: var(--font-mono);
  color: var(--c-text-dim);
}

/* 义体子面板 */
.slot-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 5px;
}

.cyber-slot {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  padding: 5px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover { border-color: var(--c-primary); }
  &.empty { opacity: 0.5; }
  &.uncommon { border-left: 2px solid var(--c-rarity-uncommon); }
  &.rare { border-left: 2px solid var(--c-rarity-rare); }
  &.epic { border-left: 2px solid var(--c-rarity-epic); }
  &.legendary { border-left: 2px solid var(--c-rarity-legendary); }
}

.slot-header {
  display: flex;
  align-items: center;
  gap: 3px;
  margin-bottom: 2px;
}

.slot-icon { font-size: 0.75rem; }

.slot-name {
  font-family: var(--font-cyber);
  font-size: 0.58rem;
  color: var(--c-text-dim);
  text-transform: uppercase;
}

.item-name {
  font-family: var(--font-cyber);
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--c-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-detail {
  margin-top: 3px;
  padding-top: 3px;
  border-top: 1px solid var(--c-border);
  animation: fadeIn 0.2s;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.6rem;
  color: var(--c-text-dim);
  font-family: var(--font-mono);
}

.item-desc {
  font-size: 0.6rem;
  color: var(--c-text-dim);
  margin-top: 2px;
  font-style: italic;
}

.rarity-uncommon { color: var(--c-rarity-uncommon); }
.rarity-rare { color: var(--c-rarity-rare); }
.rarity-epic { color: var(--c-rarity-epic); }
.rarity-legendary { color: var(--c-rarity-legendary); }

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@media (max-width: 400px) {
  .slot-grid { grid-template-columns: repeat(2, 1fr); }
  .equip-grid { grid-template-columns: repeat(2, 1fr); }
}
</style>
