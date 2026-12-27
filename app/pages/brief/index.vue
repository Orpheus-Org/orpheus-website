<script
  setup
  lang="ts"
>
// The brief composes its own dark chrome (BriefShell), not the default
// AppHeader/AppFooter layout — same opt-out as the marketing landing page.
definePageMeta({ layout: false })
</script>

<template>
  <BriefShell>
    <BriefIntro />
  </BriefShell>
</template>
