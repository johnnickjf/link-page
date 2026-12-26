<script setup lang="ts">
// Carregando, erro, lista vazia e troca de página: igual em todas as listas do admin.
defineProps<{
  loading: boolean
  error: string | null
  empty: boolean
  emptyText: string
  page: number
  totalPages: number
}>()
const emit = defineEmits<{ retry: []; go: [page: number] }>()
</script>

<template>
  <div class="mt-5">
    <div v-if="loading" class="space-y-3">
      <USkeleton v-for="i in 4" :key="i" class="h-24 w-full rounded-xl" />
    </div>

    <UAlert
      v-else-if="error"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      title="Erro ao carregar"
      :description="error"
    >
      <template #actions>
        <UButton size="sm" @click="emit('retry')">Tentar novamente</UButton>
      </template>
    </UAlert>

    <p
      v-else-if="empty"
      class="rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400"
    >
      {{ emptyText }}
    </p>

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
