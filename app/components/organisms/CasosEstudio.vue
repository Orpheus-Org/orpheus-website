<script
  setup
  lang="ts"
>
import { brandConfig, serviceLines, serviceLineTextRole } from '~/config/brand'

const { t } = useLocale()

const papel = brandConfig.light
const papelBg = papel.background
const papelBase = papel.base

type LineKey = keyof typeof serviceLines

function lineColor(line: LineKey) {
  return serviceLines[line]
}
function lineTextColor(line: LineKey) {
  return brandConfig.light[serviceLineTextRole[line]]
}

interface IndiceItem {
  n: number
  line: LineKey
  label: string
  sublabel: string
  href: string
}
const indice = computed(() => t('casos.indice') as unknown as IndiceItem[])

const allLines: LineKey[] = [
  'estrategia',
  'contenido',
  'ia',
  'desarrollo',
  'marca',
  'automatizacion',
]
const headerBalas = computed(() =>
  allLines.map((line, i) => ({
    n: i + 1,
    color: lineColor(line),
    textColor: lineTextColor(line),
    title: `Línea ${i + 1} · ${t(`services.lines.${line}`)}`,
  }))
)

interface CaseTag {
  n: number
  label: string
  line: LineKey
}
interface CaseData {
  id: string
  dark?: boolean
  clientName: string
  labelMeta: string
  tags: CaseTag[]
  lead: string
  reto: string
  solucion: string
  resultado?: string
  resultadoPending?: string
  /** Two cover strokes: a service line, or `papel` for a plain light stroke. */
  lineStrokes: [LineKey | 'papel', LineKey | 'papel']
  media: {
    kind: 'tels' | 'videos' | 'capturas'
    ariaLabel: string
    ampliar?: string
    items: Array<{
      src: string
      alt: string
      label: string
      width?: number
      height?: number
      poster?: string
    }>
  }
}
function strokeColor(key: LineKey | 'papel') {
  return key === 'papel' ? papelBg : lineColor(key)
}
const estrategia = computed(
  () =>
    t('casos.estrategia') as unknown as {
      label: string
      title: string
      caption: string
      casos: CaseData[]
    }
)

interface Disciplina {
  n: string
  title: string
  pending?: string
}
interface ShowcaseData {
  label: string
  title: string
  todo: string
  tipos: Array<{ tipo: string; label: string; desc: string; line: LineKey | 'papel' }>
  frames: Array<{
    tipo: string
    caption: string
    src: string
    alt: string
    width: number
    height: number
    wide?: boolean
  }>
}
const marketing = computed(
  () =>
    t('casos.marketing') as unknown as {
      label: string
      title: string
      caption: string
      disciplinas: Disciplina[]
      showcase: ShowcaseData
    }
)

interface Proyecto {
  id: string
  wide?: boolean
  tray?: boolean
  dark?: boolean
  alterna?: boolean
  tagString?: string
  indexCode?: string
  name: string
  kindLabel: string
  lead?: string
  images?: Array<{
    src: string
    alt: string
    width: number
    height: number
    fit?: 'contain'
    position?: 'center'
  }>
  fields?: Array<{ dt: string; dd?: string; items?: Array<{ b?: string; t: string }> }>
}
const ia = computed(
  () =>
    t('casos.ia') as unknown as {
      label: string
      title: string
      caption: string
      proyectos: Proyecto[]
    }
)
const desarrollo = computed(
  () =>
    t('casos.desarrollo') as unknown as {
      label: string
      title: string
      caption: string
      grupos: Array<{ title: string; proyectos: Proyecto[] }>
    }
)
</script>

<template>
  <section
    id="casos"
    class="casos"
    aria-labelledby="t-casos"
  >
    <div class="wrap">
      <div class="sec-head">
        <SignalPill
          :label="t('casos.senal.label') as string"
          :balas="headerBalas"
        />
        <h2
          id="t-casos"
          class="headline"
        >
          {{ t('casos.headline') }}
        </h2>
        <p class="caption">{{ t('casos.caption') }}</p>
      </div>

      <nav class="cat-indice">
        <SignalPill
          v-for="item in indice"
          :key="item.href"
          tag="a"
          :href="item.href"
          variant="link"
          :label="item.label"
          :sublabel="item.sublabel"
          :bala="{ n: item.n, color: lineColor(item.line), textColor: lineTextColor(item.line) }"
          arrow-position="end"
          :magnetic="0.2"
        />
      </nav>

      <!-- 1 · Estrategia -->
      <div
        id="cat-estrategia"
        class="cat"
        aria-labelledby="t-cat-estrategia"
      >
        <header
          class="cat-head"
          :style="{ '--cc': lineColor('estrategia') }"
        >
          <span
            class="bala cat-bala"
            :style="{ '--c': lineColor('estrategia'), '--t': lineTextColor('estrategia') }"
          >
            1
          </span>
          <div class="cat-tit">
            <span class="label">{{ estrategia.label }}</span>
            <h3 id="t-cat-estrategia">{{ estrategia.title }}</h3>
          </div>
          <p class="cat-caption">{{ estrategia.caption }}</p>
        </header>
        <div class="rejilla">
          <CaseStudyCard
            v-for="caso in estrategia.casos"
            :key="caso.id"
            :anchor-id="caso.id"
            :client-name="caso.clientName"
            :label-meta="caso.labelMeta"
            :dark="caso.dark"
            :tags="
              caso.tags.map((tag) => ({
                n: tag.n,
                label: tag.label,
                color: lineColor(tag.line),
                textColor: lineTextColor(tag.line),
              }))
            "
            :lead="caso.lead"
            :reto="caso.reto"
            :solucion="caso.solucion"
            :resultado="caso.resultado"
            :resultado-pending="caso.resultadoPending"
            :media="caso.media"
            :line-strokes="[strokeColor(caso.lineStrokes[0]), strokeColor(caso.lineStrokes[1])]"
          />
        </div>
      </div>

      <!-- 2 · Marketing -->
      <div
        id="cat-marketing"
        class="cat"
        aria-labelledby="t-cat-marketing"
      >
        <header
          class="cat-head"
          :style="{ '--cc': lineColor('contenido') }"
        >
          <span
            class="bala cat-bala"
            :style="{ '--c': lineColor('contenido'), '--t': lineTextColor('contenido') }"
          >
            2
          </span>
          <div class="cat-tit">
            <span class="label">{{ marketing.label }}</span>
            <h3 id="t-cat-marketing">{{ marketing.title }}</h3>
          </div>
          <p class="cat-caption">{{ marketing.caption }}</p>
        </header>
        <div class="rejilla">
          <DisciplinaList
            :items="marketing.disciplinas"
            :accent-color="lineColor('contenido')"
          />
          <ProduccionShowcase
            :label="marketing.showcase.label"
            :title="marketing.showcase.title"
            :todo="marketing.showcase.todo"
            :tipos="marketing.showcase.tipos"
            :frames="marketing.showcase.frames"
          />
        </div>
      </div>

      <!-- 3 · IA -->
      <div
        id="cat-ia"
        class="cat"
        aria-labelledby="t-cat-ia"
      >
        <header
          class="cat-head"
          :style="{ '--cc': lineColor('ia') }"
        >
          <span
            class="bala cat-bala"
            :style="{ '--c': lineColor('ia'), '--t': lineTextColor('ia') }"
          >
            3
          </span>
          <div class="cat-tit">
            <span class="label">{{ ia.label }}</span>
            <h3 id="t-cat-ia">{{ ia.title }}</h3>
          </div>
          <p class="cat-caption">{{ ia.caption }}</p>
        </header>
        <div class="proy-rejilla">
          <ProjectCard
            v-for="proy in ia.proyectos"
            :key="proy.id"
            v-bind="proy"
            :anchor-id="proy.id"
            :accent-color="lineColor('ia')"
            :accent-text-color="lineTextColor('ia')"
          />
        </div>
      </div>

      <!-- 4 · Desarrollo -->
      <div
        id="cat-desarrollo"
        class="cat"
        aria-labelledby="t-cat-desarrollo"
      >
        <header
          class="cat-head"
          :style="{ '--cc': lineColor('desarrollo') }"
        >
          <span
            class="bala cat-bala"
            :style="{ '--c': lineColor('desarrollo'), '--t': lineTextColor('desarrollo') }"
          >
            4
          </span>
          <div class="cat-tit">
            <span class="label">{{ desarrollo.label }}</span>
            <h3 id="t-cat-desarrollo">{{ desarrollo.title }}</h3>
          </div>
          <p class="cat-caption">{{ desarrollo.caption }}</p>
        </header>
        <div class="proy-rejilla">
          <template
            v-for="grupo in desarrollo.grupos"
            :key="grupo.title"
          >
            <p class="proy-grupo">
              <span>{{ grupo.title }}</span>
            </p>
            <ProjectCard
              v-for="proy in grupo.proyectos"
              :key="proy.id"
              v-bind="proy"
              :anchor-id="proy.id"
              :accent-color="lineColor('desarrollo')"
              :accent-text-color="lineTextColor('desarrollo')"
            />
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.casos {
  background: v-bind('papelBg');
  color: v-bind('papelBase');
}
.wrap {
  padding-inline: clamp(16px, 4vw, 48px);
  padding-block: clamp(72px, 10vw, 150px);
}
.sec-head {
  display: grid;
  gap: 18px;
  max-width: 1100px;
}
.headline {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(44px, 7vw, 96px);
  line-height: 0.92;
  text-transform: uppercase;
}
.caption {
  color: color-mix(in srgb, v-bind('papelBase') 65%, transparent);
  max-width: 60ch;
}

.cat-indice {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: clamp(32px, 5vw, 64px);
}
@media (max-width: 860px) {
  .cat-indice {
    grid-template-columns: 1fr;
  }
}

.cat {
  margin-top: clamp(72px, 9vw, 140px);
  scroll-margin-top: 84px;
  min-width: 0;
}
.cat-head {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) minmax(0, 34ch);
  gap: clamp(16px, 2.4vw, 32px);
  align-items: end;
  border-top: 10px solid var(--cc);
  padding-top: clamp(18px, 2.4vw, 28px);
}
.cat-bala {
  width: clamp(56px, 6vw, 92px);
  font-size: clamp(26px, 3vw, 44px);
}
.cat-tit {
  display: grid;
  gap: 10px;
  min-width: 0;
}
.cat-tit .label {
  color: color-mix(in srgb, v-bind('papelBase') 65%, transparent);
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.cat-head h3 {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(34px, 4.6vw, 72px);
  line-height: 0.92;
  text-transform: uppercase;
  overflow-wrap: anywhere;
  margin: 0;
}
.cat-caption {
  color: color-mix(in srgb, v-bind('papelBase') 65%, transparent);
}
@media (max-width: 900px) {
  .cat-head {
    grid-template-columns: auto 1fr;
  }
  .cat-caption {
    grid-column: 1 / -1;
  }
}

.rejilla {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(40px, 5vw, 70px) clamp(20px, 2.5vw, 32px);
  margin-top: clamp(40px, 6vw, 80px);
}
@media (max-width: 760px) {
  .rejilla {
    grid-template-columns: 1fr;
  }
}

.proy-rejilla {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: clamp(20px, 2.5vw, 32px);
  margin-top: clamp(28px, 4vw, 52px);
}
@media (max-width: 760px) {
  .proy-rejilla {
    grid-template-columns: 1fr;
  }
}
.proy-grupo {
  grid-column: 1 / -1;
  margin: clamp(8px, 1.5vw, 20px) 0 0;
  display: flex;
  align-items: center;
  gap: 14px;
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.proy-grupo::after {
  content: '';
  flex: 1;
  height: 1px;
  background: v-bind('papelBase');
}
.proy-grupo:first-child {
  margin-top: 0;
}
</style>
