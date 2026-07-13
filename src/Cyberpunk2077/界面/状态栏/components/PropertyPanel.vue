<template>
  <div class="property-panel">
    <div class="section-title"><i class="fa-solid fa-house-chimney"></i> 房产</div>

    <div v-if="!_.isEmpty(properties)">
      <div v-for="prop in properties" :key="prop.name" class="prop-card" :class="statusClass(prop.data.状态)">
        <div class="prop-header">
          <i class="fa-solid fa-house"></i>
          <span class="prop-name">{{ prop.name }}</span>
          <span class="prop-status">{{ prop.data.状态 }}</span>
        </div>
        <div v-if="prop.data.地址" class="prop-addr">
          <i class="fa-solid fa-location-dot"></i>
          <span>{{ prop.data.地址 }}</span>
        </div>
        <div v-if="prop.data.描述" class="prop-desc">{{ prop.data.描述 }}</div>
        <div v-if="prop.data.价值" class="prop-value">
          <i class="fa-solid fa-coins"></i>
          <span>€${{ formatNum(prop.data.价值) }}</span>
        </div>
      </div>
    </div>
    <div v-else class="empty-state">
      <i class="fa-solid fa-house-circle-xmark"></i> 名下无房产
    </div>
  </div>
</template>

<script setup lang="ts">
import _ from 'lodash';
import { useDataStore } from '../store';

const store = useDataStore();

function isValidProp(name: string, data: any): boolean {
  if (!name || !name.trim()) return false;
  if (!data || typeof data !== 'object') return false;
  return true;
}

const properties = computed(() => {
  return Object.entries(store.data.房产 as Record<string, any>)
    .filter(([name, data]) => isValidProp(name, data))
    .map(([name, data]) => ({ name, data }));
});

function statusClass(status: string): string {
  if (status === '已出售' || status === '被查封' || status === '已损毁') return 'inactive';
  if (status === '需维修') return 'warning';
  return 'active';
}

function formatNum(v: number): string {
  return (v >= 10000 ? (v / 1000).toFixed(1) + 'K' : v.toLocaleString());
}
</script>

<style lang="scss" scoped>
.property-panel {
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

.prop-card {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  padding: 8px;
  border-left: 3px solid var(--c-cyan);
  transition: border-color 0.2s;

  &.inactive { border-left-color: var(--c-text-dim); opacity: 0.55; }
  &.warning { border-left-color: var(--c-orange); }

  & + & { margin-top: 4px; }
}

.prop-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;

  i { color: var(--c-primary); font-size: 0.7rem; }
}

.prop-name {
  flex: 1;
  font-family: var(--font-cyber);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--c-text);
}

.prop-status {
  font-family: var(--font-mono);
  font-size: 0.6rem;
  color: var(--c-text-dim);
}

.prop-addr {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  font-size: 0.65rem;
  color: var(--c-text-dim);
  font-family: var(--font-mono);
  margin-bottom: 2px;

  i { margin-top: 1px; font-size: 0.55rem; width: 12px; flex-shrink: 0; }
}

.prop-desc {
  font-size: 0.7rem;
  color: var(--c-text-dim);
  margin-bottom: 4px;
  line-height: 1.3;
}

.prop-value {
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
