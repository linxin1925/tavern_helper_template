<template>
  <div class="cyber-panel">
    <div class="section-title"><i class="fa-solid fa-microchip"></i> 义体植入</div>
    <div class="slot-grid">
      <div
        v-for="(item, slot) in store.data.主角.义体栏"
        :key="slot"
        class="cyber-slot"
        :class="{ empty: item.名称 === '空槽', [rarityClass(item.等级)]: true }"
        @click="toggleExpand(slot as string)"
      >
        <div class="slot-header">
          <span class="slot-icon">{{ slotIcon(slot as string) }}</span>
          <span class="slot-name">{{ slot }}</span>
        </div>
        <div class="item-name">{{ item.名称 }}</div>
        <div v-if="expanded === slot && item.名称 !== '空槽'" class="item-detail">
          <div class="detail-row"><span>等级</span><span :class="'rarity-' + rarityClass(item.等级)">{{ item.等级 }}</span></div>
          <div class="detail-row"><span>状态</span><span>{{ item.状态 }}</span></div>
          <div v-if="item.描述" class="item-desc">{{ item.描述 }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDataStore } from '../store';

const store = useDataStore();
const expanded = ref<string | null>(null);

function toggleExpand(slot: string) {
  expanded.value = expanded.value === slot ? null : slot;
}

function slotIcon(slot: string): string {
  const icons: Record<string, string> = {
    操作系统: '🧠', 神经系统: '⚡', 骨骼: '🦴', 循环系统: '❤️',
    免疫系统: '🛡️', 皮下组织: '🔬', 手部: '✋', 手臂: '💪', 腿部: '🦿',
  };
  return icons[slot] || '⚙️';
}

function rarityClass(rarity: string): string {
  const map: Record<string, string> = {
    普通: 'common', 非凡: 'uncommon', 稀有: 'rare', 史诗: 'epic', 传奇: 'legendary',
  };
  return map[rarity] || 'common';
}
</script>

<style lang="scss" scoped>
.cyber-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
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

.slot-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.cyber-slot {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  padding: 6px;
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
  gap: 4px;
  margin-bottom: 2px;
}

.slot-icon { font-size: 0.8rem; }

.slot-name {
  font-family: var(--font-cyber);
  font-size: 0.6rem;
  color: var(--c-text-dim);
  text-transform: uppercase;
}

.item-name {
  font-family: var(--font-cyber);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--c-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-detail {
  margin-top: 4px;
  padding-top: 4px;
  border-top: 1px solid var(--c-border);
  animation: fadeIn 0.2s;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.65rem;
  color: var(--c-text-dim);
  font-family: var(--font-mono);
}

.item-desc {
  font-size: 0.65rem;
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
  .slot-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
