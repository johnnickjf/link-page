<script setup lang="ts">
// Linha de lista que abre uma tela: quem é, detalhe embaixo, selos e data à direita.
defineProps<{ to: string; name: string; detail: string; date?: string }>()
</script>

<template>
  <NuxtLink
    :to="to"
    class="flex items-center gap-3 px-4 py-3 transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500 dark:hover:bg-gray-800/60"
  >
    <span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300" aria-hidden="true">{{ name.charAt(0).toUpperCase() }}</span>
    <span class="flex min-w-0 flex-1 flex-col gap-1.5 md:flex-row md:items-center md:gap-4">
      <span class="min-w-0 flex-1">
        <span class="block truncate text-sm font-semibold">{{ name }}</span>
        <span class="block truncate text-xs text-gray-600 dark:text-gray-400">{{ detail }}</span>
      </span>
      <span class="flex flex-wrap items-center gap-1.5 md:justify-end"><slot /></span>
      <span v-if="date" class="hidden w-28 shrink-0 whitespace-nowrap text-right text-xs tabular-nums text-gray-600 md:block dark:text-gray-400">{{ date }}</span>
    </span>
    <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-gray-400" aria-hidden="true" />
  </NuxtLink>
</template>
