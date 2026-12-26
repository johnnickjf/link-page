<script setup lang="ts">
import type { LookFilter } from '~/utils/looks'

/**
 * Fim de cada seção: leva à próxima categoria. Troca o filtro inteiro (as seções nunca
 * ficam em categorias diferentes) e mantém a pessoa na seção em que ela estava.
 */
const filter = defineModel<LookFilter | undefined>({ required: true })
const root = useTemplateRef<HTMLElement>('root')
const next = computed(() => (filter.value && filter.value !== 'all' ? nextLook(filter.value) : null))

async function go(): Promise<void> {
  const section = root.value?.closest<HTMLElement>('[data-look-section]')
  const before = section?.getBoundingClientRect().top ?? 0
  filter.value = next.value!.id
  await nextTick()
  if (!section) return
  // O título da seção fica onde estava ou, se já tinha saído da tela, logo abaixo do que
  // está fixo no topo (menu e prévia do celular).
  const preview = document.querySelector('[data-testid="mini-preview"]')
  const covered = (preview ? preview.getBoundingClientRect().bottom : 64) + 12
  window.scrollBy({ top: section.getBoundingClientRect().top - Math.max(before, covered), behavior: 'instant' })
}
</script>

<template>
  <div v-if="next" ref="root" class="mt-4 flex justify-center">
    <UButton
      size="sm"
      variant="subtle"
      color="neutral"
      trailing-icon="i-lucide-arrow-right"
      class="min-h-10 px-4"
      data-testid="look-next"
      @click="go"
    >
      {{ next.next }}
    </UButton>
  </div>
</template>
