<script setup lang="ts">
// Menu do painel: o mesmo na lateral do computador e na gaveta do celular.
// Seção nova: uma linha em `groups`. A lista rola sozinha se um dia não couber.
const emit = defineEmits<{ navigate: [] }>()

const route = useRoute()
const auth = useAuthStore()
const { logout } = useAuth()
const { pending } = useAdminPending()

interface Item { label: string; to: string; icon: string; waiting?: 'support' | 'reports'; also?: string }
const groups: { label?: string; items: Item[] }[] = [
  { items: [{ label: 'Início', to: '/admin', icon: 'i-lucide-house' }] },
  {
    label: 'Pessoas e páginas',
    items: [
      // Editar a página de uma pessoa faz parte de Usuários.
      { label: 'Usuários', to: '/admin/users', icon: 'i-lucide-users', also: '/admin/paginas' },
      { label: 'Visitas', to: '/admin/visitas', icon: 'i-lucide-chart-line' },
    ],
  },
  {
    label: 'Vendas',
    items: [
      { label: 'Ofertas', to: '/admin/ofertas', icon: 'i-lucide-ticket-percent' },
      { label: 'Convites a parceiros', to: '/admin/convites', icon: 'i-lucide-mail-plus' },
      { label: 'Indicações de clientes', to: '/admin/indicacoes', icon: 'i-lucide-user-plus' },
    ],
  },
  {
    label: 'Atendimento',
    items: [
      { label: 'Suporte', to: '/admin/support', icon: 'i-lucide-life-buoy', waiting: 'support' },
      { label: 'Denúncias', to: '/admin/denuncias', icon: 'i-lucide-flag', waiting: 'reports' },
    ],
  },
  { label: 'Histórico', items: [{ label: 'E-mails enviados', to: '/admin/emails', icon: 'i-lucide-mail' }] },
]

function isActive(item: Item): boolean {
  const path = route.path.replace(/\/$/, '')
  if (item.to === '/admin') return path === '/admin'
  return [item.to, item.also].some((to) => to && (path === to || path.startsWith(`${to}/`)))
}
const waiting = (item: Item): number => (item.waiting && pending.value?.[item.waiting]) || 0
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <nav aria-label="Seções do painel" class="min-h-0 flex-1 overflow-y-auto px-3 py-3">
      <div v-for="(group, i) in groups" :key="i" :class="i ? 'mt-4' : ''">
        <p v-if="group.label" :id="`admin-menu-${i}`" class="px-3 pb-1 text-xs font-medium text-gray-600 dark:text-gray-400">{{ group.label }}</p>
        <ul class="space-y-0.5" :aria-labelledby="group.label ? `admin-menu-${i}` : undefined">
          <li v-for="item in group.items" :key="item.to">
            <NuxtLink
              :to="item.to"
              :aria-current="isActive(item) ? 'page' : undefined"
              class="flex min-h-9 items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500"
              :class="isActive(item)
                ? 'bg-primary-100 font-semibold text-primary-800 dark:bg-primary-950 dark:text-primary-200'
                : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-gray-100'"
              @click="emit('navigate')"
            >
              <UIcon :name="item.icon" class="size-[18px] shrink-0" aria-hidden="true" />
              <span class="min-w-0 flex-1 truncate">{{ item.label }}</span>
              <span
                v-if="waiting(item)"
                class="shrink-0 rounded-full bg-pink-700 px-2 py-0.5 text-xs font-semibold tabular-nums text-white"
                :data-testid="`waiting-${item.waiting}`"
              ><span aria-hidden="true">{{ waiting(item) > 99 ? '99+' : waiting(item) }}</span><span class="sr-only">, {{ waiting(item) }} esperando você</span></span>
            </NuxtLink>
          </li>
        </ul>
      </div>
    </nav>

    <div class="shrink-0 space-y-0.5 border-t border-gray-200 px-3 py-3 dark:border-gray-800">
      <div class="px-3 pb-1.5" data-testid="admin-account">
        <p class="truncate text-sm font-medium">{{ auth.user?.name || 'Admin' }}</p>
        <p class="truncate text-xs text-gray-600 dark:text-gray-400">{{ auth.user?.email }}</p>
      </div>
      <UButton to="/dashboard" icon="i-lucide-arrow-left" color="neutral" variant="ghost" block class="justify-start px-3" @click="emit('navigate')">Minha área</UButton>
      <UButton icon="i-lucide-log-out" color="neutral" variant="ghost" block class="justify-start px-3" @click="logout">Sair</UButton>
    </div>
  </div>
</template>
