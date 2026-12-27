<script
  setup
  lang="ts"
>
import type { BriefStepId } from '~/types/brief'
import { BRIEF_SLUG_TO_STEP } from '~/utils/briefRoute'

// `validate` 404s unknown slugs (so /brief/foo doesn't render an empty shell);
// the static /brief/agenda and /brief/gracias routes take precedence over this.
definePageMeta({
  layout: false,
  validate: (route) => String(route.params.step) in BRIEF_SLUG_TO_STEP,
})

const route = useRoute()
const step = computed<BriefStepId>(() => BRIEF_SLUG_TO_STEP[String(route.params.step)]!)
</script>

<template>
  <BriefShell>
    <BriefStepForm :step="step" />
  </BriefShell>
</template>
