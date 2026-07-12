<template>
  <div class="quest-panel">
    <div class="section-title"><i class="fa-solid fa-list-check"></i> 任务</div>

    <div v-if="!_.isEmpty(sortedQuests)">
      <div v-for="quest in sortedQuests" :key="quest.name" class="quest-card" :class="statusClass(quest.data.状态)">
        <div class="quest-header">
          <span class="quest-type" :class="typeClass(quest.data.类型)">{{ quest.data.类型 }}</span>
          <span class="quest-name">{{ quest.name }}</span>
          <span class="quest-status">{{ quest.data.状态 }}</span>
        </div>
        <div v-if="quest.data.说明" class="quest-desc">{{ quest.data.说明 }}</div>
        <div class="quest-details">
          <div v-if="quest.data.目标" class="detail-item">
            <i class="fa-solid fa-bullseye"></i>
            <span>{{ quest.data.目标 }}</span>
          </div>
          <div v-if="quest.data.奖励" class="detail-item reward">
            <i class="fa-solid fa-gift"></i>
            <span>{{ quest.data.奖励 }}</span>
          </div>
          <div v-if="quest.data.失败后果" class="detail-item penalty">
            <i class="fa-solid fa-skull"></i>
            <span>{{ quest.data.失败后果 }}</span>
          </div>
        </div>
      </div>
    </div>
    <div v-else class="empty-state">
      <i class="fa-solid fa-clipboard"></i> 暂无任务
    </div>
  </div>
</template>

<script setup lang="ts">
import _ from 'lodash';
import { useDataStore } from '../store';

const store = useDataStore();

// 过滤无效任务条目：
// 1. 任务名为空 / 纯空白
// 2. 任务名是叙事编号占位（如 MQ / SQ / MQ.Ⅰ / SQ.1），且说明/目标/奖励 全为空
// 3. value 不是对象 / 核心字段全部缺失
// 4. 已完成 / 已失败 / 已放弃 → 不显示（数据保留，UI 隐藏，对齐创世回廊"无完成状态"设计）
const NARRATIVE_CODE_RE = /^[A-Z]{1,4}([.·_-][\dA-ZⅠ-Ⅻ]+)*$/;
const HIDDEN_STATUSES = new Set(['已完成', '已失败', '已放弃']);
function isValidQuest(name: string, data: any): boolean {
  if (!name || !name.trim()) return false;
  if (!data || typeof data !== 'object') return false;
  const 说明 = (data.说明 || '').trim();
  const 目标 = (data.目标 || '').trim();
  const 奖励 = (data.奖励 || '').trim();
  // 三个核心字段全空 → 视为占位垃圾数据
  if (!说明 && !目标 && !奖励) return false;
  // 任务名是叙事编号（MQ / SQ / MQ.Ⅰ 等），且没有任何实质内容 → 屏蔽
  if (NARRATIVE_CODE_RE.test(name.trim()) && !说明 && !目标) return false;
  // 已完成/失败/放弃的任务不在状态栏显示（保留在数据里供钩子和历史查询）
  if (HIDDEN_STATUSES.has(data.状态)) return false;
  return true;
}

const sortedQuests = computed(() => {
  const entries = Object.entries(store.data.任务列表)
    .filter(([name, data]) => isValidQuest(name, data))
    .map(([name, data]) => ({ name, data }));
  // 按 $time 倒序（既然只显示进行中，不需要按状态分组）
  return _.orderBy(entries, [q => q.data.$time], ['desc']);
});

function statusClass(status: string): string {
  if (status === '已完成') return 'completed';
  if (status === '已失败') return 'failed';
  if (status === '已放弃') return 'abandoned';
  return 'active';
}

function typeClass(type: string): string {
  const map: Record<string, string> = {
    主线: 'main', 支线: 'side', 中间人委托: 'fixer', 流浪委托: 'wander', 每日: 'daily', 临时: 'temp',
  };
  return map[type] || 'side';
}
</script>

<style lang="scss" scoped>
.quest-panel {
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

.quest-card {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  padding: 8px;
  border-left: 3px solid var(--c-cyan);
  transition: border-color 0.2s;

  &.completed { border-left-color: var(--c-green); opacity: 0.7; }
  &.failed { border-left-color: var(--c-red); opacity: 0.6; }
  &.abandoned { border-left-color: var(--c-text-dim); opacity: 0.5; }

  & + & { margin-top: 4px; }
}

.quest-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.quest-type {
  font-family: var(--font-cyber);
  font-size: 0.55rem;
  font-weight: 700;
  padding: 1px 5px;
  text-transform: uppercase;
  letter-spacing: 0.5px;

  &.main { background: var(--c-yellow); color: #000; }
  &.side { background: var(--c-cyan); color: #000; }
  &.fixer { background: var(--c-magenta); color: #fff; }
  &.wander { background: var(--c-green); color: #000; }
  &.daily { background: var(--c-orange); color: #000; }
  &.temp { background: var(--c-text-dim); color: #000; }
}

.quest-name {
  flex: 1;
  font-family: var(--font-cyber);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--c-text);
}

.quest-status {
  font-family: var(--font-mono);
  font-size: 0.6rem;
  color: var(--c-text-dim);
}

.quest-desc {
  font-size: 0.7rem;
  color: var(--c-text-dim);
  margin-bottom: 4px;
  line-height: 1.3;
}

.quest-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.detail-item {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  font-size: 0.65rem;
  color: var(--c-text-dim);
  font-family: var(--font-mono);

  i {
    margin-top: 1px;
    font-size: 0.55rem;
    width: 12px;
    flex-shrink: 0;
  }

  &.reward i { color: var(--c-yellow); }
  &.penalty i { color: var(--c-red); }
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
