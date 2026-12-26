<script setup lang="ts">
// Destino do link "Parar de receber" dos marcos de visitas e do resumo mensal.
// Pede um toque: leitores de e-mail abrem links sozinhos, e só abrir não pode desligar nada.
definePageMeta({ layout: false, colorMode: 'light' })
useHead({
  title: 'E-mails do LinkLand',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const route = useRoute()
const { request } = useApi()
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))

interface Preferences { email: string; subscribed: boolean }
const preferences = ref<Preferences | null>(null)
const status = ref<'loading' | 'ready' | 'error'>('loading')
const saving = ref(false)
const saveError = ref<string | null>(null)

onMounted(async () => {
  try {
    if (!token.value) throw new Error('sem token')
    preferences.value = await request<Preferences>('/emails/preferences', { query: { token: token.value } })
    status.value = 'ready'
  } catch {
    status.value = 'error'
  }
})

async function set(subscribed: boolean): Promise<void> {
  saving.value = true
  saveError.value = null
  try {
    preferences.value = await request<Preferences>('/emails/preferences', {
      method: 'POST',
      body: { token: token.value, subscribed },
    })
  } catch (e) {
    saveError.value = getApiErrorMessage(e)
  } finally {
    saving.value = false
  }
}

const title = computed(() => {
  if (status.value === 'error') return 'Link inválido'
  if (!preferences.value) return 'E-mails do LinkLand'
  return preferences.value.subscribed ? 'Parar de receber?' : 'Pronto, você não recebe mais'
})
</script>

<template>
  <AuthShell :title="title">
    <div v-if="status === 'loading'" class="flex justify-center py-6">
      <UIcon name="i-lucide-loader-circle" class="size-8 animate-spin text-primary-500" />
    </div>

    <p v-else-if="status === 'error'" class="text-sm text-gray-600 dark:text-gray-400">
      Abra de novo pelo link no fim do e-mail. Se não der certo, fale com a gente em
      <a href="mailto:contato@linkland.me" class="text-primary-700 underline dark:text-primary-300">contato@linkland.me</a>.
    </p>

    <div v-else-if="preferences" class="space-y-4" aria-live="polite">
      <p class="text-sm text-gray-600 dark:text-gray-400">
        <template v-if="preferences.subscribed">
          O e-mail <strong>{{ preferences.email }}</strong> deixa de receber os parabéns por visitas e o
          resumo do mês. Avisos da conta, como nova senha e pagamento, continuam.
        </template>
        <template v-else>
          O e-mail <strong>{{ preferences.email }}</strong> não recebe mais os parabéns por visitas nem o
          resumo do mês.
        </template>
      </p>
      <UAlert v-if="saveError" color="error" variant="soft" icon="i-lucide-triangle-alert" :description="saveError" />
      <UButton block size="lg" :loading="saving" :variant="preferences.subscribed ? 'solid' : 'subtle'" @click="set(!preferences.subscribed)">
        {{ preferences.subscribed ? 'Parar de receber' : 'Voltar a receber' }}
      </UButton>
    </div>

    <template #footer>
      <p class="text-center text-sm">
        <NuxtLink to="/" class="text-primary-600 underline underline-offset-2 hover:text-primary-700 dark:text-primary-400">Ir para o LinkLand</NuxtLink>
      </p>
    </template>
  </AuthShell>
</template>
