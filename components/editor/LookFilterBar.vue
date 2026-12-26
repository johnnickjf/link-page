<script setup lang="ts">
import type { LookFilter } from '~/utils/looks'

// Filtro da aba Visual. É só um filtro: não muda nada na página da pessoa.
const filter = defineModel<LookFilter>({ required: true })
const last = ref<LookFilter>(filter.value === 'all' ? 'standard' : filter.value)
watch(filter, (value) => {
  if (value !== 'all') last.value = value
})
</script>

<template>
  <div data-testid="look-filter">
    <div class="mb-2 flex items-center justify-between gap-3">
      <h2 id="look-filter-title" class="text-sm font-medium">Mostrar estilos</h2>
      <button
        type="button"
        class="rounded px-1 py-1 text-sm font-medium text-primary-700 underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-300"
        :aria-pressed="filter === 'all'"
        @click="filter = filter === 'all' ? last : 'all'"
      >
        {{ filter === 'all' ? 'Separar por categoria' : 'Ver tudo junto' }}
      </button>
    </div>
    <div role="group" aria-labelledby="look-filter-title" class="flex gap-1.5">
      <button
        v-for="c in LOOK_CATEGORIES"
        :key="c.id"
        type="button"
        :aria-pressed="filter === c.id"
        :data-look="c.id"
        class="min-h-11 min-w-0 flex-auto rounded-xl border px-1 text-[13px] font-semibold transition sm:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-950"
        :class="filter === c.id
          ? 'border-primary-600 bg-primary-600 text-white dark:border-primary-400 dark:bg-primary-400 dark:text-gray-950'
          : 'border-gray-300 bg-white text-gray-800 hover:border-gray-400 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-gray-500'"
        @click="filter = c.id"
      >
        {{ c.label }}
      </button>
    </div>
    <p class="sr-only" role="status">
      {{ filter === 'all' ? 'Mostrando todos os estilos' : `Mostrando estilos da categoria ${lookLabel(filter)}` }}
    </p>
  </div>
</template>
