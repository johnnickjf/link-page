<script setup lang="ts">
import type { AdminUser, Plan } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'Usuários · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const { listUsers } = useAdminApi()
const { refresh: refreshPending } = useAdminPending()

const plans: { value: Plan | ''; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'free', label: 'Free' },
  { value: 'gamer', label: 'Gamer' },
  { value: 'premium', label: 'Premium' },
  { value: 'custom', label: 'Personalizado' },
]
// Um recorte por vez, além do plano.
type Extra = 'all' | 'coupon' | keyof typeof accessStatusLabel
const extras: { value: Extra; label: string }[] = [
  { value: 'all', label: 'Todo mundo' },
  { value: 'coupon', label: 'Com cupom' },
  { value: 'not_sent', label: 'Acesso não enviado' },
  { value: 'sent', label: 'Acesso enviado, não entrou' },
  { value: 'entered', label: 'Cadastrada por mim e já entrou' },
]

const { search, filter, filters, setFilters, filtered, clear, page, data, loading, error, load, totalPages, goTo } = useAdminList(
  (params) => listUsers(params),
  {
    plan: ['', 'free', 'gamer', 'premium', 'custom'] as const,
    has_referral: ['', 'true'] as const,
    access: ['', 'not_sent', 'sent', 'entered'] as const,
  },
  (f) => ({ plan: f.plan || undefined, has_referral: f.has_referral === 'true' || undefined, access: f.access || undefined }),
)
const plan = filter('plan')
const extra = computed<Extra>({
  get: () => filters.access || (filters.has_referral ? 'coupon' : 'all'),
  set: (value) => setFilters({
    has_referral: value === 'coupon' ? 'true' : '',
    access: value === 'all' || value === 'coupon' ? '' : value,
  }),
})

function badges(u: AdminUser): { label: string; color: 'neutral' | 'primary' | 'success' | 'warning' | 'error'; icon?: string }[] {
  return [
    ...(u.is_superadmin ? [{ label: 'Admin', color: 'primary' as const }] : []),
    ...(u.is_active ? [] : [{ label: 'Suspenso', color: 'error' as const }]),
    ...(u.access_status
      ? [{ label: 'Cadastrada por você', color: 'neutral' as const }, { label: accessStatusLabel[u.access_status], color: accessStatusColor[u.access_status] }]
      : u.email_verified ? [] : [{ label: 'E-mail não confirmado', color: 'warning' as const }]),
    ...(u.referral_code ? [{ label: u.referral_code, color: 'warning' as const, icon: 'i-lucide-tag' }] : []),
  ]
}

const createOpen = ref(false)
function onCreated(): void {
  load()
  refreshPending()
}
</script>

<template>
  <div>
    <AdminHeader title="Usuários" description="Todas as contas do LinkLand. Abra uma pessoa para ver as páginas, o plano e o acesso dela." :count="data?.total">
      <template #actions>
        <UButton icon="i-lucide-user-plus" @click="createOpen = true">Cadastrar pessoa</UButton>
      </template>
    </AdminHeader>

    <div class="mt-5 flex flex-col gap-3 sm:flex-row">
      <UInput v-model="search" type="search" icon="i-lucide-search" placeholder="Buscar por nome ou e-mail…" aria-label="Buscar pessoa" class="w-full sm:max-w-sm" />
      <ClientOnly>
        <USelect v-model="extra" :items="extras" aria-label="Mostrar" class="w-full sm:w-64" />
        <template #fallback><USkeleton class="h-8 w-full sm:w-64" /></template>
      </ClientOnly>
    </div>
    <AdminChips v-model="plan" class="mt-3" :options="plans" label="Filtrar por plano" />

    <AdminListState
      :loading="loading"
      :error="error"
      :empty="!data?.items.length"
      empty-text="Ninguém encontrado."
      :filtered="filtered"
      :page="page"
      :total-pages="totalPages"
      @retry="load"
      @clear="clear"
      @go="goTo"
    >
      <ul class="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
        <li v-for="u in data?.items" :key="u.id">
          <AdminPersonLink :to="`/admin/users/${u.id}`" :name="u.name" :detail="u.email" :date="formatDate(u.created_at)">
            <UBadge v-for="b in badges(u)" :key="b.label" :color="b.color" :icon="b.icon" variant="subtle" size="sm">{{ b.label }}</UBadge>
            <UBadge :color="planBadgeColor[u.plan]" variant="subtle" size="sm">{{ planLabel[u.plan] }}</UBadge>
          </AdminPersonLink>
        </li>
      </ul>
    </AdminListState>
    <CreateAccountModal v-model:open="createOpen" @created="onCreated" />
  </div>
</template>
