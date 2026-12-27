<script
  setup
  lang="ts"
>
/**
 * TerminosTexto - the TyC clauses (app/config/terminos.ts) as headings, paragraphs
 * and lists. Used on /planes (#terminos) and inside its checkout, where the client
 * accepts them.
 */
import { TERMINOS } from '~/config/terminos'
</script>

<template>
  <div class="tyc">
    <template
      v-for="c in TERMINOS"
      :key="c.titulo"
    >
      <h3>{{ c.titulo }}</h3>
      <template
        v-for="(b, i) in c.bloques"
        :key="i"
      >
        <p v-if="'p' in b">{{ b.p }}</p>
        <ul v-else>
          <li
            v-for="li in b.ul"
            :key="li"
          >
            {{ li }}
          </li>
        </ul>
      </template>
    </template>
  </div>
</template>

<style scoped>
.tyc {
  display: grid;
  gap: 10px;
  font-size: 15px;
  line-height: 1.55;
  max-width: 80ch;
}
.tyc h3 {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-top: 14px;
}
.tyc h3:first-child {
  margin-top: 0;
}
.tyc ul {
  margin: 0;
  padding-left: 1.2em;
  display: grid;
  gap: 6px;
}
</style>
