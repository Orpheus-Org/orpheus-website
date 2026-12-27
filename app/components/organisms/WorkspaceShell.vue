<script
  setup
  lang="ts"
>
/**
 * The workspace's `.ws`/`.riel` sidebar + main grid (portal mock) — replaces
 * `app/layouts/portal.vue`'s blank full-bleed. Used by both `/portal` and
 * `/preview/[clienteId]`. Defines the `--ws-*` tokens every workspace
 * component (BaseCard, StatusChip, KpiTile, DeskScene, ...) reads — derived
 * from `app/config/brand.ts` (the single source of truth) rather than a
 * second hardcoded palette, except for the handful of neutral grays the mock
 * needs that have no brand-role equivalent (`--ws-sheet*`/`--ws-gray*`/
 * `--ws-hairline*`). Deliberately fixed to the "papel" (light) composition
 * regardless of the app's own dark-mode toggle — the mock itself has no
 * theme switch, it's one fixed look (dark sidebar, light workspace).
 */
import logoUrl from '~/assets/images/orpheus-logo-dark.png'
import { brandConfig, serviceLines } from '~/config/brand'

export interface WorkspaceNavItem {
  id: string
  icon?: string
  badge?: number
}

const { t } = useLocale()

const props = defineProps<{
  navItems: WorkspaceNavItem[]
  activeId: string
  workspaceName: string
  workspaceDescription: string
  userLabel: string
  userRole?: string
  userInitials: string
}>()
const emit = defineEmits<{ select: [id: string]; logout: [] }>()

const drawerOpen = ref(false)
function select(id: string) {
  emit('select', id)
  drawerOpen.value = false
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
    >
      <div class="riel-marca">
        <img
          :src="logoUrl"
          :alt="t('workspace.shell.homeAlt', { name: brandConfig.name }) as string"
          height="22"
        />
      </div>
      <div class="riel-cliente">
        <strong>{{ workspaceName }}</strong>
        <span>{{ workspaceDescription }}</span>
      </div>
      <nav>
        <a
          v-for="item in props.navItems"
          :key="item.id"
          href="#"
          class="item"
          :aria-current="item.id === activeId ? 'page' : undefined"
          @click.prevent="select(item.id)"
        >
          <BaseIcon
            v-if="item.icon"
            :name="item.icon"
            :size="18"
          />
          <span>{{ t(`workspace.nav.${item.id}`) }}</span>
          <span
            v-if="item.badge"
            class="cuenta"
            >{{ item.badge }}
          </span>
        </a>
      </nav>
      <div class="riel-pie">
        <span class="avatar">{{ userInitials }}</span>
        <div>
          <strong>{{ userLabel }}</strong>
          <small v-if="userRole">{{ userRole }}</small>
        </div>
        <a
          href="#"
          :aria-label="t('workspace.shell.closeSession') as string"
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
  background: rgba(17, 17, 17, 0.45);
}
.riel {
  background: var(--ws-ink);
  color: var(--ws-paper);
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 20px 14px;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
}
.riel-marca {
  padding: 2px 8px;
}
.riel-marca img {
  display: block;
}
.riel-cliente {
  border: 1px solid var(--ws-hairline-on-ink);
  border-top: 8px solid var(--ws-paper);
  border-radius: 10px;
  padding: 12px;
  display: grid;
  gap: 4px;
}
.riel-cliente strong {
  font: 700 17px / 1.15 var(--font-primary);
  letter-spacing: -0.02em;
}
.riel-cliente span {
  color: var(--ws-gray-soft);
  font-size: 12.5px;
}
.riel nav {
  display: grid;
  gap: 2px;
}
.riel .item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  text-decoration: none;
  color: #e5e5e5;
  font-size: 14.5px;
}
.riel .item:hover {
  background: rgba(255, 255, 255, 0.07);
}
.riel .item[aria-current='page'] {
  background: var(--ws-paper);
  color: var(--ws-ink);
}
.riel .item .cuenta {
  margin-left: auto;
  font: 600 11.5px var(--font-primary);
  background: var(--ws-rojo);
  color: var(--ws-paper);
  border-radius: 999px;
  padding: 2px 7px;
}
.riel-pie {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 8px;
  border-top: 1px solid var(--ws-hairline-on-ink);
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
  color: var(--ws-gray-soft);
}
.riel-pie a {
  margin-left: auto;
  color: var(--ws-gray-soft);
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
    width: min(86vw, 300px);
    height: 100%;
    z-index: 70;
    transform: translateX(-102%);
    transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
    padding-top: 64px;
  }
  .riel.abierto {
    transform: none;
  }
  .menu-movil {
    display: flex;
  }
}
@media (prefers-reduced-motion: reduce) {
  .riel {
    transition: none;
  }
}
</style>
