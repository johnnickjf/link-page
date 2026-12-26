<script setup lang="ts">
import type { AdminOffer, AdminOfferStatus } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'Ofertas · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const admin = useAdminApi()
const status = ref<AdminOfferStatus | 'all'>('all')
const statuses = [
  { value: 'all' as const, label: 'Todas' },
  ...(['used', 'redeemed', 'lost', 'expired', 'shown'] as const).map((value) => ({ value, label: offerStatusLabel[value] })),
]

const { search, page, data, loading, error, load, totalPages, goTo } = useAdminList(admin.listOffers, () => ({
  status: status.value === 'all' ? undefined : status.value,
}))

const steps = computed(() => {
  const d = data.value
  if (!d) return []
  const pct = (v: number) => (d.seen ? `${Math.round((v / d.seen) * 100)}% de quem viu` : '')
  return [
    { label: 'Viram a oferta', value: d.seen, note: '' },
    { label: 'Resgataram', value: d.redeemed, note: pct(d.redeemed) },
    { label: 'Assinaram', value: d.used, note: pct(d.used) },
  ]
})

function detail(o: AdminOffer): string {
  if (o.used_at) return `Assinou o ${planLabel[o.used_plan ?? 'premium']} em ${formatDateTime(o.used_at)}`
  if (o.redeemed_at) return `Resgatou em ${formatDateTime(o.redeemed_at)}`
  return `Viu em ${formatDateTime(o.started_at)}`
}
</script>

<template>
  <div>
    <h1 class="font-display text-2xl font-bold tracking-tight">Ofertas</h1>
    <p class="mt-0.5 text-sm text-gray-600 dark:text-gray-400">
      O desconto de primeiro mês mostrado a quem quase assinou no editor.
    </p>

    <dl v-if="steps.length" class="mt-5 grid grid-cols-3 gap-3">
      <div v-for="s in steps" :key="s.label" class="rounded-xl border border-gray-200 bg-white p-3 sm:p-4 dark:border-gray-800 dark:bg-gray-900">
        <dt class="text-xs text-gray-600 sm:text-sm dark:text-gray-400">{{ s.label }}</dt>
        <dd class="mt-1 text-2xl font-bold tabular-nums">{{ s.value.toLocaleString('pt-BR') }}</dd>
        <dd class="text-xs text-gray-600 dark:text-gray-400">{{ s.note }}</dd>
      </div>
    </dl>

    <UInput v-model="search" type="search" icon="i-lucide-search" placeholder="Nome ou e-mail" aria-label="Buscar pessoa" class="mt-5 w-full sm:max-w-sm" />
    <div class="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filtrar por situação">
      <UButton
        v-for="s in statuses"
        :key="s.value"
        size="sm"
        :variant="status === s.value ? 'solid' : 'subtle'"
        :color="status === s.value ? 'primary' : 'neutral'"
        :aria-pressed="status === s.value"
        @click="status = s.value"
      >
        {{ s.label }}
      </UButton>
    </div>

    <AdminListState
      :loading="loading"
      :error="error"
      :empty="!data?.items.length"
      empty-text="Nenhuma oferta por aqui."
      :page="page"
      :total-pages="totalPages"
      @retry="load"
      @go="goTo"
    >
      <ul class="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
        <li v-for="o in data?.items" :key="o.id" class="flex items-start justify-between gap-3 p-4 text-sm" data-testid="offer-row">
          <div class="min-w-0">
            <NuxtLink :to="`/admin/users/${o.user_id}`" class="break-all font-medium text-primary-700 hover:underline dark:text-primary-300">
              {{ o.user_name }} · {{ o.user_email }}
            </NuxtLink>
            <p class="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
              {{ detail(o) }} · {{ o.percent_off }}% com {{ o.code }}<template v-if="o.number > 1"> · {{ o.number }}ª vez</template>
            </p>
          </div>
          <UBadge class="shrink-0" :color="offerStatusColor[o.status]" variant="subtle">{{ offerStatusLabel[o.status] }}</UBadge>
        </li>
      </ul>
    </AdminListState>
  </div>
</template>
