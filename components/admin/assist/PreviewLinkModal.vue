<script setup lang="ts">
import type { ID } from '~/types/api'
import type { PreviewLink } from '~/types/assist'

// Link privado para mostrar a página antes de publicar.
const props = defineProps<{ userId: ID, pageId: ID, unsaved?: boolean }>()
const open = defineModel<boolean>('open', { default: false })

const api = useAssistApi()
const { copied, copy } = useCopy()
const link = ref<PreviewLink | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)

async function run(action: () => Promise<PreviewLink | null>): Promise<void> {
  loading.value = true
  error.value = null
  try {
    link.value = await action()
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
watch(open, (value) => {
  if (value) run(() => api.getPreviewLink(props.userId, props.pageId))
})
const create = () => run(() => api.createPreviewLink(props.userId, props.pageId))
const revoke = () => run(async () => {
  await api.revokePreviewLink(props.userId, props.pageId)
  return null
})
</script>

<template>
  <UModal v-model:open="open" title="Link de prévia">
    <template #body>
      <div class="space-y-4" data-testid="preview-link">
        <p class="text-sm text-gray-600 dark:text-gray-300">
          Para mostrar a página antes de publicar. Só abre com o link, não aparece no Google e não conta visitas.
          Mostra sempre a última versão salva.
        </p>
        <UAlert v-if="unsaved" color="warning" variant="soft" icon="i-lucide-triangle-alert" description="Você tem mudanças que ainda não salvou. Elas não aparecem na prévia." />
        <UAlert v-if="error" color="error" variant="soft" icon="i-lucide-circle-x" :description="error" />
        <template v-if="link">
          <UInput :model-value="link.url" readonly class="w-full" aria-label="Link de prévia" @focus="($event.target as HTMLInputElement).select()" />
          <p class="text-xs text-gray-600 dark:text-gray-400">Vale até {{ formatDateTime(link.expires_at) }}. Quem tiver o link consegue abrir.</p>
          <div class="flex flex-wrap gap-2">
            <UButton size="sm" :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'" @click="copy(link.url)">{{ copied ? 'Copiado' : 'Copiar link' }}</UButton>
            <UButton size="sm" variant="subtle" color="neutral" icon="i-lucide-external-link" :href="link.url" target="_blank">Abrir</UButton>
            <UButton size="sm" variant="ghost" color="error" icon="i-lucide-link-2-off" :loading="loading" @click="revoke">Cancelar link</UButton>
          </div>
        </template>
        <UButton v-else icon="i-lucide-link" :loading="loading" @click="create">Criar link de prévia</UButton>
      </div>
    </template>
  </UModal>
</template>
