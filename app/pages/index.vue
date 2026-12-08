<script setup lang="ts">
// The marketing landing page follows orpheus-mocks' fixed papel/tinta rhythm per
// section — not the app-wide light/dark toggle — so it skips the default layout
// (AppHeader/AppFooter + theme-reactive background) and composes its own chrome.
// AppFooter is still used here (just not via the default layout) — see AppFooter.vue.
definePageMeta({ layout: false })
</script>

<template>
  <div>
    <AppHeader />
    <main>
      <HeroPortada />
      <IsotypeTransition />
      <EnfoqueMetodologia />
      <CasosEstudio />
      <EquipoCapacidades />
      <ServiciosContacto />
      <PlanesSection />
      <ContactoCta />
    </main>
    <AppFooter />
    <BriefModal />
  </div>
</template>
