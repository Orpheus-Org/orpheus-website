<script setup lang="ts">
/**
 * A client's content calendar and its campaigns (portal mock, the "Calendario
 * de contenido" tab of a client's folder, and what feeds `VISTAS.campanas`):
 * the month's publications colored by stage, the one that is open, the form
 * to add another, and the campaigns the client reads in its own portal.
 */
import {
  CAMPAIGN_STATES,
  type CampaignState,
  CONTENT_CHANNELS,
  CONTENT_FORMATS,
  CONTENT_OWNER_ROLES,
  CONTENT_STAGE_TONE,
  CONTENT_STAGES,
  type ContentOwner,
  type ContentStage,
  type ProductionState,
} from '~/config/production'
import type { TeamRole } from '~/config/workspaceNav'
import { shortDay } from '~/utils/salesFormat'
import { TONE_STYLE } from '~/utils/tones'

const props = defineProps<{ state: ProductionState; today: string; teamRole: TeamRole | null }>()
const emit = defineEmits<{ update: [state: ProductionState] }>()
const clienteId = defineModel<string>('clienteId', { required: true })

const { t } = useLocale()
const tc = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.produccion.calendario.${key}`, params) as string
const stageName = (stage: ContentStage) => t(`workspace.produccion.stage.${stage}`) as string
const ownerName = (role: ContentOwner) => t(`workspace.teamRoles.${role}`) as string

const { busy, error, save } = useProductionSave((state) => emit('update', state))

const cliente = computed(() => props.state.clientes.find((c) => c.id === clienteId.value))
const pieces = computed(() => props.state.piezas.filter((p) => p.clienteId === clienteId.value))

// --- the month on screen: the next publication's, or this one ---
const month = ref(props.today.slice(0, 7))
function showNext() {
  const next = pieces.value.map((p) => p.fecha).filter((day) => day >= props.today)[0]
  month.value = (next ?? props.today).slice(0, 7)
}
watch(clienteId, showNext, { immediate: true })

const ofMonth = computed(() => pieces.value.filter((p) => p.fecha.startsWith(month.value)))
const onDay = (iso: string) => ofMonth.value.filter((p) => p.fecha === iso)

// --- the publication that is open ---
const openId = ref<string | null>(null)
const open = computed(() => pieces.value.find((p) => p.id === openId.value) ?? null)
watch(clienteId, () => (openId.value = null))
async function change(body: { etapa?: ContentStage; responsable?: ContentOwner; fecha?: string }) {
  if (!open.value || (body.fecha !== undefined && !body.fecha)) return
  const saved = await save(`/api/content-pieces/${open.value.id}`, 'PATCH', body)
  if (saved && body.fecha) month.value = body.fecha.slice(0, 7)
}
const value = (event: Event) => (event.target as HTMLInputElement | HTMLSelectElement).value

// --- add a publication ---
const firstDay = () => (month.value === props.today.slice(0, 7) ? props.today : `${month.value}-01`)
const form = reactive({
  titulo: '',
  fecha: firstDay(),
  formato: CONTENT_FORMATS[0] as string,
  canal: CONTENT_CHANNELS[0] as string,
  responsable: (CONTENT_OWNER_ROLES as readonly string[]).includes(props.teamRole ?? '')
    ? (props.teamRole as ContentOwner)
    : 'produccion',
})
watch(month, () => (form.fecha = firstDay()))
const titleInput = ref<HTMLInputElement>()
async function add() {
  if (!form.titulo.trim()) return titleInput.value?.focus()
  const saved = await save('/api/content-pieces', 'POST', {
    ...form,
    clienteId: clienteId.value,
  })
  if (!saved) return
  month.value = form.fecha.slice(0, 7)
  form.titulo = ''
}

// --- campaigns ---
const campaigns = computed(() =>
  props.state.campanas.filter((c) => c.clienteId === clienteId.value)
)
const campaignForm = reactive({
  nombre: '',
  canal: CONTENT_CHANNELS[0] as string,
  estado: 'planeada' as CampaignState,
  inicio: '',
})
const campaignInput = ref<HTMLInputElement>()
async function addCampaign() {
  if (!campaignForm.nombre.trim()) return campaignInput.value?.focus()
  const saved = await save('/api/campaigns', 'POST', {
    ...campaignForm,
    inicio: campaignForm.inicio || null,
    clienteId: clienteId.value,
  })
  if (saved) Object.assign(campaignForm, { nombre: '', inicio: '' })
}
const patchCampaign = (id: string, body: object) => save(`/api/campaigns/${id}`, 'PATCH', body)
</script>

<template>
  <div class="v-panel">
    <ClientTabs
      v-model="clienteId"
      :clientes="state.clientes"
      :label="t('workspace.produccion.clientLabel') as string"
    />
    <p
      v-if="error"
      class="error"
      role="alert"
    >
      {{ error }}
    </p>

    <template v-if="cliente">
      <BaseCard data-seccion="calendario-contenido">
        <MonthGrid
          v-model="month"
          :today="today"
          :label="tc('gridAria', { empresa: cliente.empresa })"
          :prev-label="t('workspace.produccion.prevMonth') as string"
          :next-label="t('workspace.produccion.nextMonth') as string"
        >
          <template #legend>
            <span class="acciones">
              <ToneChip
                v-for="stage in CONTENT_STAGES"
                :key="stage"
                :tone="CONTENT_STAGE_TONE[stage]"
                >{{ stageName(stage) }}</ToneChip
              >
            </span>
          </template>
          <template #day="{ iso }">
            <button
              v-for="piece in onDay(iso)"
              :key="piece.id"
              type="button"
              class="post"
              :style="TONE_STYLE[CONTENT_STAGE_TONE[piece.etapa]]"
              :title="`${piece.titulo} · ${stageName(piece.etapa)}`"
              @click="openId = piece.id"
            >
              {{ piece.formato }} · {{ piece.titulo }}
            </button>
          </template>
        </MonthGrid>
        <div class="lista del-mes">
          <button
            v-for="piece in ofMonth"
            :key="piece.id"
            type="button"
            class="fila pieza"
            :class="{ on: piece.id === openId }"
            :data-pieza="piece.id"
            @click="openId = piece.id"
          >
            <span>
              <b>{{ shortDay(piece.fecha) }} · {{ piece.titulo }}</b>
              <small
                >{{ piece.formato }} · {{ piece.canal }} · {{ ownerName(piece.responsable) }}</small
              >
            </span>
            <ToneChip :tone="CONTENT_STAGE_TONE[piece.etapa]">{{
              stageName(piece.etapa)
            }}</ToneChip>
          </button>
          <p
            v-if="!ofMonth.length"
            class="vacio"
          >
            {{ tc('emptyMonth') }}
          </p>
        </div>
      </BaseCard>

      <BaseCard
        v-if="open"
        data-seccion="pieza-abierta"
      >
        <div class="t-head">
          <h2 class="v-titulo">{{ open.titulo }}</h2>
          <button
            type="button"
            class="btn-chico btn-link"
            @click="openId = null"
          >
            {{ tc('close') }}
          </button>
        </div>
        <div class="form-grid">
          <label class="campo">
            {{ tc('stage') }}
            <select
              data-campo="etapa"
              :value="open.etapa"
              :disabled="busy"
              @change="change({ etapa: value($event) as ContentStage })"
            >
              <option
                v-for="stage in CONTENT_STAGES"
                :key="stage"
                :value="stage"
              >
                {{ stageName(stage) }}
              </option>
            </select>
          </label>
          <label class="campo">
            {{ tc('owner') }}
            <select
              data-campo="responsable"
              :value="open.responsable"
              :disabled="busy"
              @change="change({ responsable: value($event) as ContentOwner })"
            >
              <option
                v-for="role in CONTENT_OWNER_ROLES"
                :key="role"
                :value="role"
              >
                {{ ownerName(role) }}
              </option>
            </select>
          </label>
          <label class="campo">
            {{ tc('date') }}
            <input
              type="date"
              data-campo="fecha"
              :value="open.fecha"
              :disabled="busy"
              @change="change({ fecha: value($event) })"
            />
          </label>
          <label class="campo">
            {{ tc('channelFormat') }}
            <input
              :value="`${open.canal} · ${open.formato}`"
              disabled
            />
          </label>
        </div>
      </BaseCard>

      <BaseCard>
        <h2 class="v-titulo">{{ tc('addTitle') }}</h2>
        <form
          class="form-grid"
          data-form="pieza"
          @submit.prevent="add"
        >
          <label class="campo ancho">
            {{ tc('title') }}
            <input
              ref="titleInput"
              v-model="form.titulo"
              maxlength="120"
              :placeholder="tc('titlePlaceholder')"
            />
          </label>
          <label class="campo">
            {{ tc('date') }}
            <input
              v-model="form.fecha"
              type="date"
              required
            />
          </label>
          <label class="campo">
            {{ tc('owner') }}
            <select v-model="form.responsable">
              <option
                v-for="role in CONTENT_OWNER_ROLES"
                :key="role"
                :value="role"
              >
                {{ ownerName(role) }}
              </option>
            </select>
          </label>
          <label class="campo">
            {{ tc('format') }}
            <select v-model="form.formato">
              <option
                v-for="format in CONTENT_FORMATS"
                :key="format"
              >
                {{ format }}
              </option>
            </select>
          </label>
          <label class="campo">
            {{ tc('channel') }}
            <select v-model="form.canal">
              <option
                v-for="channel in CONTENT_CHANNELS"
                :key="channel"
              >
                {{ channel }}
              </option>
            </select>
          </label>
          <div class="ancho">
            <button
              type="submit"
              class="btn-chico btn-prim"
              :disabled="busy"
            >
              {{ tc('add') }}
            </button>
          </div>
        </form>
      </BaseCard>

      <BaseCard data-seccion="campanas">
        <div class="t-head">
          <h2 class="v-titulo">{{ tc('campaigns.title', { empresa: cliente.empresa }) }}</h2>
          <span class="suave chico">{{ tc('campaigns.hint') }}</span>
        </div>
        <div
          v-if="campaigns.length"
          class="tabla-wrap"
        >
          <table class="v-tabla">
            <thead>
              <tr>
                <th>{{ tc('campaigns.name') }}</th>
                <th>{{ tc('channel') }}</th>
                <th>{{ tc('campaigns.state') }}</th>
                <th>{{ tc('campaigns.start') }}</th>
                <th>{{ tc('campaigns.result') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="campaign in campaigns"
                :key="campaign.id"
                :data-campana="campaign.id"
              >
                <td>
                  <b>{{ campaign.nombre }}</b>
                </td>
                <td>{{ campaign.canal }}</td>
                <td>
                  <div class="campo">
                    <select
                      :value="campaign.estado"
                      :disabled="busy"
                      :aria-label="tc('campaigns.stateOf', { nombre: campaign.nombre })"
                      @change="patchCampaign(campaign.id, { estado: value($event) })"
                    >
                      <option
                        v-for="estado in CAMPAIGN_STATES"
                        :key="estado"
                        :value="estado"
                      >
                        {{ t(`workspace.produccion.campaignState.${estado}`) }}
                      </option>
                    </select>
                  </div>
                </td>
                <td>
                  <div class="campo">
                    <input
                      type="date"
                      :value="campaign.inicio ?? ''"
                      :disabled="busy"
                      :aria-label="tc('campaigns.startOf', { nombre: campaign.nombre })"
                      @change="patchCampaign(campaign.id, { inicio: value($event) || null })"
                    />
                  </div>
                </td>
                <td>
                  <div class="campo">
                    <input
                      :value="campaign.resultado"
                      maxlength="120"
                      :disabled="busy"
                      :placeholder="tc('campaigns.resultPlaceholder')"
                      :aria-label="tc('campaigns.resultOf', { nombre: campaign.nombre })"
                      @change="patchCampaign(campaign.id, { resultado: value($event) })"
                    />
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p
          v-else
          class="vacio"
        >
          {{ tc('campaigns.empty') }}
        </p>
        <form
          class="form-grid"
          data-form="campana"
          @submit.prevent="addCampaign"
        >
          <label class="campo ancho">
            {{ tc('campaigns.name') }}
            <input
              ref="campaignInput"
              v-model="campaignForm.nombre"
              maxlength="120"
              :placeholder="tc('campaigns.namePlaceholder')"
            />
          </label>
          <label class="campo">
            {{ tc('channel') }}
            <input
              v-model="campaignForm.canal"
              maxlength="40"
              list="canales-campana"
              required
            />
            <datalist id="canales-campana">
              <option
                v-for="channel in CONTENT_CHANNELS"
                :key="channel"
                :value="channel"
              />
              <option value="Google" />
            </datalist>
          </label>
          <label class="campo">
            {{ tc('campaigns.state') }}
            <select v-model="campaignForm.estado">
              <option
                v-for="estado in CAMPAIGN_STATES"
                :key="estado"
                :value="estado"
              >
                {{ t(`workspace.produccion.campaignState.${estado}`) }}
              </option>
            </select>
          </label>
          <label class="campo">
            {{ tc('campaigns.start') }}
            <input
              v-model="campaignForm.inicio"
              type="date"
            />
          </label>
          <div class="ancho">
            <button
              type="submit"
              class="btn-chico"
              :disabled="busy"
            >
              {{ tc('campaigns.add') }}
            </button>
          </div>
        </form>
      </BaseCard>
    </template>
    <p
      v-else
      class="vacio"
    >
      {{ t('workspace.produccion.noClients') }}
    </p>
  </div>
</template>

<style scoped>
.del-mes {
  margin-top: 14px;
}
.pieza {
  background: none;
  border-width: 1px 0 0;
  border-color: var(--ws-hairline);
  border-style: solid;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
  width: 100%;
}
.pieza:first-child {
  border-top: 0;
}
.pieza.on b {
  text-decoration: underline;
}
h2 + .form-grid,
.tabla-wrap + .form-grid,
.vacio + .form-grid {
  margin-top: 14px;
}
.v-tabla td {
  vertical-align: middle;
}
.v-tabla .campo input,
.v-tabla .campo select {
  min-width: 120px;
}
</style>
