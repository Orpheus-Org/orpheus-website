<script
  setup
  lang="ts"
>
/**
 * PersonaCard - one team-member card from the `#equipo` `.personas` grid.
 * Two poster headline treatments (`variant`): `meet` ("Conoce a / la X" headline —
 * Ana Sofía + Renzu Media) and `nombre` (lowercase wordmark "código." — Daniel).
 *
 * Every poster sits on rojo señal with the person's cut-out photo; the note is a
 * lima sticky note and the signature a papel tag so all text stays readable over
 * the photo. A `wide` photo (Renzu Media's car shot) spans the poster's width.
 * Type on the poster is sized in `cqi` (the poster is a size container), so the
 * headline, notes and stickers keep the same proportions at any card width.
 */
import { brandConfig, serviceLines } from '~/config/brand'

// The landing composes fixed papel/tinta sections (not the app-wide theme toggle),
// so this card reads papel tokens directly, like the other #equipo pieces.
const papelBase = brandConfig.light.base
const papelBg = brandConfig.light.background
const rojo = serviceLines.estrategia
const lima = serviceLines.ia

interface Tag {
  n: number
  label: string
  color: string
  textColor: string
}

interface PersonaPhoto {
  src: string
  width: number
  height: number
  wide?: boolean
}

withDefaults(
  defineProps<{
    variant: 'meet' | 'nombre'
    headlineLine1?: string
    headlineLine2?: string
    wordmark?: string
    sticker: string
    stickerColor: string
    /** Per-poster nudges so the sticker/note don't cover the face (Ana's photo). */
    stickerTop?: string
    stickerRight?: string
    notaTop?: string
    note: string
    photo?: PersonaPhoto
    photoPending?: string
    role: string
    name: string
    bio: string
    bioPending?: string
    tags: Tag[]
  }>(),
  {
    headlineLine1: undefined,
    headlineLine2: undefined,
    wordmark: undefined,
    stickerTop: undefined,
    stickerRight: undefined,
    notaTop: undefined,
    photo: undefined,
    photoPending: undefined,
    bioPending: undefined,
  }
)
</script>

<template>
  <div class="persona">
    <div
      class="poster"
      :class="[`poster--${variant}`, { 'poster--ancha': photo?.wide }]"
      aria-hidden="true"
    >
      <p
        v-if="variant === 'meet'"
        class="poster-h"
      >
        {{ headlineLine1 }}<br /><span class="raya" />{{ headlineLine2 }}
      </p>
      <p
        v-else
        class="poster-nombre"
      >
        {{ wordmark }}
      </p>

      <span
        class="poster-sticker"
        :style="{ background: stickerColor, top: stickerTop, right: stickerRight }"
        >{{
          sticker
        }}</span
      >

      <p
        class="poster-nota"
        :style="{ top: notaTop }"
      >
        {{ note }}
      </p>

      <div
        class="poster-foto"
        :class="{ 'poster-foto--ancha': photo?.wide }"
      >
        <img
          v-if="photo"
          class="poster-recorte"
          :src="photo.src"
          alt=""
          :width="photo.width"
          :height="photo.height"
          loading="lazy"
          decoding="async"
        />
        <TbdChip
          v-else-if="photoPending"
          :label="photoPending"
        />
      </div>

      <span class="poster-firma label">Orpheus Studio</span>
    </div>

    <span class="label rol">{{ role }}</span>
    <h3>{{ name }}</h3>
    <p>
      {{ bio }}
      <TbdChip
        v-if="bioPending"
        :label="bioPending"
      />
    </p>
    <ul>
      <LineTag
        v-for="tag in tags"
        :key="tag.label"
        v-bind="tag"
      />
    </ul>
  </div>
</template>

<style scoped>
.persona {
  display: grid;
  gap: 12px;
  align-content: start;
  border-top: 1px solid v-bind('papelBase');
  padding-top: 20px;
}
.persona .rol {
  color: color-mix(in srgb, v-bind('papelBase') 65%, transparent);
}
.persona h3 {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: clamp(22px, 2.2vw, 30px);
  line-height: 1.05;
  text-transform: uppercase;
  letter-spacing: -0.01em;
}
.persona p {
  font-size: 17px;
  max-width: 38ch;
}
.persona ul {
  list-style: none;
  margin: 6px 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* Poster: rojo señal behind every cut-out (manual: tinta type on rojo for display). */
.poster {
  position: relative;
  aspect-ratio: 4 / 5;
  max-width: 100%;
  overflow: hidden;
  container-type: inline-size;
  background: v-bind('rojo');
  color: v-bind('papelBase');
  margin-bottom: 6px;
}
.poster-h {
  max-width: none;
  position: absolute;
  left: 7%;
  top: 6%;
  right: 6%;
  z-index: 2;
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: 13.5cqi;
  line-height: 0.88;
  text-transform: uppercase;
  letter-spacing: 0.01em;
}
.raya {
  display: inline-block;
  width: 1.25em;
  height: 0.07em;
  background: currentColor;
  vertical-align: 0.3em;
  margin-right: 0.18em;
}
.poster-nombre {
  max-width: none;
  position: absolute;
  left: 0;
  right: 0;
  top: 3%;
  z-index: 2;
  text-align: center;
  font-family: var(--font-headers);
  font-weight: 800;
  font-size: 19cqi;
  line-height: 1;
  letter-spacing: -0.05em;
  text-transform: lowercase;
}
.poster-sticker {
  position: absolute;
  right: 5%;
  top: 27%;
  z-index: 4;
  transform: rotate(-14deg);
  color: v-bind('papelBase');
  border: 1.5px solid var(--color-brand-accent);
  border-radius: 999px;
  padding: 0.5em 1em;
  font-family: var(--font-secondary);
  font-weight: 400;
  font-size: max(11px, 3.4cqi);
  line-height: 1;
  white-space: nowrap;
}
.poster--nombre .poster-sticker {
  top: 24%;
  left: 5%;
  right: auto;
  transform: rotate(-8deg);
}
/* Sticky note: lima paper, slight tilt, shadow — keeps the copy readable over photos. */
.poster-nota {
  max-width: none;
  position: absolute;
  left: 48%;
  top: 43%;
  width: 44%;
  z-index: 3;
  background: v-bind('lima');
  color: v-bind('papelBase');
  padding: 0.9em 1em 1em;
  box-shadow: 0 6px 14px color-mix(in srgb, v-bind('papelBase') 28%, transparent);
  transform: rotate(-2.5deg);
  font-family: var(--font-secondary);
  font-weight: 400;
  font-size: max(11px, 3.1cqi);
  line-height: 1.35;
  letter-spacing: -0.01em;
}
.poster--nombre .poster-nota {
  left: auto;
  right: 5%;
  top: auto;
  bottom: 16%;
  width: 36%;
  padding: 0.6em;
  transform: rotate(2deg);
}
.poster--ancha .poster-nota {
  top: 40%;
  left: 7%;
  width: 38%;
}
.poster-foto {
  position: absolute;
  left: 4%;
  right: 40%;
  top: 34%;
  bottom: 0;
  display: grid;
  place-items: end center;
}
.poster--nombre .poster-foto {
  left: 18%;
  right: 18%;
  top: 30%;
}
.poster-foto--ancha {
  left: 3%;
  right: 3%;
  top: auto;
  height: 40%;
  bottom: 11%;
}
.poster-recorte {
  position: relative;
  display: block;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  object-position: bottom center;
  filter: drop-shadow(0 10px 14px color-mix(in srgb, v-bind('papelBase') 18%, transparent));
}
.poster-firma {
  position: absolute;
  right: 6%;
  bottom: 5%;
  z-index: 3;
  background: v-bind('papelBg');
  color: v-bind('papelBase');
  padding: 0.5em 0.8em;
  border-radius: 4px;
  font-size: max(10px, 2.6cqi);
  font-family: var(--font-headers);
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
/* Narrow posters (phones): give the sticky note more room so it clears the tag. */
@container (max-width: 420px) {
  .poster-nota {
    width: 50%;
    left: 44%;
    padding: 0.6em 0.7em;
  }
}
</style>
