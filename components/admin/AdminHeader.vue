<script setup lang="ts">
// Topo de toda tela do admin: nome, uma frase que diz para que ela serve e as ações.
defineProps<{ title: string; description: string; count?: number }>()
</script>

<template>
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div class="min-w-0 flex-1 basis-60">
      <h1 class="font-display text-2xl font-bold tracking-tight">
        {{ title }}
        <UBadge v-if="count !== undefined" color="neutral" variant="subtle" class="ml-1 align-middle font-sans tabular-nums">{{ count.toLocaleString('pt-BR') }}</UBadge>
      </h1>
      <p class="mt-1 max-w-2xl text-sm text-gray-600 dark:text-gray-400"><slot name="description">{{ description }}</slot></p>
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap gap-2"><slot name="actions" /></div>
  </div>
</template>
