<template>
  <nav class="tabs">
    <button
      v-for="tab in props.tabs"
      :key="tab.id"
      class="tab-btn"
      :class="{ active: model === tab.id }"
      @click="toggleTab(tab.id)"
    >
      <i v-if="tab.icon" :class="tab.icon" class="tab-icon"></i>
      {{ tab.label }}
    </button>
  </nav>
</template>

<script setup lang="ts">
const props = defineProps<{
  tabs: { id: string; label: string; icon?: string }[];
}>();

const model = defineModel<string | null>({ required: true });

function toggleTab(id: string) {
  model.value = model.value === id ? null : id;
}
</script>

<style lang="scss" scoped>
.tabs {
  display: flex;
  background: var(--c-surface);
  border-top: 1px solid var(--c-primary);
  border-bottom: 1px solid var(--c-border);
  overflow-x: auto;
  scrollbar-width: none;
  &::-webkit-scrollbar { display: none; }
}

.tab-btn {
  flex: 1;
  padding: 8px 4px;
  border: none;
  background: transparent;
  color: var(--c-text-dim);
  font-family: var(--font-cyber);
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  white-space: nowrap;
  border-right: 1px solid var(--c-border);
  position: relative;

  &:last-child { border-right: none; }

  &:hover {
    color: var(--c-primary);
    background: rgba(252, 238, 10, 0.05);
  }

  &.active {
    color: #000;
    background: var(--c-primary);
    text-shadow: none;
    font-weight: 700;

    &::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 10%;
      right: 10%;
      height: 2px;
      background: #000;
    }
  }
}

.tab-icon {
  margin-right: 4px;
  font-size: 0.75rem;
}
</style>
