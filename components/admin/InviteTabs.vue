<script setup lang="ts">
// Cabeçalho comum das telas de /admin/convites (título + abas).
const route = useRoute()

const tabs = [
  { label: 'Escrever', to: '/admin/convites', icon: 'i-lucide-pen-line' },
  { label: 'Modelos', to: '/admin/convites/modelos', icon: 'i-lucide-layout-template' },
  { label: 'Enviados', to: '/admin/convites/enviados', icon: 'i-lucide-send' },
]

function isActive(to: string): boolean {
  const path = route.path.replace(/\/$/, '')
  return to === '/admin/convites' ? path === to : path.startsWith(to)
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold tracking-tight">Convites</h1>
        <p class="mt-0.5 text-sm text-gray-600 dark:text-gray-400">
          Convide pessoas para usar, divulgar ou ser embaixadoras do LinkLand.
        </p>
      </div>
      <slot name="actions" />
    </div>

    <nav
      aria-label="Seções de convites"
      class="mt-5 flex w-full gap-1 overflow-x-auto rounded-xl bg-white p-1 ring-1 ring-gray-200 sm:w-fit dark:bg-gray-900 dark:ring-gray-800"
    >
      <NuxtLink
        v-for="t in tabs"
        :key="t.to"
        :to="t.to"
        class="flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition"
        :class="isActive(t.to)
          ? 'bg-primary-600 font-semibold text-white'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100'"
        :aria-current="isActive(t.to) ? 'page' : undefined"
      >
        <UIcon :name="t.icon" class="size-4" />
        {{ t.label }}
      </NuxtLink>
    </nav>
  </div>
</template>
