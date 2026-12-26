<script setup lang="ts">
import type { InviteRanking } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'Indicações · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const { listSignupInvites } = useAdminApi()
const PAGE_SIZE = 20

const page = ref(1)
const data = ref<InviteRanking | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)

async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    data.value = await listSignupInvites({ page: page.value, page_size: PAGE_SIZE })
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)

const totalPages = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / PAGE_SIZE)))
function goTo(value: number): void {
  page.value = value
  load()
}
</script>

<template>
  <div>
    <h1 class="font-display text-2xl font-bold tracking-tight">Indicações</h1>
    <p class="mt-0.5 text-sm text-gray-600 dark:text-gray-400">
      Quem mais trouxe gente pelo botão “Convidar” das páginas.
    </p>

    <div v-if="loading" class="mt-5 space-y-2">
      <USkeleton v-for="i in 6" :key="i" class="h-16 w-full rounded-lg" />
    </div>

    <UAlert
      v-else-if="error"
      class="mt-5"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      title="Erro ao carregar indicações"
      :description="error"
    >
      <template #actions>
        <UButton size="sm" @click="load">Tentar novamente</UButton>
      </template>
    </UAlert>

    <div
      v-else-if="!data?.items.length"
      class="mt-5 rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400"
    >
      Ninguém se cadastrou por convite de página ainda.
    </div>

    <template v-else>
      <p class="mt-5 text-sm">
        <strong>{{ data.total_signups.toLocaleString('pt-BR') }}</strong> {{ data.total_signups === 1 ? 'cadastro' : 'cadastros' }} por convite ·
        <strong>{{ data.total_subscribers.toLocaleString('pt-BR') }}</strong> {{ data.total_subscribers === 1 ? 'é assinante' : 'são assinantes' }} hoje
      </p>

      <ol class="mt-3 divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
        <li
          v-for="(item, i) in data.items"
          :key="`${item.page_id}-${item.page_slug}-${i}`"
          class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm"
          data-testid="invite-rank"
        >
          <span class="w-7 shrink-0 text-right font-semibold tabular-nums text-gray-600 dark:text-gray-400">{{ (page - 1) * PAGE_SIZE + i + 1 }}</span>
          <div class="min-w-0 flex-1 basis-40">
            <p class="truncate font-semibold">{{ item.page_slug ? `/${item.page_slug}` : 'Página excluída' }}</p>
            <NuxtLink
              v-if="item.inviter_id"
              :to="`/admin/users/${item.inviter_id}`"
              class="block truncate text-primary-700 hover:underline dark:text-primary-300"
            >
              {{ item.inviter_name }} · {{ item.inviter_email }}
            </NuxtLink>
            <span v-else class="text-gray-600 dark:text-gray-400">Conta excluída</span>
          </div>
          <div class="ml-11 sm:ml-0 sm:text-right">
            <p class="tabular-nums"><strong>{{ item.signups }}</strong> {{ item.signups === 1 ? 'cadastro' : 'cadastros' }} · <strong>{{ item.subscribers }}</strong> {{ item.subscribers === 1 ? 'assinante' : 'assinantes' }}</p>
            <p class="text-xs text-gray-600 dark:text-gray-400">Último em {{ formatDate(item.last_at) }}</p>
          </div>
        </li>
      </ol>

      <div v-if="totalPages > 1" class="mt-5 flex items-center justify-center gap-4">
        <UButton icon="i-lucide-chevron-left" variant="subtle" color="neutral" :disabled="page <= 1" @click="goTo(page - 1)">Anterior</UButton>
        <span class="text-sm text-gray-600 dark:text-gray-400">Página {{ page }} de {{ totalPages }}</span>
        <UButton trailing-icon="i-lucide-chevron-right" variant="subtle" color="neutral" :disabled="page >= totalPages" @click="goTo(page + 1)">Próxima</UButton>
      </div>
    </template>
  </div>
</template>
