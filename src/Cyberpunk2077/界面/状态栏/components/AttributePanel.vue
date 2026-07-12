<template>
  <div class="attr-panel">
    <!-- 五大属性 -->
    <div class="section-title"><i class="fa-solid fa-diamond"></i> 属性</div>
    <div class="attr-grid">
      <div v-for="(val, key) in store.data.主角.属性" :key="key" class="attr-card">
        <div class="attr-name">{{ key }}</div>
        <div class="attr-value">{{ val }}</div>
        <div class="attr-bar-track">
          <div class="attr-bar-fill" :style="{ width: ((val - 3) / 17 * 100) + '%' }"></div>
        </div>
      </div>
    </div>

    <!-- 十二技能 -->
    <div class="section-title"><i class="fa-solid fa-bolt"></i> 技能</div>
    <div class="skill-list">
      <div v-for="(val, key) in store.data.主角.技能" :key="key" class="skill-row">
        <span class="skill-name">{{ key }}</span>
        <div class="skill-bar-track">
          <div class="skill-bar-fill" :style="{ width: (val / 20 * 100) + '%' }"></div>
        </div>
        <span class="skill-val">{{ val }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDataStore } from '../store';

const store = useDataStore();
</script>

<style lang="scss" scoped>
.attr-panel {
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

/* 属性 5 格 */
.attr-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
}

.attr-card {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  padding: 6px;
  text-align: center;
  transition: border-color 0.2s;

  &:hover { border-color: var(--c-primary); }
}

.attr-name {
  font-family: var(--font-cyber);
  font-size: 0.65rem;
  color: var(--c-text-dim);
  text-transform: uppercase;
  margin-bottom: 2px;
}

.attr-value {
  font-family: var(--font-mono);
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--c-primary);
  text-shadow: 0 0 6px rgba(252, 238, 10, 0.3);
}

.attr-bar-track {
  height: 3px;
  background: var(--c-border);
  margin-top: 4px;
  overflow: hidden;
}

.attr-bar-fill {
  height: 100%;
  background: var(--c-primary);
  transition: width 0.4s ease;
}

/* 技能 12 行 */
.skill-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.skill-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 2px 0;
}

.skill-name {
  width: 60px;
  font-family: var(--font-cyber);
  font-size: 0.7rem;
  color: var(--c-text);
  flex-shrink: 0;
  text-align: right;
}

.skill-bar-track {
  flex: 1;
  height: 5px;
  background: var(--c-border);
  overflow: hidden;
}

.skill-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--c-primary-dim), var(--c-primary));
  transition: width 0.4s ease;
}

.skill-val {
  width: 20px;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--c-text);
  text-align: right;
  flex-shrink: 0;
}

@media (max-width: 400px) {
  .attr-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
