<script setup lang="ts">
import type { AssistedOwner } from '~/types/assist'

// Fica à vista o tempo todo: de quem é a página que está sendo editada.
defineProps<{ owner: AssistedOwner }>()
</script>

<template>
  <div
    class="sticky top-[52px] z-[35] -mx-5 -mt-6 flex items-center gap-3 border-b-2 border-amber-500 bg-amber-100 px-5 py-2 text-amber-950 sm:-mt-8 lg:top-0 2xl:mx-0 2xl:rounded-b-xl 2xl:border-x-2 dark:bg-amber-950 dark:text-amber-50"
    role="region"
    aria-label="Página de outra pessoa"
    data-testid="assist-banner"
  >
    <UIcon name="i-lucide-user-pen" class="size-5 shrink-0" aria-hidden="true" />
    <p class="min-w-0 flex-1 text-sm leading-snug">
      Você está editando a página de <strong class="break-words">{{ owner.name }}</strong>
      <span class="block break-all text-xs sm:inline sm:text-sm"><span class="hidden sm:inline"> · </span>{{ owner.email }}</span>
    </p>
    <span class="shrink-0 rounded-full bg-amber-950 px-2.5 py-1 text-xs font-semibold text-amber-50 dark:bg-amber-100 dark:text-amber-950">{{ planLabel[owner.plan] }}</span>
  </div>
</template>
