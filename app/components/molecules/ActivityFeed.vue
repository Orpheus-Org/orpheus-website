<script
  setup
  lang="ts"
>
/** The workspace's `.actividad`/`.act` feed (portal mock) — shared verbatim by
 * the client Inicio and the admin Clientes-y-proyectos screens there. */
defineProps<{ items: { color: string; text: string; time: string }[] }>()
</script>

<template>
  <div class="actividad">
    <div
      v-for="(item, i) in items"
      :key="i"
      class="act"
      :style="{ '--c': item.color }"
    >
      <i />
      <div>
        <span v-html="item.text" />
        <small>{{ item.time }}</small>
      </div>
    </div>
  </div>
</template>

<style scoped>
.actividad {
  display: grid;
  gap: 12px;
}
.act {
  display: grid;
  grid-template-columns: 12px minmax(0, 1fr);
  gap: 10px;
  font-size: 13.5px;
}
.act i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-top: 5px;
  background: var(--c, var(--ws-gray-soft));
}
.act small {
  color: var(--ws-gray);
  display: block;
  font-size: 12px;
}
</style>
