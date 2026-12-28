<script setup lang="ts">
import type { SupportStatus } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'Suporte · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const { listSupportRequests } = useAdminApi()

const statuses: { value: SupportStatus | ''; label: string }[] = [
  { value: '', label: 'Todas' },
  { value: 'open', label: 'Esperando resposta' },
  { value: 'answered', label: 'Respondidas' },
  { value: 'closed', label: 'Fechadas' },
]
// "A gente monta" é um pedido feito pelo formulário de suporte: aqui, é um tipo como os outros.
const types = [
  { value: 'all' as const, label: 'Todos os assuntos' },
  { value: 'setup' as const, label: 'Montar a página' },
  ...(['support', 'question', 'suggestion', 'bug_report', 'billing', 'other'] as const).map((value) => ({ value, label: supportTypeLabel[value] })),
]

const { search, filter, filtered, clear, page, data, loading, error, load, totalPages, goTo } = useAdminList(
  (params) => listSupportRequests(params),
  {
    status: ['', 'open', 'answered', 'closed'] as const,
    type: ['all', 'setup', 'support', 'question', 'suggestion', 'bug_report', 'billing', 'other'] as const,
  },
  (f) => ({
    status: f.status || undefined,
    type: f.type === 'all' || f.type === 'setup' ? undefined : f.type,
    setup: f.type === 'setup' || undefined,
  }),
)
const status = filter('status')
const type = filter('type')
</script>

<template>
  <div>
    <AdminHeader title="Suporte" description="O que as pessoas escreveram pelo formulário de ajuda. Abra uma mensagem para ler e responder." :count="data?.total" />

    <div class="mt-5 flex flex-col gap-3 sm:flex-row">
      <UInput v-model="search" type="search" icon="i-lucide-search" placeholder="Buscar por nome ou e-mail…" aria-label="Buscar pessoa" class="w-full sm:max-w-sm" />
      <ClientOnly>
        <USelect v-model="type" :items="types" aria-label="Assunto" class="w-full sm:w-52" />
        <template #fallback><USkeleton class="h-8 w-full sm:w-52" /></template>
      </ClientOnly>
    </div>
    <AdminChips v-model="status" class="mt-3" :options="statuses" label="Filtrar por situação" />

    <AdminListState
      :loading="loading"
      :error="error"
      :empty="!data?.items.length"
      empty-text="Nenhuma mensagem por aqui."
      :filtered="filtered"
      :page="page"
      :total-pages="totalPages"
      @retry="load"
      @clear="clear"
      @go="goTo"
    >
      <ul class="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
        <li v-for="item in data?.items" :key="item.id" data-testid="support-row">
          <AdminPersonLink :to="`/admin/support/${item.id}`" :name="item.user.name" :detail="item.email" :date="formatDate(item.created_at)">
            <UBadge v-if="item.is_setup" color="primary" variant="subtle" size="sm" icon="i-lucide-wand-sparkles">Montar a página</UBadge>
            <UBadge v-else color="neutral" variant="subtle" size="sm">{{ supportTypeLabel[item.type] }}</UBadge>
            <UBadge :color="supportStatusBadgeColor[item.status]" variant="subtle" size="sm">{{ supportStatusLabel[item.status] }}</UBadge>
          </AdminPersonLink>
        </li>
      </ul>
    </AdminListState>
  </div>
</template>
