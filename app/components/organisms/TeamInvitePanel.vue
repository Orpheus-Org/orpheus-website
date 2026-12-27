<script setup lang="ts">
/**
 * Invite a person to the team and choose what they can open — the team half of
 * "Invitar" in the team console, plus the list of who already has a team account.
 * Only shown to the roles in `TEAM_ADMIN_ROLES`; the server enforces the same.
 */
import { TEAM_ROLES, type TeamRole } from '~/config/workspaceNav'

interface Member {
  id: string
  correo: string | null
  teamRole: TeamRole
  corto: string | null
  rol: string | null
  isSelf: boolean
}

const { t } = useLocale()

const members = ref<Member[]>([])
async function loadMembers() {
  members.value = (await $fetch<{ data: Member[] }>('/api/team')).data
}
onMounted(loadMembers)

const roleLabel = (role: TeamRole) => t(`workspace.teamRoles.${role}`) as string
const roleOptions = computed(() => TEAM_ROLES.map(roleLabel))

const form = reactive({ correo: '', corto: '', rol: '', teamRole: 'produccion' as TeamRole })
const sending = ref(false)
const message = ref('')
const messageIsError = ref(false)

function serverReason(err: unknown): string {
  const serverMessage =
    err && typeof err === 'object' && 'data' in err
      ? (err as { data?: { error?: { message?: string } } }).data?.error?.message
      : undefined
  return serverMessage ?? (err instanceof Error ? err.message : '')
}

async function invite() {
  sending.value = true
  message.value = ''
  messageIsError.value = false
  try {
    await $fetch('/api/team', { method: 'POST', body: { ...form } })
    message.value = t('workspace.admin.equipo.invited', {
      correo: form.correo,
      rol: roleLabel(form.teamRole),
    }) as string
    Object.assign(form, { correo: '', corto: '', rol: '', teamRole: 'produccion' })
    await loadMembers()
  } catch (err) {
    messageIsError.value = true
    message.value = t('workspace.admin.equipo.inviteFailed', {
      reason: serverReason(err),
    }) as string
  } finally {
    sending.value = false
  }
}

async function changeRole(member: Member, teamRole: TeamRole) {
  message.value = ''
  messageIsError.value = false
  try {
    await $fetch(`/api/team/${member.id}`, { method: 'PATCH', body: { teamRole } })
    member.teamRole = teamRole
    message.value = t('workspace.admin.equipo.roleChanged', {
      nombre: member.corto ?? member.correo ?? '',
      rol: roleLabel(teamRole),
    }) as string
  } catch (err) {
    messageIsError.value = true
    message.value = t('workspace.admin.equipo.roleChangeFailed', {
      reason: serverReason(err),
    }) as string
    await loadMembers()
  }
}
</script>

<template>
  <div class="equipo">
    <BaseCard>
      <form
        class="form-equipo"
        @submit.prevent="invite"
      >
        <div class="campos">
          <BaseInput
            v-model="form.correo"
            type="email"
            :label="t('workspace.admin.equipo.correo') as string"
            required
          />
          <BaseInput
            v-model="form.corto"
            :label="t('workspace.admin.equipo.corto') as string"
            required
          />
          <BaseInput
            v-model="form.rol"
            :label="t('workspace.admin.equipo.rol') as string"
            :placeholder="t('workspace.admin.equipo.rolPlaceholder') as string"
            required
          />
        </div>
        <PillGroup
          :model-value="roleLabel(form.teamRole)"
          :legend="t('workspace.admin.equipo.teamRole') as string"
          :options="roleOptions"
          @update:model-value="
            (v) => (form.teamRole = TEAM_ROLES[roleOptions.indexOf(v as string)]!)
          "
        />
        <p class="suave">{{ t(`workspace.teamRoleHints.${form.teamRole}`) }}</p>
        <button
          type="submit"
          class="btn-chico btn-prim"
          :disabled="sending"
        >
          {{ t('workspace.admin.equipo.submit') }}
        </button>
      </form>
    </BaseCard>

    <BaseCard>
      <h2>{{ t('workspace.admin.equipo.listTitle') }}</h2>
      <ul class="lista">
        <li
          v-for="m in members"
          :key="m.id"
        >
          <div>
            <b>{{ m.corto ?? m.correo }}</b>
            <small>{{ [m.rol, m.corto ? m.correo : null].filter(Boolean).join(' · ') }}</small>
          </div>
          <span
            v-if="m.isSelf"
            class="tu-rol"
            >{{ roleLabel(m.teamRole) }} · {{ t('workspace.admin.equipo.you') }}</span
          >
          <select
            v-else
            :value="m.teamRole"
            :aria-label="
              t('workspace.admin.equipo.roleOf', { nombre: m.corto ?? m.correo ?? '' }) as string
            "
            @change="changeRole(m, ($event.target as HTMLSelectElement).value as TeamRole)"
          >
            <option
              v-for="role in TEAM_ROLES"
              :key="role"
              :value="role"
            >
              {{ roleLabel(role) }}
            </option>
          </select>
        </li>
      </ul>
      <p
        class="suave mensaje"
        :class="{ 'mensaje--error': messageIsError }"
        role="status"
      >
        {{ message }}
      </p>
    </BaseCard>
  </div>
</template>

<style scoped>
.equipo {
  display: grid;
  gap: clamp(16px, 2vw, 24px);
}
.form-equipo {
  /* BaseInput/PillGroup read these and render unstyled without them. */
  --brief-fg: var(--ws-ink);
  --brief-bg: var(--ws-paper);
  display: flex;
  flex-direction: column;
  gap: 18px;
  align-items: flex-start;
}
.campos {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px 24px;
  width: 100%;
}
h2 {
  font: 700 17px/1.2 var(--font-primary);
  letter-spacing: -0.02em;
  margin: 0 0 8px;
}
.suave {
  color: var(--ws-gray);
  font-size: 13.5px;
  margin: 0;
}
.lista {
  list-style: none;
  margin: 0;
  padding: 0;
}
.lista li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 0;
  border-bottom: 1px solid var(--ws-hairline);
  flex-wrap: wrap;
}
.lista small {
  display: block;
  color: var(--ws-gray);
  font-size: 12.5px;
}
.tu-rol {
  font-size: 13.5px;
  color: var(--ws-gray);
}
select {
  height: 36px;
  border: 1.5px solid var(--ws-ink);
  border-radius: 10px;
  padding: 0 10px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  font: inherit;
  font-size: 14px;
}
.btn-chico {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 32px;
  padding: 0 14px;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.btn-prim {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.mensaje {
  min-height: 1.4em;
  margin-top: 10px;
}
.mensaje--error {
  color: var(--ws-rojo);
  font-weight: 600;
}
</style>
