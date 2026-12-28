<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

const auth = useAuthStore()
const { logout } = useAuth()
const route = useRoute()

const nav = [
  { label: 'Dashboard', to: '/admin', icon: 'i-lucide-layout-dashboard' },
  { label: 'Usuários', to: '/admin/users', icon: 'i-lucide-users' },
  { label: 'Visitas', to: '/admin/visitas', icon: 'i-lucide-chart-line' },
  { label: 'E-mails', to: '/admin/emails', icon: 'i-lucide-mail' },
  { label: 'Ofertas', to: '/admin/ofertas', icon: 'i-lucide-ticket-percent' },
  { label: 'Suporte', to: '/admin/support', icon: 'i-lucide-life-buoy' },
  { label: 'Convites', to: '/admin/convites', icon: 'i-lucide-mail-plus' },
  { label: 'Indicações', to: '/admin/indicacoes', icon: 'i-lucide-user-plus' },
  { label: 'Denúncias', to: '/admin/denuncias', icon: 'i-lucide-flag' },
]

function isActive(to: string): boolean {
  if (to === '/admin') return route.path === '/admin'
  // Editar a página de uma pessoa faz parte de Usuários.
  if (to === '/admin/users' && route.path.startsWith('/admin/paginas')) return true
  return route.path.startsWith(to)
}

// No celular o menu rola: a seção aberta precisa aparecer.
const navEl = ref<HTMLElement | null>(null)
function showActive(): void {
  const nav = navEl.value
  const active = nav?.querySelector<HTMLElement>('[data-active="true"]')
  if (nav && active) nav.scrollLeft = active.offsetLeft - nav.offsetLeft - (nav.clientWidth - active.clientWidth) / 2
}
onMounted(showActive)
watch(() => route.path, () => nextTick(showActive))

const menuItems = computed<DropdownMenuItem[][]>(() => [
  [{ label: auth.user?.email || '', type: 'label' }],
  [{ label: 'Sair', icon: 'i-lucide-log-out', onSelect: logout }],
])
</script>

<template>
  <div class="app-surface min-h-screen bg-gray-100 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
    <!-- Admin Header -->
    <header class="sticky top-0 z-40 border-b border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div class="mx-auto flex max-w-7xl items-center gap-2 px-3 py-0 sm:gap-4 sm:px-5">
        <!-- Logo + badge admin -->
        <NuxtLink to="/admin" aria-label="Painel admin" class="flex items-center gap-2 py-3 text-sm font-bold tracking-tight shrink-0">
          <div class="flex size-7 items-center justify-center rounded-md bg-primary-600 text-white">
            <UIcon name="i-lucide-shield" class="size-4" />
          </div>
          <span class="hidden xl:inline">LinkLand</span>
          <UBadge color="primary" variant="subtle" size="sm" class="hidden sm:inline-flex">Admin</UBadge>
        </NuxtLink>

        <!-- Nav -->
        <!-- No computador cabem todas as seções. Em telas menores o menu desliza, sem barra:
             a borda esmaecida mostra que há mais. -->
        <nav ref="navEl" aria-label="Seções do painel" class="admin-nav flex min-w-0 flex-1 items-stretch gap-0.5 overflow-x-auto">
          <NuxtLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            :data-active="isActive(item.to)"
            class="flex shrink-0 items-center gap-1.5 border-b-2 px-2 py-3.5 text-sm transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500"
            :class="isActive(item.to)
              ? 'border-primary-600 font-semibold text-primary-600 dark:border-primary-400 dark:text-primary-400'
              : 'border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'"
          >
            <UIcon :name="item.icon" class="size-4 shrink-0 lg:hidden" />
            <span>{{ item.label }}</span>
          </NuxtLink>
        </nav>

        <!-- Ações direita -->
        <div class="flex shrink-0 items-center gap-1 sm:gap-2">
          <UTooltip text="Voltar ao app">
            <UButton
              to="/dashboard"
              aria-label="Voltar ao app"
              icon="i-lucide-arrow-left"
              size="sm"
              variant="ghost"
              color="neutral"
            >
              <span class="hidden sm:inline">Minha área</span>
            </UButton>
          </UTooltip>

          <UDropdownMenu :items="menuItems">
            <UButton color="neutral" variant="ghost" size="sm" aria-label="Menu da conta" trailing-icon="i-lucide-chevron-down">
              <UAvatar icon="i-lucide-user" size="2xs" />
              <span class="hidden max-w-20 truncate xl:inline">{{ auth.user?.name || 'Admin' }}</span>
            </UButton>
          </UDropdownMenu>
        </div>
      </div>
    </header>

    <!-- Main content -->
    <main class="mx-auto max-w-7xl px-5 py-6 sm:py-8">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.admin-nav {
  scrollbar-width: none;
}
.admin-nav::-webkit-scrollbar {
  display: none;
}
@media (max-width: 1023.98px) {
  .admin-nav {
    padding-inline: 1rem;
    mask-image: linear-gradient(to right, transparent, #000 1rem, #000 calc(100% - 1.5rem), transparent);
  }
}
</style>
