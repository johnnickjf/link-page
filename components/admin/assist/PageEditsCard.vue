<script setup lang="ts">
import type { FetchError } from 'ofetch'
import type { AdminUser } from '~/types/api'
import type { PageEdit, PageReview } from '~/types/assist'

// O que a equipe mudou nas páginas da pessoa: quem, quando e o quê, com "Restaurar".
const props = defineProps<{ user: AdminUser }>()
const emit = defineEmits<{ changed: [] }>()

const api = useAssistApi()
const toast = useToast()
const origin = useRequestURL().origin
const PAGE_SIZE = 5

const items = ref<PageEdit[]>([])
const total = ref(0)
const loading = ref(true)
const error = ref<string | null>(null)
async function load(page = 1): Promise<void> {
  loading.value = true
  error.value = null
  try {
    const data = await api.listEdits(props.user.id, { page, page_size: PAGE_SIZE })
    items.value = page === 1 ? data.items : [...items.value, ...data.items]
    total.value = data.total
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(() => load())
const more = () => load(Math.floor(items.value.length / PAGE_SIZE) + 1)

const target = ref<PageEdit | null>(null)
const review = ref<PageReview | null>(null)
const open = ref(false)
const opening = ref<string | null>(null)
const restoring = ref(false)
const restoreError = ref<string | null>(null)
async function ask(item: PageEdit): Promise<void> {
  opening.value = item.id
  restoreError.value = null
  try {
    review.value = await api.reviewRestore(props.user.id, item.id)
    target.value = item
    open.value = true
  } catch (e) {
    toast.add({ title: 'Não foi possível abrir esta versão', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    opening.value = null
  }
}
async function restore(): Promise<void> {
  if (!target.value || !review.value) return
  restoring.value = true
  restoreError.value = null
  try {
    await api.restore(props.user.id, target.value.id, review.value.revision)
    open.value = false
    toast.add({ title: 'Versão restaurada', color: 'success' })
    emit('changed')
    await load()
  } catch (e) {
    restoreError.value = (e as FetchError).statusCode === 409
      ? 'A página mudou agora há pouco. Nada foi restaurado: feche e abra de novo para conferir.'
      : getApiErrorMessage(e)
  } finally {
    restoring.value = false
  }
}
</script>

<template>
  <UCard data-testid="page-edits">
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-history" class="size-4 text-gray-600 dark:text-gray-400" />
        <h2 class="font-display font-semibold">Mudanças feitas por você</h2>
      </div>
    </template>
    <UAlert v-if="error" color="error" variant="soft" :description="error">
      <template #actions><UButton size="sm" @click="load()">Tentar novamente</UButton></template>
    </UAlert>
    <USkeleton v-else-if="loading && !items.length" class="h-24 w-full rounded-lg" />
    <p v-else-if="!items.length" class="text-sm text-gray-600 dark:text-gray-400">Nenhuma. O que o admin mudar nas páginas desta pessoa aparece aqui.</p>
    <template v-else>
      <ul class="divide-y divide-gray-100 dark:divide-gray-800">
        <li v-for="i in items" :key="i.id" class="py-3 first:pt-0" data-testid="page-edit">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm font-medium">{{ pageEditLabel[i.action] }} <span class="break-all text-gray-600 dark:text-gray-400">/{{ i.page_slug }}</span></p>
              <p class="mt-0.5 text-xs text-gray-600 dark:text-gray-400">{{ formatDateTime(i.created_at) }}{{ i.admin_name ? ` · ${i.admin_name}` : '' }}</p>
            </div>
            <UButton v-if="i.can_restore" size="sm" variant="subtle" color="neutral" icon="i-lucide-undo-2" class="shrink-0" :loading="opening === i.id" @click="ask(i)">
              Restaurar
            </UButton>
          </div>
          <ul v-if="i.action === 'edit' || i.action === 'restore'" class="mt-1.5 list-disc pl-5 text-xs text-gray-600 dark:text-gray-400">
            <li v-for="(line, n) in i.summary.slice(0, 4)" :key="n" class="break-words">{{ line }}</li>
            <li v-if="i.summary.length > 4">e mais {{ i.summary.length - 4 }}</li>
          </ul>
        </li>
      </ul>
      <p class="mt-1 text-xs text-gray-600 dark:text-gray-400">Restaurar volta a página para como estava antes daquela mudança.</p>
      <UButton v-if="items.length < total" class="mt-2" size="sm" variant="ghost" color="neutral" :loading="loading" @click="more">Ver mais</UButton>
    </template>

    <AssistReviewModal
      v-model:open="open"
      mode="restore"
      :owner="user"
      :address="`${origin}/${target?.page_slug ?? ''}`"
      :review="review"
      :loading="restoring"
      :error="restoreError"
      @confirm="restore"
    />
  </UCard>
</template>
