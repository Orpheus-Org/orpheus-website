<script setup lang="ts">
/**
 * "Módulos por proyecto" (team console) — every client portal has the same base
 * sections; this is where the team turns the optional ones on or off for one
 * project. Each toggle saves by itself (`PATCH /api/clientes/[id]`), like the
 * prototype's `modulos(cs)` panel.
 */
import {
  clientNav,
  navIds,
  OPTIONAL_MODULE_LINE,
  OPTIONAL_MODULES,
  SHIPPED_OPTIONAL_MODULES,
  type OptionalModule,
} from '~/config/workspaceNav'

interface Cliente {
  id: string
  empresa: string
  contacto: string
  tipo: string
  modulos: string[]
}

const props = defineProps<{ clientes: Cliente[]; loading?: boolean }>()
const emit = defineEmits<{ updated: [cliente: { id: string; modulos: string[] }] }>()

const { t } = useLocale()

const selectedId = ref('')
const cliente = computed(
  () => props.clientes.find((c) => c.id === selectedId.value) ?? props.clientes[0] ?? null
)

/** The sections every client has, straight from the nav definition. */
const baseModules = navIds(clientNav())

const saving = ref(false)
const message = ref('')
const messageIsError = ref(false)

async function toggle(id: OptionalModule, on: boolean) {
  const target = cliente.value
  if (!target || saving.value) return
  const modulos = on
    ? [...new Set([...target.modulos, id])]
    : target.modulos.filter((m) => m !== id)
  saving.value = true
  message.value = ''
  messageIsError.value = false
  try {
    const res = await $fetch<{ data: { id: string; modulos: string[] } }>(
      `/api/clientes/${target.id}`,
      { method: 'PATCH', body: { modulos } }
    )
    emit('updated', { id: res.data.id, modulos: res.data.modulos })
    message.value = t(
      on ? 'workspace.admin.modulos.activated' : 'workspace.admin.modulos.deactivated',
      {
        modulo: t(`workspace.nav.${id}`) as string,
        empresa: target.empresa,
      }
    ) as string
  } catch (err) {
    messageIsError.value = true
    const serverMessage =
      err && typeof err === 'object' && 'data' in err
        ? (err as { data?: { error?: { message?: string } } }).data?.error?.message
        : undefined
    message.value = t('workspace.admin.modulos.saveFailed', {
      reason: serverMessage ?? (err instanceof Error ? err.message : ''),
    }) as string
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseCard>
    <p
      v-if="loading"
      class="vacio"
    >
      {{ t('workspace.common.loading') }}
    </p>
    <p
      v-else-if="!cliente"
      class="vacio"
    >
      {{ t('workspace.admin.clientes.noneYet') }}
    </p>
    <div
      v-else
      class="modulos"
    >
      <div class="cab">
        <label class="campo">
          <span class="etiqueta">{{ t('workspace.admin.modulos.projectLabel') }}</span>
          <select
            :value="cliente.id"
            @change="selectedId = ($event.target as HTMLSelectElement).value"
          >
            <option
              v-for="c in clientes"
              :key="c.id"
              :value="c.id"
            >
              {{ c.empresa }} · {{ c.tipo }}
            </option>
          </select>
        </label>
        <NuxtLink
          :to="`/preview/${cliente.id}`"
          class="btn-chico btn-prim"
        >
          {{
            t('workspace.admin.modulos.viewAs', { contacto: cliente.contacto.split(' ')[0] ?? '' })
          }}
        </NuxtLink>
      </div>
      <p class="suave">{{ t('workspace.admin.modulos.intro') }}</p>

      <span class="etiqueta">{{ t('workspace.admin.modulos.baseLabel') }}</span>
      <div class="modgrid">
        <div
          v-for="id in baseModules"
          :key="id"
          class="modsw base"
        >
          <div>
            <b>{{ t(`workspace.nav.${id}`) }}</b>
            <small>{{ t(`workspace.admin.modulos.desc.${id}`) }}</small>
          </div>
        </div>
      </div>

      <span class="etiqueta">{{ t('workspace.admin.modulos.optionalLabel') }}</span>
      <div class="modgrid">
        <label
          v-for="id in OPTIONAL_MODULES"
          :key="id"
          class="modsw"
        >
          <input
            type="checkbox"
            :checked="cliente.modulos.includes(id)"
            :disabled="saving"
            @change="toggle(id, ($event.target as HTMLInputElement).checked)"
          />
          <LineBullet :n="OPTIONAL_MODULE_LINE[id]" />
          <div>
            <b>{{ t(`workspace.nav.${id}`) }}</b>
            <small>{{ t(`workspace.admin.modulos.desc.${id}`) }}</small>
            <small
              v-if="!SHIPPED_OPTIONAL_MODULES.includes(id)"
              class="aviso"
              >{{ t('workspace.admin.modulos.notYetVisible') }}</small
            >
          </div>
        </label>
      </div>
      <p
        class="suave mensaje"
        :class="{ 'mensaje--error': messageIsError }"
        role="status"
      >
        {{ message }}
      </p>
    </div>
  </BaseCard>
</template>

<style scoped>
.modulos {
  display: grid;
  gap: 14px;
}
.cab {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.campo {
  display: grid;
  gap: 6px;
  min-width: min(100%, 260px);
}
.etiqueta {
  font: 700 10.5px var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ws-gray);
}
select {
  height: 40px;
  border: 1.5px solid var(--ws-ink);
  border-radius: 10px;
  padding: 0 12px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  font: inherit;
  font-size: 14.5px;
}
.suave {
  color: var(--ws-gray);
  font-size: 14px;
  margin: 0;
}
.vacio {
  color: var(--ws-gray);
  margin: 0;
}
.modgrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 10px;
}
.modsw {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--ws-hairline);
  border-radius: 10px;
  background: var(--ws-paper);
  cursor: pointer;
}
.modsw input {
  width: 18px;
  height: 18px;
  accent-color: var(--ws-ink);
  margin: 0;
  flex: none;
}
.modsw.base {
  opacity: 0.65;
  cursor: default;
}
.modsw b {
  font-size: 14.5px;
}
.modsw small {
  display: block;
  color: var(--ws-gray);
  font-size: 12px;
}
.modsw small.aviso {
  color: var(--ws-ink);
  font-weight: 600;
  margin-top: 2px;
}
.btn-chico {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 32px;
  padding: 0 14px;
  font-size: 13px;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
}
.btn-prim {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.mensaje {
  min-height: 1.4em;
  font-size: 13px;
}
.mensaje--error {
  color: var(--ws-rojo);
  font-weight: 600;
}
</style>
