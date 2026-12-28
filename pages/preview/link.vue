<script setup lang="ts">
import type { PublicPage } from '~/types/api'

// Prévia privada: abre só com o código que vem depois do `#`. Não conta visita nem clique.
definePageMeta({ layout: 'public' })

const { request } = useApi()
const page = ref<PublicPage | null>(null)
const status = ref<'loading' | 'invalid' | 'ready'>('loading')
const activeTabId = ref('')

useHead(() => ({
  title: page.value ? `Prévia: ${page.value.title} · LinkLand` : 'Prévia · LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
}))
useNoTagManager()

async function load(): Promise<void> {
  status.value = 'loading'
  try {
    page.value = await request<PublicPage>('/public/preview', {
      method: 'POST',
      body: { token: window.location.hash.slice(1) },
    })
    activeTabId.value = page.value.tabs?.[0]?.id ?? ''
    status.value = 'ready'
  } catch {
    status.value = 'invalid'
  }
}
onMounted(load)
useEventListener('hashchange', load)

const tabs = computed(() => page.value?.tabs ?? [])
const blocks = computed(() => tabs.value.find((t) => t.id === activeTabId.value)?.blocks ?? page.value?.blocks ?? [])
</script>

<template>
  <div>
    <div class="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm font-medium text-amber-950" role="status">
      <UIcon name="i-lucide-eye" class="size-4 shrink-0" aria-hidden="true" />
      Prévia privada. Só abre com este link.
    </div>
    <div class="pt-10">
      <div v-if="status === 'loading'" class="flex min-h-screen items-center justify-center">
        <UIcon name="i-lucide-loader-circle" class="size-8 animate-spin text-gray-500" />
      </div>
      <main v-else-if="status === 'invalid'" class="flex min-h-screen flex-col items-center justify-center gap-3 bg-white p-6 text-center text-gray-900">
        <h1 class="text-2xl font-bold">Esta prévia não está mais disponível</h1>
        <p class="max-w-sm text-sm text-gray-600">O link pode ter vencido ou sido trocado por outro. Peça um novo a quem enviou.</p>
      </main>
      <TemplateRenderer
        v-else-if="page"
        :template="page.template"
        :title="page.title"
        :bio="page.bio"
        :avatar-url="page.avatar_url"
        :theme="page.theme"
        :blocks="blocks"
        :profile-meta="page.kind === 'gamer' ? page.profile_meta : null"
        :progress="page.progress"
      >
        <template v-if="tabs.length >= 2" #tabs>
          <PageTabsToggle v-model="activeTabId" :tabs="tabs" />
        </template>
      </TemplateRenderer>
    </div>
  </div>
</template>
