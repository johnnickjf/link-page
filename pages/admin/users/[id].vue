<script setup lang="ts">
import type { AccountAccess } from '~/types/assist'
import type { AdminUser } from '~/types/api'

definePageMeta({
  layout: 'admin',
  middleware: 'superadmin',
  // Outra pessoa = outra tela, do zero.
  key: (route) => route.path,
})

const route = useRoute()
const id = String(route.params.id)
const admin = useAdminApi()
const { back } = useAdminReturn('/admin/users')
const { refresh: refreshPending } = useAdminPending()

const user = ref<AdminUser | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)

useHead(() => ({
  title: `${user.value?.name || 'Usuário'} · Admin · LinkLand`,
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
}))

async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    user.value = await admin.getUser(id)
  } catch (e) {
    error.value = getApiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)

// ---- Assuntos (?aba=): Páginas é o padrão e não aparece no endereço ----
const TABS = [
  { value: 'paginas', label: 'Páginas' },
  { value: 'plano', label: 'Plano' },
  { value: 'acesso', label: 'Acesso' },
  { value: 'emails', label: 'E-mails' },
  { value: 'conta', label: 'Conta' },
] as const
type Tab = (typeof TABS)[number]['value']
const tab = computed<Tab>(() => TABS.find((t) => t.value === route.query.aba)?.value ?? 'paginas')
const tabs = computed(() => TABS.map((t) => ({
  label: t.label,
  to: { query: t.value === 'paginas' ? {} : { aba: t.value } } as { query: Record<string, string> },
  active: tab.value === t.value,
  alert: t.value === 'acesso' && user.value?.access_status === 'not_sent',
})))

/** Ainda não entrou: a senha e o e-mail dela se resolvem ao entregar o acesso. */
const pending = computed(() => ['not_sent', 'sent'].includes(user.value?.access_status ?? ''))

const pagesCard = useTemplateRef<{ load: () => Promise<void> }>('pagesCard')
const emailsCard = useTemplateRef<{ load: () => Promise<void> }>('emailsCard')
function onAccessChanged(access: AccountAccess): void {
  if (user.value) user.value.access_status = access.status
  emailsCard.value?.load()
  refreshPending()
}
function onStatusChanged(updated: AdminUser): void {
  user.value = updated
  refreshPending()
}
</script>

<template>
  <div>
    <nav aria-label="Você está em" class="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
      <NuxtLink :to="back" class="hover:text-primary-700 hover:underline dark:hover:text-primary-300">Usuários</NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-3.5" aria-hidden="true" />
      <span class="truncate text-gray-900 dark:text-gray-100">{{ user?.name || '…' }}</span>
    </nav>

    <div v-if="loading" class="mt-4 space-y-4">
      <USkeleton class="h-16 w-full rounded-xl" />
      <USkeleton class="h-11 w-full rounded-xl sm:w-96" />
      <USkeleton class="h-64 w-full rounded-xl" />
    </div>

    <UAlert
      v-else-if="error || !user"
      class="mt-4"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      title="Não foi possível carregar esta pessoa"
      :description="error || 'Pessoa não encontrada.'"
    >
      <template #actions>
        <UButton size="sm" @click="load">Tentar novamente</UButton>
        <UButton :to="back" size="sm" variant="ghost" color="neutral">Voltar</UButton>
      </template>
    </UAlert>

    <template v-else>
      <div class="mt-4 flex items-start gap-4">
        <div class="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-100 text-lg font-bold text-primary-700 dark:bg-primary-950 dark:text-primary-300" aria-hidden="true">
          {{ user.name.charAt(0).toUpperCase() }}
        </div>
        <div class="min-w-0">
          <h1 class="break-words font-display text-2xl font-bold leading-tight tracking-tight">{{ user.name }}</h1>
          <p class="mt-0.5 break-all text-sm text-gray-600 dark:text-gray-400">{{ user.email }}<span class="hidden sm:inline"> · desde {{ formatDate(user.created_at, 'long') }}</span></p>
          <div class="mt-2 flex flex-wrap items-center gap-1.5">
            <UBadge :color="planBadgeColor[user.plan]" variant="subtle">{{ planLabel[user.plan] }}</UBadge>
            <UBadge v-if="user.is_superadmin" color="primary" variant="subtle">Admin</UBadge>
            <UBadge v-if="!user.is_active" color="error" variant="subtle">Suspenso</UBadge>
            <UBadge v-if="!user.email_verified && !pending" color="warning" variant="subtle">E-mail não confirmado</UBadge>
            <UBadge v-if="user.access_status" color="neutral" variant="subtle">Cadastrada por você</UBadge>
            <UBadge v-if="user.access_status" :color="accessStatusColor[user.access_status]" variant="subtle">{{ accessStatusLabel[user.access_status] }}</UBadge>
          </div>
        </div>
      </div>

      <UAlert
        v-if="!user.is_active"
        class="mt-4"
        color="error"
        variant="soft"
        icon="i-lucide-user-x"
        :title="user.suspended_at ? `Conta suspensa em ${formatDate(user.suspended_at, 'long')}` : 'Conta suspensa'"
        :description="user.suspension_reason || 'Sem motivo registrado.'"
      />

      <AdminTabs class="mt-5" :label="`O que ver de ${user.name}`" :items="tabs" replace />

      <!-- Todos ficam montados: trocar de assunto não perde o que foi digitado. -->
      <section v-show="tab === 'paginas'" aria-label="Páginas" class="mt-4 grid items-start gap-4 xl:grid-cols-[3fr_2fr]">
        <UserPagesCard ref="pagesCard" :user="user" :pending="pending" />
        <PageEditsCard v-if="!user.is_superadmin" :user="user" @changed="pagesCard?.load()" />
      </section>

      <section v-show="tab === 'plano'" aria-label="Plano" class="mt-4 grid items-start gap-4 xl:grid-cols-[3fr_2fr]">
        <UserPlanCard :user="user" @updated="user = $event" />
        <div class="space-y-4">
          <UserShareCouponCard v-if="!user.is_superadmin" :user="user" />
          <UserCouponCard :user="user" @updated="user = $event" />
        </div>
      </section>

      <section v-show="tab === 'acesso'" aria-label="Acesso" class="mt-4 grid items-start gap-4 xl:grid-cols-2">
        <AccessCard v-if="user.access_status" :user="user" @changed="onAccessChanged" />
        <UserSignInCard :user="user" :pending="pending" @updated="user = $event" />
      </section>

      <section v-show="tab === 'emails'" aria-label="E-mails" class="mt-4 max-w-3xl space-y-4">
        <UserPremiumInviteCard v-if="user.plan === 'free' && !pending" :user="user" @sent="emailsCard?.load()" />
        <UserEmailsCard ref="emailsCard" :user="user" :pending="pending" />
      </section>

      <section v-show="tab === 'conta'" aria-label="Conta" class="mt-4 max-w-3xl space-y-4">
        <UserOriginCard :user="user" :pending="pending" />
        <UserDangerCard :user="user" @updated="onStatusChanged" />
      </section>
    </template>
  </div>
</template>
