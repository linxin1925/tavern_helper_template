<template>
  <div class="vehicle-panel">
    <div class="section-title"><i class="fa-solid fa-car-side"></i> 载具</div>

    <div v-if="!_.isEmpty(vehicles)">
      <div v-for="veh in vehicles" :key="veh.name" class="veh-card" :class="statusClass(veh.data.状态)">
        <div class="veh-header">
          <i class="fa-solid fa-car"></i>
          <span class="veh-name">{{ veh.name }}</span>
          <span class="veh-rarity" :class="rarityClass(veh.data.稀有度)">{{ veh.data.稀有度 }}</span>
          <span class="veh-status">{{ veh.data.状态 }}</span>
        </div>
        <div class="veh-meta">
          <span v-if="veh.data.类型" class="veh-type">
            <i class="fa-solid fa-gauge"></i>{{ veh.data.类型 }}
          </span>
        </div>
        <div v-if="veh.data.描述" class="veh-desc">{{ veh.data.描述 }}</div>
        <div v-if="veh.data.价值" class="veh-value">
          <i class="fa-solid fa-coins"></i>
          <span>€${{ formatNum(veh.data.价值) }}</span>
        </div>
      </div>
    </div>
    <div v-else class="empty-state">
      <i class="fa-solid fa-car-burst"></i> 名下无载具
    </div>
  </div>
</template>

<script setup lang="ts">
import _ from 'lodash';
import { useDataStore } from '../store';

const store = useDataStore();

function isValidVeh(name: string, data: any): boolean {
  if (!name || !name.trim()) return false;
  if (!data || typeof data !== 'object') return false;
  return true;
}

const vehicles = computed(() => {
  return Object.entries(store.data.载具 as Record<string, any>)
    .filter(([name, data]) => isValidVeh(name, data))
    .map(([name, data]) => ({ name, data }));
});

function statusClass(status: string): string {
  if (status === '已出售' || status === '被扣押' || status === '已损毁') return 'inactive';
  if (status === '需维修') return 'warning';
  return 'active';
}

function rarityClass(rarity: string): string {
  const map: Record<string, string> = {
    普通: 'r-common', 非凡: 'r-uncommon', 稀有: 'r-rare', 史诗: 'r-epic', 传奇: 'r-legendary',
  };
  return map[rarity] || 'r-common';
}

function formatNum(v: number): string {
  return (v >= 10000 ? (v / 1000).toFixed(1) + 'K' : v.toLocaleString());
}
</script>

<style lang="scss" scoped>
.vehicle-panel {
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

.veh-card {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  padding: 8px;
  border-left: 3px solid var(--c-cyan);
  transition: border-color 0.2s;

  &.inactive { border-left-color: var(--c-text-dim); opacity: 0.55; }
  &.warning { border-left-color: var(--c-orange); }

  & + & { margin-top: 4px; }
}

.veh-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;

  > i { color: var(--c-primary); font-size: 0.7rem; }
}

.veh-name {
  flex: 1;
  font-family: var(--font-cyber);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--c-text);
}

.veh-rarity {
  font-family: var(--font-cyber);
  font-size: 0.55rem;
  font-weight: 700;
  padding: 1px 5px;
  text-transform: uppercase;
  letter-spacing: 0.5px;

  &.r-common { background: var(--c-text-dim); color: #000; }
  &.r-uncommon { background: var(--c-cyan); color: #000; }
  &.r-rare { background: var(--c-magenta); color: #fff; }
  &.r-epic { background: var(--c-purple, #a855f7); color: #fff; }
  &.r-legendary { background: var(--c-yellow); color: #000; }
}

.veh-status {
  font-family: var(--font-mono);
  font-size: 0.6rem;
  color: var(--c-text-dim);
}

.veh-meta {
  display: flex;
  gap: 8px;
  margin-bottom: 2px;
}

.veh-type {
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: 0.65rem;
  color: var(--c-text-dim);
  font-family: var(--font-mono);

  i { font-size: 0.55rem; }
}

.veh-desc {
  font-size: 0.7rem;
  color: var(--c-text-dim);
  margin-bottom: 4px;
  line-height: 1.3;
}

.veh-value {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.65rem;
  color: var(--c-yellow);
  font-family: var(--font-mono);

  i { font-size: 0.55rem; }
}

.empty-state {
  text-align: center;
  color: var(--c-text-dim);
  padding: 16px;
  font-family: var(--font-cyber);
  font-size: 0.8rem;

  i { margin-right: 4px; }
}
</style>
