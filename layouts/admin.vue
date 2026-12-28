<script setup lang="ts">
const route = useRoute()
const { pending, refresh } = useAdminPending()

// Os números do menu acompanham a navegação.
onMounted(refresh)
watch(() => route.path, refresh)

const waiting = computed(() => (pending.value?.support ?? 0) + (pending.value?.reports ?? 0))

const menuOpen = ref(false)
// Ao fechar, o foco volta para o botão: o componente não faz isso sozinho.
const topBar = useTemplateRef<HTMLElement>('topBar')
const focusButton = (): void => topBar.value?.querySelector('button')?.focus()
// O tipo do Nuxt UI não prevê, mas o botão de fechar aceita o nome.
const closeButton = { 'aria-label': 'Fechar o menu' } as Record<string, string>
watch(() => route.fullPath, () => (menuOpen.value = false))
// Virar o tablet mostra o menu lateral: a gaveta não fica aberta por cima.
const wide = useMediaQuery('(min-width: 1024px)')
watch(wide, (value) => { if (value) menuOpen.value = false })
</script>

<template>
  <div class="app-surface min-h-screen bg-gray-100 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
    <a href="#conteudo" class="sr-only z-50 rounded-lg bg-white px-4 py-2 text-sm font-medium text-primary-700 shadow-lg focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
      Pular para o conteúdo
    </a>

    <!-- Computador: menu fixo na lateral -->
    <aside class="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-gray-200 bg-white lg:flex dark:border-gray-800 dark:bg-gray-900" data-testid="admin-sidebar">
      <div class="flex h-14 shrink-0 items-center gap-2 px-5">
        <Logo to="/admin" sm aria-label="Painel admin" />
        <UBadge color="primary" variant="subtle" size="sm">Admin</UBadge>
      </div>
      <AdminMenu />
    </aside>

    <!-- Celular e tablet: o mesmo menu, em uma gaveta -->
    <header ref="topBar" class="sticky top-0 z-40 flex h-[53px] items-center gap-2 border-b border-gray-200 bg-white px-3 shadow-sm lg:hidden dark:border-gray-800 dark:bg-gray-900">
      <USlideover
        v-model:open="menuOpen"
        side="left"
        title="Menu do painel"
        :close="closeButton"
        :ui="{ content: 'app-surface w-72 max-w-[85vw]', header: 'min-h-14 px-5 py-2 sm:px-5', body: 'flex min-h-0 flex-1 flex-col overflow-hidden p-0 sm:p-0' }"
        @after:leave="focusButton"
      >
        <UButton icon="i-lucide-menu" color="neutral" variant="ghost" :aria-label="waiting ? `Abrir o menu, ${waiting} esperando você` : 'Abrir o menu'">
          Menu
          <span v-if="waiting" class="rounded-full bg-pink-700 px-2 py-0.5 text-xs font-semibold tabular-nums text-white" aria-hidden="true">{{ waiting > 99 ? '99+' : waiting }}</span>
        </UButton>
        <template #body>
          <AdminMenu @navigate="menuOpen = false" />
        </template>
      </USlideover>
      <Logo to="/admin" sm aria-label="Painel admin" class="ml-auto" />
      <UBadge color="primary" variant="subtle" size="sm">Admin</UBadge>
    </header>

    <div class="lg:pl-60">
      <main id="conteudo" tabindex="-1" class="mx-auto max-w-6xl px-5 py-6 outline-none sm:py-8">
        <slot />
      </main>
    </div>
  </div>
</template>
