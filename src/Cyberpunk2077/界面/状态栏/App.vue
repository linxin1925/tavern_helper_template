<template>
  <div class="cyberpunk-card">
    <CharacterHeader />
    <VitalBars />
    <TabNav v-model="activeTab" :tabs="tabs" />

    <div v-if="activeTab" class="content-area">
      <Transition name="fade" mode="out-in">
        <AttributePanel v-if="activeTab === 'attr'" key="attr" />
        <CyberwarePanel v-else-if="activeTab === 'cyber'" key="cyber" />
        <EquipmentPanel v-else-if="activeTab === 'equip'" key="equip" />
        <InventoryPanel v-else-if="activeTab === 'inv'" key="inv" />
        <StatusPanel v-else-if="activeTab === 'status'" key="status" />
        <QuestPanel v-else-if="activeTab === 'quest'" key="quest" />
        <CompanionPanel v-else-if="activeTab === 'companion'" key="companion" />
        <PropertyPanel v-else-if="activeTab === 'property'" key="property" />
        <VehiclePanel v-else-if="activeTab === 'vehicle'" key="vehicle" />
      </Transition>
    </div>

    <!-- 扫描线装饰 -->
    <div class="scanline"></div>
  </div>
</template>

<script setup lang="ts">
import AttributePanel from './components/AttributePanel.vue';
import CharacterHeader from './components/CharacterHeader.vue';
import CompanionPanel from './components/CompanionPanel.vue';
import CyberwarePanel from './components/CyberwarePanel.vue';
import EquipmentPanel from './components/EquipmentPanel.vue';
import InventoryPanel from './components/InventoryPanel.vue';
import PropertyPanel from './components/PropertyPanel.vue';
import QuestPanel from './components/QuestPanel.vue';
import StatusPanel from './components/StatusPanel.vue';
import TabNav from './components/TabNav.vue';
import VehiclePanel from './components/VehiclePanel.vue';
import VitalBars from './components/VitalBars.vue';

const tabs = [
  { id: 'attr', label: '属性', icon: 'fa-solid fa-diamond' },
  { id: 'cyber', label: '义体', icon: 'fa-solid fa-microchip' },
  { id: 'equip', label: '装备', icon: 'fa-solid fa-shield-halved' },
  { id: 'inv', label: '物品', icon: 'fa-solid fa-box-open' },
  { id: 'status', label: '状态', icon: 'fa-solid fa-globe' },
  { id: 'quest', label: '任务', icon: 'fa-solid fa-list-check' },
  { id: 'companion', label: '同伴', icon: 'fa-solid fa-users' },
  { id: 'property', label: '房产', icon: 'fa-solid fa-house-chimney' },
  { id: 'vehicle', label: '载具', icon: 'fa-solid fa-car-side' },
];

const activeTab = useLocalStorage<string | null>('cyberpunk:active_tab', null);
</script>

<style lang="scss" scoped>
.cyberpunk-card {
  width: 100%;
  margin: 0 auto;
  background: var(--c-bg);
  border: 2px solid var(--c-primary);
  box-shadow:
    0 0 20px rgba(252, 238, 10, 0.12),
    inset 0 0 30px rgba(0, 0, 0, 0.4);
  display: flex;
  flex-direction: column;
  font-family: var(--font-cyber);
  color: var(--c-text);
  font-size: 15px;
  line-height: 1.5;
  position: relative;
  overflow: hidden;
}

.content-area {
  padding: 16px 20px;
}

/* 扫描线效果 */
.scanline {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 2px,
    rgba(252, 238, 10, 0.012) 2px,
    rgba(252, 238, 10, 0.012) 4px
  );
  pointer-events: none;
}

/* 页面切换过渡 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.fade-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
