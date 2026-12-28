<script setup lang="ts">
import type { AdminMilestone, AdminPageVisits, Plan } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'Visitas · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const admin = useAdminApi()
const toast = useToast()

// Um filtro por vez: marcos alcançados ou o que espera a decisão do admin.
type Filter = 'all' | 'undecided' | '100' | '500' | '1000'
const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'undecided', label: 'Você decide' },
  { value: '100', label: '100 ou mais' },
  { value: '500', label: '500 ou mais' },
  { value: '1000', label: '1.000 ou mais' },
]
const plans: { value: Plan | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos os planos' },
  ...(Object.keys(planLabel) as Plan[]).map((value) => ({ value, label: planLabel[value] })),
]

const { search, filter, filtered, clear, page, data, loading, error, load, totalPages, goTo } = useAdminList(
  admin.listVisits,
  { plan: plans.map((p) => p.value), marco: filters.map((f) => f.value) },
  (f) => ({
    plan: f.plan === 'all' ? undefined : f.plan,
    undecided: f.marco === 'undecided' || undefined,
    milestone: ['100', '500', '1000'].includes(f.marco) ? f.marco : undefined,
  }),
)
const plan = filter('plan')
const reached = filter('marco')

const n = (v: number) => v.toLocaleString('pt-BR')

const target = ref<{ page: AdminPageVisits; milestone: AdminMilestone } | null>(null)
const open = ref(false)
const sending = ref(false)
function ask(row: AdminPageVisits, milestone: AdminMilestone): void {
  target.value = { page: row, milestone }
  open.value = true
}
async function send(): Promise<void> {
  if (!target.value) return
  const { page: row, milestone } = target.value
  sending.value = true
  try {
    const done = await admin.sendMilestone(row.page_id, milestone.views, milestone.status === 'sent')
    toast.add({ title: done.message, color: 'success' })
    open.value = false
  } catch (e) {
    toast.add({ title: 'Não foi enviado', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    sending.value = false
    load()
  }
}
</script>

<template>
  <div>
    <AdminHeader title="Visitas" description="Quantas visitas cada página recebeu. Ao passar de 100, 500 e 1.000, a pessoa pode receber um e-mail de parabéns." />

    <UAlert
      v-if="data && !data.auto_enabled"
      class="mt-5"
      color="neutral"
      variant="subtle"
      icon="i-lucide-pause"
      title="Os e-mails automáticos estão desligados"
      description="Quando uma página passa de 100, 500 ou 1.000 visitas, ela fica em “Você decide”, e o e-mail só sai se você enviar. Para ligar o envio automático, é uma configuração do servidor, na Railway."
    />

    <div class="mt-5 flex flex-col gap-3 sm:flex-row">
      <UInput v-model="search" type="search" icon="i-lucide-search" placeholder="Buscar por nome, e-mail ou endereço…" aria-label="Buscar página" class="w-full sm:max-w-sm" />
      <ClientOnly>
        <USelect v-model="plan" :items="plans" aria-label="Plano" class="w-full sm:w-48" />
        <template #fallback><USkeleton class="h-8 w-full sm:w-48" /></template>
      </ClientOnly>
    </div>
    <AdminChips v-model="reached" class="mt-3" :options="filters" label="Filtrar por visitas" />

    <AdminListState
      :loading="loading"
      :error="error"
      :empty="!data?.items.length"
      :empty-text="reached === 'undecided' ? 'Nenhum e-mail esperando a sua decisão.' : 'Nenhuma página encontrada.'"
      :filtered="filtered"
      :page="page"
      :total-pages="totalPages"
      @retry="load"
      @clear="clear"
      @go="goTo"
    >
      <ul class="space-y-3">
        <li
          v-for="row in data?.items"
          :key="row.page_id"
          class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
          data-testid="visits-row"
        >
          <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div class="min-w-0 text-sm">
              <div class="flex flex-wrap items-center gap-2">
                <a :href="`/${row.slug}`" target="_blank" rel="noopener" class="break-all font-semibold hover:underline">/{{ row.slug }}</a>
                <UBadge :color="planBadgeColor[row.plan]" variant="subtle">{{ planLabel[row.plan] }}</UBadge>
                <UBadge v-if="row.blocked" color="warning" variant="subtle">Fora do ar</UBadge>
                <UBadge v-else-if="!row.is_published" color="neutral" variant="subtle">Despublicada</UBadge>
              </div>
              <NuxtLink :to="`/admin/users/${row.user_id}`" class="mt-1 inline-block break-words text-primary-700 hover:underline dark:text-primary-300">
                {{ row.user_name }} · {{ row.user_email }}
              </NuxtLink>
            </div>
            <dl class="flex shrink-0 gap-5 text-sm">
              <div>
                <dt class="text-xs text-gray-600 dark:text-gray-400">Visitas</dt>
                <dd class="text-xl font-bold tabular-nums">{{ n(row.views) }}</dd>
              </div>
              <div>
                <dt class="text-xs text-gray-600 dark:text-gray-400">Em 30 dias</dt>
                <dd class="text-xl font-bold tabular-nums">{{ n(row.views_30d) }}</dd>
              </div>
              <div>
                <dt class="text-xs text-gray-600 dark:text-gray-400">Cliques</dt>
                <dd class="text-xl font-bold tabular-nums">{{ n(row.clicks) }}</dd>
              </div>
            </dl>
          </div>

          <ul v-if="row.milestones[0]?.reached" class="mt-4 grid gap-2 border-t border-gray-100 pt-4 sm:grid-cols-3 dark:border-gray-800">
            <li v-for="m in row.milestones" :key="m.views" class="flex items-center justify-between gap-2 sm:block">
              <div>
                <p class="text-sm font-semibold" :class="m.reached ? '' : 'font-normal text-gray-600 dark:text-gray-400'">{{ n(m.views) }} visitas</p>
                <p class="text-xs text-gray-600 dark:text-gray-400">{{ milestoneLabel(m) }}</p>
              </div>
              <UButton
                v-if="m.reached && !row.cannot_email"
                class="sm:mt-2"
                size="sm"
                :variant="m.status === 'sent' ? 'ghost' : 'subtle'"
                :color="m.status === 'sent' ? 'neutral' : 'primary'"
                icon="i-lucide-send"
                :aria-label="`${m.status === 'sent' ? 'Enviar de novo' : 'Enviar'} o e-mail de ${n(m.views)} visitas de ${row.slug}`"
                @click="ask(row, m)"
              >
                {{ m.status === 'sent' ? 'Enviar de novo' : 'Enviar' }}
              </UButton>
            </li>
          </ul>
          <p v-if="row.cannot_email && row.milestones[0]?.reached" class="mt-3 text-xs text-amber-800 dark:text-amber-300">
            {{ row.cannot_email }}
          </p>
        </li>
      </ul>
    </AdminListState>

    <SendEmailModal
      v-if="target"
      v-model:open="open"
      :title="`E-mail de ${n(target.milestone.views)} visitas`"
      :to="target.page.user_email"
      :sent-at="target.milestone.sent_at"
      :loading="sending"
      @confirm="send"
    />
  </div>
</template>
