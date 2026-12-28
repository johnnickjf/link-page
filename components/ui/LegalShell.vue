<script setup lang="ts">
// Moldura das páginas legais públicas: Termos, Privacidade e Denunciar.
const links = [
  { label: 'Termos de Uso', to: '/termos' },
  { label: 'Privacidade', to: '/privacidade' },
  { label: 'Denunciar', to: '/denunciar' },
]
</script>

<template>
  <div class="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
    <header class="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div class="mx-auto flex max-w-3xl items-center justify-between px-5 py-3">
        <Logo to="/" />
        <NuxtLink
          to="/login"
          class="text-sm text-gray-500 transition hover:text-gray-900 dark:hover:text-gray-100"
        >
          Entrar
        </NuxtLink>
      </div>
    </header>

    <main class="mx-auto max-w-3xl px-5 py-10 sm:py-16">
      <slot />
    </main>

    <footer class="border-t border-gray-200 bg-white py-6 dark:border-gray-800 dark:bg-gray-900">
      <div class="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-4 px-5 text-sm text-gray-500 dark:text-gray-400">
        <span>© {{ new Date().getFullYear() }} LinkLand · Johnnick Landim · CNPJ 49.143.393/0001-81</span>
        <nav aria-label="Links legais" class="flex flex-wrap gap-x-4 gap-y-2">
          <NuxtLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="hover:text-gray-900 dark:hover:text-gray-100"
          >
            {{ link.label }}
          </NuxtLink>
          <a
            :href="INSTAGRAM_URL"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkLand no Instagram: @linkland.me"
            class="hover:text-gray-900 dark:hover:text-gray-100"
          >
            Instagram
          </a>
        </nav>
      </div>
    </footer>
  </div>
</template>
