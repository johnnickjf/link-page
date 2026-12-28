<script setup lang="ts">
// Assuntos dentro de uma tela do admin. São links: dá para voltar, atualizar e guardar.
defineProps<{
  label: string
  items: { label: string; to: string | { query: Record<string, string> }; active: boolean; alert?: boolean }[]
  replace?: boolean
}>()
</script>

<template>
  <nav :aria-label="label" class="flex w-full gap-1 rounded-xl bg-white p-1 ring-1 ring-gray-200 sm:w-fit dark:bg-gray-900 dark:ring-gray-800">
    <NuxtLink
      v-for="t in items"
      :key="t.label"
      :to="t.to"
      :replace="replace"
      :aria-current="t.active ? 'page' : undefined"
      class="relative flex min-w-0 flex-auto items-center justify-center rounded-lg px-1.5 py-2 text-sm transition focus-visible:outline-2 focus-visible:outline-primary-500 max-[359px]:text-xs sm:px-4"
      :class="t.active
        ? 'bg-primary-600 font-semibold text-white'
        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100'"
    >
      {{ t.label }}
      <template v-if="t.alert">
        <span class="absolute right-1 top-1 size-2 rounded-full bg-pink-500" aria-hidden="true" />
        <span class="sr-only">(precisa de você)</span>
      </template>
    </NuxtLink>
  </nav>
</template>
