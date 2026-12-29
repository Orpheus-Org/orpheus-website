<script setup lang="ts">
/**
 * RouteStations - the mock's `.etapas` strip: a project's phases as stations on
 * one line, each with its state and how many of its milestones are done. Used on
 * the client's Inicio; the full route with every milestone is `ProjectRoute`.
 */
import { milestonesDone, type RoutePhase } from '~/utils/projectRoute'

defineProps<{ phases: RoutePhase[]; color: string }>()
const { t } = useLocale()
</script>

<template>
  <ol
    class="etapas"
    :style="{ '--n': phases.length, '--c': color }"
    :aria-label="t('workspace.client.ruta.stationsLabel') as string"
  >
    <li
      v-for="phase in phases"
      :key="phase.id"
      :class="phase.estado"
    >
      <span
        class="st"
        aria-hidden="true"
      />
      <b>{{ phase.nombre }}</b>
      <small>
        {{ t(`workspace.client.ruta.state.${phase.estado}`) }}
        <template v-if="phase.milestones.length">
          ·
          {{
            t(
              phase.milestones.length === 1
                ? 'workspace.client.ruta.milestoneCountOne'
                : 'workspace.client.ruta.milestoneCount',
              { done: milestonesDone(phase), total: phase.milestones.length }
            )
          }}
        </template>
      </small>
    </li>
  </ol>
</template>

<style scoped>
.etapas {
  list-style: none;
  margin: 6px 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(var(--n), minmax(0, 1fr));
}
.etapas li {
  position: relative;
  display: grid;
  gap: 3px;
  align-content: start;
  padding: 36px 12px 0 0;
  min-width: 0;
}
.etapas li::before {
  content: '';
  position: absolute;
  top: 11px;
  left: 12px;
  width: 100%;
  height: 8px;
  background: var(--ws-sheet-2);
}
.etapas li:last-child::before {
  display: none;
}
.etapas li.hecha::before {
  background: var(--c);
}
.st {
  position: absolute;
  top: 3px;
  left: 0;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ws-paper);
  border: 4px solid var(--ws-sheet-2);
  z-index: 1;
}
li.hecha .st {
  background: var(--ws-ink);
  border-color: var(--ws-ink);
}
li.actual .st {
  border-color: var(--ws-ink);
  box-shadow: 0 0 0 5px var(--c);
}
b {
  font-weight: 600;
  font-size: 14px;
  overflow-wrap: anywhere;
}
li.prox b {
  color: var(--ws-gray);
}
small {
  color: var(--ws-gray);
  font-size: 12.5px;
}
@media (max-width: 640px) {
  .etapas {
    grid-template-columns: 1fr;
  }
  .etapas li {
    padding: 0 0 18px 40px;
  }
  .etapas li::before {
    top: 12px;
    left: 9px;
    width: 6px;
    height: 100%;
  }
  .st {
    top: 0;
  }
}
</style>
