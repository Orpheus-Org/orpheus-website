<script setup lang="ts">
/**
 * One document of a client's project (portal mock, `docCardHTML`): what it is,
 * who has it, where it stands, and the controls to hand it over or move it on.
 */
import { DOC_CATALOG, type ClientDoc, type DocState } from '~/config/docCatalog'
import type { TeamRole } from '~/config/workspaceNav'

const props = defineProps<{
  doc: ClientDoc
  /** Why the document is in this place, when that is not obvious. */
  note?: string
  ownerLine: string
  /** Team members who can be given this document. */
  members: { id: string; corto: string | null; teamRole: TeamRole | null }[]
  /** Whether the viewer's role may change this document. */
  writable: boolean
  busy: boolean
}>()
defineEmits<{ state: [DocState]; assign: [Event]; remove: [] }>()

const { t } = useLocale()
const td = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.admin.documentos.${key}`, params) as string

const kind = computed(() => DOC_CATALOG[props.doc.kind])
const VARIANT: Record<DocState, 'pend' | 'prox' | 'curso' | 'hecho'> = {
  pendiente: 'pend',
  borrador: 'prox',
  revision: 'curso',
  listo: 'hecho',
}
/** The next state the main button moves the document to. */
const next = computed<DocState | null>(() =>
  props.doc.estado === 'listo' ? null : props.doc.estado === 'revision' ? 'listo' : 'revision'
)
const memberLabel = (m: { corto: string | null; teamRole: TeamRole | null }) =>
  m.corto ?? (t(`workspace.teamRoles.${m.teamRole}`) as string)
</script>

<template>
  <BaseCard
    class="doc-card"
    :data-doc="doc.kind"
  >
    <div class="t-head">
      <StatusChip>{{ kind.tipo }}</StatusChip>
      <StatusChip :variant="VARIANT[doc.estado]">{{ td(`state.${doc.estado}`) }}</StatusChip>
    </div>
    <div>
      <h4>{{ kind.titulo }}</h4>
      <p class="nombre">{{ kind.nombre }}</p>
      <p class="suave">{{ ownerLine }}</p>
      <p
        v-if="note"
        class="suave"
      >
        {{ note }}
      </p>
    </div>
    <template v-if="writable">
      <label class="campo">
        <span>{{ td('assignedTo') }}</span>
        <select
          :value="doc.assignedTo ?? ''"
          :disabled="busy"
          @change="$emit('assign', $event)"
        >
          <option value="">
            {{ td('unassigned', { rol: t(`workspace.teamRoles.${kind.owner}`) as string }) }}
          </option>
          <option
            v-for="member in members"
            :key="member.id"
            :value="member.id"
          >
            {{ memberLabel(member) }}
          </option>
        </select>
      </label>
      <div class="acciones">
        <button
          v-if="next"
          type="button"
          class="btn-chico btn-prim"
          :disabled="busy"
          @click="$emit('state', next)"
        >
          {{ td(next === 'listo' ? 'markReady' : 'sendToReview') }}
        </button>
        <button
          v-if="doc.estado === 'pendiente'"
          type="button"
          class="btn-chico"
          :disabled="busy"
          @click="$emit('state', 'borrador')"
        >
          {{ td('markStarted') }}
        </button>
        <button
          v-if="doc.estado === 'listo'"
          type="button"
          class="liga"
          :disabled="busy"
          @click="$emit('state', 'revision')"
        >
          {{ td('reopen') }}
        </button>
        <button
          v-if="doc.removable"
          type="button"
          class="liga"
          :disabled="busy"
          @click="$emit('remove')"
        >
          {{ td('remove') }}
        </button>
      </div>
    </template>
  </BaseCard>
</template>

<style scoped>
.doc-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.t-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
h4 {
  font: 700 15.5px/1.2 var(--font-primary);
  margin: 0;
}
.nombre {
  font-size: 13px;
  margin: 2px 0 0;
}
.suave {
  color: var(--ws-gray);
  font-size: 12.5px;
  margin: 4px 0 0;
}
.campo {
  display: grid;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 600;
  margin-top: auto;
}
.campo select {
  height: 36px;
  border: 1.5px solid var(--ws-ink);
  border-radius: 10px;
  padding: 0 8px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  font: inherit;
  font-size: 13.5px;
  font-weight: 400;
}
.acciones {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}
.btn-chico {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  min-height: 32px;
  padding: 0 14px;
  font: inherit;
  font-size: 13px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  cursor: pointer;
}
.btn-prim {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.liga {
  border: 0;
  background: none;
  padding: 0;
  font: inherit;
  font-size: 12.5px;
  color: var(--ws-gray);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}
.btn-chico:disabled,
.liga:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
