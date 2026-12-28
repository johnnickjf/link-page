<script setup lang="ts">
// Carregando, erro, lista vazia e troca de página: igual em todas as listas do admin.
defineProps<{
  loading: boolean
  error: string | null
  empty: boolean
  emptyText: string
  /** Há busca ou filtro: a lista vazia oferece limpar tudo. */
  filtered?: boolean
  page: number
  totalPages: number
}>()
const emit = defineEmits<{ retry: []; clear: []; go: [page: number] }>()
</script>

<template>
  <div class="mt-5" :aria-busy="loading">
    <div v-if="loading" class="space-y-3">
      <span class="sr-only" role="status">Carregando…</span>
      <USkeleton v-for="i in 5" :key="i" class="h-16 w-full rounded-xl" />
    </div>

    <UAlert
      v-else-if="error"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      title="Não foi possível carregar"
      :description="error"
    >
      <template #actions>
        <UButton size="sm" @click="emit('retry')">Tentar novamente</UButton>
      </template>
    </UAlert>

    <div
      v-else-if="empty"
      class="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-600 sm:p-10 dark:border-gray-700 dark:text-gray-400"
    >
      <p>{{ emptyText }}</p>
      <UButton v-if="filtered" class="mt-3" size="sm" variant="subtle" color="neutral" icon="i-lucide-x" @click="emit('clear')">Limpar busca e filtros</UButton>
    </div>

    <template v-else>
      <slot />
      <div v-if="totalPages > 1" class="mt-5 flex items-center justify-center gap-4">
        <UButton icon="i-lucide-chevron-left" variant="subtle" color="neutral" :disabled="page <= 1" @click="emit('go', page - 1)">Anterior</UButton>
        <span class="text-sm text-gray-600 dark:text-gray-400">Página {{ page }} de {{ totalPages }}</span>
        <UButton trailing-icon="i-lucide-chevron-right" variant="subtle" color="neutral" :disabled="page >= totalPages" @click="emit('go', page + 1)">Próxima</UButton>
      </div>
    </template>
  </div>
</template>
