<script setup lang="ts">
import type { PlanId } from '~/utils/looks'

// Selo do plano que libera o item, embaixo do nome dele.
defineProps<{ plan: PlanId }>()
</script>

<template>
  <span class="-mt-0.5 inline-flex items-center gap-1 rounded-full bg-primary-50 px-1.5 py-0.5 text-[10px] font-semibold text-primary-800 dark:bg-primary-950 dark:text-primary-200">
    <UIcon name="i-lucide-lock" class="size-2.5" aria-hidden="true" />
    {{ plan === 'gamer' ? 'Gamer' : 'Premium' }}
  </span>
</template>
