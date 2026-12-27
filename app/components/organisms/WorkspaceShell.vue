<script setup lang="ts">
/**
 * The workspace's `.ws`/`.riel` sidebar + main grid (portal mock) — replaces
 * `app/layouts/portal.vue`'s blank full-bleed. Used by both `/portal` and
 * `/preview/[clienteId]`. The sidebar is the mock's light "metro" rail
 * (`.riel.rl`): numbered sections separated by ink hairlines, a ▶ on the
 * current one, and collapsible groups for the secondary sections. Defines the `--ws-*` tokens every workspace
 * component (BaseCard, StatusChip, KpiTile, DeskScene, ...) reads — derived
 * from `app/config/brand.ts` (the single source of truth) rather than a
 * second hardcoded palette, except for the handful of neutral grays the mock
 * needs that have no brand-role equivalent (`--ws-sheet*`/`--ws-gray*`/
 * `--ws-hairline*`). Deliberately fixed to the "papel" (light) composition
 * regardless of the app's own dark-mode toggle — the mock itself has no
 * theme switch, it's one fixed look.
 */
import logoUrl from '~/assets/images/orpheus-logo.png'
import { brandConfig, serviceLines } from '~/config/brand'
import type { WorkspaceNav } from '~/config/workspaceNav'

const { t } = useLocale()

const props = defineProps<{
  /** Top-level items plus collapsible groups — see `clientNav`/`teamNav`. */
  nav: WorkspaceNav
  activeId: string
  /** Pending counts shown next to an item, by item id. */
  badges?: Record<string, number>
  /** Small caption over the workspace name ("Tu espacio", "Solo equipo"). */
  workspaceLabel: string
  workspaceName: string
  workspaceDescription: string
  userLabel: string
  userRole?: string
  userInitials: string
  /** Avatar background; defaults to the shell's rosa. */
  userColor?: string
}>()
const emit = defineEmits<{ select: [id: string]; logout: [] }>()

const drawerOpen = ref(false)
function select(id: string) {
  emit('select', id)
  drawerOpen.value = false
}

const n2 = (n: number) => String(n).padStart(2, '0')

// A group opens by itself when the active section is inside it, and otherwise
// stays as the person left it.
const openGroups = ref<string[]>([])
watch(
  () => props.activeId,
  (id) => {
    const group = props.nav.groups.find((g) => g.items.some((i) => i.id === id))
    if (group && !openGroups.value.includes(group.id)) openGroups.value.push(group.id)
  },
  { immediate: true }
)
function onToggle(groupId: string, event: Event) {
  const open = (event.target as HTMLDetailsElement).open
  openGroups.value = open
    ? [...new Set([...openGroups.value, groupId])]
    : openGroups.value.filter((g) => g !== groupId)
}

// Plain `:style` binding on the template root rather than `v-bind()` inside
// `<style>` — functionally equivalent CSS-custom-property injection, but
// avoids an SSR-only failure `v-bind()` hit here (reading `serviceLines.ia`
// off `undefined` during `_sfc_ssrRender`, reproducible across reloads).
const wsVars = computed(() => ({
  '--ws-ink': brandConfig.light.base,
  '--ws-paper': brandConfig.light.neutral,
  '--ws-canvas': brandConfig.light.background,
  '--ws-rojo': brandConfig.light.accent,
  '--ws-naranja': brandConfig.light.secondary,
  '--ws-lima': serviceLines.ia,
  '--ws-aqua': serviceLines.desarrollo,
  '--ws-rosa': serviceLines.marca,
  '--ws-esmeralda': serviceLines.automatizacion,
}))
</script>

<template>
  <div
    class="ws"
    :style="wsVars"
  >
    <button
      v-show="!drawerOpen"
      type="button"
      class="menu-movil"
      :aria-label="t('workspace.shell.openMenu') as string"
      @click="drawerOpen = true"
    >
      <BaseIcon name="menu" />
    </button>
    <div
      v-if="drawerOpen"
      class="backdrop"
      @click="drawerOpen = false"
    />
    <aside
      class="riel"
      :class="{ abierto: drawerOpen }"
      :aria-label="t('workspace.shell.navLabel') as string"
    >
      <div class="rl-cab">
        <button
          type="button"
          class="rl-cerrar"
          :aria-label="t('workspace.shell.closeMenu') as string"
          @click="drawerOpen = false"
        >
          <BaseIcon
            name="cerrar"
            :size="26"
          />
        </button>
        <div class="riel-marca">
          <img
            :src="logoUrl"
            :alt="t('workspace.shell.homeAlt', { name: brandConfig.name }) as string"
          />
        </div>
      </div>
      <div class="riel-cliente">
        <span class="label">{{ workspaceLabel }}</span>
        <strong>{{ workspaceName }}</strong>
        <span>{{ workspaceDescription }}</span>
      </div>
      <nav>
        <a
          v-for="(item, i) in props.nav.items"
          :key="item.id"
          href="#"
          class="item"
          :aria-current="item.id === activeId ? 'page' : undefined"
          @click.prevent="select(item.id)"
        >
          <span
            class="tri"
            aria-hidden="true"
            >▶</span
          >
          <span>{{ t(`workspace.nav.${item.id}`) }}</span>
          <span
            v-if="badges?.[item.id]"
            class="cuenta"
            :aria-label="t('workspace.shell.pendingCount', { n: badges[item.id] }) as string"
            >{{ badges[item.id] }}</span
          >
          <span v-else />
          <span
            class="num"
            aria-hidden="true"
            >{{ n2(i + 1) }}</span
          >
        </a>
        <details
          v-for="(group, g) in props.nav.groups"
          :key="group.id"
          :open="openGroups.includes(group.id)"
          @toggle="onToggle(group.id, $event)"
        >
          <summary>
            <span
              class="tri"
              aria-hidden="true"
              >▶</span
            >
            <span>{{ t(`workspace.navGroups.${group.id}`) }}</span>
            <span
              class="num"
              aria-hidden="true"
              >{{ n2(props.nav.items.length + g + 1) }}</span
            >
          </summary>
          <div class="sub">
            <a
              v-for="item in group.items"
              :key="item.id"
              href="#"
              :aria-current="item.id === activeId ? 'page' : undefined"
              @click.prevent="select(item.id)"
            >
              <LineBullet
                v-if="item.linea"
                :n="item.linea"
              />
              <span>{{ t(`workspace.nav.${item.id}`) }}</span>
            </a>
          </div>
        </details>
      </nav>
      <div class="riel-pie">
        <span
          class="avatar"
          :style="userColor ? { background: userColor } : undefined"
          >{{ userInitials }}</span
        >
        <div>
          <strong>{{ userLabel }}</strong>
          <small v-if="userRole">{{ userRole }}</small>
        </div>
        <a
          href="#"
          :aria-label="t('workspace.shell.closeSession') as string"
          :title="t('workspace.shell.closeSession') as string"
          @click.prevent="emit('logout')"
        >
          <BaseIcon
            name="salir"
            :size="18"
          />
        </a>
      </div>
    </aside>

    <main class="main">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.ws {
  /* --ws-ink/--ws-paper/--ws-canvas/--ws-rojo/--ws-naranja/--ws-lima/--ws-aqua/
     --ws-rosa/--ws-esmeralda come from the `wsVars` :style binding above. */
  --ws-sheet: #f5f5f5;
  --ws-sheet-2: #ebebeb;
  --ws-gray: #666666;
  --ws-gray-soft: #8c8c8c;
  --ws-hairline: rgba(17, 17, 17, 0.14);
  --ws-hairline-on-ink: rgba(255, 255, 255, 0.18);

  display: grid;
  grid-template-columns: 264px minmax(0, 1fr);
  min-height: 100vh;
  background: var(--ws-sheet);
  color: var(--ws-ink);
  font-family: var(--font-primary);
}
.menu-movil {
  display: none;
  position: fixed;
  top: 14px;
  left: 14px;
  z-index: 80;
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  width: 38px;
  height: 38px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  align-items: center;
  justify-content: center;
}
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 69;
  background: rgba(17, 17, 17, 0.55);
}
.riel {
  background: var(--ws-paper);
  color: var(--ws-ink);
  border-right: 1px solid var(--ws-ink);
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 22px 22px 18px;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
}
.rl-cab {
  display: flex;
  align-items: center;
  gap: 14px;
}
.rl-cerrar {
  display: none;
  border: 0;
  background: none;
  padding: 4px;
  margin: -4px 0 0 -4px;
  color: var(--ws-ink);
  cursor: pointer;
}
.riel-marca img {
  display: block;
  width: 100%;
  max-width: 170px;
  height: auto;
}
.riel-cliente {
  display: grid;
  gap: 2px;
}
.riel-cliente .label {
  color: var(--ws-gray);
  font: 500 10.5px var(--font-primary);
  letter-spacing: 0.22em;
  text-transform: uppercase;
}
.riel-cliente strong {
  font: 400 15px/1.25 var(--font-primary);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  overflow-wrap: anywhere;
}
.riel-cliente span:last-child {
  color: var(--ws-gray);
  font-size: 13px;
}
.riel nav {
  display: grid;
  border-top: 1px solid var(--ws-ink);
}
.riel .item,
.riel summary {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 8px;
  padding: 13px 0;
  color: var(--ws-ink);
  text-decoration: none;
  font: 400 14px/1.2 var(--font-primary);
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.riel .item {
  border-bottom: 1px solid var(--ws-ink);
}
.riel summary {
  grid-template-columns: 18px minmax(0, 1fr) auto;
  list-style: none;
  cursor: pointer;
}
.riel summary::-webkit-details-marker {
  display: none;
}
.riel details {
  border-bottom: 1px solid var(--ws-ink);
}
.riel .tri {
  font-size: 11px;
  line-height: 1;
  transition:
    opacity 0.2s,
    transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
.riel .item .tri {
  opacity: 0;
}
.riel .item:hover .tri {
  opacity: 0.35;
}
.riel .item[aria-current='page'] {
  font-weight: 500;
}
.riel .item[aria-current='page'] .tri {
  opacity: 1;
}
.riel details[open] summary .tri {
  transform: rotate(90deg);
}
.riel .num {
  font: 300 15px/1 var(--font-primary);
  letter-spacing: 0.06em;
  font-variant-numeric: tabular-nums;
}
.riel .item .cuenta {
  font: 600 10.5px/1 var(--font-primary);
  letter-spacing: 0;
  background: var(--ws-rojo);
  color: var(--ws-paper);
  border-radius: 999px;
  padding: 3px 7px;
}
.riel .sub {
  display: grid;
  gap: 2px;
  padding: 0 0 14px 44px;
}
.riel .sub a {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 0;
  color: var(--ws-ink);
  text-decoration: none;
  font: 400 15px/1.3 var(--font-primary);
}
.riel .sub a:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.riel .sub a[aria-current='page'] {
  font-weight: 600;
  text-decoration: underline;
  text-decoration-thickness: 1.5px;
  text-underline-offset: 4px;
}
.riel :focus-visible {
  outline: 2px solid var(--ws-ink);
  outline-offset: 3px;
}
.riel-pie {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0 0;
}
.avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--ws-rosa);
  color: var(--ws-ink);
  display: grid;
  place-items: center;
  font: 700 13px var(--font-primary);
  flex: none;
}
.riel-pie div {
  display: grid;
  line-height: 1.25;
  min-width: 0;
}
.riel-pie strong {
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.riel-pie small {
  color: var(--ws-gray);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.riel-pie a {
  margin-left: auto;
  color: var(--ws-gray);
  display: flex;
}
.main {
  min-width: 0;
  padding: clamp(18px, 3vw, 40px);
  display: grid;
  gap: clamp(18px, 2.4vw, 28px);
  align-content: start;
}
@media (max-width: 900px) {
  .ws {
    grid-template-columns: 1fr;
  }
  .riel {
    position: fixed;
    inset: 0 auto 0 0;
    width: min(100vw, 440px);
    height: 100%;
    z-index: 70;
    transform: translateX(-102%);
    transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
    border-right: 0;
  }
  .riel.abierto {
    transform: none;
  }
  .rl-cerrar {
    display: inline-flex;
  }
  .riel-marca {
    margin-left: auto;
  }
  .menu-movil {
    display: flex;
  }
  /* Room for the fixed menu button, so it never sits on a page's title. */
  .main {
    padding-top: 64px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .riel,
  .riel .tri {
    transition: none;
  }
}
</style>
