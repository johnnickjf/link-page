<script setup lang="ts">
import type { PageReview } from '~/types/assist'

// Última conferência antes de mudar a página de outra pessoa: de quem é, qual endereço, se
// está no ar e o que muda. Vale para salvar e para restaurar.
const props = defineProps<{
  owner: { name: string, email: string }
  address: string
  review: PageReview | null
  mode: 'save' | 'restore'
  loading?: boolean
  error?: string | null
}>()
const emit = defineEmits<{ confirm: [] }>()
const open = defineModel<boolean>('open', { default: false })

const firstName = computed(() => props.owner.name.split(' ')[0])
</script>

<template>
  <UModal
    v-model:open="open"
    :title="mode === 'save' ? 'Conferir antes de salvar' : 'Conferir antes de restaurar'"
    :dismissible="!loading"
  >
    <template #body>
      <div v-if="review" class="space-y-4" data-testid="assist-review">
        <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-gray-50 p-3.5 text-sm dark:bg-gray-800/60">
          <dt class="text-gray-600 dark:text-gray-400">Pessoa</dt>
          <dd class="break-words font-semibold">{{ owner.name }}</dd>
          <dt class="text-gray-600 dark:text-gray-400">E-mail</dt>
          <dd class="break-all font-medium">{{ owner.email }}</dd>
          <dt class="text-gray-600 dark:text-gray-400">Página</dt>
          <dd class="break-all font-medium">{{ address }}</dd>
          <dt class="text-gray-600 dark:text-gray-400">Situação</dt>
          <dd class="font-medium">{{ review.on_air ? 'No ar agora' : 'Fora do ar (só você e a pessoa veem)' }}</dd>
        </dl>

        <div>
          <p class="text-sm font-semibold">{{ mode === 'save' ? 'O que muda' : 'O que volta' }}</p>
          <ul v-if="review.summary.length" class="mt-2 max-h-56 list-disc space-y-1 overflow-y-auto pl-5 text-sm text-gray-700 dark:text-gray-200" tabindex="0" aria-label="Lista de mudanças">
            <li v-for="(item, i) in review.summary" :key="i" class="break-words">{{ item }}</li>
          </ul>
          <p v-else class="mt-1 text-sm text-gray-600 dark:text-gray-300">Nada muda: a página já está assim.</p>
        </div>

        <UAlert
          v-if="review.summary.length"
          :color="review.on_air ? 'warning' : 'neutral'"
          variant="soft"
          :icon="review.on_air ? 'i-lucide-triangle-alert' : 'i-lucide-info'"
          :title="review.on_air ? 'A página no ar muda na hora' : 'A página não está no ar'"
          :description="review.on_air
            ? 'Quem abrir o link já vê a versão nova. A de antes fica no histórico, e dá para restaurar.'
            : 'Salvar não publica. A versão de antes fica no histórico, e dá para restaurar.'"
        />
        <UAlert v-if="error" color="error" variant="soft" icon="i-lucide-circle-x" :description="error" />
      </div>
    </template>
    <template #footer>
      <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <UButton color="neutral" variant="ghost" class="w-full justify-center sm:w-auto" :disabled="loading" @click="open = false">
          {{ mode === 'save' ? 'Voltar a editar' : 'Cancelar' }}
        </UButton>
        <UButton
          v-if="review?.summary.length"
          :icon="mode === 'save' ? 'i-lucide-save' : 'i-lucide-history'"
          :loading="loading"
          class="w-full justify-center sm:w-auto"
          data-testid="assist-confirm"
          @click="emit('confirm')"
        >
          {{ mode === 'save' ? 'Salvar na página de' : 'Restaurar a página de' }} {{ firstName }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
