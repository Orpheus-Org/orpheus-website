<script setup lang="ts">
/**
 * Clients' material (portal mock, `panelMaterial`): where production uploads
 * photos and video and sees each client's folders. Three folders never leave
 * the team (what the client sent, raw footage, edits in progress); the fourth
 * is what the client has in its portal. Sending an edit to approval moves it
 * there and asks the client to approve it.
 *
 * Files go straight from the browser to the private `client-files` bucket;
 * the API only registers them (`POST /api/documents`).
 */
import {
  fileKind,
  type MaterialFile,
  type MaterialFolder,
  MATERIAL_FOLDERS,
  type ProductionState,
} from '~/config/production'
import { shortDay } from '~/utils/salesFormat'
import { storageSafeName } from '~/utils/storagePath'

const props = defineProps<{
  state: ProductionState
  /** Coming from a delivery date: upload what the client will receive. */
  folderPreset: MaterialFolder | null
}>()
const emit = defineEmits<{ update: [state: ProductionState] }>()
const clienteId = defineModel<string>('clienteId', { required: true })

const { t } = useLocale()
const tm = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.produccion.material.${key}`, params) as string
const supabase = useSupabaseClient()

const { busy, error, save } = useProductionSave((state) => emit('update', state))

const cliente = computed(() => props.state.clientes.find((c) => c.id === clienteId.value))
const files = computed(() => props.state.material.filter((f) => f.clienteId === clienteId.value))
/** The folder a file shows in: the client's own uploads count as its material,
 * and anything the client can see is with the client. */
function folderOf(file: MaterialFile): MaterialFolder {
  if (file.deCliente || file.carpeta === 'cliente') return 'cliente'
  if (file.visible) return 'externo'
  return file.carpeta === 'editados' ? 'editados' : 'crudos'
}
const inFolder = (folder: MaterialFolder) => files.value.filter((f) => folderOf(f) === folder)
const scriptTitle = (id: string | null) =>
  props.state.guiones.find((script) => script.id === id)?.titulo ?? ''
/** Scripts a file can be for: the client's, once past draft. */
const scripts = computed(() =>
  props.state.guiones.filter((g) => g.clienteId === clienteId.value && g.estado !== 'borrador')
)

// --- upload ---
const folder = ref<MaterialFolder>(props.folderPreset ?? 'crudos')
watch(
  () => props.folderPreset,
  (preset) => preset && (folder.value = preset)
)
const scriptId = ref('')
watch(clienteId, () => (scriptId.value = ''))
const uploading = ref<{ done: number; total: number } | null>(null)
const uploadError = ref('')
const over = ref<string | null>(null)

async function upload(list: FileList | File[] | null | undefined, into?: MaterialFolder) {
  const chosen = Array.from(list ?? [])
  if (!chosen.length || uploading.value || !cliente.value) return
  const target = into ?? folder.value
  uploadError.value = ''
  uploading.value = { done: 0, total: chosen.length }
  const failed: string[] = []
  for (const file of chosen) {
    const path = `${clienteId.value}/team_upload/${target}/${Date.now()}-${storageSafeName(file.name)}`
    try {
      const { error: storageError } = await supabase.storage.from('client-files').upload(path, file)
      if (storageError) throw storageError
      await $fetch('/api/documents', {
        method: 'POST',
        body: {
          clienteId: clienteId.value,
          direction: 'team_upload',
          category: target,
          bucketPath: path,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          ...(scriptId.value ? { scriptId: scriptId.value } : {}),
        },
      })
    } catch {
      failed.push(file.name)
    }
    uploading.value.done += 1
  }
  uploading.value = null
  if (failed.length) uploadError.value = tm('uploadFailed', { archivos: failed.join(', ') })
  try {
    emit('update', (await $fetch<{ data: ProductionState }>('/api/production')).data)
  } catch {
    uploadError.value ||= t('workspace.produccion.loadError') as string
  }
}
function onPick(event: Event) {
  const input = event.target as HTMLInputElement
  void upload(input.files).then(() => (input.value = ''))
}
function onDrop(event: DragEvent, into?: MaterialFolder) {
  over.value = null
  void upload(event.dataTransfer?.files, into)
}

const send = (file: MaterialFile) => save(`/api/documents/${file.id}/send`, 'POST')

/** Opens the real file through a short-lived signed URL (the bucket is private). */
async function openFile(file: MaterialFile) {
  uploadError.value = ''
  const { data, error: signError } = await supabase.storage
    .from('client-files')
    .createSignedUrl(file.bucketPath, 300)
  if (signError || !data?.signedUrl) {
    uploadError.value = tm('openFailed')
    return
  }
  window.open(data.signedUrl, '_blank', 'noopener')
}

const GROUPS: { id: 'interno' | 'externo'; folders: MaterialFolder[] }[] = [
  { id: 'interno', folders: ['cliente', 'crudos', 'editados'] },
  { id: 'externo', folders: ['externo'] },
]
</script>

<template>
  <div class="v-panel">
    <ClientTabs
      v-model="clienteId"
      :clientes="state.clientes"
      :label="t('workspace.produccion.clientLabel') as string"
    />
    <template v-if="cliente">
      <BaseCard data-seccion="subida">
        <div class="t-head">
          <div>
            <span class="label suave">{{ tm('uploadLabel') }}</span>
            <h2 class="v-titulo">{{ tm('uploadTitle', { empresa: cliente.empresa }) }}</h2>
          </div>
          <NuxtLink
            class="btn-chico"
            :to="`/preview/${cliente.id}`"
          >
            {{ tm('seePortal') }}
          </NuxtLink>
        </div>
        <div class="form-grid subida">
          <label class="campo">
            {{ tm('whatIsIt') }}
            <select
              v-model="folder"
              data-campo="carpeta"
            >
              <option
                v-for="id in MATERIAL_FOLDERS"
                :key="id"
                :value="id"
              >
                {{ tm(`folder.${id}.option`) }}
              </option>
            </select>
          </label>
          <label class="campo">
            {{ tm('forPiece') }}
            <select
              v-model="scriptId"
              data-campo="guion"
            >
              <option value="">{{ tm('noPiece') }}</option>
              <option
                v-for="script in scripts"
                :key="script.id"
                :value="script.id"
              >
                {{ script.titulo }}
              </option>
            </select>
          </label>
          <p class="suave ancho">{{ tm(`folder.${folder}.help`) }}</p>
        </div>
        <label
          class="drop"
          :class="{ sobre: over === 'subida' }"
          @dragover.prevent="over = 'subida'"
          @dragleave.prevent="over = null"
          @drop.prevent="onDrop($event)"
        >
          <b>{{ uploading ? tm('uploading', uploading) : tm('dropTitle') }}</b>
          <span class="suave">{{ tm('dropHint') }}</span>
          <input
            type="file"
            multiple
            accept="image/*,video/*,.pdf,.zip"
            class="sr"
            data-campo="archivos"
            :disabled="!!uploading"
            @change="onPick"
          />
        </label>
        <p
          v-if="uploadError || error"
          class="error"
          role="alert"
        >
          {{ uploadError || error }}
        </p>
      </BaseCard>

      <section
        v-for="group in GROUPS"
        :key="group.id"
        class="grupo"
        :class="group.id"
      >
        <div class="grupo-cab">
          <span class="label">{{ tm(`group.${group.id}.label`) }}</span>
          <span class="suave">{{
            tm(`group.${group.id}.hint`, { contacto: cliente.contacto })
          }}</span>
        </div>
        <BaseCard
          v-for="id in group.folders"
          :key="id"
          class="carpeta"
          :class="{ sobre: over === id }"
          :data-carpeta="id"
          @dragover.prevent="over = id"
          @dragleave.prevent="over = null"
          @drop.prevent="onDrop($event, id)"
        >
          <div class="t-head">
            <h2 class="v-titulo">{{ tm(`folder.${id}.title`) }}</h2>
            <span class="suave chico"
              >{{ tm(`folder.${id}.desc`, { contacto: cliente.contacto }) }} ·
              {{ inFolder(id).length }}</span
            >
          </div>
          <div
            v-if="inFolder(id).length"
            class="archivos"
          >
            <figure
              v-for="file in inFolder(id)"
              :key="file.id"
              class="arch"
              :data-archivo="file.id"
            >
              <button
                type="button"
                class="arch-prev"
                :class="fileKind(file.nombre)"
                :aria-label="tm('open', { nombre: file.nombre })"
                @click="openFile(file)"
              >
                {{ tm(`kind.${fileKind(file.nombre)}`) }}
              </button>
              <figcaption>
                <b>{{ file.nombre }}</b>
                <small
                  >{{ file.deCliente ? tm('fromClient') : tm('fromTeam') }} ·
                  {{ shortDay(file.fecha)
                  }}<template v-if="scriptTitle(file.scriptId)">
                    · {{ scriptTitle(file.scriptId) }}</template
                  ></small
                >
                <button
                  v-if="id === 'editados'"
                  type="button"
                  class="btn-chico btn-prim"
                  data-accion="mandar"
                  :disabled="busy"
                  @click="send(file)"
                >
                  {{ tm('send') }}
                </button>
                <StatusChip
                  v-else-if="id === 'externo'"
                  :variant="
                    file.status === 'approved'
                      ? 'curso'
                      : file.status === 'changes_requested'
                        ? 'rojo'
                        : 'pend'
                  "
                  >{{ tm(`status.${file.status}`) }}</StatusChip
                >
              </figcaption>
            </figure>
          </div>
          <p
            v-else
            class="vacio"
          >
            {{ tm(`folder.${id}.empty`) }}
          </p>
        </BaseCard>
      </section>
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
.subida {
  margin: 14px 0;
}
.drop {
  display: grid;
  gap: 4px;
  justify-items: center;
  text-align: center;
  border: 1.5px dashed var(--ws-ink);
  border-radius: 12px;
  padding: clamp(18px, 3vw, 32px);
  cursor: pointer;
}
.drop.sobre,
.carpeta.sobre {
  background: var(--ws-sheet);
}
.drop:focus-within {
  outline: 2px solid var(--ws-ink);
  outline-offset: 2px;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.drop {
  position: relative;
}
.grupo {
  display: grid;
  gap: clamp(12px, 1.6vw, 18px);
  min-width: 0;
}
.grupo-cab {
  display: flex;
  gap: 12px;
  align-items: baseline;
  flex-wrap: wrap;
  border-top: 2px solid var(--ws-ink);
  padding-top: 10px;
}
.archivos {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 12px;
  margin-top: 14px;
}
.arch {
  margin: 0;
  display: grid;
  gap: 8px;
  align-content: start;
  min-width: 0;
}
.arch-prev {
  aspect-ratio: 16 / 10;
  border: 0;
  border-radius: 8px;
  background: var(--ws-sheet-2);
  color: var(--ws-ink);
  font: 700 11px var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
}
.arch-prev.video {
  background: var(--ws-aqua);
}
.arch-prev.foto {
  background: var(--ws-rosa);
}
.arch figcaption {
  display: grid;
  gap: 6px;
  justify-items: start;
  min-width: 0;
}
.arch b {
  font-weight: 600;
  font-size: 13.5px;
  overflow-wrap: anywhere;
}
.arch small {
  color: var(--ws-gray);
  font-size: 12.5px;
}
.carpeta .vacio {
  margin-top: 10px;
}
</style>
