<template>
  <div class="status-panel">
    <!-- 世界信息 -->
    <div class="section-title"><i class="fa-solid fa-globe"></i> 世界</div>
    <div class="world-grid">
      <div class="world-item">
        <span class="w-label">时间</span>
        <span class="w-value">{{ store.data.世界.当前时间 }}</span>
      </div>
      <div class="world-item">
        <span class="w-label">地点</span>
        <span class="w-value">{{ store.data.世界.当前地点 }}</span>
      </div>
      <div class="world-item">
        <span class="w-label">天气</span>
        <span class="w-value">{{ store.data.世界.天气 }}</span>
      </div>
    </div>

    <!-- 状态效果 -->
    <div class="section-title"><i class="fa-solid fa-fire-flame-curved"></i> 状态效果</div>
    <div v-if="!_.isEmpty(store.data.主角.状态.状态效果)" class="effects-list">
      <div v-for="(desc, name) in store.data.主角.状态.状态效果" :key="name" class="effect-chip">
        <span class="effect-name">{{ name }}</span>
        <span class="effect-desc">{{ desc }}</span>
      </div>
    </div>
    <div v-else class="empty-hint">无异常状态</div>

    <!-- 近期事务 -->
    <div v-if="!_.isEmpty(store.data.世界.近期事务)">
      <div class="section-title"><i class="fa-solid fa-newspaper"></i> 近期事务</div>
      <div class="affairs-list">
        <div v-for="(desc, name) in store.data.世界.近期事务" :key="name" class="affair-item">
          <span class="affair-name">{{ name }}</span>
          <span class="affair-desc">{{ desc }}</span>
        </div>
      </div>
    </div>

    <!-- 关系网 -->
    <div class="section-title"><i class="fa-solid fa-users"></i> 关系网</div>
    <div v-if="!_.isEmpty(store.data.关系网)" class="relations-list">
      <div v-for="(npc, name) in store.data.关系网" :key="name" class="relation-row">
        <div class="rel-name">{{ name }}</div>
        <div class="rel-info">
          <span class="rel-faction">{{ npc.阵营 }}</span>
          <span v-if="npc.身份" class="rel-identity">{{ npc.身份 }}</span>
        </div>
        <div class="rel-bar-container">
          <div class="rel-bar-track">
            <div class="rel-bar-fill" :class="npc.关系值 >= 0 ? 'positive' : 'negative'" :style="relBarStyle(npc.关系值)"></div>
          </div>
          <span class="rel-val" :class="npc.关系值 >= 0 ? 'positive' : 'negative'">{{ npc.关系值 > 0 ? '+' : '' }}{{ npc.关系值 }}</span>
        </div>
      </div>
    </div>
    <div v-else class="empty-hint">尚无已知联系人</div>
  </div>
</template>

<script setup lang="ts">
import _ from 'lodash';
import { useDataStore } from '../store';

const store = useDataStore();

function relBarStyle(val: number) {
  const abs = Math.abs(val);
  const pct = (abs / 100) * 50;
  if (val >= 0) {
    return { left: '50%', width: pct + '%' };
  } else {
    return { right: '50%', width: pct + '%' };
  }
}
</script>

<style lang="scss" scoped>
.status-panel {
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

/* 世界 */
.world-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.world-item {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  padding: 6px;
}

.w-label {
  display: block;
  font-family: var(--font-cyber);
  font-size: 0.6rem;
  color: var(--c-text-dim);
  text-transform: uppercase;
  margin-bottom: 2px;
}

.w-value {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--c-text);
}

/* 状态效果 */
.effects-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.effect-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  background: rgba(255, 45, 212, 0.1);
  border: 1px solid var(--c-magenta);
  font-size: 0.7rem;
}

.effect-name {
  font-family: var(--font-cyber);
  font-weight: 600;
  color: var(--c-magenta);
}

.effect-desc {
  font-family: var(--font-mono);
  color: var(--c-text-dim);
  font-size: 0.6rem;
}

/* 近期事务 */
.affairs-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.affair-item {
  padding: 4px 8px;
  background: var(--c-surface);
  border-left: 2px solid var(--c-yellow);
}

.affair-name {
  font-family: var(--font-cyber);
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--c-yellow);
  display: block;
}

.affair-desc {
  font-size: 0.65rem;
  color: var(--c-text-dim);
}

/* 关系网 */
.relations-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.relation-row {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 8px;
  align-items: center;
  padding: 4px 6px;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
}

.rel-name {
  font-family: var(--font-cyber);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--c-text);
  white-space: nowrap;
}

.rel-info {
  display: flex;
  gap: 6px;
  font-size: 0.6rem;
  color: var(--c-text-dim);
  font-family: var(--font-mono);
}

.rel-faction { color: var(--c-text-dim); }
.rel-identity { color: var(--c-primary); }

.rel-bar-container {
  display: flex;
  align-items: center;
  gap: 4px;
}

.rel-bar-track {
  width: 60px;
  height: 4px;
  background: var(--c-border);
  position: relative;
  overflow: hidden;
}

.rel-bar-fill {
  position: absolute;
  top: 0;
  height: 100%;
  transition: width 0.3s;

  &.positive { background: var(--c-green); }
  &.negative { background: var(--c-red); }
}

.rel-val {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  font-weight: 600;
  width: 28px;
  text-align: right;

  &.positive { color: var(--c-green); }
  &.negative { color: var(--c-red); }
}

.empty-hint {
  font-size: 0.72rem;
  color: var(--c-text-dim);
  font-family: var(--font-cyber);
  padding: 4px 0;
}

@media (max-width: 400px) {
  .world-grid { grid-template-columns: 1fr; }
  .relation-row { grid-template-columns: 1fr; gap: 2px; }
}
</style>
