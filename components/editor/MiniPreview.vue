<script setup lang="ts">
import type { GamerProfile, PageProgress, PublicBlock, Theme } from '~/types/api'

// Prévia que acompanha a tela no celular, na aba Visual do editor.
defineProps<{
  page: {
    template: string
    title: string
    bio: string
    avatarUrl: string
    theme: Theme
    blocks: PublicBlock[]
    profileMeta: GamerProfile | null
    progress: PageProgress
  }
  canUndo: boolean
}>()
const emit = defineEmits<{ full: [], undo: [] }>()
</script>

<template>
  <div
    class="sticky top-[var(--editor-top,4rem)] z-30 -mx-1 flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-3 shadow-lg shadow-gray-900/10 dark:border-gray-700 dark:bg-gray-900"
    data-testid="mini-preview"
  >
    <div class="h-[190px] w-[172px] shrink-0 overflow-hidden rounded-xl ring-1 ring-gray-900/10" aria-hidden="true" inert>
      <div class="h-[432px] w-[391px] origin-top-left scale-[0.44] overflow-hidden">
        <TemplateRenderer v-bind="page" preview />
      </div>
    </div>
    <div class="min-w-0 flex-1 space-y-2">
      <p class="text-sm font-medium">Como está ficando</p>
      <UButton size="sm" variant="subtle" color="neutral" icon="i-lucide-smartphone" block @click="emit('full')">
        Ver tudo
      </UButton>
      <UButton size="sm" variant="subtle" color="neutral" icon="i-lucide-undo-2" block class="max-[359px]:px-1 max-[359px]:text-xs" :disabled="!canUndo" @click="emit('undo')">
        Desfazer
      </UButton>
    </div>
  </div>
</template>
