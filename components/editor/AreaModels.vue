<script setup lang="ts">
import type { Look } from '~/utils/paidLook'
import type { Profession } from '~/utils/professions'

// Cartão "Profissões" da aba Visual: fechado até a pessoa querer ver.
const look = defineModel<Look>({ required: true })
const profession = defineModel<Profession | undefined>('profession')
const open = defineModel<boolean>('open', { required: true })
defineProps<{ hasServices?: boolean }>()
const emit = defineEmits<{ services: [profession: Profession] }>()
</script>

<template>
  <section class="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900" data-testid="area-models">
    <h2>
      <button
        type="button"
        class="flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        :aria-expanded="open"
        aria-controls="area-models-panel"
        data-testid="area-models-toggle"
        @click="open = !open"
      >
        <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
          <UIcon name="i-lucide-briefcase-business" class="size-5" aria-hidden="true" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block font-display font-semibold">Profissões</span>
          <span class="mt-0.5 block text-xs text-gray-600 dark:text-gray-300">Modelos prontos, com versão grátis e Premium</span>
        </span>
        <UIcon name="i-lucide-chevron-down" class="size-5 shrink-0 text-gray-500 transition-transform motion-reduce:transition-none" :class="{ 'rotate-180': open }" aria-hidden="true" />
      </button>
    </h2>
    <div v-if="open" id="area-models-panel" class="px-4 pb-4">
      <p class="mb-3 text-sm text-gray-600 dark:text-gray-300">
        Toque na sua área. Depois você muda o que quiser, e seus textos e links continuam iguais.
      </p>
      <ProfessionPicker v-model="look" v-model:profession="profession" :has-services="hasServices" @services="emit('services', $event)" />
    </div>
  </section>
</template>
