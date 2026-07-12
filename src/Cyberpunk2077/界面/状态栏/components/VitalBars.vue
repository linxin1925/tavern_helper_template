<template>
  <div class="vitals">
    <div class="bar-row" v-for="bar in bars" :key="bar.key">
      <span class="bar-label">{{ bar.label }}</span>
      <div class="bar-track">
        <div class="bar-fill" :style="{ width: bar.value + '%', background: bar.color }" :class="{ danger: bar.danger }"></div>
      </div>
      <span class="bar-val" :style="{ color: bar.color }">{{ bar.value }}</span>
    </div>
    <div v-if="store.data.主角.状态.$狂暴警告" class="cyberpsychosis-warn">
      <i class="fa-solid fa-skull-crossbones"></i>
      义体综合症：{{ store.data.主角.状态.$综合症等级 }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDataStore } from '../store';

const store = useDataStore();

const bars = computed(() => [
  {
    key: 'hp',
    label: 'HP',
    value: store.data.主角.状态.生命值,
    color: store.data.主角.状态.生命值 <= 25 ? 'var(--c-red)' : 'var(--c-green)',
    danger: store.data.主角.状态.生命值 <= 25,
  },
  {
    key: 'armor',
    label: '护甲',
    value: store.data.主角.状态.护甲值,
    color: 'var(--c-cyan)',
    danger: false,
  },
  {
    key: 'stamina',
    label: '耐力',
    value: store.data.主角.状态.耐力值,
    color: '#f59e0b',
    danger: store.data.主角.状态.耐力值 <= 20,
  },
  {
    key: 'stress',
    label: '精神',
    value: store.data.主角.状态.精神压力,
    color: store.data.主角.状态.精神压力 >= 70 ? 'var(--c-magenta)' : '#a78bfa',
    danger: store.data.主角.状态.精神压力 >= 70,
  },
  {
    key: 'cyber',
    label: '综合症',
    value: store.data.主角.状态.义体综合症倾向,
    color: store.data.主角.状态.义体综合症倾向 >= 80 ? 'var(--c-red)' : store.data.主角.状态.义体综合症倾向 >= 50 ? 'var(--c-orange)' : 'var(--c-text-dim)',
    danger: store.data.主角.状态.义体综合症倾向 >= 80,
  },
]);
</script>

<style lang="scss" scoped>
.vitals {
  padding: 12px 20px;
  background: var(--c-surface);
  border-bottom: 1px solid var(--c-border);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bar-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bar-label {
  width: 48px;
  font-family: var(--font-cyber);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--c-text-dim);
  text-transform: uppercase;
  text-align: right;
  flex-shrink: 0;
}

.bar-track {
  flex: 1;
  height: 10px;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  transition: width 0.5s ease, background 0.3s;
  position: relative;

  &.danger {
    animation: bar-flash 1s ease-in-out infinite;
  }
}

.bar-val {
  width: 34px;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  font-weight: 600;
  text-align: right;
  flex-shrink: 0;
}

.cyberpsychosis-warn {
  margin-top: 4px;
  padding: 6px 10px;
  background: rgba(255, 0, 68, 0.15);
  border: 1px solid var(--c-red);
  color: var(--c-red);
  font-family: var(--font-cyber);
  font-size: 0.85rem;
  font-weight: 600;
  text-align: center;
  animation: pulse-red 1.5s ease-in-out infinite;

  i { margin-right: 6px; }
}

@keyframes bar-flash {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

@keyframes pulse-red {
  0%, 100% { box-shadow: 0 0 4px rgba(255, 0, 68, 0.3); }
  50% { box-shadow: 0 0 12px rgba(255, 0, 68, 0.6); }
}
</style>
