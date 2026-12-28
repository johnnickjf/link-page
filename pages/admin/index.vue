<script setup lang="ts">
import type { AdminDashboard, AdminUser, Paginated, Plan } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'superadmin' })
useHead({
  title: 'Início · Admin · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const { getDashboard, listUsers } = useAdminApi()
const dashboard = ref<AdminDashboard | null>(null)
const recentUsers = ref<AdminUser[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const { pending, failed, refresh } = useAdminPending()

async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    const [dash, users] = await Promise.all([
      getDashboard(),
      listUsers({ page: 1, page_size: 6 }) as Promise<Paginated<AdminUser>>,
    ])
    dashboard.value = dash
    recentUsers.value = users.items
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)
function update(): void {
  load()
  refresh()
}

// ---- Precisa de você agora: só entra o que tem alguém esperando ----
const waiting = computed(() => {
  const p = pending.value
  if (!p) return []
  const text = (n: number, one: string, many: string) => (n === 1 ? one : many)
  // "A gente monta" chega pelo suporte: aqui conta separado, sem repetir.
  const messages = p.support - p.setup
  return [
    { id: 'open-reports', count: p.reports, label: text(p.reports, 'denúncia para analisar', 'denúncias para analisar'), icon: 'i-lucide-flag', to: '/admin/denuncias' },
    { id: 'waiting-support-card', count: messages, label: text(messages, 'mensagem de suporte sem resposta', 'mensagens de suporte sem resposta'), icon: 'i-lucide-life-buoy', to: '/admin/support?status=open' },
    { id: 'waiting-setup', count: p.setup, label: text(p.setup, 'pedido para montar a página', 'pedidos para montar a página'), icon: 'i-lucide-wand-sparkles', to: '/admin/support?status=open&type=setup' },
    { id: 'waiting-access', count: p.access, label: text(p.access, 'pessoa cadastrada sem receber o acesso', 'pessoas cadastradas sem receber o acesso'), icon: 'i-lucide-key-round', to: '/admin/users?access=not_sent' },
  ].filter((item) => item.count > 0)
})

// ---- Ações ----
const createOpen = ref(false)
const person = ref('')
function findPerson(): void {
  const q = person.value.trim()
  navigateTo({ path: '/admin/users', query: q ? { q } : {} })
}

const stats = computed(() => {
  const d = dashboard.value
  if (!d) return []
  const premiumCount = d.users_by_plan['premium'] ?? 0
  const gamerCount = d.users_by_plan['gamer'] ?? 0
  const paid = premiumCount + gamerCount
  const conversionRate = d.total_users ? Math.round((paid / d.total_users) * 100) : 0
  const n = (v?: number) => (v ?? 0).toLocaleString('pt-BR')
  return [
    {
      label: 'Usuários',
      value: n(d.total_users),
      sub: `+${n(d.new_users_30d)} em 30 dias · ${n(d.active_users)} ativos`,
      icon: 'i-lucide-users',
      color: 'text-primary-700 bg-primary-100 dark:bg-primary-950/60 dark:text-primary-300',
      to: '/admin/users',
    },
    {
      label: 'Assinantes',
      value: n(paid),
      sub: `${conversionRate}% de conversão · ${n(premiumCount)} Premium · ${n(gamerCount)} Gamer`,
      icon: 'i-lucide-crown',
      color: 'text-pink-700 bg-pink-100 dark:bg-pink-950/60 dark:text-pink-300',
      to: '/admin/users?plan=premium',
    },
    {
      label: 'Visitas em 30 dias',
      value: n(d.views_30d),
      sub: `${n(d.clicks_30d)} cliques em links`,
      icon: 'i-lucide-chart-line',
      color: 'text-emerald-700 bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300',
      to: '/admin/visitas',
    },
    {
      label: 'Páginas',
      value: n(d.total_pages),
      sub: `${n(d.published_pages)} publicadas · ${n(d.total_blocks)} blocos`,
      icon: 'i-lucide-file-text',
      color: 'text-gray-700 bg-gray-100 dark:bg-gray-800 dark:text-gray-300',
      to: null,
    },
  ]
})

const planOrder: Plan[] = ['free', 'gamer', 'premium', 'custom']
const planColor: Record<Plan, string> = {
  free: 'bg-gray-400 dark:bg-gray-500',
  premium: 'bg-primary-500 dark:bg-primary-400',
  gamer: 'bg-emerald-400 dark:bg-emerald-500',
  custom: 'bg-pink-400 dark:bg-pink-500',
}

const planDistribution = computed(() => {
  const d = dashboard.value
  if (!d) return []
  const total = d.total_users || 1
  return planOrder.map((p) => ({
    plan: p,
    label: planLabel[p],
    count: d.users_by_plan[p] ?? 0,
    pct: Math.round(((d.users_by_plan[p] ?? 0) / total) * 100),
    color: planColor[p],
  }))
})

</script>

<template>
  <div>
    <AdminHeader title="Início" description="O que precisa de você e como o LinkLand está indo.">
      <template #actions>
        <UButton icon="i-lucide-refresh-cw" variant="ghost" color="neutral" aria-label="Atualizar" :disabled="loading" @click="update"><span class="hidden sm:inline">Atualizar</span></UButton>
      </template>
    </AdminHeader>

    <section aria-labelledby="now" class="mt-6">
      <h2 id="now" class="font-display text-lg font-semibold">Precisa de você agora</h2>
      <UAlert
        v-if="failed"
        class="mt-3"
        color="warning"
        variant="soft"
        icon="i-lucide-triangle-alert"
        title="Não deu para conferir o que está esperando"
      >
        <template #actions><UButton size="sm" @click="refresh">Tentar novamente</UButton></template>
      </UAlert>
      <USkeleton v-else-if="!pending" class="mt-3 h-[70px] w-full rounded-xl" />
      <ul v-else-if="waiting.length" class="mt-3 grid gap-3 sm:grid-cols-2">
        <li v-for="item in waiting" :key="item.id">
          <NuxtLink
            :to="item.to"
            class="flex h-full items-center gap-3 rounded-xl border border-pink-300 bg-white p-4 transition hover:border-pink-500 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-primary-500 dark:border-pink-900 dark:bg-gray-900 dark:hover:border-pink-600"
            :data-testid="item.id"
          >
            <span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300">
              <UIcon :name="item.icon" class="size-5" aria-hidden="true" />
            </span>
            <span class="min-w-0 flex-1 text-sm leading-snug"><strong class="text-lg tabular-nums">{{ item.count.toLocaleString('pt-BR') }}</strong> {{ item.label }}</span>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-gray-400" aria-hidden="true" />
          </NuxtLink>
        </li>
      </ul>
      <p v-else class="mt-3 flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white p-4 text-sm dark:border-gray-800 dark:bg-gray-900" data-testid="nothing-waiting">
        <UIcon name="i-lucide-circle-check" class="size-5 shrink-0 text-success" aria-hidden="true" />
        Tudo em dia. Ninguém esperando você.
      </p>
    </section>

    <section aria-label="Ações" class="mt-4 flex flex-wrap gap-2">
      <UButton icon="i-lucide-user-plus" class="flex-1 justify-center whitespace-nowrap sm:flex-none" @click="createOpen = true">Cadastrar pessoa</UButton>
      <UButton to="/admin/convites" icon="i-lucide-pen-line" variant="subtle" class="flex-1 justify-center whitespace-nowrap sm:flex-none">Escrever convite</UButton>
      <form role="search" class="flex min-w-0 basis-full gap-2 md:flex-1 md:basis-72" @submit.prevent="findPerson">
        <UInput v-model="person" type="search" icon="i-lucide-search" placeholder="Buscar alguém por nome ou e-mail…" aria-label="Buscar alguém" class="min-w-0 flex-1" />
        <UButton type="submit" variant="subtle" color="neutral">Buscar</UButton>
      </form>
    </section>

    <UAlert v-if="error" class="mt-8" color="error" variant="soft" icon="i-lucide-triangle-alert" title="Não foi possível carregar os números" :description="error">
      <template #actions><UButton size="sm" @click="load">Tentar novamente</UButton></template>
    </UAlert>

    <template v-else>
      <h2 class="mt-8 font-display text-lg font-semibold">Números</h2>
      <!-- Stats cards -->
      <div class="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <template v-if="loading">
          <USkeleton v-for="i in 4" :key="i" class="h-24 w-full rounded-xl" />
        </template>
        <component
          :is="s.to ? 'NuxtLink' : 'div'"
          v-for="s in stats"
          v-else
          :key="s.label"
          :to="s.to ?? undefined"
          class="group flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
          :class="s.to ? 'transition hover:border-primary-300 hover:shadow-sm dark:hover:border-primary-700' : ''"
        >
          <div :class="`hidden size-10 shrink-0 sm:flex items-center justify-center rounded-lg ${s.color}`">
            <UIcon :name="s.icon" class="size-5" />
          </div>
          <div class="min-w-0">
            <p class="text-2xl font-bold leading-none tabular-nums" :data-testid="`admin-stat-${s.label}`">{{ s.value }}</p>
            <p class="mt-0.5 truncate text-sm font-medium text-gray-700 dark:text-gray-300">{{ s.label }}</p>
            <p class="text-xs text-gray-600 dark:text-gray-400">{{ s.sub }}</p>
          </div>
        </component>
      </div>

      <div class="mt-4 grid items-start gap-4 xl:grid-cols-[2fr_3fr]">
        <!-- Distribuição por plano -->
        <UCard>
          <template #header>
            <h3 class="font-display font-semibold">Contas em cada plano</h3>
          </template>
          <div v-if="loading" class="space-y-3">
            <USkeleton v-for="i in 3" :key="i" class="h-8 w-full rounded" />
          </div>
          <div v-else class="space-y-3">
            <div v-for="item in planDistribution" :key="item.plan">
              <div class="mb-1 flex items-center justify-between text-sm">
                <span class="font-medium">{{ item.label }}</span>
                <span class="text-gray-600 dark:text-gray-400">{{ item.count }} ({{ item.pct }}%)</span>
              </div>
              <div class="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                  :class="`h-full rounded-full transition-all ${item.color}`"
                  :style="{ width: `${item.pct}%` }"
                />
              </div>
            </div>
          </div>
        </UCard>

        <UCard :ui="{ body: 'p-0 sm:p-0' }">
          <template #header>
            <div class="flex items-center justify-between gap-3">
              <h3 class="font-display font-semibold">Cadastros recentes</h3>
              <UButton to="/admin/users" size="xs" variant="ghost" color="neutral" trailing-icon="i-lucide-arrow-right">Ver todos</UButton>
            </div>
          </template>
          <div v-if="loading" class="space-y-2 p-4">
            <USkeleton v-for="i in 5" :key="i" class="h-12 w-full rounded-lg" />
          </div>
          <p v-else-if="!recentUsers.length" class="p-6 text-center text-sm text-gray-600 dark:text-gray-400">Ninguém se cadastrou ainda.</p>
          <ul v-else class="divide-y divide-gray-100 dark:divide-gray-800">
            <li v-for="u in recentUsers" :key="u.id">
              <AdminPersonLink :to="`/admin/users/${u.id}`" :name="u.name" :detail="u.email" :date="formatDate(u.created_at)">
                <UBadge v-if="!u.is_active" color="error" variant="subtle" size="sm">Suspenso</UBadge>
                <UBadge v-if="u.access_status === 'not_sent'" color="warning" variant="subtle" size="sm">{{ accessStatusLabel.not_sent }}</UBadge>
                <UBadge :color="planBadgeColor[u.plan]" variant="subtle" size="sm">{{ planLabel[u.plan] }}</UBadge>
              </AdminPersonLink>
            </li>
          </ul>
        </UCard>
      </div>
    </template>

    <CreateAccountModal v-model:open="createOpen" @created="update" />
  </div>
</template>
