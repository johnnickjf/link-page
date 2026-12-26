<script setup lang="ts">
import type { LookFilter, LookItem } from '~/utils/looks'

/**
 * "Em uso: X" de cada seção. Quando o item em uso está fora do filtro, diz em qual
 * categoria ele está e leva até lá.
 */
const filter = defineModel<LookFilter | undefined>('filter')
const props = defineProps<{ name: string, look?: LookItem | null }>()
const outside = computed(() =>
  filter.value && props.look && !matchesLook(props.look, filter.value)
    ? lookCategories(props.look)[0]!
    : null,
)
</script>

<template>
  <p class="text-xs text-gray-600 dark:text-gray-300" data-testid="look-current">
    Em uso: <strong class="font-semibold text-gray-900 dark:text-white">{{ name }}</strong><template v-if="outside">,
      <button
        type="button"
        class="rounded font-medium text-primary-700 underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-300"
        @click="filter = outside"
      >está em {{ lookLabel(outside) }}</button></template>
  </p>
</template>
