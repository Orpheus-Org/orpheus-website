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

interface PersonaTag {
  n: number
  label: string
  line: LineKey
}

interface Persona {
  variant: 'meet' | 'nombre'
  headlineLine1?: string
  headlineLine2?: string
  wordmark?: string
  sticker: string
  stickerLine: LineKey
  stickerTop?: string
  stickerRight?: string
  notaTop?: string
  note: string
  photo?: { src: string; width: number; height: number; wide?: boolean }
  photoPending?: string
  role: string
  name: string
  bio: string
  bioPending?: string
  tags: PersonaTag[]
}

function lineColor(line: LineKey) {
  return serviceLines[line]
}
function lineTextColor(line: LineKey) {
  return brandConfig.light[serviceLineTextRole[line]]
}

const personas = computed(() => t('equipo.personas') as unknown as Persona[])
</script>

<template>
  <section
    id="equipo"
    class="capacidades"
    aria-labelledby="t-equipo"
  >
    <div class="wrap">
      <div class="sec-head">
        <SignalPill
          :label="t('equipo.senal.label') as string"
          :nota="t('equipo.senal.nota') as string"
        />
        <h2
          id="t-equipo"
          class="headline"
        >
          {{ t('equipo.headline') }}
        </h2>
      </div>

      <div class="personas">
        <PersonaCard
          v-for="persona in personas"
          :key="persona.name"
          :variant="persona.variant"
          :headline-line1="persona.headlineLine1"
          :headline-line2="persona.headlineLine2"
          :wordmark="persona.wordmark"
          :sticker="persona.sticker"
          :sticker-color="lineColor(persona.stickerLine)"
          :sticker-top="persona.stickerTop"
          :sticker-right="persona.stickerRight"
          :nota-top="persona.notaTop"
          :note="persona.note"
          :photo="persona.photo"
          :photo-pending="persona.photoPending"
          :role="persona.role"
          :name="persona.name"
          :bio="persona.bio"
          :bio-pending="persona.bioPending"
          :tags="
            persona.tags.map((tag) => ({
              n: tag.n,
              label: tag.label,
              color: lineColor(tag.line),
              textColor: lineTextColor(tag.line),
            }))
          "
        />
      </div>

      <div class="herramientas">
        <span class="label">{{ t('equipo.herramientas.label') }}</span>
        <p>{{ t('equipo.herramientas.value') }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.capacidades {
  background: v-bind('papelBg');
  color: v-bind('papelBase');
  border-top: 1px solid v-bind('papelBase');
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
.personas {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 32px;
  margin-top: clamp(40px, 6vw, 80px);
}
@media (max-width: 860px) {
  .personas {
    grid-template-columns: 1fr;
  }
}
.herramientas {
  margin-top: clamp(48px, 7vw, 96px);
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  gap: 24px;
  align-items: baseline;
  border-top: 1px solid color-mix(in srgb, v-bind('papelBase') 24%, transparent);
  padding-top: 20px;
}
.herramientas .label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: color-mix(in srgb, v-bind('papelBase') 65%, transparent);
}
.herramientas p {
  font-family: var(--font-secondary);
  font-weight: 400;
  font-size: clamp(18px, 1.8vw, 24px);
  line-height: 1.4;
  letter-spacing: -0.02em;
}
@media (max-width: 600px) {
  .herramientas {
    grid-template-columns: 1fr;
  }
}
</style>
