<template>
  <div class="header">
    <div class="city-banner">
      <span class="city-title">NIGHT CITY</span>
      <span class="city-sub">PERSONAL DATALINK</span>
    </div>
    <div class="identity">
      <div class="name-row">
        <span class="name">{{ store.data.主角.姓名 }}</span>
        <span class="origin-badge"><span class="origin-label">出身</span>{{ origin }}</span>
      </div>
      <div class="posture">{{ store.data.主角.状态.当前姿态 }}</div>
    </div>
    <div class="stats-row">
      <div class="stat-chip">
        <span class="stat-label">欧元币</span>
        <span class="stat-icon">€$</span>
        <span class="stat-val eddies">{{ formatEddies(store.data.钱包.欧元币) }}</span>
      </div>
      <div class="stat-chip">
        <span class="stat-label">声望</span>
        <i class="fa-solid fa-star"></i>
        <span class="stat-val rep">{{ store.data.钱包.街头声望 }}</span>
        <span class="stat-max">/50</span>
      </div>
      <div class="stat-chip" :class="honorClass">
        <span class="stat-label">荣誉</span>
        <i class="fa-solid fa-scale-balanced"></i>
        <span class="stat-val">{{ store.data.钱包.荣誉值 > 0 ? '+' : '' }}{{ store.data.钱包.荣誉值 }}</span>
      </div>
      <div class="stat-chip wanted" :class="wantedClass">
        <span class="stat-label">通缉</span>
        <i class="fa-solid fa-shield-halved"></i>
        <span class="stat-val">{{ store.data.主角.状态.通缉等级 }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDataStore } from '../store';

const store = useDataStore();

/** 出身在 msg0 设定后不会变，直接从 msg0 读取避免后续楼层 fallback 到默认值 */
const origin = computed(() => {
  const msg0 = Mvu.getMvuData({ type: 'message', message_id: 0 });
  return _.get(msg0, 'stat_data.主角.出身') || store.data.主角.出身;
});

function formatEddies(v: number): string {
  return v >= 10000 ? (v / 1000).toFixed(1) + 'K' : v.toLocaleString();
}

const honorClass = computed(() => {
  const v = store.data.钱包.荣誉值;
  if (v >= 30) return 'honor-good';
  if (v <= -30) return 'honor-evil';
  return 'honor-neutral';
});

const wantedClass = computed(() => {
  const level = store.data.主角.状态.通缉等级;
  if (level === 'MaxTac出动') return 'wanted-max';
  if (level === '正在通缉') return 'wanted-high';
  if (level === '治安关注') return 'wanted-low';
  return '';
});
</script>

<style lang="scss" scoped>
.header {
  padding: 0;
  background: var(--c-bg);
  border-bottom: 2px solid var(--c-primary);
}

.city-banner {
  background: var(--c-primary);
  padding: 10px 20px;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.city-title {
  font-family: 'Orbitron', var(--font-cyber);
  font-size: 1.1rem;
  font-weight: 700;
  color: #000;
  letter-spacing: 6px;
  text-transform: uppercase;
}

.city-sub {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: rgba(0, 0, 0, 0.5);
  letter-spacing: 3px;
  text-transform: uppercase;
}

.identity {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px 8px;
}

.name-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.name {
  font-family: var(--font-cyber);
  font-size: 1.6rem;
  font-weight: 700;
  color: var(--c-primary);
  text-shadow: 0 0 12px rgba(252, 238, 10, 0.3);
}

.origin-badge {
  font-size: 0.7rem;
  padding: 2px 8px;
  border: 1px solid var(--c-primary);
  color: var(--c-primary);
  font-family: var(--font-cyber);
  text-transform: uppercase;
  letter-spacing: 1px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.origin-label {
  font-size: 0.6rem;
  color: var(--c-text-dim);
  font-family: var(--font-mono);
  text-transform: none;
  letter-spacing: 0;
}

.posture {
  font-size: 0.8rem;
  color: var(--c-text-dim);
  font-family: var(--font-mono);
}

.stats-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 0 20px 14px;
}

.stat-chip {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  font-family: var(--font-mono);
  font-size: 0.85rem;
  color: var(--c-text);

  i { font-size: 0.7rem; color: var(--c-text-dim); }
}

.stat-icon {
  font-weight: 700;
  color: var(--c-yellow);
  font-size: 0.9rem;
}

.stat-val.eddies { color: var(--c-yellow); font-weight: 600; }
.stat-val.rep { color: var(--c-primary); }
.stat-label { color: var(--c-text-dim); font-size: 0.7rem; }

.honor-good .stat-val { color: var(--c-green); }
.honor-evil .stat-val { color: var(--c-red); }
.honor-neutral .stat-val { color: var(--c-text-dim); }

.wanted { transition: all 0.3s; }
.wanted-low { border-color: var(--c-yellow); }
.wanted-low .stat-val { color: var(--c-yellow); }
.wanted-high { border-color: var(--c-orange); background: rgba(255, 107, 0, 0.1); }
.wanted-high .stat-val { color: var(--c-orange); }
.wanted-max {
  border-color: var(--c-red);
  background: rgba(255, 0, 68, 0.15);
  animation: pulse-red 1.5s ease-in-out infinite;
}
.wanted-max .stat-val { color: var(--c-red); font-weight: 700; }

@keyframes pulse-red {
  0%, 100% { box-shadow: 0 0 4px rgba(255, 0, 68, 0.3); }
  50% { box-shadow: 0 0 12px rgba(255, 0, 68, 0.6); }
}
</style>
